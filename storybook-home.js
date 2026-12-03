/* The cover and its chapter index. Routing stays with the museum's data-go handler. */
function storyIcon(name) {
  return '<svg class="glyph" aria-hidden="true"><use href="#ico-' + name + '"/></svg>';
}

function museumCover() {
  const rooms = [
    { route: 'letters', english: 'Letters', title: '信件室', text: '把喜欢，一封一封留好。', image: 'letters' },
    { route: 'photos', english: 'Photo Album', title: '我们的相册', text: '再看一眼，那天的我们。', image: 'album' },
    { route: 'timeline', english: 'Our Days', title: '我们的日子', text: '按月翻阅，重逢那一周。', image: 'timeline' }
  ];
  const entries = rooms.map(room => `
    <button class="chapter-tile tile-${room.route}" data-go="${room.route}">
      <span class="chapter-type" lang="en">${room.english}</span>
      <strong>${room.title}</strong><span class="chapter-summary">${room.text}</span>
      <span class="chapter-arrow">${storyIcon('arrow')}</span>
      <img src="assets/storybook/${room.image}.webp" alt="" width="560" height="560">
    </button>`).join('');
  return `
    <section class="garden-cover" aria-labelledby="home-title">
      <picture class="garden-illustration"><source media="(max-width:680px)" srcset="assets/storybook/garden-small.webp">
        <img src="assets/storybook/garden.webp" alt="绘本里的湖畔小屋，窗前开着铃兰和野花" width="1560" height="878" fetchpriority="high">
      </picture>
      <div class="cover-veil"></div>
      <div class="twilight-motes" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i></div>
      <div class="cover-copy hero-copy">
        <div class="dedication"><span></span>盛梓轩 写给 方然</div>
        <h1 id="home-title">方然，<br>这些都想给你。</h1>
        <p>把我们的日子，慢慢留在这里。</p>
        <div class="cover-actions"><a class="garden-primary" href="那一晚.html">${storyIcon('book')}读《那一晚》${storyIcon('arrow')}</a>
        <button class="cover-letter" data-go="letters">${storyIcon('letters')}拆一封信</button><a class="cover-letter" href="cottage/index.html">玫瑰小屋 ↗</a></div>
      </div>
    </section>
    ${relationshipClock.markup()}
    <section class="chapter-index" aria-labelledby="chapters-title">
      <div class="garden-heading"><div><h2 id="chapters-title">馆藏目录</h2><i lang="en">The Collection</i></div><span class="heading-rule"></span>${storyIcon('flower')}</div>
      <div class="chapter-tiles">${entries}</div>
    </section>
    <section class="special-days" aria-labelledby="days-title">
      <div class="garden-heading"><div><h2 id="days-title">留久一点的两天</h2><i lang="en">Keepsakes</i></div><span class="heading-rule"></span>${storyIcon('flower')}</div>
      <div class="memory-spread">
        <a class="date-leaf april-leaf" href="那一晚.html"><span class="date-stamp"><small>四月</small><b>29</b></span>
          <div><span class="moment-time">04.28 — 04.29 · 那一晚</span><h3>那句喜欢，终于没再绕弯。</h3><p>“好了现在只剩一个胆小鬼了。”</p><small>方然 · 01:19:12</small></div>${storyIcon('arrow')}</a>
        <a class="date-leaf sept-leaf" href="我们开始啦.html"><span class="date-stamp"><small>九月</small><b>26</b></span>
          <div><span class="moment-time">09.26 · 我们开始啦</span><h3>这一次，我们一起说。</h3><p>“我们开始啦盛梓轩”</p><small>方然 · 01:43:32</small></div>${storyIcon('arrow')}</a>
      </div>
    </section>
    <section class="home-end" aria-label="最近留给你的">
      <div class="quote-leaf"><blockquote>“慢慢把我喜欢你<br>变成很多很丰富的东西”</blockquote><cite>方然 · 2026.04.29 · 原话</cite></div>
      <div class="end-links"><button data-go="artifacts">${storyIcon('artifacts')}<span>我们的藏品区<small>十只展柜，等我们慢慢放满。</small></span>${storyIcon('arrow')}</button>
      <button data-go="wishes">${storyIcon('wishes')}<span>一起做的 100 件事<small>挑一件放进愿望册，留给下一次见面。</small></span>${storyIcon('arrow')}</button></div>
    </section>`;
}