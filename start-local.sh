#!/bin/bash
set -eu
cd "$(dirname "$0")"
export EXPO_NO_TELEMETRY=1
if [ ! -d node_modules ]; then npm install; fi
if [ ! -f .venv/ready ]; then
  python3 -m venv .venv
  .venv/bin/python -m pip install faster-whisper==1.2.1 av==16.0.1
  .venv/bin/python transcribe.py setup
  touch .venv/ready
fi
export OLLAMA_HOST=127.0.0.1:11434
ollama list >/dev/null || { echo 'Open Ollama first.'; exit 1; }
ollama show qwen2.5:3b >/dev/null 2>&1 || ollama pull qwen2.5:3b
node server.mjs &
pid=$!
trap 'kill "$pid" 2>/dev/null || true' EXIT
npx expo start --web --localhost --offline --port 8081
