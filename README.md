# MealMe · local Mac prototype

No API key, account, or paid service is needed. Use the browser on the same Mac as the server.
Install Node.js 22.13+ (22 LTS), Python 3.12 and [Ollama](https://ollama.com/download/mac).
Open Ollama. In Terminal from the extracted project folder run:

```sh
bash start-local.sh
```

Allow several GB of disk space and internet for initial downloads. Keep the terminal open.
Visit http://localhost:8081 on this Mac. Press Ctrl+C to stop. Repeat the command to restart.
Keep .venv and node_modules out of Git. Use a short clip first. Do not expose the development server publicly.

1. Record with permission and stop. Click Transcribe locally. Faster Whisper small runs on the CPU.
2. Check amounts and corrections, especially for language switches. If needed clear the text, select Hindi or Punjabi and retry. You may also paste text.
3. Generate uses local Qwen 2.5 3B via Ollama. Check the English draft, edit the transcript and regenerate if needed.
4. Recipe books only last for the current session. Keep your own copy of precious recordings and recipes.

Try “Do chamach suji daalo, sorry teen, aur halka golden hone tak roast karo.”
Check for 3 chamach, light golden and no invented timing. Test with real family voices before relying on results.

Tests: node --test server.test.mjs (mocked models). Local endpoints use loopback ports 8787 and 11434.
Phone support is outside this prototype. No hosted fallback or image generation.
