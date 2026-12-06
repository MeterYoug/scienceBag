import {soundMuted,rememberMute,soundPreferenceKey} from "../sound-preference";

export function createBagAudio(button?: HTMLButtonElement) {
  let muted = false;
  let context: AudioContext | undefined;
  let output: GainNode | undefined;
  let lastTick = -Infinity;

  function sync() {
    muted=soundMuted();
    display();
  }
  function display() {
    const label = muted ? "开启书包音效" : "静音书包音效";
    button?.setAttribute("aria-pressed", String(muted));
    button?.setAttribute("aria-label", label);
    button?.setAttribute("title", label);
    if (context && output) output.gain.value = muted || document.hidden ? 0 : 1;
  }
  function start() {
    if (muted || document.hidden || (navigator.userActivation && !navigator.userActivation.hasBeenActive)) return;
    try {
      if (!context) {
        context = new AudioContext();
        output = context.createGain();
        output.connect(context.destination);
      }
      if (context.state === "suspended") void context.resume().catch(() => {});
      return context;
    } catch { return; }
  }
  function tone(ctx: AudioContext, type: OscillatorType, from: number, to: number,
                duration: number, volume: number, delay = 0) {
    const time = ctx.currentTime + delay;
    const oscillator = ctx.createOscillator(), envelope = ctx.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(from, time);
    oscillator.frequency.exponentialRampToValueAtTime(to, time + duration);
    envelope.gain.setValueAtTime(.0001, time);
    envelope.gain.exponentialRampToValueAtTime(volume, time + .005);
    envelope.gain.exponentialRampToValueAtTime(.0001, time + duration);
    oscillator.connect(envelope).connect(output!);
    oscillator.onended = () => { oscillator.disconnect(); envelope.disconnect(); };
    oscillator.start(time);
    oscillator.stop(time + duration + .008);
  }
  function zip(open: boolean) {
    const ctx = start();
    if (!ctx) return;
    for (let i = 0; i < 10; i++) {
      const pitch = open ? 440 + 74 * i : 1120 - 70 * i;
      tone(ctx, "triangle", pitch, pitch * .72, .037, .045, .018 * i);
    }
  }
  button?.addEventListener("click", () => {
    muted = !muted;
    rememberMute(muted);
    display();
    if (!muted) { const ctx = start(); if (ctx) tone(ctx, "sine", 520, 650, .08, .05); }
  });
  document.addEventListener("visibilitychange", display);
  window.addEventListener("pageshow", sync);
  window.addEventListener("storage", event => { if (event.key === null || event.key === soundPreferenceKey) sync(); });
  sync();
  return {
    zipOpen: () => zip(true),
    zipClose: () => zip(false),
    paper() {
      const ctx = start();
      if (!ctx) return;
      const duration = .19, now = ctx.currentTime;
      const noise = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * duration), ctx.sampleRate);
      const samples = noise.getChannelData(0);
      for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
      const source = ctx.createBufferSource(), filter = ctx.createBiquadFilter(), gain = ctx.createGain();
      source.buffer = noise;
      filter.type = "bandpass";
      filter.frequency.setValueAtTime(2400, now);
      filter.frequency.exponentialRampToValueAtTime(760, now + duration);
      gain.gain.setValueAtTime(.001, now);
      gain.gain.exponentialRampToValueAtTime(.16, now + .035);
      gain.gain.exponentialRampToValueAtTime(.001, now + duration);
      source.connect(filter).connect(gain).connect(output!);
      source.onended = () => { source.disconnect(); filter.disconnect(); gain.disconnect(); };
      source.start();
    },
    tick() {
      if (performance.now() - lastTick < 85) return;
      const ctx = start();
      if (ctx) { lastTick = performance.now(); tone(ctx, "sine", 540, 670, .043, .033); }
    },
    pull() {
      const ctx = start();
      if (!ctx) return;
      tone(ctx, "triangle", 280, 470, .14, .055);
      tone(ctx, "sine", 610, 890, .10, .04, .26);
      tone(ctx, "triangle", 880, 420, .09, .03, .33);
    }
  };
}
