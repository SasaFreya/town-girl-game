#!/usr/bin/env bash
# AI 舞蹈视频 → 精灵图横条（供 letter-dance 使用）
# 用法: ./scripts/video-to-spritesheet.sh input.mp4 output_dir [fps] [frame_w]
#
# 示例（GoEnhance / 可灵 导出 5s 芭蕾视频后）:
#   ./scripts/video-to-spritesheet.sh ~/Downloads/ballet.mp4 assets/dance/custom/jazz 10 400
#
# 然后在 assets/dance/official/manifest.json 的 styles 里指向新 PNG。

set -euo pipefail

IN="${1:?用法: video-to-spritesheet.sh input.mp4 output_dir [fps] [width]}"
OUT="${2:?missing output_dir}"
FPS="${3:-10}"
WIDTH="${4:-400}"

mkdir -p "$OUT/frames"
ffmpeg -y -i "$IN" -vf "fps=${FPS},scale=${WIDTH}:-1:flags=lanczos" "$OUT/frames/frame_%03d.png"

COUNT=$(ls "$OUT/frames"/frame_*.png 2>/dev/null | wc -l | tr -d ' ')
if [ "$COUNT" -eq 0 ]; then
  echo "未提取到帧，检查 ffmpeg 与输入视频"
  exit 1
fi

# ImageMagick montage（若无则提示手动拼）
if command -v montage >/dev/null 2>&1; then
  montage "$OUT/frames"/frame_*.png -tile "${COUNT}x1" -geometry +0+0 -background none "$OUT/spritesheet.png"
  echo "已生成 $OUT/spritesheet.png （${COUNT} 帧）"
else
  echo "提取了 ${COUNT} 帧到 $OUT/frames/"
  echo "请用 Photopea 横向拼接为 spritesheet.png，或安装 ImageMagick 后重跑"
fi

FIRST=$(ls "$OUT/frames"/frame_*.png | head -1)
if command -v sips >/dev/null 2>&1; then
  H=$(sips -g pixelHeight "$FIRST" 2>/dev/null | awk '/pixelHeight/{print $2}')
  W=$(sips -g pixelWidth "$FIRST" 2>/dev/null | awk '/pixelWidth/{print $2}')
  cat > "$OUT/manifest-snippet.json" <<EOF
{
  "frameWidth": ${W},
  "frameHeight": ${H},
  "frameCount": ${COUNT},
  "baseFps": ${FPS},
  "spritesheet": "spritesheet.png"
}
EOF
  echo "元数据写入 $OUT/manifest-snippet.json"
fi
