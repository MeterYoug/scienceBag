import { byId } from "./dom";
import { soundMuted, rememberMute, watchMute } from "./sound-preference";

export function createVoice<Cue extends string>(assets: string, clips: Record<Cue, string>, sharedAssets = assets) {
  const player = new Audio();
  player.preload = "none";
  const play = byId<HTMLButtonElement>("play-voice");
  const label = byId("play-label");
  const mute = byId<HTMLButtonElement>("mute-voice");
  player.muted=soundMuted();
  mute.setAttribute("aria-pressed",String(player.muted));
  play.disabled=player.muted;
  if(player.muted)label.textContent="已静音";
  const transcriptToggle = byId<HTMLButtonElement>("voice");
  const transcript = byId("transcript");
  const message = byId("audio-message");
  let prompt: readonly Cue[] = [];
  let source: "prompt" | "word" | null = null;
  let request = 0;

  function stop(): void {
    request++;
    player.onended = null;
    player.onerror = null;
    player.pause();
    source = null;
    play.removeAttribute("data-speaking");
    label.textContent = player.muted ? "已静音" : "听提示";
  }

  function speak(ids: readonly Cue[], kind: "prompt" | "word"): void {
    stop();
    message.hidden = true;
    if (!ids.length || player.muted || document.hidden) return;
    const ticket = request;
    let index = 0;
    source = kind;

    function failed(blocked: boolean): void {
      if (ticket !== request) return;
      stop();
      label.textContent = blocked ? "点我听" : "再试试";
      message.textContent = blocked ? "点一下小喇叭，就能听到提示。" : "这段声音暂时没播出来，可以看文字或再点一次。";
      message.hidden = false;
      if (!blocked && kind === "prompt") {
        transcript.hidden = false;
        transcriptToggle.setAttribute("aria-expanded", "true");
      }
    }

    function next(): void {
      if (ticket !== request) return;
      if (index === ids.length) {
        stop();
        return;
      }
      const cue = ids[index++];
      player.src = `${cue.startsWith("shared") ? sharedAssets : assets}audio/${cue}.mp3`;
      player.onended = () => { if (player.ended) next(); };
      player.onerror = () => { if (player.error) failed(false); };
      void player.play().then(() => {
        if (ticket !== request || kind !== "prompt") return;
        play.setAttribute("data-speaking", "");
        label.textContent = "停一下";
      }).catch((error: DOMException) => failed(error.name === "NotAllowedError"));
    }
    next();
  }

  play.addEventListener("click", () => {
    if (source === "prompt" && !player.paused) stop();
    else speak(prompt, "prompt");
  });
  mute.addEventListener("click", () => {
    player.muted = !player.muted;
    rememberMute(player.muted);
    mute.setAttribute("aria-pressed", String(player.muted));
    play.disabled = player.muted;
    if (player.muted) {
      stop();
      message.hidden = true;
    } else {
      speak(prompt, "prompt");
    }
  });
  watchMute(value=>{
    if(player.muted===value)return;
    player.muted=value;play.disabled=value;
    mute.setAttribute("aria-pressed",String(value));stop();
  });
  transcriptToggle.addEventListener("click", () => {
    transcript.hidden = !transcript.hidden;
    transcriptToggle.setAttribute("aria-expanded", String(!transcript.hidden));
  });
  document.addEventListener("visibilitychange", () => { if (document.hidden) stop(); });
  window.addEventListener("pagehide", stop);

  return {
    setPrompt(ids: readonly Cue[], playImmediately = true): void {
      prompt = ids;
      transcript.textContent = ids.map(id => clips[id]).join("");
      if (playImmediately) speak(ids, "prompt");
      else {
        stop();
        message.hidden = true;
      }
    },
    explain(id: Cue): void {
      if (!player.muted) speak([id], "word");
    },
    stop
  };
}
