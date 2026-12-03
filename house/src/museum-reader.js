// Retain the museum's real routing, sessions and local data in its original page.
(() => {
  if (window.parent === window || !new URLSearchParams(location.search).has("inHouse")) return;
  const send = (type) => window.parent.postMessage({channel:"rx-museum",type},location.origin);
  const routes = new Set(["home","letters","for-her","photos","timeline","wishes","artifacts","manage"]);
  document.documentElement.dataset.inHouse = "true";
  window.addEventListener("message", (event) => {
    if (event.origin !== location.origin || event.source !== window.parent || event.data?.channel !== "rx-cottage") return;
    if (event.data.route === "music") { document.querySelector("#open-music")?.click(); send("navigated"); return; }
    if (!routes.has(event.data.route)) return;
    for (const dialog of document.querySelectorAll("dialog[open]")) dialog.close();
    go(event.data.route);
    send("navigated");
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !document.querySelector("dialog[open]")) send("close");
  });
  send("ready");
})();
