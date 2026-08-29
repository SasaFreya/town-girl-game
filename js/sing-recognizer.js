/**
 * 演唱识别 · 浏览器 Web Speech API（不上传音频、不依赖外部 API Key）
 *
 * 限制（请在 UI/注释中告知玩家）：
 * - 仅 Chrome / Edge / Safari 17+ 等支持 SpeechRecognition 的浏览器
 * - 需 HTTPS 或 localhost；部分环境需联网走系统语音识别
 * - 中文歌词转写准确率因麦克风/环境而异，不能替代专业 ASR
 * - 歌曲名「识别」仅为 transcript 首行启发式，非 Shazam 式指纹匹配
 */

const SR = typeof window !== "undefined"
  ? window.SpeechRecognition || window.webkitSpeechRecognition
  : null;

export function isSpeechRecognitionSupported() {
  return !!SR;
}

/** 从转写文本猜歌名：取首句非空行，截断过长 */
export function guessTitleFromTranscript(transcript = "") {
  const line = transcript
    .split(/[\n。！？!?]+/)
    .map((s) => s.trim())
    .find(Boolean);
  if (!line) return null;
  const trimmed = line.slice(0, 40);
  return trimmed.length >= 2 ? trimmed : null;
}

export class SingRecognizer {
  constructor({ lang = "zh-CN" } = {}) {
    this.lang = lang;
    this.recognition = null;
    this.transcript = "";
    this.interim = "";
    this.active = false;
    this.supported = isSpeechRecognitionSupported();

    if (this.supported) {
      this.recognition = new SR();
      this.recognition.lang = lang;
      this.recognition.continuous = true;
      this.recognition.interimResults = true;
      this.recognition.maxAlternatives = 3;

      this.recognition.onresult = (ev) => {
        let interim = "";
        for (let i = ev.resultIndex; i < ev.results.length; i++) {
          const result = ev.results[i];
          let chunk = result[0]?.transcript || "";
          /* 取置信度最高的备选，轻声/含糊时也尽量收录 */
          if (result.length > 1) {
            let best = result[0];
            for (let j = 1; j < result.length; j++) {
              if ((result[j].confidence || 0) > (best.confidence || 0)) best = result[j];
            }
            chunk = best.transcript || chunk;
          }
          if (result.isFinal) {
            this.transcript += chunk;
          } else {
            interim += chunk;
          }
        }
        this.interim = interim;
      };

      this.recognition.onerror = () => {
        /* 权限/网络失败时静默降级，不影响演唱 */
      };

      this.recognition.onend = () => {
        if (this.active) {
          try {
            this.recognition.start();
          } catch {
            /* 已在运行 */
          }
        }
      };
    }
  }

  start() {
    if (!this.supported || !this.recognition || this.active) return false;
    this.transcript = "";
    this.interim = "";
    this.active = true;
    try {
      this.recognition.start();
      return true;
    } catch {
      this.active = false;
      return false;
    }
  }

  /** @returns {{ transcript: string, detectedTitle: string|null, supported: boolean }} */
  stop() {
    this.active = false;
    if (this.recognition) {
      try {
        this.recognition.stop();
      } catch {
        /* ignore */
      }
    }
    const full = (this.transcript + this.interim).trim();
    return {
      transcript: full || null,
      detectedTitle: guessTitleFromTranscript(full),
      supported: this.supported,
    };
  }

  liveText() {
    return (this.transcript + this.interim).trim();
  }
}
