"""Generate offline Ming narration for upper-primary workbooks, one model load per run."""
from pathlib import Path
import hashlib
import json
import os
import runpy
import shutil
import sys
from tempfile import TemporaryDirectory

project = Path(__file__).resolve().parents[1]
common = runpy.run_path(str(project / "scripts/synthesize-voice.py"))
ming = project.parent / "tts-audio/Ming-3.0-tts"
os.environ["HF_HUB_OFFLINE"] = os.environ["TRANSFORMERS_OFFLINE"] = "1"
sys.dont_write_bytecode = True
sys.path.insert(0, str(ming))
import torch
from ming_tts import MingTTS


def generate(books):
    encoder = shutil.which("ffmpeg")
    if not encoder:
        raise RuntimeError("FFmpeg is required")
    model = None
    scratch = project / ".tmp"
    scratch.mkdir(exist_ok=True)
    with TemporaryDirectory(dir=scratch, prefix="upper-voice-") as folder:
        wave = Path(folder) / "voice.wav"
        pending = Path(folder) / "voice.mp3"
        prompts = json.loads((project / "content/daxiang/inquiry-prompts.json").read_text(encoding="utf8"))
        for book in books:
            data = json.loads(book.read_text(encoding="utf8"))
            for unit in data["units"]:
                for lesson in unit["lessons"]:
                    lines = [*prompts.values(), lesson["question"], lesson["task"]["prompt"],
                             lesson["challenge"], lesson["word"] + "。" + lesson["meaning"]]
                    for line in lines:
                        name = hashlib.sha256(line.encode()).hexdigest()[:24] + ".mp3"
                        target = project / "assets/daxiang/inquiry/audio" / name
                        if target.is_file():
                            continue
                        if model is None:
                            model = MingTTS(str(ming / common["MODEL"]), device="cuda:0", text_normalization=True)
                        torch.manual_seed(41)
                        model.synthesize(task="IP", text=line, language_id="Chinese",
                                         controls={"ip": common["VOICE"]}, use_zero_spk_emb=True,
                                         max_length=48, output_path=str(wave))
                        common["encode"](encoder, wave, pending)
                        target.parent.mkdir(parents=True, exist_ok=True)
                        pending.replace(target)
                print(f"{book.parent.name} {unit['title']} ready", flush=True)


if __name__ == "__main__":
    books = [Path(arg) for arg in sys.argv[1:]] or sorted((project / "content/daxiang").glob("grade-*-*-term/coursebook.json"))
    generate(books)
