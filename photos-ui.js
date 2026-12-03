/* 照片房间：墙面相纸 + 可翻页的看图器。
   只接管 photos 路由与 #lightbox，其他房间仍由 app.js 渲染。 */
(() => {
  const pad = n => String(n).padStart(3, '0');
  const wallSrc = i => 'assets/wall/' + i + '.jpg';
  const viewSrc = i => 'assets/view/' + i + '.jpg';
  function markMissing(img) {
    if (!img || img.dataset.missing === '1') return;
    img.dataset.missing = '1';
    img.classList.add('is-missing');
    img.removeAttribute('src');
    const host = img.parentElement;
    if (host && !host.querySelector('.photo-missing-label')) {
      const label = document.createElement('span');
      label.className = 'photo-missing-label';
      label.textContent = '照片暂时无法读取';
      host.appendChild(label);
      if (host.classList.contains('viewer-frame')) {
        const retry = document.createElement('button');
        retry.type = 'button';
        retry.textContent = '重新载入';
        retry.onclick = () => show(index);
        label.appendChild(retry);
      }
    }
  }
  function clearMissing(img) {
    if (!img) return;
    delete img.dataset.missing;
    img.classList.remove('is-missing');
    img.parentElement?.querySelector('.photo-missing-label')?.remove();
  }
  let index = 0;
  let trigger = null;
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let closeTimer = null;
  let activeViewer = null;

  function clearMotion(d) {
    clearTimeout(closeTimer);
    closeTimer = null;
    d.classList.remove('viewer-opening', 'viewer-closing');
  }

  function finishClose(d, value) {
    clearMotion(d);
    if (d.open) HTMLDialogElement.prototype.close.call(d, value);
  }

  function closeViewer(d, value) {
    if (!d.open || d.classList.contains('viewer-closing')) return;
    clearMotion(d);
    if (museumReduceMotion()) { finishClose(d, value); return; }
    d.classList.add('viewer-closing');
    // The modal and focus trap remain until the short exit completes.
    const duration = parseFloat(getComputedStyle(d).getPropertyValue('--duration-tick'));
    closeTimer = setTimeout(() => finishClose(d, value), duration);
  }

  function applyMotionPreference() {
    const d = activeViewer;
    if (!d || !d.open || !museumReduceMotion()) return;
    if (d.classList.contains('viewer-closing')) finishClose(d);
    else clearMotion(d);
  }
  reducedMotion.addEventListener('change', applyMotionPreference);
  document.addEventListener('museum-motion-change', applyMotionPreference);

  function viewer() {
    const d = document.getElementById('lightbox');
    if (!d || d.dataset.built === '1') return d;
    d.className = 'photo-viewer';
    d.innerHTML =
      '<div class="viewer-frame"><img id="photo-full" alt=""></div>' +
      '<div class="viewer-bar">' +
        '<button type="button" class="viewer-nav" data-step="-1" aria-label="上一张照片">←</button>' +
        '<div class="viewer-meta"><span id="photo-caption"></span><small id="photo-index"></small><small class="cottage-photo-date" hidden>拍摄日期未记录</small></div>' +
        '<button type="button" class="viewer-nav" data-step="1" aria-label="下一张照片">→</button>' +
        '<button type="button" id="close-photo">收好 ×</button>' +
      '</div>' +
      '<p class="hint">← → 翻看 · Esc 收好</p>';
    d.dataset.built = '1';
    d.setAttribute('aria-label', '照片预览');
    d.querySelector('.viewer-meta').setAttribute('aria-live', 'polite');
    activeViewer = d;
    // Own the viewer lifecycle here, including older shared click handlers.
    d.close = value => closeViewer(d, value);
    d.oncancel = e => { e.preventDefault(); d.close(); };
    d.addEventListener('animationend', e => {
      if (e.target === d && e.animationName === 'photo-viewer-in') {
        d.classList.remove('viewer-opening');
      }
    });

    d.querySelectorAll('[data-step]').forEach(b => {
      b.onclick = () => show(index + Number(b.dataset.step));
    });
    d.querySelector('#close-photo').onclick = () => d.close();
    d.onclick = e => { if (e.target === d) d.close(); };
    d.onclose = () => {
      clearMotion(d);
      try { if (trigger && trigger.isConnected) trigger.focus({ preventScroll: true }); } catch (e) {}
    };
    return d;
  }


  function show(i, from) {
    const total = captions.length;
    index = (i + total) % total;
    if (from) trigger = from;
    const d = viewer();
    const img = d.querySelector('#photo-full');
    clearMissing(img);
    const frame = d.querySelector('.viewer-frame');
    frame.setAttribute('aria-busy', 'true');
    img.onload = () => frame.setAttribute('aria-busy', 'false');
    img.onerror = () => {
      d.querySelector('.viewer-frame').setAttribute('aria-busy', 'false');
      markMissing(img);
    };
    img.src = viewSrc(index);
    img.alt = captions[index];
    if (img.complete && img.naturalWidth) frame.setAttribute('aria-busy', 'false');
    d.querySelector('#photo-caption').textContent = captions[index];
    d.querySelector('#photo-index').textContent = pad(index + 1) + ' / ' + total;
    d.querySelectorAll('[data-step]').forEach(b => { b.disabled = false; });
    if (d.classList.contains('viewer-closing')) clearMotion(d);
    if (!d.open) {
      clearMotion(d);
      // Skip the old shared showModal opacity wrapper: one animation owner.
      HTMLDialogElement.prototype.showModal.call(d);
      if (!museumReduceMotion()) d.classList.add('viewer-opening');
    }
  }

  // Native dimensions of the 800px-wide wall images reserve space before decoding.
  const wallHeights = [1068, 1067, 1067, 1068, 1067, 1067, 1067, 1067, 600, 1067, 600, 1067, 1067, 1067, 1067, 1067, 1067, 600, 1067, 600, 1067, 1067, 1067, 1067, 600, 1067, 600, 1067, 600, 1067, 1067, 1067, 1067, 1067];
  let layout = 'sheets';
  function room() {
    const items = captions.map((caption, i) => `
      <figure class="album-print">
        <button type="button" data-photo="${i}" aria-label="放大照片：${esc(caption)}">
          <picture>
            <source media="(max-width:700px)" srcset="assets/wall-small/${i}.webp">
            <img src="${wallSrc(i)}" width="800" height="${wallHeights[i] || 1067}"
              alt="${esc(caption)}" loading="${i < 2 ? 'eager' : 'lazy'}" decoding="async">
          </picture>
        </button>
        <figcaption><span>${esc(caption)}</span><small>${pad(i + 1)}</small></figcaption>
      </figure>`).join('');
    app.innerHTML = `
      <section class="album-cover" aria-labelledby="album-title">
        <div>
          <p class="album-byline">盛梓轩 &amp; 方然的相册</p>
          <h1 id="album-title">有些瞬间，<br>值得再看一次。</h1>
          <p>把散步、牵手和靠在一起的时刻，夹进同一本相册。</p>
        </div>
        <img class="album-camera" src="assets/storybook/album.webp" width="560" height="560" alt="">
      </section>
      <div class="album-toolbar">
        <span>全部照片 <b>${captions.length}</b></span>
        <div class="album-layout" role="group" aria-label="相册布局">
          <button type="button" data-layout="sheets" aria-pressed="${layout === 'sheets'}">相纸</button>
          <button type="button" data-layout="index" aria-pressed="${layout === 'index'}">索引</button>
        </div>
      </div>
      <div class="album-prints" data-layout="${layout}">${items}</div>
      <p class="album-end">还没贴完。以后拍了新的，再一起补上来。</p>`;
    app.querySelector('.album-layout').onclick = event => {
      const button = event.target.closest('button[data-layout]');
      if (!button) return;
      layout = button.dataset.layout;
      app.querySelector('.album-prints').dataset.layout = layout;
      app.querySelectorAll('.album-layout button').forEach(b => {
        b.setAttribute('aria-pressed', b === button);
      });
    };
    app.querySelectorAll('[data-photo]').forEach(button => {
      button.onclick = () => show(Number(button.dataset.photo), button);
      const img = button.querySelector('img');
      img.onerror = () => {
        const source = img.parentElement.querySelector('source');
        if (source && matchMedia(source.media).matches) source.remove();
        else markMissing(img);
      };
    });
  }

  document.addEventListener('keydown', e => {
    const d = document.getElementById('lightbox');
    if (!d || !d.open) return;
    if (e.key === 'ArrowLeft') { e.preventDefault(); show(index - 1); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); show(index + 1); }
    else if (e.key === 'Home') { e.preventDefault(); show(0); }
    else if (e.key === 'End') { e.preventDefault(); show(captions.length - 1); }
  });


  let swipe = null;
  document.addEventListener('pointerdown', event => {
    if (!activeViewer?.open || !event.target.closest('.viewer-frame') || !event.isPrimary) return;
    swipe = { id: event.pointerId, x: event.clientX, y: event.clientY };
  }, { passive: true });
  document.addEventListener('pointerup', event => {
    if (!swipe || event.pointerId !== swipe.id) return;
    const dx = event.clientX - swipe.x;
    const dy = event.clientY - swipe.y;
    swipe = null;
    if (activeViewer?.open && Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.3) {
      show(index + (dx < 0 ? 1 : -1));
    }
  }, { passive: true });
  document.addEventListener('pointercancel', () => { swipe = null; });
  const prior = render;
  render = function () {
    if (route !== 'photos' && activeViewer?.open) finishClose(activeViewer);
    prior();
    if (route === 'photos') room();
  };

  if (route === 'photos') render();
})();