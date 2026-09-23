# MealMe

MealMe is an iOS-first recipe-memory app for capturing recipes as they are naturally spoken.

## Product promise

**Record a recipe while someone is telling it to you, verify the transcript, turn it into a clean recipe, and keep it in one personal library.**

## Core architecture

The transcript is authoritative:

```
Audio
  -> speech-to-text transcript
  -> user review/edit
  -> confirmed transcript
  -> recipe structuring
  -> save to library
```

The recipe generator must not silently rewrite the transcript before the user can review it.

## Loop 1 — Capture flow

The first app skeleton now includes:

- iOS-first Expo / React Native app
- real microphone recording using `expo-audio`
- recording mode with one primary action: **Stop**
- editable transcript area
- **Generate Recipe**
- any transcript edit after generation enables **Regenerate Recipe**
- first-pass recipe preview UI
- Save to Library placeholder

Speech-to-text is intentionally isolated for the next loop. This lets us validate the recording UX and state rules before choosing a transcription vendor.

## Next loops

### Loop 2 — Multilingual speech-to-text
Benchmark providers against real samples:
- English
- Hindi
- Hinglish / code-switching
- Spanish
- culinary vocabulary, quantities and ingredient names

### Loop 3 — Recipe intelligence
Generate:
- title
- ingredients
- quantities when stated
- method
- notes
- food vs drink classification
- lightweight pairing / best-time guidance

### Loop 4 — Library
- save
- reopen
- edit
- search
- sort
- contextual tags such as family, festival, holiday, travel and friend

### Loop 5 — Reliability
- transcript/version lineage
- regeneration rules
- validation
- failure states
- privacy
- latency and cost tests

## Run locally

Expo SDK 57 requires Node.js 22.13+.

```bash
npm install
npx expo start
```

Then open the project in the iOS simulator or Expo Go on an iPhone.
