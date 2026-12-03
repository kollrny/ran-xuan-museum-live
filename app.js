
const app=document.getElementById('app'),letters=window.MUSEUM_LETTERS;
const captions=window.MUSEUM_PHOTO_CAPTIONS;
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
let route=null,reading=null,urls=[];
function go(page,id,record=true){if(!['home','letters','read','for-her','photos','timeline','wishes','explore','manage','artifacts'].includes(page))page='home';if(record){const hash=page==='read'?'#read/'+encodeURIComponent(id||''):page==='timeline'?weekLocation():'#'+page;if(location.hash!==hash)history.pushState(null,'',hash);}route=page;reading=id||null;document.body.classList.remove('menu-open');document.getElementById('menu-toggle')?.setAttribute('aria-expanded','false');render();window.scrollTo({top:0,behavior:'auto'});const title=app.querySelector('h1');if(title){title.tabIndex=-1;title.focus({preventScroll:true});}}
function render(){document.body.dataset.room=route;document.querySelectorAll('[data-route]').forEach(b=>b.setAttribute('aria-current',b.dataset.route===route?'page':'false'));app.className='reveal';
if(route==='home')app.innerHTML=museumCover();
if(route==='letters')app.innerHTML='<div class="page-head"><div class="eyebrow">ROOM 01 / LETTERS</div><h1>写下来的喜欢，<br>有了可以回来的地方。</h1><p>原来的信，按原来的样子收藏。未知的写作日期先留空。</p></div><div class="letters">'+letters.map((l,i)=>'<button class="letter-row" data-letter="'+l.id+'" '+(!l.paragraphs.length?'disabled':'')+'><span class="number">0'+(i+1)+'</span><div><span class="eyebrow">'+(l.date||'DATE TO BE CONFIRMED')+'</span><h3>'+esc(l.title.split(' · ')[1]||l.title)+'</h3><p>'+(l.paragraphs.length?'打开阅读 →':'完整来信，仍在准备')+'</p></div></button>').join('')+'</div>';
if(route==='read'){const l=letters.find(x=>x.id===reading);if(!l||!l.paragraphs.length){go('letters');return}app.innerHTML='<div class="reader-top"><button class="text-btn" data-go="letters">← 回到信件室</button><button class="text-btn" id="resume">回到上次读到的位置</button></div><article class="reader"><div class="eyebrow">LETTER / '+String(l.number).padStart(2,'0')+'</div><h1>'+esc(l.title.split(' · ')[1])+'</h1><p class="reader-date">'+(l.date?'记录日期 '+l.date:'写作日期待核实')+'</p>'+l.paragraphs.map((p,i)=>'<p id="paragraph-'+i+'">'+esc(p)+'</p>').join('')+'<div class="reader-mark"><button data-go="letters">收好这封信</button><span class="small muted">阅读位置仅保存在本机。</span></div></article>';document.getElementById('resume').onclick=()=>{try{const id=localStorage.getItem('museum-read-'+l.id);document.getElementById(id)?.scrollIntoView({block:'center'})}catch(e){}}}
if(route==='timeline')app.innerHTML='<div class="page-head"><div class="eyebrow">ROOM 03 / OUR DAYS</div><h1>后来，<br>一句话变成了日子。</h1><p>这里只先放已核实的节点。更多故事会在周级梳理后补进来。</p></div><div class="timeline">'+[
['2026.04.22','一起听过的那首歌','凌晨，你分享了 geebar 翻唱的《说谎》。早上，她回复：“确实！好听！”'],
['2026.05.27','第一封生日信','那时候写在纸上的想见你、想抱你，后来有了相见的故事。'],
['2026.10.03','离开她的那一天','你在晚上的聊天里写：“今天是我走的第一天。”返程还在继续，不能把这天当成已经抵达哈尔滨。'],
['2026.11.11','信有了新的入口','信件、照片和回忆，被放进昨晚的网站。新的第四封仍留着位置。']
].map(e=>'<article class="event"><time>'+e[0]+'</time><div><h3>'+e[1]+'</h3><p>'+e[2]+'</p></div></article>').join('')+'</div>';
if(route==='explore') app.innerHTML = `
  <section class="vestibule garden-door" aria-labelledby="door-title">
    <div class="door-letter">
      <p class="door-chapter">未完待续</p>
      <h1 id="door-title">这扇门后，<br>还有一些想给你的。</h1>
      <p class="door-message" role="status">谜题与礼物还在准备。先一起点亮花园里的这扇窗吧。</p>
      <button id="ceremony">点亮花园的窗 <span aria-hidden="true">✧</span></button>
    </div>
    <div class="garden-window" aria-hidden="true">
      <div class="window-view"><img src="assets/storybook/garden-small.webp" width="760" height="428" alt=""><i></i></div>
      <div class="window-sill"></div>
    </div>
  </section>`;
if(route==='manage')app.innerHTML='<div class="page-head"><div class="eyebrow">ADD TO OUR COLLECTION</div><h1>下一件收藏，<br>可以由你放进来。</h1><p>先试试手机选照片的操作。当前是本地原型，选图仅作预览，不上传、不保存到云端。</p></div><div class="upload-layout"><section class="upload-box"><h3>挑一张有故事的照片</h3><label for="files">选择照片，可多选</label><input id="files" type="file" accept="image/*" multiple><div id="upload-preview" class="upload-preview"></div><p id="upload-note" class="small muted">离开页面前，照片仍只在你的设备上。</p></section><section><div class="eyebrow">NEXT STEPS</div><ul class="feature-list"><li>双人身份与访问权限 <span>待接入</span></li><li>故事、时间与关联信件 <span>待实现</span></li><li>草稿预览与发布 <span>待接入</span></li><li>换设备仍能看到 <span>待接入</span></li><li>原图与资料备份 <span>待验证</span></li></ul></section></div>';
document.querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>go(b.dataset.go));document.querySelectorAll('[data-letter]').forEach(b=>b.onclick=()=>go('read',b.dataset.letter));document.querySelectorAll('[data-photo]').forEach(b=>b.onclick=()=>openPhoto(Number(b.dataset.photo)));
if(document.getElementById('files'))document.getElementById('files').onchange=e=>{urls.forEach(URL.revokeObjectURL);urls=[];const images=[...e.target.files].filter(f=>f.type.startsWith('image/'));document.getElementById('upload-preview').innerHTML=images.map(f=>{const u=URL.createObjectURL(f);urls.push(u);return '<img src="'+u+'" alt="'+esc(f.name)+'">'}).join('');document.getElementById('upload-note').textContent='已选择 '+images.length+' 张，仅本机预览，尚未上传。'};
const ceremony = document.getElementById('ceremony');
if (ceremony) ceremony.onclick = () => {
  document.querySelector('.garden-door').classList.add('is-lit');
  document.querySelector('.door-message').textContent = '窗里亮起来了。等下一次，把准备好的故事讲给你听。';
  ceremony.textContent = '走进收藏馆 →';
  ceremony.onclick = () => go('home');
};
}
function openPhoto(i){const dialog=document.getElementById('lightbox');document.getElementById('photo-full').src='assets/view/'+i+'.jpg';document.getElementById('photo-full').alt=captions[i];document.getElementById('photo-caption').textContent=captions[i];dialog.showModal()}
document.getElementById('close-photo').onclick=()=>document.getElementById('lightbox').close();document.querySelectorAll('[data-route]').forEach(b=>b.onclick=()=>go(b.dataset.route));