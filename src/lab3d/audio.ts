export type Sound = "fruit" | "shell" | "drop" | "balance" | "breeze" | "cut" | "success" | "retry"
  | "bell" | "squeeze" | "spring" | "pop" | "pluck";

export function createLabAudio(mute: HTMLButtonElement) {
  let context: AudioContext | undefined;
  let output: GainNode | undefined;
  const muted = () => mute.getAttribute("aria-pressed") === "true";

  function silence() {
    if (output && context) output.gain.setValueAtTime(muted() || document.hidden ? 0 : .65, context.currentTime);
  }
  mute.addEventListener("click", ()=>queueMicrotask(silence));
  window.addEventListener("storage",()=>queueMicrotask(silence));
  document.addEventListener("visibilitychange", silence);

  return (sound: Sound, strength=1) => {
    if (muted() || document.hidden || !window.AudioContext) return;
    try {
      context ??= new AudioContext();
      if (!output) {
        output = context.createGain();
        output.connect(context.destination);
        silence();
      }
      if (context.state === "suspended") void context.resume().catch(() => {});
    } catch { return; }
    const ctx = context, bus = output, now = ctx.currentTime;
    function note(shape: OscillatorType, hz: number, endHz: number, length: number, gain: number, delay = 0) {
      const osc = ctx.createOscillator(), envelope = ctx.createGain();
      const start = now + delay;
      osc.type = shape;
      osc.frequency.setValueAtTime(hz, start);
      osc.frequency.exponentialRampToValueAtTime(endHz, start + length);
      envelope.gain.setValueAtTime(.001, start);
      envelope.gain.exponentialRampToValueAtTime(gain, start + .008);
      envelope.gain.exponentialRampToValueAtTime(.001, start + length);
      osc.connect(envelope).connect(bus);
      osc.onended = () => { osc.disconnect(); envelope.disconnect(); };
      osc.start(start);
      osc.stop(start + length + .01);
    }
    function rustle(duration: number, frequency: number, volume: number) {
      const data = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * duration), ctx.sampleRate);
      const samples = data.getChannelData(0);
      for (let i = 0; i < samples.length; i++)
        samples[i] = (Math.random() * 2 - 1) * Math.sin(Math.PI * i / samples.length) * volume;
      const source = ctx.createBufferSource(), filter = ctx.createBiquadFilter();
      source.buffer = data;
      filter.type = "bandpass";
      filter.frequency.value = frequency;
      source.connect(filter).connect(bus);
      source.onended = () => { source.disconnect(); filter.disconnect(); };
      source.start();
    }
    switch (sound) {
      case "pluck": {
        const level=.085+.28*strength;
        note("sine",220,220,.66,level);
        note("sine",440,440,.34,level*.36);
        note("sine",660,660,.20,level*.16);
        break;
      }
      case "fruit": note("sine", 188, 78, .15, .39); break;
      case "shell": note("triangle", 730, 380, .085, .24); note("sine", 1040, 700, .07, .12, .09); break;
      case "drop": note("triangle", 230, 95, .12, .24); break;
      case "balance": note("sine", 880, 716, .23, .12); break;
      case "breeze": rustle(.48, 690, .15); break;
      case "cut": rustle(.19, 1800, .46); note("triangle", 520, 270, .07, .16, .17); break;
      case "bell":
        for (const delay of [0, .28]) {
          note("sine", 1318, 1300, .55, .19, delay);
          note("sine", 2637, 2590, .32, .08, delay);
        }
        break;
      case "squeeze": rustle(.24, 420, .22); note("sine", 240, 155, .18, .12); break;
      case "spring": note("sine", 190, 380, .18, .12); break;
      case "pop": note("sine", 420, 740, .12, .16); break;
      case "retry": note("sine", 370, 310, .18, .13); break;
      case "success": [523.25, 659.25, 784, 1046.5].forEach((f, i) => note("sine", f, f, .34, .17, i * .09)); break;
    }
  };
}
