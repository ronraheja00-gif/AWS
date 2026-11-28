"""Generate narration clips with Kokoro (open-source TTS).
Usage: python3 tools/video/tts.py <model.onnx> <voices.bin> <narration.json> <outDir>"""
import json, sys
import soundfile as sf
from kokoro_onnx import Kokoro

model, voices, script, out = sys.argv[1:5]
k = Kokoro(model, voices)
durs = {}
for s in json.load(open(script)):
    audio, sr = k.create(s["text"], voice=s.get("voice", "af_heart"), speed=s.get("speed", 1.0), lang=s.get("lang", "en-us"))
    sf.write(f"{out}/{s['id']}.wav", audio, sr)
    durs[s["id"]] = round(len(audio) / sr, 2)
json.dump(durs, open(f"{out}/durations.json", "w"), indent=1)
print(durs, "total", round(sum(durs.values()), 1))
