# Setup

One-time and per-session steps to run the Urdu Voice Translate dev server and reach it from the phone.

## Prerequisites

- Python 3.11+
- `pip`
- `cloudflared` binary — install once: https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/downloads/
- Free Cloudflare account (needed for the named tunnel; quick tunnels are not used because their URL rotates every session)

## Clone and create the virtualenv

```bash
cd projects/urdu-voice-translate
python3.11 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
```

## Run the dev server

From the repo root with the venv active:

```bash
uvicorn backend.main:app --host 0.0.0.0 --port 8000 --reload
```

`--host 0.0.0.0` binds the LAN address so the phone can also reach the server directly over the household Wi-Fi if the tunnel is down. `--reload` is fine in dev and harmless under cloudflared.

Health check from desktop:

```bash
curl http://localhost:8000/health
# {"status":"ok","milestone":"echo"}
```

## Cloudflared named tunnel — one-time setup

Mobile Chrome only grants microphone access on HTTPS or `http://localhost` on the same device. The phone is not the same device as the dev PC, so the page must be served over HTTPS. A free named cloudflared tunnel solves this without buying a domain or installing certificates on the phone.

```bash
# Authenticate (opens browser).
cloudflared tunnel login

# Create the tunnel. Captures a UUID and writes a credentials JSON in ~/.cloudflared/.
cloudflared tunnel create urdu-voice-translate

# Route a hostname to the tunnel. Replace <subdomain> and <zone> with values
# from a Cloudflare-managed zone, or use the trycloudflare.com free hostname.
cloudflared tunnel route dns urdu-voice-translate <subdomain>.<zone>
```

Create `~/.cloudflared/config.yml`:

```yaml
tunnel: urdu-voice-translate
credentials-file: /home/<your-user>/.cloudflared/<tunnel-uuid>.json

ingress:
  - hostname: <subdomain>.<zone>
    service: http://localhost:8000
  - service: http_status:404
```

## Per-session

In one terminal:

```bash
source .venv/bin/activate
uvicorn backend.main:app --host 0.0.0.0 --port 8000 --reload
```

In another:

```bash
cloudflared tunnel run urdu-voice-translate
```

On the phone, open `https://<subdomain>.<zone>` in Chrome, grant the microphone permission, tap Start. Speak; you should hear your voice echoed back through whichever Bluetooth device is paired (MED-EL SONNET 2 in production, any Bluetooth earphone in dev).

## Deferred — wired in by later milestones

These are listed here so the setup file is the single place to look when each one is needed. Do not install yet for Milestone 1.

- **Hugging Face account + token.** Needed once the `diarize` library is added (Milestone 3). Accept the model card for `pyannote/segmentation-3.0`; export the token as `HUGGINGFACE_TOKEN` in a `.env` file.
- **Ollama + Qwen 2.5 7B Instruct (Q4_K_M).** Needed once the LLM stage is added (Milestone 5).
  ```bash
  ollama pull qwen2.5:7b-instruct-q4_K_M
  ```

## Tests

```bash
pytest
```

Milestone 1 covers only the pipeline interface contract. Each subsequent milestone adds its own tests.
