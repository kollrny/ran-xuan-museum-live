/* Local-only feedback: announces the state after existing storage handling. */
(()=>{const status=document.createElement('div');status.className='motion-status';status.setAttribute('role','status');document.body.append(status);let timer;document.addEventListener('click',e=>{const button=e.target.closest('[data-keep]');if(!button)return;const id=button.dataset.keep;requestAnimationFrame(()=>{const current=[...document.querySelectorAll('[data-keep]')].find(b=>b.dataset.keep===id);if(!current)return;current.classList.remove('motion-saved');void current.offsetWidth;current.classList.add('motion-saved');status.textContent=current.getAttribute('aria-pressed')==='true'?'这一件，收好了。':'已取消收藏。';clearTimeout(timer);timer=setTimeout(()=>status.textContent='',1800);});});})();

/* A local bookmark, never an automatic redirect. */
(()=>{const key='museum:last-week:v1';const valid=s=>/^#week-(0[4-9]|1[01])-([1-4])$/.test(s||'');let saved='';try{saved=localStorage.getItem(key)||''}catch{}const resume=document.createElement('button');resume.className='resume-reading';resume.type='button';resume.hidden=true;document.querySelector('.footer-copy').append(resume);function paint(){resume.hidden=!valid(saved)||document.body.dataset.room==='timeline';if(valid(saved)){const parts=saved.split('-');resume.textContent='接着读 · '+Number(parts[1])+'月第'+parts[2]+'卷';resume.setAttribute('aria-label','继续上次阅读的'+Number(parts[1])+'月第'+parts[2]+'卷周报')}}resume.addEventListener('click',()=>{if(valid(saved)){if(location.hash===saved)window.dispatchEvent(new Event('hashchange'));else location.hash=saved}});let queued=false;function record(){if(queued)return;queued=true;requestAnimationFrame(()=>{queued=false;if(document.body.dataset.room==='timeline'&&valid(location.hash)){saved=location.hash;try{localStorage.setItem(key,saved)}catch{}}paint()})}new MutationObserver(record).observe(document.body,{attributes:true,attributeFilter:['data-room']});const appRoot=document.getElementById('app');if(appRoot)new MutationObserver(record).observe(appRoot,{childList:true,subtree:true});window.addEventListener('hashchange',record);record()})();

/* Render the requested route immediately. CSS supplies the short arrival. */
(() => {
  const navigate = window.go;
  window.go = function(page, id, record = true) {
    navigate(page, id, record);
    if (!museumReduceMotion() && page !== 'artifacts') app.classList.add('page-enter');
  };

  const toggle = document.getElementById('menu-toggle');
  toggle.addEventListener('click', () => {
    const open = document.body.classList.toggle('menu-open');
    toggle.setAttribute('aria-expanded', String(open));
  });
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || !document.body.classList.contains('menu-open')) return;
    document.body.classList.remove('menu-open');
    toggle.setAttribute('aria-expanded', 'false');
    toggle.focus();
  });
  document.querySelector('.skip-link').addEventListener('click', event => {
    event.preventDefault();
    app.focus();
    app.scrollIntoView({ block: 'start' });
  });
})();
