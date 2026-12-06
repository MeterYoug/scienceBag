"""Build offline Lingfengxin prompts for the Renjiao experiments."""
from pathlib import Path
from tempfile import TemporaryDirectory
import hashlib
import json
import os
import runpy
import shutil
import sys

root = Path(__file__).resolve().parents[1]
common = runpy.run_path(str(root / "scripts/synthesize-voice.py"))
ming = root.parent / "tts-audio/Ming-3.0-tts"
os.environ["HF_HUB_OFFLINE"] = os.environ["TRANSFORMERS_OFFLINE"] = "1"
sys.path.insert(0, str(ming))
from ming_tts import MingTTS
import torch

def main():
    encoder = shutil.which("ffmpeg")
    if not encoder:
        raise RuntimeError("FFmpeg is required")
    model = None
    target = root / "assets/renjiao/audio"
    target.mkdir(parents=True, exist_ok=True)
    with TemporaryDirectory(dir=root / ".tmp") as tmp:
        wave = Path(tmp) / "prompt.wav"
        mp3 = Path(tmp) / "prompt.mp3"
        for path in sorted((root / "content/renjiao").glob("grade-*/coursebook.json")):
            for unit in json.loads(path.read_text(encoding="utf8"))["units"]:
                for item in unit["lessons"]:
                    line = item["question"]
                    out = target / (hashlib.sha256(line.encode()).hexdigest()[:24] + ".mp3")
                    if out.is_file():
                        continue
                    if model is None:
                        model = MingTTS(str(ming / common["MODEL"]), device="cuda:0", text_normalization=True)
                    torch.manual_seed(41)
                    model.synthesize(task="IP", text=line, language_id="Chinese", controls={"ip": common["VOICE"]},
                                     use_zero_spk_emb=True, max_length=48, output_path=str(wave))
                    common["encode"](encoder, wave, mp3)
                    mp3.replace(out)
            print(path.parent.name, flush=True)

if __name__ == "__main__":
    main()
