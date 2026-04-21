import asyncio
from concurrent.futures import ThreadPoolExecutor

import mss
import pytesseract
from PIL import Image

executor = ThreadPoolExecutor(max_workers=2)


class ScreenCapture:
    def __init__(self):
        self.sct = mss.mss()

    def capture_screenshot(self) -> Image.Image:
        monitor = self.sct.monitors[1]
        screenshot = self.sct.grab(monitor)
        img = Image.frombytes("RGB", screenshot.size, screenshot.bgra, "raw", "BGRX")
        return img

    def extract_text(self, img: Image.Image) -> str:
        width, height = img.size
        img = img.resize((width * 2, height * 2), Image.LANCZOS)
        custom_config = r"--oem 3 --psm 11 -l eng"
        text = pytesseract.image_to_string(img, config=custom_config)
        lines = [line.strip() for line in text.split("\n") if line.strip()]
        return "\n".join(lines)

    async def get_screen_text_async(self) -> str:
        loop = asyncio.get_event_loop()
        img = await loop.run_in_executor(executor, self.capture_screenshot)
        text = await loop.run_in_executor(executor, self.extract_text, img)
        return text
