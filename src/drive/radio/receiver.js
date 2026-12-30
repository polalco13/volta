export class Receiver {
  constructor(sound, ended, failed) {
    const c = this.context = sound.c;
    this.level = c.createGain();
    this.meter = c.createAnalyser();
    this.meter.fftSize = 64;
    this.bands = new Uint8Array(this.meter.frequencyBinCount);
    this.meter.connect(this.level);
    if (sound.m) this.level.connect(sound.m.ui);
    else sound.cooked.then(() => this.level.connect(sound.m.ui));
    this.ended = ended;
    this.failed = failed;
    this.noise = c.createBuffer(1, 8192, 16000);
    const samples = this.noise.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = (Math.random() - .5) * .14;
  }

  get elapsed() { return this.source ? this.context.currentTime - this.start : 0; }

  volume(value) { this.level.gain.setTargetAtTime(value, this.context.currentTime, .02); }

  stop() {
    clearTimeout(this.cue);
    this.queued = null;
    this.request?.abort();
    this.hiss?.stop();
    this.hiss = null;
    if (!this.source) return;
    this.source.onended = null;
    this.source.stop();
    this.source.disconnect();
    this.source = null;
  }

  async decode(track, signal) {
    const response = await fetch('./data/radio/' + track.file, { signal });
    if (!response.ok) throw new Error(response.statusText);
    const bytes = await response.arrayBuffer();
    if (!signal.aborted) return this.context.decodeAudioData(bytes);
  }

  async play(station, tuning) {
    const queued = this.queued;
    this.stop();
    const c = this.context;
    if (!station || tuning) {
      const hiss = this.hiss = c.createBufferSource();
      hiss.buffer = this.noise;
      hiss.loop = true;
      hiss.connect(this.meter);
      hiss.start();
      if (!station) return;
      hiss.stop(c.currentTime + .13);
    }
    const offset = station.tune();
    this.request = new AbortController();
    const { signal } = this.request;
    try {
      const buffer = queued?.track === station.track ? queued.buffer : await this.decode(station.track, signal);
      if (signal.aborted) return;
      const source = this.source = c.createBufferSource();
      source.buffer = buffer;
      source.connect(this.meter);
      source.onended = this.ended;
      this.start = c.currentTime - offset;
      station.start = performance.now() / 1000 - offset;
      source.start(0, offset);
      const track = station.tracks[(station.index + 1) % station.tracks.length];
      if (track === station.track) {
        this.queued = { track, buffer };
        return;
      }
      this.cue = setTimeout(async () => {
        const buffer = await this.decode(track, signal).catch(() => null);
        if (buffer && !signal.aborted) this.queued = { track, buffer };
      }, Math.max(0, buffer.duration - offset - 6) * 1000);
    } catch { if (!signal.aborted) this.failed(); }
  }

  spectrum() {
    this.meter.getByteFrequencyData(this.bands);
    return this.bands;
  }
}
