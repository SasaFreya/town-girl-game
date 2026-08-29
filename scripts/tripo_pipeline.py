#!/usr/bin/env python3
"""Tripo 资产生成管线 · 城漂（密钥读 .env.local，勿提交）

无 Tripo MCP 时使用本脚本 + REST API。
"""

import json
import os
import sys
import time
import urllib.error
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
BASE = "https://openapi.tripo3d.ai/v3"
OUT = ROOT / "assets" / "models"
PROPS_OUT = OUT / "props"
PROPS_REFS = ROOT / "assets" / "generated" / "props" / "tripo"
MANIFEST = OUT / "tripo-manifest.json"

IMAGE_TO_MODEL_DEFAULTS = {
    "model": "v3.1-20260211",
    "texture": True,
    "pbr": True,
    "texture_quality": "standard",
    "smart_low_poly": True,
    "face_limit": 4000,
    "orientation": "align_image",
}


def load_key() -> str:
    env = ROOT / ".env.local"
    if not env.exists():
        sys.exit("缺少 .env.local（TRIPO_API_KEY=...）")
    for line in env.read_text().splitlines():
        if line.startswith("TRIPO_API_KEY="):
            return line.split("=", 1)[1].strip()
    sys.exit(".env.local 中未找到 TRIPO_API_KEY")


def api(method: str, path: str, body: dict | None = None, raw: bytes | None = None, content_type: str = "application/json"):
    key = load_key()
    url = f"{BASE}{path}"
    headers = {"Authorization": f"Bearer {key}"}
    data = None
    if raw is not None:
        data = raw
    elif body is not None:
        data = json.dumps(body).encode()
        headers["Content-Type"] = content_type
    req = urllib.request.Request(url, data=data, headers=headers, method=method)
    with urllib.request.urlopen(req, timeout=120) as r:
        return json.loads(r.read().decode())


def balance():
    return api("GET", "/account/balance")


def upload_file(path: Path) -> str:
    key = load_key()
    boundary = "----TripoBoundary7MA4YWxk"
    body = (
        f"--{boundary}\r\n"
        f'Content-Disposition: form-data; name="file"; filename="{path.name}"\r\n'
        f"Content-Type: application/octet-stream\r\n\r\n"
    ).encode() + path.read_bytes() + f"\r\n--{boundary}--\r\n".encode()
    req = urllib.request.Request(
        f"{BASE}/files",
        data=body,
        headers={
            "Authorization": f"Bearer {key}",
            "Content-Type": f"multipart/form-data; boundary={boundary}",
        },
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=120) as r:
        res = json.loads(r.read().decode())
    if res.get("code") != 0:
        raise RuntimeError(res)
    return res["data"]["file_token"]


def create_task(endpoint: str, payload: dict) -> str:
    res = api("POST", endpoint, payload)
    if res.get("code") != 0:
        raise RuntimeError(res)
    return res["data"]["task_id"]


def model_url_from_output(output: dict) -> str:
    return output.get("model_url") or output.get("model") or output.get("pbr_model")


def poll_task(task_id: str, label: str, interval=3, max_wait=600) -> dict:
    start = time.time()
    while time.time() - start < max_wait:
        res = api("GET", f"/tasks/{task_id}")
        if res.get("code") != 0:
            raise RuntimeError(res)
        data = res["data"]
        status = data.get("status")
        prog = data.get("progress", 0)
        print(f"  [{label}] {status} {prog}%", flush=True)
        if status == "success":
            return data
        if status in ("failed", "cancelled"):
            raise RuntimeError(f"{label} failed: {data}")
        time.sleep(interval)
    raise TimeoutError(f"{label} timeout")


def download(url: str, dest: Path):
    dest.parent.mkdir(parents=True, exist_ok=True)
    req = urllib.request.Request(url)
    with urllib.request.urlopen(req, timeout=120) as r:
        dest.write_bytes(r.read())
    print(f"  saved {dest} ({dest.stat().st_size // 1024} KB)", flush=True)


def save_manifest(entry: dict):
    data = {"jobs": []}
    if MANIFEST.exists():
        data = json.loads(MANIFEST.read_text())
    data["jobs"].append(entry)
    data["updated_at"] = time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())
    MANIFEST.write_text(json.dumps(data, indent=2, ensure_ascii=False))


def job_image_to_model(img: Path, dest: Path, label: str | None = None, face_limit: int = 4000):
    """单张 PNG → GLB（image-to-model）。"""
    label = label or dest.name
    print(f"\n== image-to-model {label} ({img.name}) ==")
    token = upload_file(img)
    payload = {**IMAGE_TO_MODEL_DEFAULTS, "input": token, "face_limit": face_limit}
    task_id = create_task("/generation/image-to-model", payload)
    print(f"  task_id={task_id}", flush=True)
    data = poll_task(task_id, label)
    url = model_url_from_output(data["output"])
    download(url, dest)
    save_manifest({
        "id": dest.name,
        "source": str(img.relative_to(ROOT)) if img.is_relative_to(ROOT) else str(img),
        "task_id": task_id,
        "credits": data.get("credits_consumed"),
    })
    return task_id


def job_props_from_folder(folder: Path | None = None, skip_existing: bool = True):
    """批量：folder 内每个 *.png → assets/models/props/{stem}.glb"""
    folder = folder or PROPS_REFS
    if not folder.exists():
        sys.exit(f"参考图目录不存在: {folder}")

    images = sorted(folder.glob("*.png"))
    if not images:
        sys.exit(f"目录内无 PNG: {folder}")

    PROPS_OUT.mkdir(parents=True, exist_ok=True)
    print(f"\n== props batch ({len(images)} refs from {folder.name}) ==")

    for img in images:
        dest = PROPS_OUT / f"{img.stem}.glb"
        if skip_existing and dest.exists() and dest.stat().st_size > 1024:
            print(f"  skip {dest.name} (exists)", flush=True)
            continue
        job_image_to_model(img, dest, label=img.stem)


def job_girl_image_to_model():
    img = ROOT / "assets/generated/character/girl-tpose-front.png"
    if not img.exists():
        img = ROOT / "assets/generated/character/girl-turnaround-sheet.png"
    return job_image_to_model(img, OUT / "girl_base.glb", label="girl", face_limit=8000)


def job_rig(model_task_id: str) -> str:
    print("\n== 2/5 主角 Auto Rig ==")
    task_id = create_task(
        "/animations/rig",
        {
            "input": model_task_id,
            "model": "v1.0-20240301",
            "rig_type": "biped",
            "spec": "tripo",
            "out_format": "glb",
        },
    )
    data = poll_task(task_id, "rig")
    url = model_url_from_output(data["output"])
    download(url, OUT / "girl_base_rigged.glb")
    save_manifest({"id": "girl_rigged", "task_id": task_id, "credits": data.get("credits_consumed")})
    return task_id


def job_animate(rig_task_id: str, preset: str, filename: str):
    print(f"\n== animate {filename} ({preset}) ==")
    task_id = create_task(
        "/animations/retarget",
        {
            "input": rig_task_id,
            "animation": preset,
            "out_format": "glb",
            "bake_animation": True,
            "animate_in_place": True,
        },
    )
    data = poll_task(task_id, filename)
    url = model_url_from_output(data["output"])
    download(url, OUT / filename)
    save_manifest({"id": filename, "task_id": task_id, "credits": data.get("credits_consumed")})


def job_text_model(prompt: str, filename: str):
    print(f"\n== text-to-model {filename} ==")
    task_id = create_task(
        "/generation/text-to-model",
        {
            "prompt": prompt,
            **{k: v for k, v in IMAGE_TO_MODEL_DEFAULTS.items() if k != "orientation"},
        },
    )
    data = poll_task(task_id, filename)
    url = model_url_from_output(data["output"])
    download(url, PROPS_OUT / filename if filename.startswith("prop_") or filename.startswith("fx_") else OUT / filename)
    save_manifest({"id": filename, "task_id": task_id, "credits": data.get("credits_consumed")})


def print_usage():
    print("""用法:
  python3 scripts/tripo_pipeline.py balance
  python3 scripts/tripo_pipeline.py girl [rig] [anim] [props]
  python3 scripts/tripo_pipeline.py props [--folder PATH] [--force]

props 子命令：批量 image-to-model，默认读 assets/generated/props/tripo/*.png
  → 输出 assets/models/props/{name}.glb

无 Tripo MCP，请用本脚本 + .env.local 中的 TRIPO_API_KEY。""")


def main():
    args = sys.argv[1:]
    if not args or args[0] in ("-h", "--help"):
        print_usage()
        return

    bal = balance()
    print("余额:", bal["data"]["balance"], "credits")

    if args == ["balance"]:
        return

    OUT.mkdir(parents=True, exist_ok=True)

    if args[0] == "props":
        folder = PROPS_REFS
        skip_existing = True
        i = 1
        while i < len(args):
            if args[i] == "--folder" and i + 1 < len(args):
                folder = Path(args[i + 1])
                i += 2
            elif args[i] == "--force":
                skip_existing = False
                i += 1
            else:
                sys.exit(f"未知参数: {args[i]}")
        job_props_from_folder(folder, skip_existing=skip_existing)
        bal2 = balance()
        print("\n完成。剩余:", bal2["data"]["balance"], "credits")
        return

    only = args
    girl_task = None
    rig_task = None

    if not only or "girl" in only:
        girl_task = job_girl_image_to_model()
    if not only or "rig" in only:
        if not girl_task and MANIFEST.exists():
            for j in json.loads(MANIFEST.read_text()).get("jobs", []):
                if j.get("id") == "girl_base.glb":
                    girl_task = j["task_id"]
        if not girl_task:
            sys.exit("需要先有 girl_base task_id")
        rig_task = job_rig(girl_task)

    if not only or "anim" in only:
        if not rig_task and MANIFEST.exists():
            for j in json.loads(MANIFEST.read_text()).get("jobs", []):
                if j.get("id") == "girl_rigged":
                    rig_task = j["task_id"]
        if not rig_task:
            sys.exit("需要先有 rig task_id")
        job_animate(rig_task, "preset:biped:walk", "girl_walk.glb")
        job_animate(rig_task, "preset:biped:idle", "girl_idle.glb")
        job_animate(rig_task, "preset:biped:sing_01", "girl_sing.glb")

    if not only or "props" in only:
        job_props_from_folder()

    bal2 = balance()
    print("\n完成。剩余:", bal2["data"]["balance"], "credits")


if __name__ == "__main__":
    main()
