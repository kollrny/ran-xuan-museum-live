// Pass playback of the museum's bundled track between the museum page and the cottage reader.
(() => {
  const audio = document.querySelector("#garden-audio"),
    key = "rx-cottage-audio-handoff";
  const save = () => {
    try {
      const local =
        +document.querySelector(".track-controls select").value !== 0;
      if (local || (!audio.currentTime && audio.paused)) {
        sessionStorage.removeItem(key);
        return;
      }
      sessionStorage.setItem(
        key,
        JSON.stringify({
          time: audio.currentTime,
          volume: audio.volume,
          playing: !audio.paused,
          at: Date.now(),
        }),
      );
    } catch {}
  };
  document.addEventListener(
    "click",
    (e) => {
      if (e.target.closest('a[href="cottage/index.html"]')) save();
    },
    true,
  );
  document.addEventListener("cottage-music-handoff", save);
  try {
    const text = sessionStorage.getItem(key);
    if (!text) return;
    sessionStorage.removeItem(key);
    const snapshot = JSON.parse(text);
    if (
      !Number.isFinite(snapshot.at) ||
      Date.now() - snapshot.at > 120000 ||
      !Number.isFinite(snapshot.time)
    )
      return;
    audio.volume = Math.max(0, Math.min(1, snapshot.volume));
    audio.src = audio.dataset.src;
    audio.addEventListener(
      "loadedmetadata",
      () => {
        audio.currentTime = Math.min(
          snapshot.time,
          audio.duration || snapshot.time,
        );
        if (snapshot.playing)
          audio.play().catch(() => {
            document.querySelector("#music-status").textContent =
              "点播放，继续刚才的音乐。";
          });
      },
      { once: true },
    );
    audio.load();
  } catch {}
})();
