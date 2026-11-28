"""Mix narration clips at scene marks and mux with the recorded video.
Usage: python3 tools/video/mux.py <video.webm> <marks.json> <clipsDir> <out.mp4> [trimStartSec]"""
import json
import os
import subprocess
import sys

video, marks, clips, out = sys.argv[1:5]
trim = float(sys.argv[5]) if len(sys.argv) > 5 else 0.0
marks = json.load(open(marks))
args = ["ffmpeg", "-loglevel", "error", "-y", "-ss", str(trim), "-i", video]
filt = []
for i, m in enumerate(marks):
    args += ["-i", f"{clips}/{m['id']}.wav"]
    delay = max(0, int((m["at"] - trim) * 1000) + 150)
    filt.append(f"[{i + 1}:a]aresample=48000,adelay={delay}|{delay}[a{i}]")
mix = "".join(f"[a{i}]" for i in range(len(marks)))
filt.append(f"{mix}amix=inputs={len(marks)}:normalize=0,loudnorm=I=-16:TP=-1.5[aout]")
args += ["-filter_complex", ";".join(filt), "-map", "0:v", "-map", "[aout]",
         "-c:v", "libx264", "-preset", "slow", "-crf", os.environ.get("CRF", "28"), "-tune", "stillimage", "-pix_fmt", "yuv420p", "-r", "30",
         "-c:a", "aac", "-b:a", "96k", "-ac", "2", "-shortest", "-movflags", "+faststart", out]
subprocess.run(args, check=True)
print("wrote", out)
