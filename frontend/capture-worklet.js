// Mic capture worklet. Resamples device-native PCM (44.1k or 48k) down to
// 16 kHz mono and posts fixed-size frames upstream as transferable ArrayBuffers.
//
// Linear interpolation between samples. A 1-sample lookback (`prev`) preserves
// continuity across quantum boundaries, and `cursor` carries fractional
// position across quanta so no sample is silently dropped or duplicated.

class CaptureProcessor extends AudioWorkletProcessor {
  constructor(options) {
    super();
    const opts = (options && options.processorOptions) || {};
    this.targetRate = opts.targetSampleRate || 16000;
    this.frameSize = opts.frameSize || 4096;
    // `sampleRate` is a global in AudioWorkletGlobalScope (device native).
    this.step = sampleRate / this.targetRate;
    this.cursor = 0;
    this.prev = 0;
    this.outBuf = new Float32Array(this.frameSize);
    this.outIdx = 0;
  }

  process(inputs) {
    const input = inputs[0];
    if (!input || input.length === 0) return true;
    const channel = input[0];
    if (!channel || channel.length === 0) return true;

    const N = channel.length;

    while (this.cursor < N) {
      const idx = Math.floor(this.cursor);
      const frac = this.cursor - idx;
      // Logical input is [prev, channel[0], channel[1], ..., channel[N-1]].
      // At fractional position `cursor`, sample between logical[idx] and logical[idx+1].
      const a = idx === 0 ? this.prev : channel[idx - 1];
      const b = channel[idx];
      this.outBuf[this.outIdx++] = a * (1 - frac) + b * frac;

      if (this.outIdx >= this.frameSize) {
        const out = this.outBuf;
        this.port.postMessage(out.buffer, [out.buffer]);
        this.outBuf = new Float32Array(this.frameSize);
        this.outIdx = 0;
      }

      this.cursor += this.step;
    }

    this.cursor -= N;
    this.prev = channel[N - 1];
    return true;
  }
}

registerProcessor('capture-processor', CaptureProcessor);
