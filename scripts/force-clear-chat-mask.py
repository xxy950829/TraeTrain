"""
给 9 套内置皮肤全部显式配置 chat-panel 和 main-area 为 0.05/0。
覆盖原有的 chat-panel/main-area（或新增缺失的）。
"""
import json
from pathlib import Path

ROOT = Path(r"C:\Users\Hibiscus\Desktop\也要生活呀\space\TraeTrain\builtin-skins")
ALL_SKINS = [d.name for d in ROOT.iterdir() if d.is_dir()]

for sid in ALL_SKINS:
    path = ROOT / sid / "skin.json"
    if not path.exists():
        continue
    data = json.loads(path.read_text(encoding="utf-8"))
    bg = data.setdefault("effects", {}).setdefault("background", {})
    skin_type = data.get("type", "light")
    # 对话区用极淡遮罩保持文字可读
    bg["chat-panel"] = {
        "enabled": True,
        "colors": ["rgba(255,255,255,0.04)"] if skin_type == "light" else ["rgba(0,0,0,0.04)"],
        "opacity": 0.05,
        "blur": 0,
    }
    bg["main-area"] = {
        "enabled": True,
        "colors": ["rgba(255,255,255,0.04)"] if skin_type == "light" else ["rgba(0,0,0,0.04)"],
        "opacity": 0.05,
        "blur": 0,
    }
    path.write_text(json.dumps(data, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"patched {sid} (type={skin_type})")
