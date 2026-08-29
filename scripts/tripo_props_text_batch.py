#!/usr/bin/env python3
"""批量 text-to-model · Melody Miles 路边道具（读 PROMPTS.md 中 8 个 prop）"""

import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "scripts"))

from tripo_pipeline import balance, job_text_model, PROPS_OUT  # noqa: E402

PROPS = [
    (
        "prop_bush.glb",
        "low bush cluster with mint green soft rounded leaves, small coral pink pastel flowers, kawaii garden shrub roadside, soft low-poly toy style, white background, single object, no shadow, game asset",
    ),
    (
        "prop_bench.glb",
        "cute pastel park bench, coral pink seat, mint legs, kawaii roadside seating, soft rounded low-poly toy style, white background, single object, no shadow, game asset",
    ),
    (
        "prop_dome.glb",
        "cute pastel glass dome pavilion, soft sky blue transparent dome, white base, kawaii garden gazebo, healing dopamine aesthetic, white background, single object, no shadow, game asset",
    ),
    (
        "prop_lamp.glb",
        "cute pastel street lamp, warm glowing yellow bulb, mint green pole, kawaii park lamp post, soft low-poly toy style, white background, single object, no shadow, game asset",
    ),
    (
        "prop_donut_house.glb",
        "cute pastel donut-shaped tiny house, cotton candy pink glaze, sprinkles roof, kawaii roadside cottage, toy-like dopamine aesthetic, white background, single object, no shadow, game asset",
    ),
    (
        "prop_tower.glb",
        "stacked colorful macaron tower, mint coral sky blue tiers, bubbly windows, dreamy pastel roadside monument, cute low-poly toy style, white background, single object, no shadow, game asset",
    ),
    (
        "prop_donut_sculpt.glb",
        "cute giant pastel donut sculpture on pedestal, orange glaze sprinkles, kawaii roadside art statue, dopamine candy aesthetic, white background, single object, no shadow, game asset",
    ),
    (
        "prop_fence.glb",
        "cute pastel picket fence segment, mint green and pink posts, kawaii garden border, soft low-poly toy style, dopamine healing aesthetic, white background, single object, no shadow, game asset",
    ),
]


def main():
    PROPS_OUT.mkdir(parents=True, exist_ok=True)
    bal = balance()
    print("起始余额:", bal["data"]["balance"], "credits")

    for filename, prompt in PROPS:
        dest = PROPS_OUT / filename
        if dest.exists() and dest.stat().st_size > 1024:
            print(f"skip {filename} (exists)")
            continue
        job_text_model(prompt, filename)

    bal2 = balance()
    print("完成。剩余:", bal2["data"]["balance"], "credits")


if __name__ == "__main__":
    main()
