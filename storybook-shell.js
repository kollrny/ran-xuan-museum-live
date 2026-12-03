(() => {
  const storageKey = 'rx-reading-preferences-v1';
  const root = document.documentElement;
  const quiet = document.getElementById('quiet-motion');
  const sizes = [...document.querySelectorAll('[name="type-size"]')];
  let preference = {};
  try { preference = JSON.parse(localStorage.getItem(storageKey)) || {}; } catch {}
  const size = sizes.find(input => input.value === preference.size) || sizes[0];
  size.checked = true;
  quiet.checked = preference.quiet === true;
  function applyPreferences() {
    root.dataset.readingSize = sizes.find(input => input.checked).value;
    root.dataset.quiet = String(quiet.checked);
  }
  applyPreferences();
  document.getElementById('preferences').addEventListener('change', () => {
    applyPreferences();
    document.dispatchEvent(new Event('museum-motion-change'));
    const note = document.getElementById('settings-note');
    try {
      localStorage.setItem(storageKey, JSON.stringify({ size: root.dataset.readingSize, quiet: quiet.checked }));
      note.textContent = '已保存到当前浏览器。';
    } catch { note.textContent = '本次阅读已生效，浏览器无法保存偏好。'; }
  });
  const toggle = document.getElementById('menu-toggle');
  const nav = document.getElementById('main-nav');
  function closeMenu() {
    document.body.classList.remove('menu-open');
    toggle.setAttribute('aria-expanded', 'false');
  }
  document.addEventListener('pointerdown', event => {
    if (!nav.contains(event.target) && !toggle.contains(event.target)) closeMenu();
  });
  document.addEventListener('focusin', event => {
    if (!nav.contains(event.target) && !toggle.contains(event.target)) closeMenu();
  });
  toggle.addEventListener('click', () => {
    if (document.body.classList.contains('menu-open')) nav.querySelector('[aria-current="page"],button').focus();
  });
  const mediaButton = document.getElementById('open-music');
  const audio = document.getElementById('garden-audio');
  const mediaStatus = document.getElementById('music-status');
  audio.volume = 0.45;
  audio.addEventListener('play', () => mediaButton.dataset.playing = 'true');
  audio.addEventListener('pause', () => delete mediaButton.dataset.playing);
  audio.addEventListener('error', () => { mediaStatus.textContent = '音乐未能载入，请关闭后重新打开音乐盒。'; });
  let preparing = false;
  let objectUrl;
  mediaButton.addEventListener('click', async () => {
    if (preparing || (audio.currentSrc && !audio.error)) return;
    preparing = true;const version=audio.dataset.trackVersion;
    mediaStatus.textContent = '正在放好发条……';
    try {
      if (location.protocol === 'file:') {
        audio.src = audio.dataset.src;
      } else {
        const response = await fetch(audio.dataset.src);
        if (!response.ok) throw new Error('Audio unavailable');
        if(version!==audio.dataset.trackVersion)return;
        if (objectUrl) URL.revokeObjectURL(objectUrl);
        objectUrl = URL.createObjectURL(await response.blob());
        audio.src = objectUrl;
      }
      audio.load();
      mediaStatus.textContent = '';
    } catch {
      mediaStatus.textContent = '音轨未能载入，请重新打开音乐盒再试。';
    } finally {
      preparing = false;
    }
  });
  window.addEventListener('pagehide', event => {
    if (objectUrl && !event.persisted) URL.revokeObjectURL(objectUrl);
  });
  for (const [opener, name] of [[mediaButton, 'music-box'], [document.getElementById('open-preferences'), 'preferences']]) {
    const dialog = document.getElementById(name);
    opener.addEventListener('click', () => { closeMenu(); dialog.showModal(); });
    dialog.querySelector('[data-close]').onclick = () => dialog.close();
    dialog.addEventListener('click', event => {
      if (event.target !== dialog) return;
      const box = dialog.getBoundingClientRect();
      if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) dialog.close();
    });
    dialog.addEventListener('close', () => opener.focus({ preventScroll: true }));
  }
})();