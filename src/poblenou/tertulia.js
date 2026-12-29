const bernat = 'bernat', jordi = 'jordi';

export const tertulia = [
  [0,bernat,'Bienvenidos una semana más a La Tertulia de Itnig.','Welcome back to La Tertulia de Itnig.'],
  [2.64,bernat,'Esta semana estamos Jordi Romero y yo, solo. ¿Qué tal, Jordi?', 'This week it’s just Jordi Romero and me. How are you, Jordi?'],
  [6.28,jordi,'Muy bien. Hacía tiempo.', 'Great. It’s been a while.'],
  [7.54,bernat,'Hacía tiempo, sí.', 'It has, yeah.'],

  [8.9,bernat,'Oye, Jordi, se ha publicado por ahí que estamos levantando pasta.', 'Hey Jordi, apparently the press says we’re raising money.'],
  [14.78,jordi,'Sí.', 'Yeah.'],
  [15.52,bernat,'Qué buena noticia, ¿no?', 'Great news, right?'],
  [16.3,jordi,'Nos llevamos una sorpresa. Nosotros salimos en Bloomberg el otro día.', 'It surprised us! We were in Bloomberg the other day.'],
  [19.25,jordi,'Y luego a raíz de salir en Bloomberg hemos salido en otros medios.', 'Then other outlets picked up the story.'],

  [22.5,jordi,'Eso no es nada nuevo.', 'That’s nothing new.'],
  [23.49,bernat,'O sea, nunca hacemos fundraising, siempre hacemos not fundraising.', 'We never do fundraising. We do “not fundraising.”'],
  [26.3,jordi,'Sí, siempre hablamos con inversores, con más o menos intensidad.', 'We’re always talking to investors, sometimes more, sometimes less.'],
  [29.9,jordi,'Pero siempre hablamos con inversores porque nos interesa saber cómo está el mercado.', 'We keep talking because we want to know how the market’s doing.'],

  [33.1,bernat,'Es un momento extremamente jodido para el software en general, ¿no?', 'It’s a pretty brutal time for software in general, right?'],
  [38.79,jordi,'Claro, pero no somos software, somos IA.', 'Sure, but we’re not software. We’re AI.'],
  [41.39,bernat,'Exacto.', 'Exactly.'],

  [42.8,jordi,'Doscientos millones a dos billion quizá es una muy buena operación.', 'Two hundred million at a two billion valuation could be a great deal.'],
  [47.85,jordi,'Depende del contrato, quizás una muy mala operación.', 'Depending on the contract, it could be terrible.'],
  [50.04,bernat,'Se simplifican mucho las noticias de las rondas.', 'The headlines oversimplify these rounds.'],
  [52.16,jordi,'No, porque es muy aburrido. La letra pequeña del contrato es muy aburrida.', 'Because it’s boring. The small print is really boring.'],

  [55.6,jordi,'Tiene muy buena pinta. Con más intensidad, pero muy buena pinta.', 'It looks good. More intense, but really good.'],
  [59.82,bernat,'Bien. Intensidad bienvenida siempre. Pues nada, Jordi, lo dejamos aquí.', 'We always welcome intensity! Let’s leave it there, Jordi.'],
  [63.84,jordi,'Volvemos a trabajar.', 'Back to work.'],
];

/** The recording is one continuous track. Drive speaker changes from the audio clock, not the frame rate. */
export class Tertulia {
  constructor(sound,buffer) {
    this.cue = -1;
    this.time = 0;
    this.duration = buffer?.duration ?? 65.5;
    if (!buffer || !sound.m) return;
    const c = sound.c;
    this.source = c.createBufferSource();
    this.source.buffer = buffer;
    this.volume = c.createGain();
    this.gain = this.volume.gain.value = 0;
    const meter = c.createAnalyser();
    meter.fftSize = 256;
    const samples = new Float32Array(meter.fftSize);
    this.loud = () => {
      meter.getFloatTimeDomainData(samples);
      let peak = 0;
      for (const v of samples) peak = Math.max(peak,Math.abs(v));
      return Math.min(1,peak*2.7);
    };
    this.source.connect(meter).connect(this.volume).connect(sound.m.ui);
    this.start = c.currentTime;
    this.source.start(this.start);
  }

  update(dt,gain) {
    if (this.source) {
      const now = this.source.context.currentTime;
      this.time = now-this.start;
      if (Math.abs(gain-this.gain)>.02) {
        this.volume.gain.setTargetAtTime(gain,now,.08);
        this.gain = gain;
      }
    } else this.time += dt;
    while (this.time>=tertulia[this.cue+1]?.[0]) this.cue++;
  }

  stop() {
    this.source?.stop();
    this.volume?.disconnect();
  }
}
