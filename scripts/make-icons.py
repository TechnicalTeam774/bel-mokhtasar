"""Draws the app icon and splash image into android-res/.

Run once after changing the design: python3 scripts/make-icons.py (needs Pillow).
The PNGs are committed, so the build itself never needs Python.
"""
from pathlib import Path
from PIL import Image, ImageDraw

TEAL = (15, 76, 92, 255)
SAFFRON = (242, 165, 65, 255)
WHITE = (255, 255, 255, 255)
OUT = Path(__file__).resolve().parent.parent / "android-res"

DENSITIES = {"mdpi": 1, "hdpi": 1.5, "xhdpi": 2, "xxhdpi": 3, "xxxhdpi": 4}


def bubble(size, scale=1.0):
    """White speech bubble with one short saffron line, centred on a transparent square."""
    s = 4  # draw large, then shrink for smooth edges
    big = size * s
    img = Image.new("RGBA", (big, big), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    w, h = big * 0.56 * scale, big * 0.42 * scale
    cx, cy = big / 2, big / 2 - big * 0.03 * scale
    x0, y0, x1, y1 = cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2
    d.rounded_rectangle((x0, y0, x1, y1), radius=h * 0.34, fill=WHITE)
    # tail at the lower right, like a reply bubble read from right to left
    tx = x1 - w * 0.22
    d.polygon([(tx - w * 0.14, y1 - 2), (tx + w * 0.08, y1 - 2), (tx + w * 0.12, y1 + h * 0.30)], fill=WHITE)
    bar_w, bar_h = w * 0.46, h * 0.17
    d.rounded_rectangle((cx - bar_w / 2, cy - bar_h / 2, cx + bar_w / 2, cy + bar_h / 2), radius=bar_h / 2, fill=SAFFRON)
    return img.resize((size, size), Image.LANCZOS)


def legacy(size, round_icon=False):
    s = 4
    big = size * s
    img = Image.new("RGBA", (big, big), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    if round_icon:
        d.ellipse((0, 0, big - 1, big - 1), fill=TEAL)
    else:
        d.rounded_rectangle((0, 0, big - 1, big - 1), radius=big * 0.22, fill=TEAL)
    img = img.resize((size, size), Image.LANCZOS)
    img.alpha_composite(bubble(size, scale=1.25))
    return img


def main():
    for name, f in DENSITIES.items():
        folder = OUT / f"mipmap-{name}"
        folder.mkdir(parents=True, exist_ok=True)
        legacy(round(48 * f)).save(folder / "ic_launcher.png")
        legacy(round(48 * f), round_icon=True).save(folder / "ic_launcher_round.png")
        bubble(round(108 * f)).save(folder / "ic_launcher_fg.png")
    splash = OUT / "drawable-xxhdpi"
    splash.mkdir(parents=True, exist_ok=True)
    bubble(288, scale=1.5).save(splash / "bm_splash_icon.png")
    preview = Image.new("RGBA", (432, 432), TEAL)
    preview.alpha_composite(bubble(432))
    preview.save(OUT.parent / "docs" / "icon-preview.png")

    # Web version: home-screen and browser icons.
    web = OUT.parent / "web" / "icons"
    web.mkdir(parents=True, exist_ok=True)
    legacy(192).save(web / "icon-192.png")
    legacy(512).save(web / "icon-512.png")
    maskable = Image.new("RGBA", (512, 512), TEAL)
    maskable.alpha_composite(bubble(512, scale=0.9))
    maskable.save(web / "icon-maskable-512.png")
    touch = Image.new("RGBA", (180, 180), TEAL)
    touch.alpha_composite(bubble(180, scale=1.2))
    touch.convert("RGB").save(web / "apple-touch-icon.png")
    legacy(32).save(web / "favicon-32.png")
    print("icons written to", OUT, "and", web)


if __name__ == "__main__":
    main()
