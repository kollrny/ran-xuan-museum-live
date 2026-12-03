// The museum owns reading, note edits, wishes, and the single audio element.
(() => {
  if (parent === window || !new URLSearchParams(location.search).has("cottage"))
    return;
  const local = location.protocol === "file:";
  if (
    !local &&
    new URL(document.referrer || location.href).origin !== location.origin
  )
    return;
  const send = (type, detail = {}) =>
    parent.postMessage(
      { channel: "rx-museum", type, ...detail },
      local ? "*" : location.origin,
    );
  document.documentElement.classList.add("cottage-reader");
  const audio = document.querySelector("#garden-audio");
  const musicState = () =>
    send("music", { playing: !audio.paused && !audio.ended });
  for (const event of ["play", "pause", "ended", "error", "emptied"])
    audio.addEventListener(event, musicState);
  function eventPage(record) {
    resetWeekFilters();
    go("timeline");
    selectWeek(
      record.date.slice(5, 7),
      Math.min(4, Math.ceil(+record.date.slice(8) / 7)),
    );
    const heading = [...app.querySelectorAll(".day-scene h2")].find(
      (h) => h.textContent === record.title,
    );
    heading
      ?.closest("article")
      ?.scrollIntoView({ behavior: "instant", block: "start" });
    openStory(record.id);
  }
  addEventListener("message", (e) => {
    if (
      e.source !== parent ||
      e.origin !== (local ? "null" : location.origin) ||
      e.data?.channel !== "rx-cottage"
    )
      return;
    const { action, id } = e.data;
    if (action === "return") {
      document.dispatchEvent(new Event("cottage-music-handoff"));
      send("returned");
      return;
    }
    send("ack");
    for (const d of document.querySelectorAll("dialog[open]")) d.close();
    if (action === "dismiss") return;
    document.body.dataset.cottageAction = action;
    if (action === "music") {
      document.querySelector("#open-music").click();
      musicState();
    } else if (
      action === "letter" &&
      letters.some((l) => l.id === id && l.paragraphs.length)
    ) {
      go("read", id);
    } else if (
      action === "photo" &&
      Number.isInteger(id) &&
      id >= 0 &&
      id < captions.length
    ) {
      go("photos");
      app.querySelector('[data-photo="' + id + '"]')?.click();
    } else if (action === "clock") {
      go("home");
      document
        .querySelector(".relationship-note")
        ?.scrollIntoView({ behavior: "instant" });
    } else if (action === "saved" || action === "recent") {
      go("timeline");
      showCottageShelf(action, eventPage);
    } else if (["featured", "record"].includes(action)) {
      const ordered = days.slice().sort((a, b) => b.date.localeCompare(a.date));
      const rec =
        action === "record"
          ? days.find((x) => x.id === id)
          : action === "recent"
            ? ordered[0]
            : days.find((x) => x.date === "2026-09-26") || ordered[0];
      if (rec) eventPage(rec);
      else go("timeline");
    } else {
      const routes = {
        letters: "letters",
        notes: "for-her",
        album: "photos",
        collection: "artifacts",
        wishes: "wishes",
        timeline: "timeline",
        manage: "manage",
      };
      if (routes[action]) go(routes[action]);
    }
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !document.querySelector("dialog[open]"))
      send("close");
  });
  send("ready");
})();
