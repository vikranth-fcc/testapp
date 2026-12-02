"""Copies the chest label ("Human Resources / AI Agent") of the resting face onto the HR frames that lack it.

Why: the HR animation swaps frames in place. Every supplied frame shows the label on the chest except
eyes-opened.png and thinking.png, so the label would blink off while the assistant listens or thinks.

The supplied pictures are kept unchanged in hr-agent/assets/hr-assistant/original/. This script writes
the working copies that scripts/build-assistant-images.ps1 reads, from those originals and
neutral-smile.png. It needs Pillow and numpy, and can be run again at any time.

    python scripts/patch-hr-chest-label.py
"""
import pathlib
import shutil
import sys

import numpy as np
from PIL import Image, ImageFilter

FOLDER = pathlib.Path(__file__).resolve().parents[1] / "hr-agent/assets/hr-assistant"
ORIGINALS = FOLDER / "original"
FRAMES = ["eyes-opened", "thinking"]
# Where the label sits on the 1254 pixel pictures (left, top, right, bottom), with room around it.
LABEL_BOX = (470, 740, 810, 1070)
LABEL_THRESHOLD = 60      # how different a pixel must be from a label-free chest to count as label
GROW_PIXELS = 15          # grows the label mask so that all of the text is covered
FEATHER_PIXELS = 6        # softens the edge of the pasted area


def main():
    ORIGINALS.mkdir(exist_ok=True)
    neutral = Image.open(FOLDER / "neutral-smile.png").convert("RGBA")
    for name in FRAMES:
        original = ORIGINALS / (name + ".png")
        if not original.exists():
            # First run: the picture in the folder is the supplied one.
            shutil.copyfile(FOLDER / (name + ".png"), original)
        frame = Image.open(original).convert("RGBA")
        if frame.size != neutral.size:
            sys.exit("%s is not the same size as neutral-smile.png" % name)

        left, top, right, bottom = LABEL_BOX
        a = np.asarray(neutral).astype(int)[top:bottom, left:right, :3]
        b = np.asarray(frame).astype(int)[top:bottom, left:right, :3]
        label = (np.abs(a - b).max(axis=2) > LABEL_THRESHOLD).astype(np.uint8) * 255
        mask = Image.fromarray(label, "L").filter(ImageFilter.MaxFilter(GROW_PIXELS * 2 + 1))
        mask = mask.filter(ImageFilter.GaussianBlur(FEATHER_PIXELS))

        patched = frame.copy()
        patched.paste(neutral.crop(LABEL_BOX), (left, top), mask)
        patched.save(FOLDER / (name + ".png"), optimize=True)
        print("%s.png: label copied from neutral-smile.png (%d pixels matched)" % (name, int((label > 0).sum())))


if __name__ == "__main__":
    main()
