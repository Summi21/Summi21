import sys, glob
from PIL import Image
files = sys.argv[2:]; out = sys.argv[1]
th = [Image.open(f).resize((270, 480)) for f in files]
cols = 7; rows = (len(th) + cols - 1) // cols
S = Image.new('RGB', (270 * cols, 480 * rows))
for i, t in enumerate(th): S.paste(t, ((i % cols) * 270, (i // cols) * 480))
S.save(out, quality=85)
