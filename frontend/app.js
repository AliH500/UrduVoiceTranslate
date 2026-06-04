// Client orchestration. Owns:
//   - Start/Stop button lifecycle
//   - AudioContext + capture worklet
//   - WebSocket (URL derived from window.location so wss is used over the tunnel)
//   - Playback queue with a running cursor to avoid gaps/overlaps

const TARGET_RATE = 16000;
const FRAME_SIZE = 4096;

const btn = document.getElementById('btn-start-stop');
const statusEl = document.getElementById('status');
const transcriptEl = document.getElementById('transcript');

let audioCtx = null;
let workletNode = null;
let micStream = null;
let micSource = null;
let ws = null;
let running = false;
let nextPlayTime = 0;

function setStatus(text) {
  statusEl.textContent = text;
}

function buildWsUrl() {
  const proto = location.protocol === 'https:' ? 'wss:' : 'ws:';
  return `${proto}//${location.host}/ws`;
}

function checkSecureContext() {
  if (window.isSecureContext) return true;
  setStatus('Insecure origin — open this page over https (microphone access blocked).');
  return false;
}

async function start() {
  if (running) return;
  if (!checkSecureContext()) return;

  setStatus('Starting...');
  btn.disabled = true;

  try {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    await audioCtx.resume();

    await audioCtx.audioWorklet.addModule('capture-worklet.js');

    micStream = await navigator.mediaDevices.getUserMedia({
      audio: {
        channelCount: 1,
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: false,
      },
    });

    micSource = audioCtx.createMediaStreamSource(micStream);

    workletNode = new AudioWorkletNode(audioCtx, 'capture-processor', {
      numberOfInputs: 1,
      numberOfOutputs: 0,
      channelCount: 1,
      processorOptions: {
        targetSampleRate: TARGET_RATE,
        frameSize: FRAME_SIZE,
      },
    });

    workletNode.port.onmessage = (event) => {
      if (ws && ws.readyState === WebSocket.OPEN) {
        ws.send(event.data);
      }
    };

    micSource.connect(workletNode);

    ws = new WebSocket(buildWsUrl());
    ws.binaryType = 'arraybuffer';

    ws.onopen = () => {
      running = true;
      nextPlayTime = audioCtx.currentTime + 0.05;
      setStatus('Listening - echo running');
      transcriptEl.textContent = 'Capture active. Speak into the phone and you should hear your own voice echoed back.';
      btn.textContent = 'Stop';
      btn.disabled = false;
    };

    ws.onmessage = (event) => {
      playPcmFrame(event.data);
    };

    ws.onerror = () => {
      setStatus('WebSocket error - check the dev server and cloudflared tunnel.');
    };

    ws.onclose = () => {
      if (running) {
        setStatus('Connection closed.');
        stop();
      }
    };
  } catch (err) {
    setStatus(`Start failed: ${err.message}`);
    btn.disabled = false;
    await stop();
  }
}

function playPcmFrame(buffer) {
  if (!audioCtx) return;
  const samples = new Float32Array(buffer);
  if (samples.length === 0) return;

  const audioBuffer = audioCtx.createBuffer(1, samples.length, TARGET_RATE);
  audioBuffer.copyToChannel(samples, 0);

  const src = audioCtx.createBufferSource();
  src.buffer = audioBuffer;
  src.connect(audioCtx.destination);

  const now = audioCtx.currentTime;
  if (nextPlayTime < now) nextPlayTime = now + 0.02;
  src.start(nextPlayTime);
  nextPlayTime += audioBuffer.duration;
}

async function stop() {
  running = false;
  btn.disabled = true;
  if (ws) {
    try { ws.close(1000); } catch (_) {}
    ws = null;
  }
  if (workletNode) {
    try { workletNode.disconnect(); } catch (_) {}
    workletNode = null;
  }
  if (micSource) {
    try { micSource.disconnect(); } catch (_) {}
    micSource = null;
  }
  if (micStream) {
    micStream.getTracks().forEach((t) => t.stop());
    micStream = null;
  }
  if (audioCtx) {
    try { await audioCtx.close(); } catch (_) {}
    audioCtx = null;
  }
  nextPlayTime = 0;
  setStatus('Stopped');
  transcriptEl.textContent = 'Tap Start to begin capture.';
  btn.textContent = 'Start';
  btn.disabled = false;
}

btn.addEventListener('click', () => {
  if (running) {
    stop();
  } else {
    start();
  }
});

setStatus('Ready');
