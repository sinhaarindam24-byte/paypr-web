const reels = [...document.querySelectorAll(".reel")].map((element) => ({
  element,
  video: element.querySelector("video"),
  button: element.querySelector(".sound-toggle"),
  visible: false,
  // With reduced motion switched on, nothing plays until it is tapped.
  paused: window.matchMedia("(prefers-reduced-motion: reduce)").matches,
}));

function setSound(reel, on) {
  reel.video.muted = !on;
  reel.button.classList.toggle("is-on", on);
  reel.button.setAttribute("aria-label", `Turn sound ${on ? "off" : "on"} for ${reel.video.getAttribute("aria-label")}`);
}

// A browser may refuse to autoplay (data saver, low power mode). The play badge then stays up.
function play(reel) {
  reel.video.play().catch(() => reel.element.classList.toggle("is-paused", reel.video.paused));
}

function togglePlayback(reel) {
  reel.paused = !reel.video.paused;
  if (reel.paused) reel.video.pause();
  else play(reel);
}

reels.forEach((reel) => {
  const { video, button, element } = reel;

  setSound(reel, false);
  element.classList.toggle("is-paused", reel.paused);
  video.addEventListener("play", () => element.classList.remove("is-paused"));
  video.addEventListener("pause", () => element.classList.add("is-paused"));

  video.addEventListener("click", () => togglePlayback(reel));
  video.addEventListener("keydown", (event) => {
    if (event.key !== "Enter" && event.key !== " ") return;
    event.preventDefault();
    togglePlayback(reel);
  });

  // Only one reel has sound at a time.
  button.addEventListener("click", () => {
    const on = video.muted;
    reels.forEach((other) => setSound(other, on && other === reel));
    if (on) {
      reel.paused = false;
      play(reel);
    }
  });
});

// Play the reels on screen; pause and silence the rest.
const observer = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      const reel = reels.find((item) => item.element === entry.target);
      reel.visible = entry.intersectionRatio >= 0.25;
      if (!reel.visible) {
        reel.video.pause();
        setSound(reel, false);
      } else if (!reel.paused) {
        play(reel);
      }
    });
  },
  { threshold: [0, 0.25] },
);
reels.forEach((reel) => observer.observe(reel.element));
