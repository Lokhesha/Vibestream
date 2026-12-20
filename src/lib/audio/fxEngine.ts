export interface FxParameters {
  bassGain: number;
  reverbMix: number;
}

type PitchAwareAudio = HTMLAudioElement & {
  preservesPitch?: boolean;
  webkitPreservesPitch?: boolean;
};

type WindowWithWebkitAudio = Window & typeof globalThis & {
  webkitAudioContext?: typeof AudioContext;
};

export class AudioFxEngine {
  private readonly audio: HTMLAudioElement;
  private readonly context: AudioContext;
  private readonly bassFilter: BiquadFilterNode;
  private readonly dryGain: GainNode;
  private readonly wetGain: GainNode;
  private readonly reverb: ConvolverNode;
  private readonly compressor: DynamicsCompressorNode;
  private readonly analyser: AnalyserNode;

  constructor(audio: HTMLAudioElement) {
    this.audio = audio;
    const AudioContextConstructor = window.AudioContext ?? (window as WindowWithWebkitAudio).webkitAudioContext;
    if (!AudioContextConstructor) throw new Error("Web Audio API is unavailable.");

    this.context = new AudioContextConstructor();
    const source = this.context.createMediaElementSource(audio);
    this.bassFilter = this.context.createBiquadFilter();
    this.bassFilter.type = "lowshelf";
    this.bassFilter.frequency.value = 90;
    this.dryGain = this.context.createGain();
    this.wetGain = this.context.createGain();
    this.reverb = this.context.createConvolver();
    this.reverb.buffer = this.createImpulseResponse();
    this.compressor = this.context.createDynamicsCompressor();
    this.compressor.threshold.value = -12;
    this.compressor.knee.value = 24;
    this.compressor.ratio.value = 10;
    this.compressor.attack.value = 0.003;
    this.compressor.release.value = 0.25;
    this.analyser = this.context.createAnalyser();
    // Keep enough frequency resolution to catch kick/bass transients without
    // making the visualizer jitter on every individual sample.
    this.analyser.fftSize = 512;
    this.analyser.smoothingTimeConstant = 0.42;

    source.connect(this.bassFilter);
    this.bassFilter.connect(this.dryGain);
    this.bassFilter.connect(this.reverb);
    this.reverb.connect(this.wetGain);
    this.dryGain.connect(this.compressor);
    this.wetGain.connect(this.compressor);
    this.compressor.connect(this.analyser);
    this.analyser.connect(this.context.destination);
  }

  private createImpulseResponse() {
    const length = Math.floor(this.context.sampleRate * 2.2);
    const buffer = this.context.createBuffer(2, length, this.context.sampleRate);
    for (let channel = 0; channel < buffer.numberOfChannels; channel += 1) {
      const data = buffer.getChannelData(channel);
      for (let index = 0; index < length; index += 1) {
        const decay = Math.pow(1 - index / length, 2.6);
        const stereoShift = channel === 0 ? 0.0007 : 0.0011;
        data[index] = (Math.random() * 2 - 1) * decay * (1 - stereoShift * index);
      }
    }
    return buffer;
  }

  setParameters({ bassGain, reverbMix }: FxParameters) {
    this.bassFilter.gain.setTargetAtTime(Math.min(14, Math.max(0, bassGain)), this.context.currentTime, 0.015);
    this.wetGain.gain.setTargetAtTime(Math.min(0.75, Math.max(0, reverbMix)), this.context.currentTime, 0.015);
    this.dryGain.gain.setTargetAtTime(1, this.context.currentTime, 0.015);
  }

  setPlaybackRate(rate: number) {
    const nextRate = Math.min(1.35, Math.max(0.75, rate));
    this.audio.playbackRate = nextRate;
    const pitchAwareAudio = this.audio as PitchAwareAudio;
    if (typeof pitchAwareAudio.preservesPitch === "boolean") pitchAwareAudio.preservesPitch = false;
    if (typeof pitchAwareAudio.webkitPreservesPitch === "boolean") pitchAwareAudio.webkitPreservesPitch = false;
  }

  resume() {
    if (this.context.state === "suspended") void this.context.resume();
  }

  getAnalyser() {
    return this.analyser;
  }
}

const engineCache = new WeakMap<HTMLAudioElement, AudioFxEngine>();

export function getAudioFxEngine(audio: HTMLAudioElement) {
  const existing = engineCache.get(audio);
  if (existing) return existing;
  try {
    const engine = new AudioFxEngine(audio);
    engineCache.set(audio, engine);
    return engine;
  } catch {
    return null;
  }
}
