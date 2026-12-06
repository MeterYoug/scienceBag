// Open the built rabbit lesson or single-file sample in Playwright CLI, then run
// playwright-cli run-code --filename scripts/test-rabbit-replay.js
async (page,snapshot) => {
  const errors = [];
  page.on("console", message => {
    if (message.type() === "error") errors.push(message.text() + " " + message.location().url);
  });
  page.on("pageerror", error => errors.push(error.message));
  await page.addInitScript(() => {
    const events = window.rabbitAudioEvents = [];
    const names = new Map();
    const OriginalAudio = window.Audio;
    window.Audio = class extends OriginalAudio {
      constructor() {
        super();
        for (const type of ["playing", "ended"]) {
          this.addEventListener(type, () => {
            // The standalone media table is in the DOM by the time playback starts.
            if (this.src.startsWith("data:") && !names.size) {
              const media = JSON.parse(document.getElementById("rabbit-media").textContent);
              for (const [name, url] of Object.entries(media)) names.set(url, name);
            }
            const file = (names.get(this.src) || this.src).split("/").pop();
            events.push({type, file});
          });
        }
      }
    };
  });
  for (const scrub of [false, true]) {
    await page.reload();
    for (const selector of ["#clue", "#marker", "#main-action", "[data-part=ears]", "#main-action"]) {
      await page.locator(selector).click();
    }
    await page.waitForFunction(() => window.rabbitAudioEvents.some(e => e.file === "slow.mp3" && e.type === "playing"));
    if (scrub) await page.locator('[data-frame="38"]').click();
    await page.waitForFunction(() => window.rabbitAudioEvents.some(e => e.file === "checkFeet.mp3" && e.type === "playing"));
    const sequence = await page.evaluate(() => window.rabbitAudioEvents
      .filter(e => ["slow.mp3", "checkFeet.mp3"].includes(e.file))
      .map(e => e.file + ":" + e.type));
    if (sequence.join(",") !== "slow.mp3:playing,slow.mp3:ended,checkFeet.mp3:playing") {
      throw new Error("Replay narration interrupted: " + sequence.join(", "));
    }
    const frame = await page.locator("#scrub").inputValue();
    if (frame !== (scrub ? "38" : "100")) throw new Error("Question started at frame " + frame);
  }
  await page.locator('[data-part="legs"]').click();await page.locator("#main-action").click();
  await page.locator("#scrub").fill("71");await page.locator("#scrub").focus();await page.keyboard.press("ArrowRight");
  if(await page.locator("#scrub").inputValue()!=="72")throw Error("Single-frame stepping failed");
  await page.locator("#main-action").click();await page.locator("#notes[open] .photo button").first().click();
  if(await page.locator("#scrub").inputValue()!=="72")throw Error("Stored photo lost its frame");
  await page.locator("#playback").click();await page.waitForFunction(()=>Number(document.querySelector("#scrub").value)>4);
  await page.emulateMedia({reducedMotion:"reduce"});
  const stopped=await page.locator("#scrub").inputValue();await page.waitForTimeout(200);
  if(await page.locator("#scrub").inputValue()!==stopped)throw Error("Reduced motion did not stop playback");
  await page.reload();await page.locator("#mute").click();
  for(const selector of ["#clue","#marker","#main-action","[data-part=legs]","#main-action"])await page.locator(selector).click();
  if(await page.locator("#scrub").inputValue()!=="38"||await page.locator("#stops img:visible").count()!==3)throw Error("Instant three-frame study missing");
  await page.locator('[data-frame="100"]').click();if(snapshot)await snapshot(page,5,"rabbit");
  await page.locator("#playback").click();
  if(await page.locator("#scrub").inputValue()!=="17")throw Error("Frame replay did not wrap to crouch");
  if (errors.length) throw Error(errors.join("\n"));
  console.log("Rabbit narration, stepping, shutter, stored replay, mid-flight preference and three instant poses passed");
}
