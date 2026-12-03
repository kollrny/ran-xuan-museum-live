// Extend the original music box with session-local tracks supplied by its listener.
(() => {
  const audio = document.querySelector("#garden-audio"),
    box = document.querySelector("#music-box");
  const title = box.querySelector(".music-piece strong"),
    credit = box.querySelector(".music-piece small");
  const original = {
    title: title.textContent,
    credit: credit.textContent,
    url: audio.dataset.src,
  };
  const tracks = [original],
    controls = document.createElement("div");
  controls.className = "track-controls";
  controls.innerHTML =
    '<label>曲目 <select aria-label="选择曲目"></select></label><label>加入本机音乐 <input type="file" multiple accept="audio/*"></label>';
  box.append(controls);
  const list = controls.querySelector("select");
  list.add(new Option(original.title, 0));
  list.onchange = () => {
    audio.dataset.trackVersion = String((+audio.dataset.trackVersion || 0) + 1);
    const t = tracks[+list.value],
      playing = !audio.paused;
    audio.src = t.url;
    title.textContent = t.title;
    credit.textContent = t.credit;
    audio.load();
    if (playing) audio.play().catch(() => {});
  };
  controls.querySelector("input").onchange = (e) => {
    for (const f of e.target.files) {
      const t = {
        title: f.name.replace(/\.[^.]+$/, ""),
        credit: "本次会话 · 本机音乐",
        url: URL.createObjectURL(f),
      };
      list.add(new Option(t.title, tracks.length));
      tracks.push(t);
    }
    e.target.value = "";
  };
  addEventListener("pagehide", (e) => {
    if (!e.persisted)
      tracks.slice(1).forEach((t) => URL.revokeObjectURL(t.url));
  });
})();
