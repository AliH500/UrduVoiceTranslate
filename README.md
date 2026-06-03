# Urdu Voice Translate

Private accessibility tool. Live Urdu speech captured from an Android phone microphone is translated and simplified to grade-4 English, spoken aloud with a distinct voice per detected speaker, and routed through whichever Bluetooth output the phone is paired to (in production: MED-EL SONNET 2 cochlear processor via the MED-EL app; in dev: any standard Bluetooth earphone).

Built for one end user — not a portfolio piece, not public.

## Status

Kickoff. Scope locked; code scaffold pending. Tech stack candidates listed below; final lock comes via a `claude-recommend` pass before implementation begins.

## V1 Pipeline

```
Android phone (Redmi, Chrome)
  | WebSocket: PCM/Opus audio chunks up, synthesized audio chunks down
  v
FastAPI server (Python)
  +-- VAD                — utterance segmentation
  +-- Diarization        — sequential per-utterance speaker ID
  +-- Loudness           — per-utterance LUFS/RMS, attached to the utterance
  +-- ASR                — Urdu audio -> Urdu text
  +-- Translate+Simplify — single LLM call, Urdu -> grade-4 English
  +-- TTS                — per-speaker voice; output gain set from input loudness
```

## V1 Scope Highlights

- **Continuous live capture** — tap once to start, tap once to stop.
- **Sequential diarization** — distinct TTS voice per detected speaker, voice mapping stable for the session.
- **Loudness preservation** — loud speakers stay loud, soft speakers stay soft.
- **Grade-4 English output** — single LLM call translates and simplifies in one pass.
- **Hosting:** local PC on the home Wi-Fi (free). Upgrade path is a Hostinger VPS (~$5-7/mo). Shared hosting is not viable.

## Out of Scope (V2 / Research Bench)

- **Simultaneous-speaker source separation.** Overlapping speech on a single phone mic is research-grade; flagged for V2, may never reach usable quality on this hardware.
- English -> Urdu reverse direction.
- iOS support.
- Offline / on-device processing.
- Saved conversations, accounts, multi-user.

## Leading Tech Stack (not yet locked)

- **Frontend:** plain HTML + JS + Web Audio API (mobile-first SPA, optionally a PWA).
- **Backend:** FastAPI (async WebSocket support).
- **VAD:** `silero-vad`.
- **Diarization:** `pyannote.audio` (`pyannote/speaker-diarization-3.1`).
- **Loudness:** `pyloudnorm`.
- **ASR (Urdu):** Google Cloud Speech-to-Text (streaming).
- **Translate + simplify:** Claude Haiku 4.5, single LLM call.
- **TTS:** Microsoft Edge TTS (`edge-tts`) — free, ~400 voices, easy per-speaker assignment.

## Where the Full Brief Lives

The source-of-truth project brief is in the private executive-assistant workspace at `context/urdu-voice-translate.md` (not in this repo). It includes the open items, hosting decisions, privacy posture, and rationale behind each choice.
