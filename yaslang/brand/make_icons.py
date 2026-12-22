# Draws the YasLang icon and writes every size the Mac, Android and web builds use. Run from the repository root.
import glob
from PIL import Image, ImageDraw, ImageFont

BG, VIOLET, TEAL, INK = (18, 24, 40, 255), (167, 139, 250, 255), (45, 212, 191, 255), (13, 18, 32, 255)
FONT = "/System/Library/Fonts/Supplemental/Arial Bold.ttf"

def mark(size=1024):
    """Two speech bubbles (German violet, English teal) with a Y, on transparent."""
    im = Image.new("RGBA", (1024, 1024)); d = ImageDraw.Draw(im)
    d.rounded_rectangle((150, 170, 660, 560), 110, fill=VIOLET)
    d.polygon([(230, 520), (200, 690), (380, 550)], fill=VIOLET)
    d.rounded_rectangle((330, 370, 874, 790), 120, fill=TEAL, outline=BG, width=26)
    d.polygon([(760, 750), (822, 900), (650, 776)], fill=TEAL)
    d.text((602, 578), "Y", font=ImageFont.truetype(FONT, 330), fill=INK, anchor="mm")
    return im.resize((size, size), Image.LANCZOS)

def tile(size, shape="square", inset=0.0):
    im = Image.new("RGBA", (1024, 1024)); d = ImageDraw.Draw(im)
    a = int(1024 * inset); box = (a, a, 1023 - a, 1023 - a)
    if shape == "round": d.ellipse(box, fill=BG)
    else: d.rounded_rectangle(box, int((1024 - 2 * a) * 0.22), fill=BG)
    m = mark(1024 - 2 * a); im.alpha_composite(m, (a, a))
    return im.resize((size, size), Image.LANCZOS)

res = "android/app/src/main/res"
for path in glob.glob(f"{res}/mipmap-*/ic_launcher*.png"):
    size = Image.open(path).width
    if path.endswith("foreground.png"):
        im = Image.new("RGBA", (size, size)); inner = int(size * 0.66)
        im.alpha_composite(mark(inner), ((size - inner) // 2,) * 2)
    else:
        im = tile(size, "round" if path.endswith("round.png") else "square")
    im.save(path)
for path in glob.glob(f"{res}/drawable*/splash.png"):
    w, h = Image.open(path).size
    im = Image.new("RGBA", (w, h), BG); s = min(w, h) // 3
    im.alpha_composite(mark(s), ((w - s) // 2, (h - s) // 2)); im.save(path)
tile(1024, inset=0.09).save("desktop/build/icon.png")
tile(512).save("web/public/icon-512.png")
tile(180).save("web/public/apple-touch-icon.png")
