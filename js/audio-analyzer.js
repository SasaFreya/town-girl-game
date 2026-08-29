/**
 * 基于能量包络的简易 BPM / onset 检测（纯 Web Audio，无第三方库）
 */

function downsample(channelData, sampleRate, targetRate = 1000) {
  const step = Math.max(1, Math.floor(sampleRate / targetRate));
  const out = new Float32Array(Math.floor(channelData.length / step));
  for (let i = 0; i < out.length; i++) {
    out[i] = channelData[i * step];
  }
  return { data: out, rate: sampleRate / step };
}

function energyEnvelope(samples, windowSize = 40) {
  const half = Math.floor(windowSize / 2);
  const env = new Float32Array(samples.length);
  for (let i = 0; i < samples.length; i++) {
    let sum = 0;
    const start = Math.max(0, i - half);
    const end = Math.min(samples.length - 1, i + half);
    for (let j = start; j <= end; j++) sum += samples[j] * samples[j];
    env[i] = Math.sqrt(sum / (end - start + 1));
  }
  return env;
}

function findOnsets(env, rate, { minIntervalSec = 0.18, sensitivity = 1.35 } = {}) {
  const mean = env.reduce((a, b) => a + b, 0) / env.length || 1;
  const threshold = mean * sensitivity;
  const minGap = Math.floor(minIntervalSec * rate);
  const onsets = [];
  let last = -Infinity;

  for (let i = 1; i < env.length - 1; i++) {
    if (env[i] > threshold && env[i] >= env[i - 1] && env[i] >= env[i + 1]) {
      if (i - last >= minGap) {
        onsets.push(i / rate);
        last = i;
      }
    }
  }
  return onsets;
}

function estimateBpmFromIntervals(onsets) {
  if (onsets.length < 4) return 120;
  const intervals = [];
  for (let i = 1; i < onsets.length; i++) {
    const dt = onsets[i] - onsets[i - 1];
    if (dt > 0.22 && dt < 1.2) intervals.push(dt);
  }
  if (!intervals.length) return 120;

  // 直方图找众数间隔
  const bins = new Map();
  for (const dt of intervals) {
    const key = Math.round(dt * 20) / 20; // 50ms 桶
    bins.set(key, (bins.get(key) || 0) + 1);
  }
  let bestKey = 0.5;
  let bestCount = 0;
  for (const [key, count] of bins) {
    if (count > bestCount) {
      bestCount = count;
      bestKey = key;
    }
  }

  let bpm = 60 / bestKey;
  // 折叠到常见人声流行曲范围
  while (bpm < 70) bpm *= 2;
  while (bpm > 180) bpm /= 2;
  return Math.round(bpm);
}

/**
 * @param {AudioBuffer} audioBuffer
 * @returns {{ bpm: number, onsets: number[], duration: number }}
 */
export function analyzeAudioBuffer(audioBuffer) {
  const channel = audioBuffer.getChannelData(0);
  const { data, rate } = downsample(channel, audioBuffer.sampleRate, 800);
  const env = energyEnvelope(data, 32);
  const onsets = findOnsets(env, rate);
  const bpm = estimateBpmFromIntervals(onsets);
  return {
    bpm,
    onsets,
    duration: audioBuffer.duration,
  };
}

/**
 * 麦克风音量监测（用于「唱一下就触发」兜底判定）
 */
export class MicVolumeMonitor {
  constructor() {
    this.stream = null;
    this.ctx = null;
    this.analyser = null;
    this.data = null;
    this.enabled = false;
  }

  async start() {
    if (this.enabled) return;
    try {
      this.stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      this.ctx = new AudioContext();
      const source = this.ctx.createMediaStreamSource(this.stream);
      this.analyser = this.ctx.createAnalyser();
      this.analyser.fftSize = 1024;
      source.connect(this.analyser);
      this.data = new Uint8Array(this.analyser.fftSize);
      this.enabled = true;
    } catch {
      this.enabled = false;
    }
  }

  getRms() {
    if (!this.enabled || !this.analyser) return 0;
    this.analyser.getByteTimeDomainData(this.data);
    let sum = 0;
    for (let i = 0; i < this.data.length; i++) {
      const v = (this.data[i] - 128) / 128;
      sum += v * v;
    }
    return Math.sqrt(sum / this.data.length);
  }

  stop() {
    this.enabled = false;
    this.stream?.getTracks().forEach((t) => t.stop());
    this.ctx?.close().catch(() => {});
    this.stream = null;
    this.ctx = null;
  }
}
