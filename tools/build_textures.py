"""Shrink planet maps (Solar System Scope, CC BY 4.0, from NASA data) into data/textures.js as data URIs."""
import base64, io, sys
from PIL import Image
src, out = sys.argv[1], sys.argv[2]
names = {"earth": "2k_earth_daymap", "moon": "2k_moon", "mars": "2k_mars"}
with open(out, "w") as f:
    f.write("// Equirectangular maps (lon -180..180, left to right) from Solar System Scope, CC BY 4.0, based on NASA data.\nconst TEX={\n")
    for k, n in names.items():
        im = Image.open(f"{src}/{n}.jpg").convert("RGB").resize((512, 256), Image.LANCZOS)
        b = io.BytesIO(); im.save(b, "JPEG", quality=82)
        f.write(f'{k}:"data:image/jpeg;base64,{base64.b64encode(b.getvalue()).decode()}",\n')
    f.write("};\n")
