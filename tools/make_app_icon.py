"""Make the app's icons and splash screens from art-source/app-icon.jpg.

Run from the repository root:  python3 tools/make_app_icon.py
Needs Pillow (pip install pillow). It overwrites the PNGs under
android/app/src/main/res/mipmap-*/ and drawable*/, the adaptive icon's
background colour, and the browser icons in public/.

The source picture is a square: one bold subject on a plain, flat background
that fills it edge to edge (no rounded corners: this script rounds them).
art-source/app-icon-options.jpg is the sheet of 16 ideas it was picked from.

It makes:
  - ic_launcher.png: the art with rounded corners (older Android, before
    adaptive icons).
  - ic_launcher_round.png: the art cut to a circle.
  - ic_launcher_foreground.png: the adaptive icon (Android 8 and later). The
    launcher masks a 108dp layer down to its own shape (circle, squircle...)
    and shows at most the middle 72dp, so the art is drawn smaller in the
    middle of a layer of its own background colour.
  - splash_icon.webp (drawable-nodpi/): the rounded icon, for the splash on
    Android 11 and older. drawable/splash.xml (written by hand) draws it,
    SPLASH_ICON_DP across, in the middle of the game's own dark background
    (values/splash_background.xml), so one small picture serves every screen
    size and both orientations. Android 12 and later draw their own splash
    from the launcher icon and that same colour (styles.xml).
  - public/favicon.png and public/apple-touch-icon.png: the browser tab and
    a phone's home-screen bookmark.
"""

from pathlib import Path

from PIL import Image, ImageDraw

SOURCE = Path("art-source/app-icon.jpg")
RES = Path("android/app/src/main/res")

# Corner radius of the rounded icons, as a share of their width.
CORNER = 0.22

# How big the art is drawn in the round icon, as a share of the circle, so
# the subject's widest parts stay inside it.
ROUND_ART_SHARE = 0.88

# How big the art is drawn inside the 108dp adaptive layer, in dp. The
# launcher shows at most the middle 72dp; 66 keeps the subject clear of a
# round mask.
ADAPTIVE_ART_DP = 66

# The splash icon's width in dp (drawable/splash.xml draws it this size; keep
# them the same): about 40% of a phone's shorter side. Saved at xxxhdpi
# (4 pixels a dp), so it is sharp on every screen.
SPLASH_ICON_DP = 144
SPLASH_ICON_PX = SPLASH_ICON_DP * 4

# Legacy icons are 48dp; adaptive layers are 108dp.
DENSITIES = {"mdpi": 1.0, "hdpi": 1.5, "xhdpi": 2.0, "xxhdpi": 3.0, "xxxhdpi": 4.0}


def smooth_mask(size: int, shape: str) -> Image.Image:
    # Drawn at 4x and shrunk, for a smooth (anti-aliased) edge.
    big = Image.new("L", (size * 4, size * 4), 0)
    box = (0, 0, size * 4 - 1, size * 4 - 1)
    if shape == "circle":
        ImageDraw.Draw(big).ellipse(box, fill=255)
    else:
        ImageDraw.Draw(big).rounded_rectangle(box, radius=round(size * 4 * CORNER), fill=255)
    return big.resize((size, size), Image.LANCZOS)


def art_on_background(art: Image.Image, background: tuple, canvas: int, art_size: int) -> Image.Image:
    """The art, art_size wide, in the middle of a square of its own background."""
    out = Image.new("RGB", (canvas, canvas), background)
    offset = (canvas - art_size) // 2
    out.paste(art.resize((art_size, art_size), Image.LANCZOS), (offset, offset))
    return out


def main() -> None:
    art = Image.open(SOURCE).convert("RGB")
    size = art.width
    # The background colour, read from a corner of the picture.
    background = art.getpixel((4, 4))

    rounded = art.convert("RGBA")
    rounded.putalpha(smooth_mask(size, "rounded"))

    round_art = art_on_background(art, background, size, round(size * ROUND_ART_SHARE)).convert("RGBA")
    round_art.putalpha(smooth_mask(size, "circle"))

    adaptive = art_on_background(art, background, 1080, round(1080 * ADAPTIVE_ART_DP / 108))

    for name, scale in DENSITIES.items():
        folder = RES / f"mipmap-{name}"
        px48 = round(48 * scale)
        px108 = round(108 * scale)
        rounded.resize((px48, px48), Image.LANCZOS).save(folder / "ic_launcher.png", optimize=True)
        round_art.resize((px48, px48), Image.LANCZOS).save(
            folder / "ic_launcher_round.png", optimize=True
        )
        adaptive.resize((px108, px108), Image.LANCZOS).save(
            folder / "ic_launcher_foreground.png", optimize=True
        )

    splash_icon = rounded.resize((SPLASH_ICON_PX, SPLASH_ICON_PX), Image.LANCZOS)
    (RES / "drawable-nodpi").mkdir(exist_ok=True)
    splash_icon.save(RES / "drawable-nodpi" / "splash_icon.webp", quality=88, method=6)

    # Browser icons: a tab icon with rounded corners, and a square one for
    # iOS, which rounds the corners itself and shows transparency as black.
    rounded.resize((64, 64), Image.LANCZOS).save("public/favicon.png", optimize=True)
    art.resize((180, 180), Image.LANCZOS).save("public/apple-touch-icon.png", optimize=True)

    r, g, b = background
    (RES / "values" / "ic_launcher_background.xml").write_text(
        '<?xml version="1.0" encoding="utf-8"?>\n<resources>\n'
        f'    <color name="ic_launcher_background">#{r:02X}{g:02X}{b:02X}</color>\n'
        "</resources>\n"
    )
    print("Wrote launcher icons, splash screens and browser icons")


if __name__ == "__main__":
    main()
