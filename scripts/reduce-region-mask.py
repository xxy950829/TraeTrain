"""
脚本：把 6 套照片皮肤的所有 region 遮罩 opacity 压低到 0.05、blur 压低到 0，
让背景图片清晰透出。colors 中的 rgba 透明度也压到 0.04 保持极淡。
"""
import json
import re
from pathlib import Path

ROOT = Path(r"C:\Users\Hibiscus\Desktop\也要生活呀\space\TraeTrain\builtin-skins")
SKINS = [
    "rooftop-outdoor",
    "summer-hair",
    "light-shadow",
    "portrait-640",
    "bedroom-scene",
    "hashimoto-arina",
]
REGIONS = ["main-panel", "menubar", "sidebar", "panel", "titlebar", "task-panel"]

for sid in SKINS:
    path = ROOT / sid / "skin.json"
    data = json.loads(path.read_text(encoding="utf-8"))
    bg = data["effects"]["background"]
    for r in REGIONS:
        cfg = bg.get(r)
        if not cfg or not cfg.get("enabled"):
            continue
        # 压低 colors 中的 rgba 透明度
        if cfg.get("colors"):
            new_colors = []
            for c in cfg["colors"]:
                if isinstance(c, str) and c.startswith("rgba"):
                    m = re.match(r"rgba\(([^)]+)\)", c)
                    if m:
                        parts = [p.strip() for p in m.group(1).split(",")]
                        if len(parts) == 4:
                            parts[3] = "0.04"
                            new_colors.append("rgba(" + ", ".join(parts) + ")")
                            continue
                new_colors.append(c)
            cfg["colors"] = new_colors
        # 压低 opacity/blur
        cfg["opacity"] = 0.05
        cfg["blur"] = 0
    path.write_text(json.dumps(data, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"patched {sid}")
