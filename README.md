# Urdu Voice Translate

Private accessibility tool. Live Urdu speech captured from an Android phone microphone is translated and simplified to grade-4 English, spoken aloud with a distinct voice per detected speaker, and routed through whichever Bluetooth output the phone is paired to (in production: MED-EL SONNET 2 cochlear processor via the MED-EL app; in dev: any standard Bluetooth earphone).

Built for one end user. Not a portfolio piece, not public.

## Status

**Milestone 1 — audio echo loop.** FastAPI WebSocket server echoes 16 kHz PCM back to the browser. Phone mic -> WebSocket -> server -> echo back -> phone Bluetooth output. No ML wired in yet. Subsequent milestones layer in VAD, ASR, diarization, LLM, and TTS one stage at a time.

See `SETUP.md` to run the dev server and expose it to the phone via cloudflared.

## V1 Pipeline (target architecture)

```
Android phone (Redmi, Chrome)
  | WSS via cloudflared named tunnel
  v
FastAPI / Uvicorn  (local PC, CPU-only)
  +-- silero-vad         — utterance segmentation
  +-- diarize            — sequential per-utterance speaker ID
  +-- pyloudnorm + RMS   — per-utterance loudness, attached to the utterance
  +-- faster-whisper L3  — Urdu audio -> Urdu text
  +-- Ollama Qwen 2.5 7B — single prompt: translate + simplify to grade-4
  +-- edge-tts           — speaker -> voice (round-robin), gain from loudness
```

## V1 Scope Highlights

- **Continuous live capture** — tap once to start, tap once to stop.
- **Sequential diarization** — distinct TTS voice per detected speaker, mapping stable for the session.
- **Loudness preservation** — loud speakers stay loud, soft speakers stay soft.
- **Grade-4 English output** — single LLM call translates and simplifies in one pass.
- **$0 testing-round cost.** All inference runs locally on the dev PC. Only Edge TTS makes outbound network calls.

## Out of Scope (V2 / Research Bench)

- **Simultaneous-speaker source separation.** Overlapping speech on a single phone mic is research-grade; flagged for V2, may never reach usable quality on this hardware.
- English -> Urdu reverse direction.
- iOS support.
- Offline / on-device processing.
- Saved conversations, accounts, multi-user.

## Locked Tech Stack

| Layer | Choice |
| --- | --- |
| Frontend | Plain HTML + JS + Web Audio API (AudioWorklet capture at 16 kHz) |
| Backend | FastAPI on Uvicorn |
| VAD | `silero-vad` v5 |
| Diarization (sequential) | `diarize` library (Apache 2.0; ONNX, CPU-friendly) |
| Loudness | `pyloudnorm` (LUFS) + RMS fallback for utterances under 400 ms |
| ASR (Urdu) | `faster-whisper` large-v3 INT8 (18.3% conversational Urdu WER) |
| Translate + simplify | Ollama running Qwen 2.5 7B Instruct (Q4_K_M) |
| TTS | `edge-tts` (Microsoft Edge neural voices, round-robin pool per speaker) |
| Hosting | Dev PC + named cloudflared tunnel |
| Cost | $0 |

## Repo Layout

```
backend/
  main.py                  — FastAPI app, /health, ws router, StaticFiles mount
  ws.py                    — WebSocket handler (unchanged across milestones)
  pipeline/
    __init__.py            — composes stages into a single process() call
    types.py               — PipelineResult dataclass (the cross-stage contract)
    echo.py                — Milestone 1: pass-through
  tests/
    test_pipeline.py
frontend/
  index.html
  app.js                   — WebSocket lifecycle, AudioContext, playback queue
  capture-worklet.js       — 16 kHz mono resampler (fractional-remainder carry)
requirements.txt
SETUP.md
```

## Where the Full Brief Lives

The source-of-truth project brief is in the private executive-assistant workspace at `context/urdu-voice-translate.md` (not in this repo). It includes the latency envelope, hosting decisions, privacy posture, and rationale behind each stack choice.
