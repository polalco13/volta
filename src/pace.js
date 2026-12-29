const WINDOW_MS = 1500, LATE_MS = 25, SLOW_MS = 24, FAST_MS = 18, DIRE_MS = 45;

/** Hardware hints can lower the starting level, never raise it. Missing hints leave the decision to ride frames. */
export function startingQuality(previous, { hardwareConcurrency, deviceMemory }, maxTextureSize, mediumPixels) {
  const limited = hardwareConcurrency <= 4 || deviceMemory <= 4 || maxTextureSize <= 8192;
  // Auto cannot measure a ride until the opening flight ends. Use a smaller first picture on busy displays.
  const heavyOpening = !previous && hardwareConcurrency <= 8 && mediumPixels >= 1920 * 1080;
  return previous === 'low' || limited || heavyOpening ? 'low' : 'medium';
}

export class Pace {
  constructor() { this.wait = 0; this.retry = 15000; this.reset(); }
  clearWindow() { this.elapsed = this.frames = this.late = this.busy = 0; }
  reset() { this.clearWindow(); this.skip = 12; this.slow = this.fast = 0; }

  /** One visible ride frame. Returns a step between Low (0) and High (2). Busy frames count, but need longer to justify a drop. */
  frame(ms, level, calm) {
    if (this.skip) { this.skip--; return 0; }
    this.frames++;
    this.elapsed += ms;
    if (ms > LATE_MS) this.late++;
    if (!calm) this.busy++;
    if (this.elapsed < WINDOW_MS || this.frames < 12) return 0;

    const mean = this.elapsed / this.frames, late = this.late / this.frames, busy = this.busy > this.frames / 4;
    this.wait = Math.max(0, this.wait - this.elapsed);
    this.clearWindow();
    this.slow = mean > SLOW_MS || late >= .25 ? this.slow + 1 : 0;
    this.fast = !busy && mean < FAST_MS && late < .05 ? this.fast + 1 : 0;
    if (level > 0 && (mean > DIRE_MS || this.slow >= (busy ? 4 : 2))) {
      this.wait = this.retry;
      this.retry = Math.min(120000, this.retry * 2);
      this.reset();
      return -1;
    }
    if (level < 2 && !this.wait && this.fast >= 5) {
      this.reset();
      return 1;
    }
    return 0;
  }
}
