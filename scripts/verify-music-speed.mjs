/**
 * 音乐关 · 开嗓驱动速度公式验收
 * node scripts/verify-music-speed.mjs
 */

const RMS_FLOOR = 0.012;
const RMS_RANGE = 0.1;
const DRIVE_THRESHOLD = 0.008;
const SPEED_MIN = 0.0012;
const SPEED_GAIN = 0.009;
const SPEED_CAP = 0.011;

export function computeVoiceSpeed(rms = 0, pitchActivity = 0) {
  const normRms = Math.max(0, Math.min(1, (rms - RMS_FLOOR) / RMS_RANGE));
  const voiceDrive = Math.min(1, normRms * 0.78 + pitchActivity * 0.22);
  if (voiceDrive < DRIVE_THRESHOLD) return { speed: 0, voiceDrive, normRms };
  const speed = Math.min(SPEED_CAP, SPEED_MIN + voiceDrive * SPEED_GAIN);
  return { speed, voiceDrive, normRms };
}

const cases = [
  { rms: 0, pitch: 0, expectZero: true },
  { rms: 0.06, pitch: 0, expectZero: false },
  { rms: 0.14, pitch: 0.2, expectZero: false },
];

let ok = true;
for (const c of cases) {
  const { speed, voiceDrive, normRms } = computeVoiceSpeed(c.rms, c.pitch);
  const zero = speed === 0;
  if (zero !== c.expectZero) ok = false;
  console.log(
    `rms=${c.rms.toFixed(2)} pitch=${c.pitch} → norm=${normRms.toFixed(3)} drive=${voiceDrive.toFixed(3)} speed=${speed.toFixed(5)} ${zero ? "STOP" : "RUN"}`
  );
}

if (!ok) {
  console.error("FAIL: speed threshold mismatch");
  process.exit(1);
}
console.log("OK: voice-driven speed curve");
