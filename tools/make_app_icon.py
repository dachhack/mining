"""Make the Android launcher icons from art-source/app-icon.jpg.

Run from the repository root:  python3 tools/make_app_icon.py
Needs Pillow (pip install pillow). It overwrites the PNGs under
android/app/src/main/res/mipmap-*/ and the adaptive icon's background colour.

The source picture is a rounded-square icon on a pale page. This script cuts
the square out and makes three kinds of icon:
  - ic_launcher.png: the rounded square on a transparent background
    (older Android, before adaptive icons).
  - ic_launcher_round.png: the same art cut to a circle.
  - ic_launcher_foreground.png: the adaptive icon (Android 8 and later). The
    launcher masks a 108dp layer down to its own shape (circle, squircle...)
    and shows only about the middle 72dp, so the art is drawn smaller in the
    middle of a dark-blue layer whose edges match the art's own edges.
"""

from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter

SOURCE = Path("art-source/app-icon.jpg")
RES = Path("android/app/src/main/res")

# Where the rounded square sits in the 2048 x 2048 source, and its corner
# radius, measured from the picture.
# It is 1432 x 1464, near enough square: it is squeezed to 1432 x 1432.
BOX = (308, 292, 1740, 1756)  # left, top, right, bottom
RADIUS = 310
INSET = 6  # trim a few pixels so no pale page shows at the edges

# The dark blue at the art's edges: fills the adaptive icon's spare area.
BACKGROUND = (36, 56, 66)

# Legacy icons are 48dp; adaptive layers are 108dp.
DENSITIES = {"mdpi": 1.0, "hdpi": 1.5, "xhdpi": 2.0, "xxhdpi": 3.0, "xxxhdpi": 4.0}

# How big the art is drawn inside the 108dp adaptive layer, in dp. The
# launcher shows at most the middle 72dp, so 72 keeps the crystals and
# wheels in view; a round mask trims only the corners.
ADAPTIVE_ART_DP = 72


def cut_art() -> Image.Image:
    src = Image.open(SOURCE).convert("RGB")
    left, top, right, bottom = BOX
    art = src.crop((left + INSET, top + INSET, right - INSET, bottom - INSET))
    side = art.width
    return art.resize((side, side), Image.LANCZOS)


def rounded_mask(size: int, radius: int) -> Image.Image:
    # Drawn at 4x and shrunk, for a smooth (anti-aliased) edge.
    big = Image.new("L", (size * 4, size * 4), 0)
    ImageDraw.Draw(big).rounded_rectangle(
        (0, 0, size * 4 - 1, size * 4 - 1), radius=radius * 4, fill=255
    )
    return big.resize((size, size), Image.LANCZOS)


def circle_mask(size: int) -> Image.Image:
    big = Image.new("L", (size * 4, size * 4), 0)
    ImageDraw.Draw(big).ellipse((0, 0, size * 4 - 1, size * 4 - 1), fill=255)
    return big.resize((size, size), Image.LANCZOS)


def full_bleed(art: Image.Image) -> Image.Image:
    """The art as a plain square: its rounded corners filled with the edge blue."""
    size = art.width
    filled = Image.new("RGB", art.size, BACKGROUND)
    # Soften the rounded edge so the corner fill blends into the painting.
    mask = rounded_mask(size, RADIUS - INSET).filter(ImageFilter.GaussianBlur(size / 60))
    filled.paste(art, (0, 0), mask)
    return filled


def main() -> None:
    art = cut_art()
    size = art.width
    square = full_bleed(art)

    legacy = art.convert("RGBA")
    legacy.putalpha(rounded_mask(size, RADIUS - INSET))

    # Circle: a slightly tighter crop so the cart fills the round icon.
    pad = round(size * 0.04)
    round_art = square.crop((pad, pad, size - pad, size - pad)).convert("RGBA")
    round_art.putalpha(circle_mask(round_art.width))

    # Adaptive foreground: art drawn ADAPTIVE_ART_DP wide in a 108dp blue
    # layer, its edge feathered so no seam shows.
    canvas_px = 1080
    art_px = round(canvas_px * ADAPTIVE_ART_DP / 108)
    adaptive = Image.new("RGB", (canvas_px, canvas_px), BACKGROUND)
    feather = Image.new("L", (art_px, art_px), 0)
    margin = round(art_px * 0.06)
    ImageDraw.Draw(feather).rectangle(
        (margin, margin, art_px - margin, art_px - margin), fill=255
    )
    feather = feather.filter(ImageFilter.GaussianBlur(margin / 2))
    offset = (canvas_px - art_px) // 2
    adaptive.paste(square.resize((art_px, art_px), Image.LANCZOS), (offset, offset), feather)

    for name, scale in DENSITIES.items():
        folder = RES / f"mipmap-{name}"
        px48 = round(48 * scale)
        px108 = round(108 * scale)
        legacy.resize((px48, px48), Image.LANCZOS).save(folder / "ic_launcher.png", optimize=True)
        round_art.resize((px48, px48), Image.LANCZOS).save(
            folder / "ic_launcher_round.png", optimize=True
        )
        adaptive.resize((px108, px108), Image.LANCZOS).save(
            folder / "ic_launcher_foreground.png", optimize=True
        )

    r, g, b = BACKGROUND
    (RES / "values" / "ic_launcher_background.xml").write_text(
        '<?xml version="1.0" encoding="utf-8"?>\n<resources>\n'
        f'    <color name="ic_launcher_background">#{r:02X}{g:02X}{b:02X}</color>\n'
        "</resources>\n"
    )
    print("Wrote launcher icons for", ", ".join(DENSITIES))


if __name__ == "__main__":
    main()
