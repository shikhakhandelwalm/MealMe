import json
import io
import os
import sys
from faster_whisper import WhisperModel

model = WhisperModel(os.getenv("MEALME_WHISPER", "small"), device="cpu", compute_type="int8")
if sys.argv[1] != "setup":
    language = None if sys.argv[1] == "auto" else sys.argv[1]
    segments, _ = model.transcribe(io.BytesIO(sys.stdin.buffer.read()), language=language,
                                   vad_filter=True, condition_on_previous_text=False)
    print("MEALME_RESULT=" + json.dumps(" ".join(s.text.strip() for s in segments)))
