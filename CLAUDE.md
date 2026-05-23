# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

**Piper TTS API** — Lightweight Docker-based API for Taiwanese Hokkien text-to-speech. Wraps official Piper C++ binary + custom ONNX model in Express.js server. OpenAI `/v1/audio/speech` compatible.

**Architecture:**
- `piper/` — Pre-compiled Piper C++ binary + shared libs (espeak-ng, libonnxruntime, libpiper_phonemize)
- `models/` — ONNX model (61M) + metadata JSON for Hokkien voice
- `server.js` — Express server; spawns piper binary, pipes phonemes via stdin → WAV via stdout
- `Dockerfile` — Node 20 slim + npm install express + COPY piper/models/server.js

**Input format:** Pre-processed Taiwanese phonemes or phoneme IDs (no G2P conversion; direct to C++ engine).

## Common Commands

**Local dev (requires piper binary in `./piper/` + model in `./models/`):**
```bash
npm install express
node server.js
# Server on port 8000
```

**Docker workflow:**
```bash
docker build -t piper-api .
docker run -d -p 8000:8000 --name piper-server piper-api
```

**Test endpoint:**
```bash
curl -X POST http://localhost:8000/v1/audio/speech \
  -H "Content-Type: application/json" \
  -d '{"model": "epoch=3499-step=2535980", "input": "台語音素"}' \
  --output test.wav
```

## Key Files

| File | Purpose |
|------|---------|
| `server.js` | Single Express endpoint; spawns piper binary with stdin input → stdout WAV output |
| `Dockerfile` | Node 20 slim base; installs express; copies piper/models/server |
| `models/epoch=3499-step=2535980.onnx` | Trained Hokkien TTS model (61M) |
| `models/epoch=3499-step=2535980.onnx.json` | Model metadata (piper format; specifies phonemes, speaker_name, etc.) |
| `piper/piper` | C++ binary; executable; spawned via `spawnSync()` |

## Implementation Notes

**Audio pipeline:** `req.body.input` (phonemes) → stdin of `piper` binary → Piper processes via ONNX → stdout WAV → HTTP response with `audio/wav` MIME type.

**Model naming:** Underscore in filenames (`epoch=3499-step=2535980.onnx`) but code passes filename directly. Ensure consistency when adding/renaming models.

**No error handling:** Server doesn't validate input or catch piper spawn errors. Incoming malformed phonemes → potential process crash or timeout.

**Dependencies:** Express only. Piper binary is self-contained (links libc, libm, libpthread; espeak-ng + libonnxruntime statically or as .so in piper dir).

## Deployment Notes

- Piper binary requires Linux glibc (tested on Debian Bookworm)
- Model file (61M) adds to image size; no compression or lazy-loading
- Single threaded at Node layer; piper binary may use multiple threads for inference
- OpenAI API compatibility: supports `model` + `input` fields only (ignores `voice`, `speed`, `response_format`)
