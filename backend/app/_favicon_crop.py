from PIL import Image
from pathlib import Path

src = Path(r"C:\Users\om\Downloads\radview.jpeg")
dst = Path(r"D:\Radiology software\radiology-platform\frontend\public\radview-favicon.png")

img = Image.open(src).convert("RGBA")
w, h = img.size
print("Original size:", w, "x", h)

# Crop the top 62% of the image (the eye) centred horizontally
crop_h = int(h * 0.62)
top = 0
bottom = crop_h
crop = img.crop((0, top, w, bottom))

# Make it square by padding to the larger dimension, then resize to 256x256
cw, ch = crop.size
side = max(cw, ch)
square = Image.new("RGBA", (side, side), (0, 0, 0, 255))
square.paste(crop, ((side - cw) // 2, (side - ch) // 2))

square = square.resize((256, 256), Image.LANCZOS)
square.save(dst, "PNG")
print("Saved:", dst)
print("Size:", dst.stat().st_size, "bytes")

