import argparse
import json
import math
import os
from pathlib import Path
import shutil
import subprocess
import sys
from tempfile import TemporaryDirectory


PROJECT = Path(__file__).resolve().parents[1]
VOICE = "灵风信_中性"
MODEL = "Ming-3.0-tts-0.5b"
MANUSCRIPT = PROJECT / "content/grade-1-first-term/fishing-voice.json"
AUDIO = PROJECT / "assets/grade-1-first-term/fishing/audio"


def encode(ffmpeg, wave, mp3):
    command = [ffmpeg, "-hide_banner", "-nostats", "-i", str(wave)]
    report = subprocess.run(
        command + ["-af", "loudnorm=I=-20:TP=-2:LRA=7:print_format=json", "-f", "null", "-"],
        capture_output=True, text=True, check=True,
    ).stderr
    measurement, _ = json.JSONDecoder().raw_decode(report[report.rfind("{"):])
    loudness = float(measurement["input_i"])
    peak = float(measurement["input_tp"])
    if not (math.isfinite(loudness) and math.isfinite(peak)):
        raise ValueError(f"No measurable speech in {wave.name}")
    # Align listening level using gain only, with headroom for MP3 encoding.
    gain = min(-20 - loudness, -2.5 - peak)
    subprocess.run(command + [
        "-loglevel", "error", "-af", f"volume={gain:.2f}dB", "-codec:a", "libmp3lame",
        "-q:a", "3", "-metadata", f"comment=AI synthesis: {MODEL} / {VOICE}", str(mp3),
    ], check=True)


def main():
    parser = argparse.ArgumentParser(description="Generate lesson voice clips with local Ming TTS.")
    parser.add_argument("--ming-dir", type=Path, default=PROJECT.parent / "tts-audio" / "Ming-3.0-tts")
    parser.add_argument("--manuscript", type=Path)
    parser.add_argument("--audio-dir", type=Path)
    parser.add_argument("--activity", help="Select one activity or shared from a grouped voice manuscript.")
    args = parser.parse_args()
    if bool(args.manuscript) != bool(args.audio_dir):
        parser.error("Pass --manuscript and --audio-dir together.")
    if args.activity and not args.manuscript:
        parser.error("--activity requires a grouped --manuscript.")
    ming = args.ming_dir.resolve()
    model_dir = ming / MODEL
    ffmpeg = shutil.which("ffmpeg")
    if not ffmpeg:
        parser.error("FFmpeg must be on PATH.")
    if not (ming / "ming_tts.py").is_file() or not (model_dir / "model.safetensors").is_file():
        parser.error(f"Ming TTS code and local checkpoint not found in {ming}.")

    os.environ["HF_HUB_OFFLINE"] = "1"
    os.environ["TRANSFORMERS_OFFLINE"] = "1"
    sys.dont_write_bytecode = True
    sys.path.insert(0, str(ming))
    import torch
    from ming_tts import MingTTS

    clips = json.loads((args.manuscript or MANUSCRIPT).read_text(encoding="utf-8"))
    if args.activity:
        clips = clips.get(args.activity) if isinstance(clips, dict) else None
    if not isinstance(clips, dict) or not clips or not all(isinstance(line, str) and line.strip() for line in clips.values()):
        parser.error("Expected a non-empty map of cue names to spoken text. Check the manuscript and activity.")
    output = args.audio_dir or AUDIO
    model = MingTTS(str(model_dir), device="cuda:0", text_normalization=True)
    scratch = PROJECT / ".tmp"
    scratch.mkdir(exist_ok=True)
    with TemporaryDirectory(prefix="synthesize-ming-voice-", dir=scratch) as work:
        staging = Path(work)
        for clip, text in clips.items():
            wave = staging / f"{clip}.wav"
            # Use familiar homophones for two textbook readings in Ming. The visible manuscript keeps the science terms.
            spoken = text.replace("酢浆草", "醋浆草").replace("镍", "聂")
            torch.manual_seed(41)
            model.synthesize(
                task="IP", text=spoken, language_id="Chinese", controls={"ip": VOICE},
                use_zero_spk_emb=True, max_length=48, output_path=str(wave),
            )
            encode(ffmpeg, wave, staging / f"{clip}.mp3")
            print(f"Generated {clip}.mp3", flush=True)

        output.mkdir(parents=True, exist_ok=True)
        for clip in clips:
            (staging / f"{clip}.mp3").replace(output / f"{clip}.mp3")
    print(f"Updated {len(clips)} lesson clips using {VOICE}.", flush=True)


if __name__ == "__main__":
    main()
