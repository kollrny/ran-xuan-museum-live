/* Local museum interactions. Private local museum; contains curated excerpts and local conversation reading pages. */
const days=window.MUSEUM_TIMELINE;
const months=Object.keys(window.MUSEUM_WEEKS).sort();
const lastMonth=months.at(-1);
let dayFilter='全部',query='',onlySaved=false, selectedMonth='04', selectedWeek=4;
const monthNames=['一','二','三','四','五','六','七','八','九','十','十一','十二'];
function weekRanges(){return [[1,7],[8,14],[15,21],[22,new Date(2026,+selectedMonth,0).getDate()]]}
function readStore(key,fallback){try{return JSON.parse(localStorage.getItem(key))||fallback}catch{return fallback}}
let keeps=readStore('rx-keeps',[]);if(!Array.isArray(keeps))keeps=[];
function persist(key,value){try{localStorage.setItem(key,JSON.stringify(value));return true}catch{return false}}
const originalRender=render;
render=function(){originalRender();document.body.dataset.room=route;if(route==='timeline')renderDays();if(route==='wishes')renderWishes();observeScenes()};
function renderDays(){app.innerHTML=`<section class="time-intro"><span class="eyebrow">我们的日子 · 2026</span><h1>翻到那时候，<br><span>还是会心动。</span></h1><p>按月收好，一周一周慢慢读。</p><button id="start-days">翻开这一卷 ↓</button></section><div class="journal-workspace"><aside class="time-controls" id="time-controls"><h2>月份目录</h2><nav class="months" aria-label="月份跳转">${months.map(m=>`<button data-month="${m}">${+m}月</button>`).join('')}</nav><details class="journal-filter" ${query || onlySaved || dayFilter !== '全部' ? 'open' : ''}><summary>搜索与筛选</summary><div class="filters">${['全部','日常偏心','靠近一点','纸上的喜欢','后来与想念'].map(t=>`<button data-filter="${t}" aria-pressed="${dayFilter===t}">${t}</button>`).join('')}</div><div class="search-row"><label for="day-search">在这一卷找小事</label><input id="day-search" type="search" placeholder="日期、歌曲、信……" value="${esc(query)}"><button id="clear-search" type="button" aria-label="清空搜索" ${query?'':'hidden'}>清空</button><button id="only-saved" aria-pressed="${onlySaved}">♡ 只看收藏</button></div></details><span id="count" aria-live="polite"></span></aside><div><section id="chapter-heading"></section><section id="day-results" class="day-results"></section></div></div><section class="time-ending"><span class="eyebrow">还没写完的我们</span><h2>下一件小事，<br>也想和你一起。</h2><button id="future-days">把以后也留个位置 ↗</button><p class="small">收藏仅保存在当前浏览器。</p></section><dialog id="story-dialog" class="story-dialog" aria-labelledby="story-dialog-title"></dialog>`;
document.getElementById('start-days').onclick=()=>focusChapter(motion());document.getElementById('future-days').onclick=()=>go('wishes');
document.querySelectorAll('[data-filter]').forEach(b=>b.onclick=()=>{dayFilter=b.dataset.filter;document.querySelectorAll('[data-filter]').forEach(x=>x.setAttribute('aria-pressed',x===b));drawDays()});
document.getElementById('clear-search').onclick=()=>{query='';const input=document.getElementById('day-search');input.value='';document.getElementById('clear-search').hidden=true;drawDays();input.focus()};document.getElementById('day-search').onkeydown=e=>{if(e.key==='Escape'){e.preventDefault();document.getElementById('clear-search').click()}};document.getElementById('day-search').oninput=e=>{query=e.target.value;document.getElementById('clear-search').hidden=!query;drawDays()};document.getElementById('only-saved').onclick=e=>{onlySaved=!onlySaved;e.currentTarget.setAttribute('aria-pressed',onlySaved);drawDays()};
document.querySelectorAll('[data-month]').forEach(button => {
  button.onclick = () => selectWeek(button.dataset.month, button.dataset.month === '04' ? 4 : 1);
});
drawDays();
}
function selectedDays(){return days.filter(e=>e.date.slice(5,7)===selectedMonth&&(+e.date.slice(8)>=weekRanges()[selectedWeek-1][0]&&+e.date.slice(8)<=weekRanges()[selectedWeek-1][1])&&(dayFilter==='全部'||dayFilter===e.type)&&(!onlySaved||keeps.includes(e.id))&&[e.title,e.fact,e.date,e.aside,e.quote].join(' ').includes(query.trim()))}
function drawDays(){renderChapterHeading();const weekInfo=window.MUSEUM_WEEKS[selectedMonth][selectedWeek-1];const list=selectedDays();document.getElementById('count').textContent='本卷找到 '+list.length+' 件回忆';document.getElementById('day-results').innerHTML=list.length?list.map((e,i)=>`<article class="day-scene ${e.theme}" data-event-month="${e.date.slice(5,7)}" data-visual="${e.visual||'note'}"><div class="day-date"><small>${e.date.slice(0,4)}</small><b>${e.date.slice(5).replace('-',' / ')}</b><span>${e.type}</span></div><div class="scene-content"><h2>${esc(e.title)}</h2><p>${esc(e.lead)}</p>${e.quote?`<blockquote data-person="${e.quotePerson||'unknown'}">“${esc(e.quote)}”<small>${e.quotePerson==='me'?'盛梓轩':e.quotePerson==='her'?'方然':'聊天'} · 原话${e.quoteTime?' · '+esc(e.quoteTime):''}</small></blockquote>`:'<div class="little-note">这一页，有一点偏心。</div>'}<div class="scene-actions"><button data-story="${e.id}">展开那一天 ↗</button><button data-keep="${e.id}" aria-label="收藏：${esc(e.title)}" aria-pressed="${keeps.includes(e.id)}">${keeps.includes(e.id)?'♥ 已收好':'♡ 收好'}</button></div></div></article>`).join(''):`<div class="empty-days"><span class="frame-star" aria-hidden="true">✧</span><h2>${query||onlySaved||dayFilter!=='全部'?'没有找到对应的片段。':selectedMonth==='04'&&selectedWeek===1?'这一页，先留给更早的我们。':weekInfo.status==='future'?'这一卷，留给未来的我们。':'这段日子，还在认真整理。'}</h2><p>${query||onlySaved||dayFilter!=='全部'?'当前只查找这一卷，可以清除条件，或换一卷继续找。':selectedMonth==='04'&&selectedWeek===1?'当前聊天导出从4月14日开始，未含这一周。':weekInfo.status==='future'?'这几天的周报会随着记录更新。':'这里的空白不代表没有故事。核对聊天后，再慢慢放进来。'}</p>${query||onlySaved||dayFilter!=='全部'?'<button id="reset-filter">清除筛选条件</button>':''}</div>`;document.querySelectorAll('[data-story]').forEach(b=>b.onclick=()=>openStory(b.dataset.story));document.querySelectorAll('[data-keep]').forEach(b=>b.onclick=()=>{let id=b.dataset.keep;keeps=keeps.includes(id)?keeps.filter(x=>x!==id):[...keeps,id];if(!persist('rx-keeps',keeps))toast('浏览器未能保存，本次会话仍可收藏');drawDays()});document.getElementById('reset-filter')?.addEventListener('click',()=>{dayFilter='全部';query='';onlySaved=false;renderDays()});observeScenes();}
function openStory(id){const list=selectedDays(),i=list.findIndex(e=>e.id===id),e=list[i];if(!e)return;const d=document.getElementById('story-dialog');d.className='story-dialog '+e.theme;d.innerHTML=`<div class="story-top"><time>${e.date.replaceAll('-',' / ')}</time><button id="close-story" aria-label="关闭">×</button></div><span class="eyebrow">${e.type}</span><h2 id="story-dialog-title">${esc(e.title)}</h2><section><small>那天的小事</small><p>${esc(e.fact)}</p></section>${e.quote?`<blockquote data-person="${e.quotePerson||'unknown'}">“${esc(e.quote)}”<small>${e.quotePerson==='me'?'盛梓轩':e.quotePerson==='her'?'方然':'聊天'} · 原话${e.quoteTime?' · '+esc(e.quoteTime):''}</small></blockquote>`:''}<section class="now-note"><small>现在，想写给你的话 · 新写旁白</small><p>${esc(e.aside)}</p></section>${e.quoteTime&&e.source?`<p class="small">聊天出处 · ${esc(e.source)}</p>`:''}${e.keepsake?`<a class="story-keepsake" href="${e.keepsake}">打开这一天的纪念折页 ↗</a>`:''}${e.letter?'<button id="related-letter">去信件室读这一封 ↗</button>':''}<div class="turn-story"><button id="prev-story" ${i===0?'disabled':''}>← 前一件</button><span>${i+1} / ${list.length}</span><button id="next-story" ${i===list.length-1?'disabled':''}>后一件 →</button></div>`;document.getElementById('close-story').onclick=()=>d.close();document.getElementById('prev-story').onclick=()=>openStory(list[i-1].id);document.getElementById('next-story').onclick=()=>openStory(list[i+1].id);document.getElementById('related-letter')?.addEventListener('click',()=>{d.close();go('read',letters[0].id)});d.onclick=ev=>{if(ev.target===d)d.close()};if(!d.open)d.showModal();d.scrollTop=0;}
function renderWishes(){let wishes=readStore('rx-wishes',[]);if(!Array.isArray(wishes))wishes=[];app.innerHTML=`<section class="wish-head"><span class="eyebrow">A LITTLE ROOM FOR SOMEDAY</span><h1>以后，<br>想和你一起。</h1><p>先不急着兑现。把愿望写下来，慢慢靠近。</p></section><form id="wish-form" class="wish-form"><label for="wish-text">下一件想一起做的小事</label><input id="wish-text" maxlength="160" required placeholder="写下一个属于我们的以后"><button class="primary">收进愿望盒</button></form><p id="wish-save-state" class="small" role="status"></p><p class="small muted">此处是本机愿望草稿，不会自动同步或公开。可以导出备份。</p><div id="wish-list" class="wish-list">${wishes.map((w,i)=>`<article class="wish-item ${w.done?'done':''}"><span>${String(i+1).padStart(2,'0')}</span><p>${esc(w.text)}</p><button data-done="${i}">${w.done?'已经一起做过 ✓':'标记已实现'}</button><button data-remove="${i}" aria-label="删除愿望">删除</button></article>`).join('')||'<p>这里还空着。留给我们自己写。</p>'}</div><button id="export-wishes">导出愿望备份</button>`;
  document.getElementById('wish-form').onsubmit = event => {
    event.preventDefault();
    const input = document.getElementById('wish-text');
    const text = input.value.trim();
    if (!text) { input.focus(); return; }
    const next = [...wishes, { text, done: false, created: new Date().toISOString() }];
    if (save(next)) {
      document.getElementById('wish-text').focus();
      const status = document.getElementById('wish-save-state');
      requestAnimationFrame(() => { status.textContent = '这件愿望已保存到当前浏览器。'; });
    } else input.focus();
  };
  function save(next) {
    if (persist('rx-wishes', next)) { renderWishes(); return true; }
    toast('保存失败，请先复制文字留存');
    return false;
  }
  document.querySelectorAll('[data-done]').forEach(button => {
    button.onclick = () => {
      const index = Number(button.dataset.done);
      const next = wishes.map((item, i) => i === index ? { ...item, done: !item.done } : item);
      if (save(next)) document.querySelector('[data-done="' + index + '"]')?.focus();
    };
  });
  document.querySelectorAll('[data-remove]').forEach(button => {
    button.onclick = () => {
      const index = Number(button.dataset.remove);
      if (save(wishes.filter((item, i) => i !== index))) {
        const next = document.querySelector('[data-remove="' + Math.min(index, wishes.length - 2) + '"]');
        (next || document.getElementById('wish-text')).focus();
      }
    };
  });
  document.getElementById('export-wishes').onclick=()=>{const u=URL.createObjectURL(new Blob([JSON.stringify(wishes,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=u;a.download='我们的愿望.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000)};}
function toast(text){let el=document.getElementById('toast');if(!el){el=document.createElement('div');el.id='toast';el.setAttribute('role','status');document.body.append(el)}el.textContent=text;setTimeout(()=>el.remove(),4000)}
function motion(){return museumReduceMotion()?'auto':'smooth'}
let observer;function observeScenes(){observer?.disconnect();observer=new IntersectionObserver(items=>items.forEach(item=>{if(item.isIntersecting){item.target.classList.add('visible');observer.unobserve(item.target)}}),{threshold:.08});document.querySelectorAll('.day-scene,.room,.photo,.letter-row').forEach(el=>observer.observe(el))}
const progress=document.createElement('div');progress.className='reading-progress';document.body.append(progress);window.addEventListener('scroll',()=>{const length=document.documentElement.scrollHeight-innerHeight;progress.style.width=(length>0?scrollY/length*100:0)+'%'},{passive:true});

function renderChapterHeading(){
 const info=window.MUSEUM_WEEKS[selectedMonth][selectedWeek-1];const range=weekRanges()[selectedWeek-1];
 document.querySelectorAll('[data-month]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.month===selectedMonth));
 const allMonth=days.filter(e=>e.date.slice(5,7)===selectedMonth);const counts=weekRanges().map(r=>allMonth.filter(e=>+e.date.slice(8)>=r[0]&&+e.date.slice(8)<=r[1]).length);
 const special=selectedWeek===4&&['04','09'].includes(selectedMonth);const april=selectedMonth==='04';
 document.getElementById('chapter-heading').innerHTML='<section class="month-chapter" data-month-style="'+selectedMonth+'"><span class="chapter-seal">2026</span><div class="chapter-title"><span class="chapter-month">'+selectedMonth+'</span><div><p class="eyebrow">2026 年 · 每月四卷</p><h2>'+esc(info.title)+'</h2><p class="week-period">'+Number(selectedMonth)+'月'+range[0]+'日 — '+range[1]+'日 · 第'+selectedWeek+'卷</p></div></div><div class="week-tabs" aria-label="本月四份周报">'+weekRanges().map((r,i)=>'<button data-week="'+(i+1)+'" aria-pressed="'+(selectedWeek===i+1)+'"><small>0'+(i+1)+'</small><span>'+['第一卷','第二卷','第三卷','第四卷'][i]+'</span><em>'+r[0]+'—'+r[1]+'日 · '+(window.MUSEUM_WEEKS[selectedMonth][i].status==='future'?'待写':window.MUSEUM_WEEKS[selectedMonth][i].status==='partial'?'待续':counts[i]+'件回忆')+'</em></button>').join('')+'</div><div class="week-editorial"><span>这一卷 · '+(info.status==='future'?'写给以后':info.status==='missing'?'暂留空白':info.status==='partial'?'待续':'写在页边')+'</span><div><p>'+esc(info.summary)+'</p>'+(info.coverage?'<small>'+esc(info.coverage)+'</small>':'')+'</div></div><div class="week-paging"><button id="previous-week" '+(selectedMonth===months[0]&&selectedWeek===1?'disabled':'')+'>← 前一卷</button><span>'+allMonth.length+'件回忆 / 本月</span><button id="next-week" '+(selectedMonth===lastMonth&&selectedWeek===4?'disabled':'')+'>后一卷 →</button></div></section>'+(special?'<a class="confession-invitation '+(april?'':'september-invitation')+'" href="'+(april?'那一晚.html':'我们开始啦.html')+'"><span class="invite-date">'+(april?'04.28 → 04.29':'09.26')+'</span><span><small>本卷的特别纪念页</small><strong>'+(april?'那一晚，话终于说出口。':'我们开始啦。')+'</strong><em>打开纪念页，可以先读上面的摘录。完整对话仍在整理。</em></span><b aria-hidden="true">↗</b></a>':'');
 document.querySelectorAll('[data-week]').forEach(button => {
   button.onclick = () => selectWeek(selectedMonth, Number(button.dataset.week), true);
 });
 document.getElementById('previous-week').onclick = () => turnWeek(-1);
 document.getElementById('next-week').onclick = () => turnWeek(1);
}

function weekLocation(month = selectedMonth, week = selectedWeek) {
  return '#week-' + month + '-' + week;
}

function resetWeekFilters() {
  dayFilter = '全部';
  query = '';
  onlySaved = false;
}

function focusChapter(behavior = 'instant') {
  const heading = document.querySelector('#chapter-heading h2');
  if (!heading) return;
  heading.tabIndex = -1;
  heading.focus({ preventScroll: true });
  document.getElementById('chapter-heading').scrollIntoView({ block: 'start', behavior });
}

function selectWeek(month, week, focusTab = false) {
  const hash = weekLocation(month, week);
  if (hash !== location.hash) {
    history.pushState(null, '', hash);
    if (!focusTab) resetWeekFilters();
    selectedMonth = month;
    selectedWeek = week;
    if (focusTab) drawDays();
    else renderDays();
  }
  if (focusTab) document.querySelector('[data-week="' + week + '"]')?.focus({ preventScroll: true });
  else focusChapter(motion());
}

function turnWeek(step) {
  const index = months.indexOf(selectedMonth) * 4 + selectedWeek - 1 + step;
  if (index < 0 || index >= months.length * 4) return;
  selectWeek(months[Math.floor(index / 4)], index % 4 + 1);
}

function openWeekLocation() {
  const fragment = location.hash.replace(/^#\/?/, '#');
  const week = fragment === '#september'
    ? ['09', '4']
    : fragment.match(/^#week-(\d{2})-([1-4])$/)?.slice(1);
  const validWeek = week && months.includes(week[0]);
  if (validWeek || fragment === '#timeline') {
    if (validWeek) [selectedMonth, selectedWeek] = [week[0], Number(week[1])];
    resetWeekFilters();
    if (location.hash !== weekLocation()) history.replaceState(null, '', weekLocation());
    go('timeline', null, false);
    focusChapter();
    return;
  }
  const [page, id] = fragment.slice(1).split('/');
  let readingId = null;
  try { if (id) readingId = decodeURIComponent(id); } catch {}
  if (fragment === '#manage' && fragment !== location.hash) history.replaceState(null, '', fragment);
  go(page || 'home', readingId, false);
}

window.addEventListener('hashchange', openWeekLocation);
document.addEventListener('DOMContentLoaded', openWeekLocation, { once: true });
