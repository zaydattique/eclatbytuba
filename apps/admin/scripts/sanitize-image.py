"""Bounded upload decoder. stdin original bytes, stdout sanitised WebP only."""
import io
import sys
import warnings
import resource
import os
from PIL import Image, ImageOps
MAX_BYTES = 10 * 1024 * 1024
MAX_PIXELS = 8_000_000
Image.MAX_IMAGE_PIXELS = MAX_PIXELS
warnings.simplefilter("error", Image.DecompressionBombWarning)

def sanitize(raw, expected):
    if not raw or len(raw) > MAX_BYTES:
        raise ValueError("Invalid image length")
    with Image.open(io.BytesIO(raw), formats=["JPEG", "PNG", "WEBP"]) as im:
        if im.format != expected or getattr(im, "n_frames", 1) != 1:
            raise ValueError("Invalid format or animated image")
        if im.width * im.height > MAX_PIXELS or max(im.size) > 4000:
            raise ValueError("Image dimensions exceed limits")
        im.verify()
    with Image.open(io.BytesIO(raw), formats=["JPEG", "PNG", "WEBP"]) as im:
        im.load()
        im = ImageOps.exif_transpose(im)
        mode = "RGBA" if "A" in im.getbands() or "transparency" in im.info else "RGB"
        clean = Image.new(mode, im.size)
        clean.paste(im.convert(mode))
        out = io.BytesIO()
        clean.save(out, format="WEBP", quality=88, method=3)
        result = out.getvalue()
        if len(result) > MAX_BYTES:
            raise ValueError("Sanitised image exceeds byte limit")
        return result

if __name__ == "__main__":
    try:
        # Limit additional virtual allocation; Python/library mappings vary by host.
        with open('/proc/self/statm', encoding='ascii') as stats:
            baseline = int(stats.read().split()[0]) * os.sysconf('SC_PAGE_SIZE')
        cap = max(240 * 1024 * 1024, baseline + 192 * 1024 * 1024)
        resource.setrlimit(resource.RLIMIT_AS, (cap, cap))
        resource.setrlimit(resource.RLIMIT_CPU, (12, 12))
        sys.stdout.buffer.write(sanitize(sys.stdin.buffer.read(MAX_BYTES + 1), sys.argv[1]))
    except Exception:
        sys.exit(2)
