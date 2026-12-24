#!/usr/bin/env python3
"""Reads Arabic notes aloud with Chatterbox (open source, MIT), on this computer. live.py starts it; it has its own Python:

    uv venv --python 3.11 ~/.cache/retro-pc/tts/venv
    uv pip install --python ~/.cache/retro-pc/tts/venv chatterbox-tts

In: JSON on stdin, [{"text": "...", "file": "/path/to.wav"}, ...]. The first run downloads the model (about 3.2 GB).
"""
import json, sys

import torch
import soundfile
from chatterbox.mtl_tts import ChatterboxMultilingualTTS


def main():
    device = 'mps' if torch.backends.mps.is_available() else 'cpu'
    load = torch.load
    torch.load = lambda *args, **options: load(*args, **{'map_location': device, **options})      # the files were saved on another kind of chip
    reader = ChatterboxMultilingualTTS.from_pretrained(device=device)
    for job in json.load(sys.stdin):
        sound = reader.generate(job['text'], language_id='ar', exaggeration=0.45, cfg_weight=0.5)
        soundfile.write(job['file'], sound.squeeze(0).cpu().numpy(), reader.sr)
        print(job['file'], flush=True)


if __name__ == '__main__':
    main()
