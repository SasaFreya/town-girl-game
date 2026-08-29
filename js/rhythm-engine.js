const LANES = 3;
const COLORS = ["#f2a65a", "#81b29a", "#6ea8d9"];

const WINDOWS = {
  perfect: 0.055,
  good: 0.11,
  miss: 0.16,
};

export class RhythmEngine {
  /**
   * @param {HTMLCanvasElement} canvas
   */
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.chart = null;
    this.notes = [];
    this.audioCtx = null;
    this.source = null;
    this.gain = null;
    this.buffer = null;
    this.playing = false;
    this.paused = false;
    this.finished = false;
    this.startCtxTime = 0;
    this.pauseOffset = 0;
    this.approach = 1.6; // 音符提前下落秒数
    this.stats = this.emptyStats();
    this.lastJudgment = "";
    this.judgmentUntil = 0;
    this.flash = [0, 0, 0];
    this.raf = 0;
    this.onFinish = null;
    this.clipOffset = 0;
    this.clipDuration = 0;
  }

  emptyStats() {
    return {
      score: 0,
      combo: 0,
      maxCombo: 0,
      perfect: 0,
      good: 0,
      miss: 0,
      hit: 0,
      total: 0,
    };
  }

  /**
   * @param {AudioBuffer} buffer
   * @param {object} chart
   */
  load(buffer, chart) {
    this.stop(false);
    this.buffer = buffer;
    this.chart = chart;
    this.clipOffset = chart.offset || 0;
    this.clipDuration = chart.duration;
    this.notes = chart.notes.map((n) => ({ ...n, judged: false, result: null }));
    this.stats = this.emptyStats();
    this.stats.total = this.notes.length;
    this.pauseOffset = 0;
    this.finished = false;
  }

  async ensureAudio() {
    if (!this.audioCtx) {
      this.audioCtx = new AudioContext();
    }
    if (this.audioCtx.state === "suspended") {
      await this.audioCtx.resume();
    }
  }

  async play() {
    if (!this.buffer || !this.chart) return;
    await this.ensureAudio();
    this._startSource(this.pauseOffset);
    this.playing = true;
    this.paused = false;
    this._loop();
  }

  _startSource(offsetSec) {
    this.source?.stop();
    this.source?.disconnect();
    this.gain?.disconnect();

    this.source = this.audioCtx.createBufferSource();
    this.source.buffer = this.buffer;
    this.gain = this.audioCtx.createGain();
    this.gain.gain.value = 0.9;
    this.source.connect(this.gain);
    this.gain.connect(this.audioCtx.destination);

    const when = this.audioCtx.currentTime;
    const startAt = this.clipOffset + offsetSec;
    const remain = Math.max(0.05, this.clipDuration - offsetSec);
    this.source.start(when, startAt, remain);
    this.startCtxTime = when - offsetSec;
    this.source.onended = () => {
      if (!this.finished && this.playing && !this.paused) this.finish();
    };
  }

  pause() {
    if (!this.playing || this.paused) return;
    this.pauseOffset = this.songTime();
    this.paused = true;
    this.playing = false;
    try { this.source?.stop(); } catch { /* */ }
    cancelAnimationFrame(this.raf);
  }

  async resume() {
    if (!this.paused) return;
    await this.play();
  }

  stop(triggerFinish = true) {
    this.playing = false;
    this.paused = false;
    try { this.source?.stop(); } catch { /* */ }
    cancelAnimationFrame(this.raf);
    if (triggerFinish) this.finish();
  }

  songTime() {
    if (!this.audioCtx) return this.pauseOffset;
    if (this.paused || !this.playing) return this.pauseOffset;
    return this.audioCtx.currentTime - this.startCtxTime;
  }

  hit(lane) {
    if (!this.playing || this.paused) return null;
    const t = this.songTime();
    let best = null;
    let bestDiff = Infinity;

    for (const note of this.notes) {
      if (note.judged || note.lane !== lane) continue;
      const diff = Math.abs(note.time - t);
      if (diff < bestDiff) {
        bestDiff = diff;
        best = note;
      }
    }

    if (!best || bestDiff > WINDOWS.miss) {
      this._flash(lane);
      return null;
    }

    let result = "miss";
    if (bestDiff <= WINDOWS.perfect) result = "perfect";
    else if (bestDiff <= WINDOWS.good) result = "good";

    this._applyJudgment(best, result);
    this._flash(lane);
    return result;
  }

  /** 麦克风：对判定窗内任意未判定音符触发最近一轨 */
  hitByVoice() {
    if (!this.playing || this.paused) return null;
    const t = this.songTime();
    let best = null;
    let bestDiff = Infinity;
    for (const note of this.notes) {
      if (note.judged) continue;
      const diff = Math.abs(note.time - t);
      if (diff < bestDiff) {
        bestDiff = diff;
        best = note;
      }
    }
    if (!best || bestDiff > WINDOWS.good) return null;
    return this.hit(best.lane);
  }

  _applyJudgment(note, result) {
    note.judged = true;
    note.result = result;
    this.lastJudgment = result;
    this.judgmentUntil = performance.now() + 450;

    if (result === "perfect") {
      this.stats.perfect++;
      this.stats.hit++;
      this.stats.combo++;
      this.stats.score += 100 + Math.min(50, this.stats.combo);
    } else if (result === "good") {
      this.stats.good++;
      this.stats.hit++;
      this.stats.combo++;
      this.stats.score += 50 + Math.min(25, this.stats.combo);
    } else {
      this.stats.miss++;
      this.stats.combo = 0;
    }
    this.stats.maxCombo = Math.max(this.stats.maxCombo, this.stats.combo);
  }

  _flash(lane) {
    this.flash[lane] = performance.now() + 120;
  }

  _autoMiss(t) {
    for (const note of this.notes) {
      if (note.judged) continue;
      if (t - note.time > WINDOWS.miss) {
        this._applyJudgment(note, "miss");
      }
    }
  }

  accuracy() {
    const judged = this.stats.perfect + this.stats.good + this.stats.miss;
    if (!judged) return 100;
    return Math.round(((this.stats.perfect + this.stats.good * 0.5) / judged) * 100);
  }

  rank() {
    const acc = this.accuracy();
    if (acc >= 95 && this.stats.miss === 0) return "S";
    if (acc >= 90) return "A";
    if (acc >= 75) return "B";
    if (acc >= 60) return "C";
    return "D";
  }

  finish() {
    if (this.finished) return;
    this.finished = true;
    this.playing = false;
    this.paused = false;
    cancelAnimationFrame(this.raf);
    try { this.source?.stop(); } catch { /* */ }
    // 剩余未判定记 Miss
    for (const note of this.notes) {
      if (!note.judged) this._applyJudgment(note, "miss");
    }
    this.onFinish?.(this.getResult());
  }

  getResult() {
    return {
      ...this.stats,
      accuracy: this.accuracy(),
      rank: this.rank(),
    };
  }

  _loop = () => {
    if (!this.playing) return;
    const t = this.songTime();
    this._autoMiss(t);
    this.draw(t);
    if (t >= this.clipDuration) {
      this.finish();
      return;
    }
    this.raf = requestAnimationFrame(this._loop);
  };

  draw(t) {
    const ctx = this.ctx;
    const w = this.canvas.width;
    const h = this.canvas.height;
    const padX = 28;
    const laneW = (w - padX * 2) / LANES;
    const hitY = h * 0.82;
    const travel = hitY - 80;

    ctx.clearRect(0, 0, w, h);

    // 背景轨道
    for (let i = 0; i < LANES; i++) {
      const x = padX + i * laneW;
      ctx.fillStyle = "rgba(255,255,255,0.03)";
      ctx.fillRect(x + 6, 40, laneW - 12, h - 80);
      if (performance.now() < this.flash[i]) {
        ctx.fillStyle = `${COLORS[i]}33`;
        ctx.fillRect(x + 6, 40, laneW - 12, h - 80);
      }
    }

    // 判定线
    ctx.strokeStyle = "rgba(243,239,230,0.55)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(padX, hitY);
    ctx.lineTo(w - padX, hitY);
    ctx.stroke();

    ctx.fillStyle = "rgba(243,239,230,0.35)";
    ctx.font = "12px sans-serif";
    ctx.fillText("JUDGE", padX, hitY - 10);

    // 音符
    for (const note of this.notes) {
      if (note.judged) continue;
      const dt = note.time - t;
      if (dt > this.approach || dt < -WINDOWS.miss) continue;
      const progress = 1 - dt / this.approach;
      const y = 80 + progress * travel;
      const x = padX + note.lane * laneW + laneW / 2;
      const r = 18;

      ctx.beginPath();
      ctx.fillStyle = COLORS[note.lane];
      ctx.shadowColor = COLORS[note.lane];
      ctx.shadowBlur = 16;
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = "rgba(255,255,255,0.65)";
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    // 底部车道提示环
    for (let i = 0; i < LANES; i++) {
      const x = padX + i * laneW + laneW / 2;
      ctx.beginPath();
      ctx.strokeStyle = COLORS[i];
      ctx.lineWidth = 2;
      ctx.globalAlpha = 0.55;
      ctx.arc(x, hitY, 22, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
  }
}
