function showCottageShelf(kind, openEvent) {
  const saved = kind === "saved";
  const heading = document.createElement("h1");
  heading.textContent = saved ? "珍藏的回忆" : "最近添加";
  const section = document.createElement("section");
  section.className = "cottage-shelf";
  section.append(heading);
  function entry(title, date, fn) {
    const b = document.createElement("button"),
      t = document.createElement("strong"),
      d = document.createElement("small");
    b.type = "button";
    t.textContent = title;
    d.textContent = date;
    b.append(t, d);
    b.onclick = fn;
    section.append(b);
  }
  if (saved) {
    const rows = days.filter((d) => keeps.includes(d.id));
    for (const r of rows) entry(r.title, r.date, () => openEvent(r));
    if (!rows.length) {
      const p = document.createElement("p");
      p.textContent = "你在「我们的日子」收藏的记录会放在这里。";
      section.append(p);
    }
    entry("去藏品区", "十只展柜", () => go("artifacts"));
  } else {
    const wishes = readStore("rx-wishes", []);
    let rows = Array.isArray(wishes)
      ? wishes
          .filter(
            (w) =>
              typeof w?.text === "string" &&
              Number.isFinite(Date.parse(w.created)),
          )
          .sort((a, b) => Date.parse(b.created) - Date.parse(a.created))
      : [];
    for (const w of rows.slice(0, 10))
      entry(
        w.text,
        "加入愿望册 · " +
          new Date(w.created).toLocaleDateString("zh-CN", {
            timeZone: "Asia/Shanghai",
          }),
        () => {
          go("wishes");
          document.querySelector("#wish-list")?.scrollIntoView();
        },
      );
    if (!rows.length) {
      const p = document.createElement("p");
      p.textContent = "这里会展示带有添加时间的自写愿望。";
      section.append(p);
    }
    const sub = document.createElement("h2");
    sub.textContent = "日期最近的馆藏记录";
    section.append(sub);
    for (const r of days
      .slice()
      .sort((a, b) => b.date.localeCompare(a.date))
      .slice(0, 5))
      entry(r.title, r.date, () => openEvent(r));
  }
  app.replaceChildren(section);
  window.scrollTo(0, 0);
}
