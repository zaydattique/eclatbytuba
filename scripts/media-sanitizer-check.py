"""Synthetic image fixtures only; no remote files or production uploads."""
import io
import pathlib
import subprocess
import sys
import unittest
from PIL import Image, PngImagePlugin
SCRIPT = pathlib.Path(__file__).resolve().parents[1] / "apps/admin/scripts/sanitize-image.py"

def fixture(fmt="PNG", size=(600, 600), **kw):
    output = io.BytesIO()
    Image.new("RGB", size, "#eac5d2").save(output, format=fmt, **kw)
    return output.getvalue()

def run(data, fmt):
    return subprocess.run([sys.executable, str(SCRIPT), fmt], input=data, capture_output=True, timeout=20)

class MediaTest(unittest.TestCase):
    def test_png(self):
        metadata = PngImagePlugin.PngInfo()
        metadata.add_text("private", "synthetic fixture metadata")
        result = run(fixture(pnginfo=metadata), "PNG")
        self.assertEqual(result.returncode, 0)
        with Image.open(io.BytesIO(result.stdout)) as img:
            self.assertEqual(img.format, "WEBP")
            self.assertEqual(img.size, (600, 600))
            self.assertNotIn("private", img.info)
            img.load()
    def test_jpeg(self):
        result = run(fixture("JPEG"), "JPEG")
        self.assertEqual(result.returncode, 0)
        self.assertTrue(result.stdout.startswith(b"RIFF"))
    def test_webp(self):
        result = run(fixture("WEBP"), "WEBP")
        self.assertEqual(result.returncode, 0)
    def test_mismatched_type(self):
        self.assertEqual(run(fixture(), "JPEG").returncode, 2)
    def test_truncated(self):
        self.assertEqual(run(fixture()[:40], "PNG").returncode, 2)
    def test_invalid_signature(self):
        self.assertEqual(run(b"\x89PNG\r\n\x1a\n" + b"not an image", "PNG").returncode, 2)
    def test_oversized_pixels(self):
        self.assertEqual(run(fixture(size=(3000, 3000)), "PNG").returncode, 2)
    def test_animation(self):
        output = io.BytesIO()
        Image.new("RGB", (32, 32), "red").save(output, "WEBP", save_all=True, append_images=[Image.new("RGB", (32, 32), "blue")], duration=100)
        self.assertEqual(run(output.getvalue(), "WEBP").returncode, 2)

if __name__ == "__main__":
    unittest.main()
