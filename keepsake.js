(() => {
  const september = document.body.classList.contains("september");
  const key = september ? "rx-september" : "rx-night";
  const label = september ? "这一天" : "这一晚";
  const keep = document.querySelector("#keep-night");
  const status = document.querySelector("#status");
  const progress = document.querySelector(".progress");
  const ribbon = document.querySelector(".ribbon");
  const chapters = [...ribbon.querySelectorAll("a")].map(link => ({
    link,
    section: document.getElementById(link.hash.slice(1))
  }));
  let saved = false;
  try { saved = localStorage.getItem(key) === "yes"; } catch {}

  function showMark() {
    keep.setAttribute("aria-pressed", String(saved));
    keep.textContent = saved ? "♥ " + label + "，收好了" : "♡ 收好" + label;
  }
  showMark();
  keep.addEventListener("click", () => {
    saved = !saved;
    showMark();
    try {
      localStorage.setItem(key, saved ? "yes" : "no");
      status.textContent = saved ? "已收在这个浏览器里。" : "已取消本机收藏。";
    } catch {
      status.textContent = "浏览器未能保存，这次阅读中仍可使用书签。";
    }
  });
  document.querySelector("#reread").addEventListener("click", () => {
    window.scrollTo({ top: 0, behavior: (window.museumReduceMotion?.() ?? matchMedia("(prefers-reduced-motion: reduce)").matches) ? "auto" : "smooth" });
    document.querySelector(".back-days").focus({preventScroll:true});
  });

  const scene = document.querySelector(".midnight .confession-card");
  if (scene) {
    const nearScene = new IntersectionObserver(entries => {
      if (!entries.some(entry => entry.isIntersecting)) return;
      nearScene.disconnect();
      if (!museumReduceMotion()) scene.classList.add("keepsake-near");
    }, { threshold: .15 });
    nearScene.observe(scene);
  }

  let scheduled = false;
  function update() {
    scheduled = false;
    const height = document.documentElement.scrollHeight - innerHeight;
    progress.style.width = (height > 0 ? scrollY / height * 100 : 0) + "%";
    const position = ribbon.offsetHeight + 32;
    let active;
    for (const chapter of chapters) {
      if (chapter.section.getBoundingClientRect().top <= position) active = chapter;
    }
    for (const chapter of chapters) {
      if (chapter === active) chapter.link.setAttribute("aria-current", "location");
      else chapter.link.removeAttribute("aria-current");
    }
  }
  function schedule() {
    if (!scheduled) { scheduled = true; requestAnimationFrame(update); }
  }
  addEventListener("scroll", schedule, {passive:true});
  addEventListener("resize", schedule);
  document.addEventListener("toggle", schedule, true);
  update();
})();