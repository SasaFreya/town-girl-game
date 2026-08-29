/**
 * 卡拉OK 实时人声分析 · 纯 Web Audio，不上传、不存录音
 * 指标：音准（pitch 稳定）· 节奏（响度起伏）· 音量 · 稳定（时长+连续度）
 */

const MIN_HZ = 80;
const MAX_HZ = 1000;
/** 更低门槛：轻声哼唱也能触发 */
const NOISE_GATE = 0.006;

/** 自相关音高检测（PitchDetect 思路） */
export function detectPitch(float32, sampleRate) {
  const SIZE = float32.length;
  let rms = 0;
  for (let i = 0; i < SIZE; i++) rms += float32[i] * float32[i];
  rms = Math.sqrt(rms / SIZE);
  if (rms < NOISE_GATE) return { hz: null, rms, clarity: 0 };

  let r1 = 0;
  let r2 = SIZE - 1;
  const thres = 0.2;
  for (let i = 0; i < SIZE / 2; i++) {
    if (Math.abs(float32[i]) < thres) {
      r1 = i;
      break;
    }
  }
  for (let i = 1; i < SIZE / 2; i++) {
    if (Math.abs(float32[SIZE - i]) < thres) {
      r2 = SIZE - i;
      break;
    }
  }

  const buf = float32.slice(r1, r2);
  const len = buf.length;
  if (len < 64) return { hz: null, rms, clarity: 0 };

  const c = new Float32Array(len);
  for (let i = 0; i < len; i++) {
    for (let j = 0; j < len - i; j++) c[i] += buf[j] * buf[j + i];
  }

  let d = 0;
  while (d < len - 1 && c[d] > c[d + 1]) d++;

  let maxpos = d;
  let maxval = -1;
  for (let i = d; i < len; i++) {
    if (c[i] > maxval) {
      maxval = c[i];
      maxpos = i;
    }
  }

  if (maxpos <= 0) return { hz: null, rms, clarity: 0 };

  const T0 = maxpos;
  const hz = sampleRate / T0;
  const clarity = c[maxpos] / (c[0] || 1);
  if (hz < MIN_HZ || hz > MAX_HZ || clarity < 0.78) {
    return { hz: null, rms, clarity };
  }
  return { hz, rms, clarity };
}

function hzToMidi(hz) {
  return 69 + 12 * Math.log2(hz / 440);
}

function stdDev(arr) {
  if (arr.length < 2) return 999;
  const mean = arr.reduce((a, b) => a + b, 0) / arr.length;
  const v = arr.reduce((s, x) => s + (x - mean) ** 2, 0) / arr.length;
  return Math.sqrt(v);
}

function clamp01(x) {
  return Math.max(0, Math.min(1, x));
}

function mapRange(x, inMin, inMax, outMin, outMax) {
  const t = clamp01((x - inMin) / (inMax - inMin));
  return outMin + t * (outMax - outMin);
}

/**
 * 实时卡拉OK 会话
 */
export class KaraokeSession {
  constructor() {
    this.stream = null;
    this.ctx = null;
    this.analyser = null;
    this.timeBuf = null;
    this.active = false;
    this.startedAt = 0;
    this.lastOnsetAt = 0;

    this.pitchMidi = [];
    this.onsetIntervals = [];
    this.rmsActive = [];
    this.activeFrames = 0;
    this.totalFrames = 0;
    this.lastRms = 0;
    this.peakRms = 0;
  }

  async start() {
    if (this.active) return;
    if (!navigator.mediaDevices?.getUserMedia) {
      const err = new Error("MediaDevices unavailable");
      err.name = "NotFoundError";
      throw err;
    }

    /* 用户手势内先用最宽约束；部分 Mac/Safari 对 echoCancellation 等会误报 NotFoundError */
    try {
      this.stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch (firstErr) {
      const retryable =
        firstErr?.name === "OverconstrainedError" ||
        firstErr?.name === "ConstraintNotSatisfiedError";
      if (retryable) {
        this.stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      } else {
        throw firstErr;
      }
    }

    try {
      await navigator.mediaDevices.enumerateDevices();
    } catch (_) {
      /* 枚举失败不影响已拿到的 stream */
    }
    this.ctx = new AudioContext();
    if (this.ctx.state === "suspended") {
      await this.ctx.resume();
    }
    const src = this.ctx.createMediaStreamSource(this.stream);
    this.analyser = this.ctx.createAnalyser();
    this.analyser.fftSize = 2048;
    this.analyser.smoothingTimeConstant = 0.22;
    src.connect(this.analyser);
    this.timeBuf = new Float32Array(this.analyser.fftSize);

    this.pitchMidi = [];
    this.onsetIntervals = [];
    this.rmsActive = [];
    this.activeFrames = 0;
    this.totalFrames = 0;
    this.lastOnsetAt = 0;
    this.peakRms = 0;
    this.startedAt = performance.now();
    this.active = true;
  }

  /** @returns {{ rms: number, hz: number|null, pitch01: number, live: object }} */
  sample() {
    if (!this.active || !this.analyser) {
      return { rms: 0, hz: null, pitch01: 0.5, live: this.livePreview() };
    }

    this.analyser.getFloatTimeDomainData(this.timeBuf);
    const { hz, rms, clarity } = detectPitch(this.timeBuf, this.ctx.sampleRate);
    this.totalFrames++;
    this.lastRms = rms;
    this.peakRms = Math.max(this.peakRms, rms);

    const now = performance.now();
    const singing = rms >= NOISE_GATE * 1.15;

    if (singing) {
      this.activeFrames++;
      this.rmsActive.push(rms);

      if (hz && clarity >= 0.82) {
        this.pitchMidi.push(hzToMidi(hz));
      }

      const onset = rms > this.lastRms * 1.35 && rms > NOISE_GATE * 2.5;
      if (onset && now - this.lastOnsetAt > 180) {
        if (this.lastOnsetAt > 0) {
          const dt = (now - this.lastOnsetAt) / 1000;
          if (dt > 0.15 && dt < 2.5) this.onsetIntervals.push(dt);
        }
        this.lastOnsetAt = now;
      }
    }

    let pitch01 = 0.5;
    if (hz) {
      pitch01 = clamp01((hz - MIN_HZ) / (MAX_HZ - MIN_HZ));
    }

    return { rms, hz, pitch01, live: this.livePreview(), singing };
  }

  livePreview() {
    const durationSec = this.active ? (performance.now() - this.startedAt) / 1000 : 0;
    return {
      durationSec,
      pitch: this.scorePitch(),
      rhythm: this.scoreRhythm(),
      volume: this.scoreVolume(),
      stability: this.scoreStability(durationSec),
    };
  }

  scorePitch() {
    if (this.pitchMidi.length < 6) return 35;
    const sd = stdDev(this.pitchMidi);
    // 半音标准差：稳唱 ~0.3–1.2，跑调 >2.5
    return Math.round(mapRange(sd, 2.8, 0.35, 25, 98));
  }

  scoreRhythm() {
    if (this.onsetIntervals.length < 3) {
      const active = this.totalFrames ? this.activeFrames / this.totalFrames : 0;
      return Math.round(mapRange(active, 0.15, 0.55, 30, 65));
    }
    const cv = stdDev(this.onsetIntervals) / (this.onsetIntervals.reduce((a, b) => a + b, 0) / this.onsetIntervals.length || 1);
    // 适度起伏最好；太匀=念白，太乱=乱拍
    const sweet = cv >= 0.12 && cv <= 0.55 ? 1 : 0.65;
    return Math.round(mapRange(cv, 0.75, 0.18, 40, 95) * sweet);
  }

  scoreVolume() {
    if (!this.rmsActive.length) return 20;
    const avg = this.rmsActive.reduce((a, b) => a + b, 0) / this.rmsActive.length;
    return Math.round(mapRange(avg, 0.008, 0.12, 35, 98));
  }

  scoreStability(durationSec) {
    const activeRatio = this.totalFrames ? this.activeFrames / this.totalFrames : 0;
    const durFactor = clamp01(durationSec / 25);
    const continuity = mapRange(activeRatio, 0.12, 0.62, 0.2, 1);
    return Math.round(durFactor * continuity * 100);
  }

  finish() {
    const durationSec = this.active ? (performance.now() - this.startedAt) / 1000 : 0;
    const metrics = {
      pitch: this.scorePitch(),
      rhythm: this.scoreRhythm(),
      volume: this.scoreVolume(),
      stability: this.scoreStability(durationSec),
      durationSec: Math.round(durationSec * 10) / 10,
      activeRatio: this.totalFrames ? this.activeFrames / this.totalFrames : 0,
    };
    this.stop();
    return metrics;
  }

  stop() {
    this.active = false;
    this.stream?.getTracks().forEach((t) => t.stop());
    this.ctx?.close().catch(() => {});
    this.stream = null;
    this.ctx = null;
    this.analyser = null;
  }
}
