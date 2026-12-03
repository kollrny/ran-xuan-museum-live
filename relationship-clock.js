const relationshipClock = (() => {
  const timeZone = 'Asia/Shanghai';
  const start = '2026-10-02T00:00:00+08:00';
  const birthdays = [
    { name: '方然', month: 5, day: 27, person: 'ran' },
    { name: '盛梓轩', month: 1, day: 20, person: 'xuan' }
  ];
  const dayMs = 86_400_000;
  const startMs = Date.parse(start);
  const format = new Intl.DateTimeFormat('en-GB', {
    timeZone, year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23'
  });
  const ordinal = (year, month, day) => Date.UTC(year, month - 1, day) / dayMs;
  function shanghai(timestamp) {
    const parts = {};
    for (const part of format.formatToParts(timestamp)) {
      if (part.type !== 'literal') parts[part.type] = part.value;
    }
    parts.date = parts.year + '-' + parts.month + '-' + parts.day;
    parts.ordinal = ordinal(+parts.year, +parts.month, +parts.day);
    return parts;
  }
  const since = shanghai(startMs);

  function upcoming(today, entry) {
    let next = ordinal(+today.year, entry.month, entry.day);
    if (next < today.ordinal) next = ordinal(+today.year + 1, entry.month, entry.day);
    return next - today.ordinal;
  }

  function countDays(timestamp, today) {
    return timestamp < startMs ? 0 : today.ordinal - since.ordinal + 1;
  }

  function birthdayText(days) {
    return days ? '还有 ' + days + ' 天' : '今天生日';
  }

  function markup() {
    const now = Date.now();
    const today = shanghai(now);
    const days = countDays(now, today);
    const [hour, minute, second] = days ? [today.hour, today.minute, today.second] : ['00', '00', '00'];
    const tickets = birthdays.map(entry => {
      const remaining = upcoming(today, entry);
      return `
        <div class="birthday-ticket ${entry.person}" data-birthday="${entry.person}" data-today="${remaining === 0}">
          <span class="birthday-name">${entry.name}</span>
          <time class="birthday-date" datetime="${String(entry.month).padStart(2, '0')}-${String(entry.day).padStart(2, '0')}">${entry.month}<span>月</span> ${entry.day}<span>日</span></time>
          <span class="birthday-remaining">${birthdayText(remaining)}</span>
          <p class="birthday-greeting" ${remaining ? 'hidden' : ''}>${entry.name}，生日快乐！</p>
          <span class="birthday-petals" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span>
        </div>`;
    }).join('');
    return `
      <section class="relationship-note" aria-label="在一起的时间与生日" data-date="${today.date}">
        <div class="relationship-time">
          <div class="relationship-day"${days ? '' : ' hidden'}>在一起的第 <strong data-clock-day>${days}</strong> 天</div>
          <p class="relationship-upcoming"${days ? ' hidden' : ''}>在一起的时间 · 即将开始</p>
          <div class="relationship-dial">
            <div class="relationship-clock" role="timer"><span data-clock-hour>${hour}</span>:<span data-clock-minute>${minute}</span>:<span data-clock-second>${second}</span></div>
            <p class="relationship-origin">自 <time datetime="${start}">${since.date}</time> · 北京时间起算</p>
          </div>
        </div>
        <div class="birthday-tickets">${tickets}</div>
      </section>`;
  }

  const knownCelebrations = new Set();
  let section;
  let nodes;
  let timer;
  let lastTick;
  let tickAnimation;
  let cover;
  const root = document.documentElement;

  function celebrate(ticket) {
    if (document.hidden || ticket.dataset.today !== 'true') return;
    const key = 'rx-birthday-celebrated:' + section.dataset.date;
    if (knownCelebrations.has(key)) return;
    knownCelebrations.add(key);
    try {
      if (localStorage.getItem(key)) return;
      localStorage.setItem(key, '1');
    } catch {}
    if (museumReduceMotion()) return;
    ticket.classList.add('birthday-celebrating');
    ticket.querySelector('.birthday-petals i').addEventListener('animationend', () => {
      ticket.classList.remove('birthday-celebrating');
    }, { once: true });
  }

  const inView = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (entry.target === cover) cover.dataset.visible = String(entry.isIntersecting);
      else if (entry.intersectionRatio >= .25 && section?.contains(entry.target)) celebrate(entry.target);
    }
  }, { threshold: [0, .25] });

  function updateText(node, value) {
    if (node.textContent === value) return false;
    node.textContent = value;
    return true;
  }

  function refresh() {
    if (!section || !section.isConnected || document.hidden) return;
    const now = Date.now();
    const today = shanghai(now);
    const days = countDays(now, today);
    if (nodes.day.parentElement.hidden === !!days) {
      nodes.day.parentElement.hidden = !days;
      nodes.upcoming.hidden = !!days;
    }
    updateText(nodes.day, String(days));
    updateText(nodes.hour, days ? today.hour : '00');
    updateText(nodes.minute, days ? today.minute : '00');
    const second = updateText(nodes.second, days ? today.second : '00');

    const tick = Math.floor(now / 1000);
    if (second && tick === lastTick + 1 && !museumReduceMotion()) {
      tickAnimation?.cancel();
      tickAnimation = nodes.second.animate(
        [{ transform: 'translateY(0)' }, { transform: 'translateY(-2px)', offset: .35 }, { transform: 'translateY(0)' }],
        { duration: nodes.tickDuration, easing: nodes.easing }
      );
    }
    lastTick = tick;

    if (section.dataset.date !== today.date) {
      section.dataset.date = today.date;
      birthdays.forEach((entry, index) => {
        const ticket = nodes.tickets[index];
        const remaining = upcoming(today, entry);
        ticket.dataset.today = String(remaining === 0);
        updateText(ticket.querySelector('.birthday-remaining'), birthdayText(remaining));
        ticket.querySelector('.birthday-greeting').hidden = remaining > 0;
        ticket.classList.remove('birthday-celebrating');
        inView.unobserve(ticket);
        if (!remaining) inView.observe(ticket);
      });
    }
    timer = setTimeout(refresh, 1000 - (Date.now() % 1000));
  }

  function stop() {
    clearTimeout(timer);
    lastTick = undefined;
    tickAnimation?.cancel();
  }

  function resume() {
    stop();
    root.classList.toggle('museum-tab-hidden', document.hidden);
    if (document.hidden || !section) return;
    refresh();
    for (const ticket of nodes.tickets) {
      if (ticket.dataset.today !== 'true') continue;
      inView.unobserve(ticket);
      inView.observe(ticket);
    }
  }

  function mount() {
    const next = document.querySelector('.relationship-note');
    if (next === section) return;
    stop();
    inView.disconnect();
    section = next;
    cover = document.querySelector('.garden-cover');
    if (!section) { nodes = null; return; }
    const tokens = getComputedStyle(section);
    nodes = {
      day: section.querySelector('[data-clock-day]'),
      upcoming: section.querySelector('.relationship-upcoming'),
      hour: section.querySelector('[data-clock-hour]'),
      minute: section.querySelector('[data-clock-minute]'),
      second: section.querySelector('[data-clock-second]'),
      tickets: [...section.querySelectorAll('[data-birthday]')],
      tickDuration: parseFloat(tokens.getPropertyValue('--duration-tick')),
      easing: tokens.getPropertyValue('--ease-twilight').trim()
    };
    if (cover) inView.observe(cover);
    resume();
  }

  new MutationObserver(mount).observe(document.getElementById('app'), { childList: true });
  document.addEventListener('visibilitychange', resume);
  window.addEventListener('pagehide', stop);
  window.addEventListener('pageshow', resume);
  const clearMotion = () => {
    if (!museumReduceMotion()) return;
    tickAnimation?.cancel();
    nodes?.tickets.forEach(ticket => ticket.classList.remove('birthday-celebrating'));
  };
  document.addEventListener('museum-motion-change', clearMotion);
  matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', clearMotion);

  return { markup };
})();