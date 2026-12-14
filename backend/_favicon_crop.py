from PIL import Image
from pathlib import Path

src = Path(r"C:\Users\om\Downloads\red1.jpeg")
dst = Path(r"D:\Radiology software\radiology-platform\frontend\public\radview-favicon.png")

img = Image.open(src).convert("RGBA")
w, h = img.size
crop_h = int(h * 0.62)
crop = img.crop((0, 0, w, crop_h))
cw, ch = crop.size
side = max(cw, ch)
bg = img.getpixel((5, 5))
if len(bg) == 3:
    bg = (bg[0], bg[1], bg[2], 255)
square = Image.new("RGBA", (side, side), bg)
square.paste(crop, ((side - cw) // 2, (side - ch) // 2))
square = square.resize((256, 256), Image.LANCZOS)
square.save(dst, "PNG")
print("favicon:", dst, dst.stat().st_size, "bytes")

