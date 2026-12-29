export class PoliceClips {
  constructor(sound) {
    this.sound = sound;
    this.clips = new Map();
  }

  get audible() {
    return this.sound.m && this.sound.vol > 0 && !this.sound.taping && !globalThis.document?.hidden;
  }

  load(id) {
    if (this.clips.has(id)) return this.clips.get(id);
    if (!this.audible) return;
    const { c } = this.sound.m;
    const clip = fetch(`./data/voices/police-${id}.mp3`).then(async response => {
      if (response.ok) return c.decodeAudioData(await response.arrayBuffer());
    }).catch(() => null);
    this.clips.set(id, clip);
    return clip;
  }

  async play(id) {
    this.stop();
    if (!this.audible) return;
    const { m } = this.sound, start = performance.now();
    const request = this.request = {};
    const buffer = await this.load(id);
    if (request !== this.request) return;
    this.request = null;
    if (!buffer || !this.audible || m !== this.sound.m || performance.now() - start > 600) return;
    const source = this.source = m.c.createBufferSource();
    source.buffer = buffer;
    source.connect(m.ui);
    source.onended = this.stop;
    document.addEventListener('visibilitychange', this.stop);
    this.duck();
    source.start();
  }

  duck() {
    if (!this.source || this.receiver || !this.radio?.on || !this.radio.receiver) return;
    this.receiver = this.radio.receiver;
    this.receiver.volume(this.radio.volume * .23);
  }

  stop = () => {
    this.request = null;
    if (!this.source) return;
    document.removeEventListener('visibilitychange', this.stop);
    this.source.onended = null;
    this.source.stop();
    this.source.disconnect();
    this.source = null;
    this.receiver?.volume(this.radio.volume);
    this.receiver = null;
  };
}
