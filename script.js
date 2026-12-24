const HOLD = 1000; // how long each reel rests before the next one slides in
const SLIDE = 600; // matches the transition in styles.css

const icon = (name, paths) => `<svg class="${name}" viewBox="0 0 24 24" aria-hidden="true">${paths}</svg>`;
const speaker = '<path d="M11 5 6.5 9H3v6h3.5L11 19z"/>';

const stage = document.querySelector(".stage");
const stillMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
let current = 0;
let watching = false; // true after a tap: rotation waits until the reel ends
let onScreen = false;
let timer;

const reels = [...stage.querySelectorAll(".reel")].map((element) => {
  element.insertAdjacentHTML(
    "beforeend",
    `<span class="play-badge" aria-hidden="true">${icon("", '<path d="M8 5.5v13l11-6.5z"/>')}</span>
     <button class="sound-toggle" type="button">${icon("icon-off", speaker + '<path d="m16 9.5 5 5M21 9.5l-5 5"/>')}${icon("icon-on", speaker + '<path d="M15 9a4.2 4.2 0 0 1 0 6M17.8 6.2a8.2 8.2 0 0 1 0 11.6"/>')}</button>`,
  );
  return { element, video: element.querySelector("video"), button: element.querySelector(".sound-toggle") };
});

function setSound(reel, on) {
  reel.video.muted = !on;
  reel.button.classList.toggle("is-on", on);
  reel.button.setAttribute("aria-label", `Turn sound ${on ? "off" : "on"} for ${reel.video.getAttribute("aria-label")}`);
}

// A browser may refuse to autoplay (low power mode). The play badge then shows.
function play(reel) {
  reel.video.loop = !watching; // a watched reel must be able to end
  reel.video.play().catch(() => reel.element.classList.toggle("is-paused", reel.video.paused));
}

function schedule() {
  clearTimeout(timer);
  if (watching || !onScreen || document.hidden || stillMotion) return;
  timer = setTimeout(() => go(1), HOLD + SLIDE);
}

function activate() {
  const count = reels.length;
  reels.forEach((reel, i) => {
    const active = i === current;
    // 0 is the current card, -1 the one that just left, 1 and up are waiting on the right.
    let slot = (i - current + count) % count;
    if (slot === count - 1) slot = -1;
    // A card moving from one end of the queue to the other jumps there unseen.
    reel.element.classList.toggle("no-slide", Math.abs(slot - (reel.slot ?? slot)) > 2);
    reel.slot = slot;
    reel.element.style.setProperty("--slot", slot);
    reel.element.classList.toggle("is-current", active);
    reel.element.classList.toggle("is-past", slot < 0);
    reel.video.tabIndex = active ? 0 : -1;
    if (!active) {
      reel.video.pause();
      setSound(reel, false);
    }
  });
  // Have the next reel ready before it slides in.
  reels[(current + 1) % count].video.preload = "auto";
  if (onScreen && !document.hidden) play(reels[current]);
}

function go(step) {
  watching = false;
  current = (current + step + reels.length) % reels.length;
  reels[current].video.currentTime = 0.1;
  activate();
  schedule();
}

// Stop rotating and play the current reel from the start.
function watch(reel) {
  watching = true;
  clearTimeout(timer);
  reel.video.currentTime = 0;
  play(reel);
}

function resume() {
  watching = false;
  setSound(reels[current], false);
  play(reels[current]);
  schedule();
}

let startX = null;
let swiped = false;
stage.addEventListener("pointerdown", (event) => {
  startX = event.clientX;
  swiped = false;
});
stage.addEventListener("pointerup", (event) => {
  const moved = startX === null ? 0 : event.clientX - startX;
  startX = null;
  if (Math.abs(moved) < 40) return;
  swiped = true;
  go(moved < 0 ? 1 : -1);
});

reels.forEach((reel) => {
  const { video, button, element } = reel;
  setSound(reel, false);
  video.addEventListener("play", () => element.classList.remove("is-paused"));
  video.addEventListener("pause", () => {
    if (element.classList.contains("is-current") && !video.ended) element.classList.add("is-paused");
  });
  video.addEventListener("ended", () => (stillMotion || onScreen) && go(1));

  // First tap: watch. Second tap: back to rotating.
  const tap = () => {
    if (swiped) return;
    const index = reels.indexOf(reel);
    if (index !== current) {
      // A tap on a peeking card brings it in and plays it.
      go(index - current);
      watch(reel);
    } else if (watching && !video.paused) resume();
    else watch(reel);
  };
  video.addEventListener("click", tap);
  video.addEventListener("keydown", (event) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      tap();
    } else if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
      go(event.key === "ArrowRight" ? 1 : -1);
      reels[current].video.focus();
    }
  });

  button.addEventListener("click", () => {
    const on = video.muted;
    if (on && !watching) watch(reel);
    setSound(reel, on);
    if (on && video.paused) play(reel);
  });
});

function setOnScreen(visible) {
  onScreen = visible;
  if (visible) {
    play(reels[current]);
    schedule();
  } else {
    clearTimeout(timer);
    watching = false;
    reels[current].video.pause();
    setSound(reels[current], false);
  }
}

activate();
new IntersectionObserver(([entry]) => setOnScreen(entry.intersectionRatio >= 0.4), { threshold: [0, 0.4] }).observe(stage);
document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    clearTimeout(timer);
    reels[current].video.pause();
  } else if (onScreen) {
    play(reels[current]);
    schedule();
  }
});
