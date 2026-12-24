const reels = [...document.querySelectorAll(".reel")];

reels.forEach((reel) => {
  const video = reel.querySelector("video");
  const button = reel.querySelector(".sound-toggle");

  button.addEventListener("click", () => {
    video.muted = !video.muted;
    button.setAttribute("aria-pressed", String(!video.muted));
    button.setAttribute("aria-label", `${video.muted ? "Unmute" : "Mute"} ${video.getAttribute("aria-label")}`);
    button.textContent = video.muted ? "Unmute" : "Mute";
  });

  video.addEventListener("play", () => {
    reels.forEach((otherReel) => {
      const otherVideo = otherReel.querySelector("video");
      if (otherVideo !== video) otherVideo.pause();
    });
  });
});
