(() => {
  const root = document.documentElement;
  const stage = document.querySelector('.stage');
  const website = document.querySelector('.website');
  const panels = [...document.querySelectorAll('.panel')];
  const doorScene = document.querySelector('.door-scene');
  const roomScene = document.querySelector('.room-scene');
  const roomCamera = document.querySelector('#room-camera');
  const roomArt = document.querySelector('.room-art');
  const copy = document.querySelector('.copy');
  const previous = document.getElementById('previous-scene');
  const next = document.getElementById('next-scene');
  const count = document.getElementById('scene-count');
  const hint = document.querySelector('.scroll-hint');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const navigation = document.querySelector('.main-nav');
  const productMenu = navigation.querySelector('.product-menu');
  const moreToggle = navigation.querySelector('.more-toggle');
  const moreOpen = () => moreToggle.getAttribute('aria-expanded') === 'true';

  function closeMenus() {
    productMenu.open = false;
    moreToggle.setAttribute('aria-expanded', 'false');
  }

  matchMedia('(max-width: 790px)').addEventListener('change', closeMenus);
  productMenu.addEventListener('toggle', () => {
    if (productMenu.open) moreToggle.setAttribute('aria-expanded', 'false');
  });
  moreToggle.addEventListener('click', () => {
    productMenu.open = false;
    moreToggle.setAttribute('aria-expanded', String(!moreOpen()));
  });
  document.addEventListener('click', event => {
    if (!navigation.contains(event.target) || event.target.closest('a')) closeMenus();
  });
  document.addEventListener('focusin', event => {
    if (!productMenu.contains(event.target)) productMenu.open = false;
    if (!navigation.contains(event.target)) moreToggle.setAttribute('aria-expanded', 'false');
  });
  const sections = new Set(['#products', '#product', '#memriva', '#belief', '#progress', '#future', '#contact']);
  let current = 0;
  let wheelLocked = false;
  let wheelDirection = 0;
  let wheelTimer;
  let touchStart = null;
  let artworkTimeline = null;

  document.querySelectorAll('[data-mail-user][data-mail-domain]').forEach(link => {
    link.href = `mailto:${link.dataset.mailUser}@${link.dataset.mailDomain}`;
  });

  const roomState = { progress: 0 };
  function updateRoomCamera() {
    if (window.roomView) window.roomView.setProgress(roomState.progress);
    else {
      const t = Math.max(0, roomState.progress - 1);
      roomCamera.setAttribute('transform', `matrix(${1 + .65 * t} 0 0 ${1 + .65 * t} ${-424.1 * t} ${-57.45 * t})`);
    }
  }
  if (window.gsap) {
    artworkTimeline = gsap.timeline({ paused: true, defaults: { ease: 'power2.inOut' }, onUpdate: updateRoomCamera });
    artworkTimeline.to(doorScene, { opacity: 0, x: -160, scale: 1.12, transformOrigin: '50% 50%', duration: 1 }, 0)
      .to(roomScene, { opacity: 1, duration: .9 }, .1)
      .to(roomState, { progress: 1, duration: 1 }, 0)
      .to(stage, { '--room-center': '#30271b', '--room-mid': '#282017', duration: 1 }, 0)
      .to(roomState, { progress: 2, duration: 1 }, 1)
      .to(stage, { '--room-center': '#322a1d', '--room-mid': '#292218', duration: 1 }, 1);
  }

  function lockOpeningLayout() {
    if (root.classList.contains('site-mode')) return;
    copy.style.setProperty('--opening-copy-height', `${panels[0].getBoundingClientRect().height}px`);
  }
  window.addEventListener('resize', lockOpeningLayout);
  document.fonts.ready.then(lockOpeningLayout);

  function syncArtwork(immediate = false) {
    const progress = current / (panels.length - 1);
    if (!artworkTimeline) {
      doorScene.style.opacity = current === 0 ? '1' : '0';
      roomScene.style.opacity = current === 0 ? '0' : '1';
      roomState.progress = current;
      updateRoomCamera();
      return;
    }
    gsap.killTweensOf(artworkTimeline);
    if (immediate || reduced.matches) {
      artworkTimeline.progress(progress);
      return;
    }
    gsap.to(artworkTimeline, { progress, duration: .85, ease: 'power2.inOut', overwrite: true });
  }

  function showScene(index, immediate = false) {
    current = Math.max(0, Math.min(index, panels.length - 1));
    panels.forEach((panel, position) => {
      const active = position === current;
      panel.classList.toggle('active', active);
      panel.inert = !active;
      panel.setAttribute('aria-hidden', String(!active));
    });
    doorScene.setAttribute('aria-hidden', String(current !== 0));
    roomScene.setAttribute('aria-hidden', String(current === 0));
    roomArt.setAttribute('aria-label', current === 2
      ? '视线靠近同一扇窗，窗外的山丘、道路和树木逐渐展开'
      : '走进同一间暖光里的房间，窗边书桌上摊着书页');
    stage.dataset.scene = String(current);
    count.textContent = `${current + 1} / ${panels.length}`;
    previous.disabled = current === 0;
    next.setAttribute('aria-label', current === panels.length - 1 ? '进入官网' : '下一幕');
    hint.textContent = current === panels.length - 1 ? '继续进入官网 ↓' : '滚动继续 ↓';
    syncArtwork(immediate);
  }

  function focusSection(target) {
    const section = document.querySelector(target);
    section.scrollIntoView({ behavior: 'instant', block: 'start' });
    section.focus({ preventScroll: true });
  }

  async function showRelease() {
    const release = document.getElementById('lilis-release');
    const [status, download] = release.children;
    status.textContent = '正在查询最新版本…';
    status.hidden = false;
    download.hidden = true;
    try {
      const response = await fetch('https://api.github.com/repos/LilisTech/LilisAgent/releases/latest', {
        method: 'HEAD', signal: AbortSignal.timeout(6000), referrerPolicy: 'no-referrer'
      });
      if (response.status === 404) {
        status.textContent = '首个公开版本准备中';
        return;
      }
      if (!response.ok) throw new Error('GitHub Releases HTTP ' + response.status);
      status.hidden = true;
    } catch (error) {
      status.textContent = '暂时无法查询最新版本。';
      download.querySelector('a').textContent = '前往 GitHub 查看 ↗';
      console.error('GitHub Releases', error);
    }
    download.hidden = false;
  }

  let releaseRequested = false;

  function enterWebsite(target, updateHistory = true) {
    if (!sections.has(target)) return;
    if (artworkTimeline) gsap.killTweensOf(artworkTimeline);
    root.classList.remove('paging');
    root.classList.add('site-mode');
    stage.inert = true;
    stage.setAttribute('aria-hidden', 'true');
    website.inert = false;
    if (!releaseRequested) {
      releaseRequested = true;
      showRelease();
    }
    website.removeAttribute('aria-hidden');
    if (updateHistory && location.hash !== target) history.pushState(null, '', target);
    focusSection(target);
  }

  function returnToStory(updateHistory = true) {
    root.classList.remove('site-mode');
    root.classList.add('paging');
    stage.inert = false;
    stage.removeAttribute('aria-hidden');
    website.inert = true;
    website.setAttribute('aria-hidden', 'true');
    wheelLocked = false;
    clearTimeout(wheelTimer);
    window.scrollTo({ top: 0, behavior: 'instant' });
    showScene(0, true);
    if (updateHistory && location.hash !== '#top') history.pushState(null, '', '#top');
    document.querySelector('.masthead .brand').focus({ preventScroll: true });
  }

  function advanceScene(direction) {
    if (direction > 0 && current === panels.length - 1) {
      enterWebsite('#products');
      return;
    }
    showScene(current + direction);
  }

  window.addEventListener('wheel', event => {
    if (productMenu.open || moreOpen()) return;
    if (!root.classList.contains('paging') || event.ctrlKey || !event.deltaY) return;
    if (Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
    event.preventDefault();
    const direction = Math.sign(event.deltaY);
    clearTimeout(wheelTimer);
    wheelTimer = setTimeout(() => { wheelLocked = false; }, 200);
    if (wheelLocked && direction === wheelDirection) return;
    wheelLocked = true;
    wheelDirection = direction;
    advanceScene(direction);
  }, { passive: false });

  window.addEventListener('keydown', event => {
    if (productMenu.open || moreOpen()) {
      if (event.key === 'Escape') {
        const trigger = productMenu.open ? productMenu.querySelector('summary') : moreToggle;
        closeMenus();
        trigger.focus({ preventScroll: true });
      }
      return;
    }
    if (!root.classList.contains('paging') || event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.target.closest('input,textarea,select,[contenteditable]')) return;
    if (event.key === ' ' && event.target.closest('a,button,summary')) return;
    if (event.repeat) return;
    if (event.key === 'Home' || event.key === 'End') {
      event.preventDefault();
      showScene(event.key === 'Home' ? 0 : panels.length - 1);
      return;
    }
    const direction = ['ArrowDown', 'PageDown', ' '].includes(event.key) ? 1
      : ['ArrowUp', 'PageUp'].includes(event.key) ? -1 : 0;
    if (!direction) return;
    event.preventDefault();
    advanceScene(direction);
  });

  stage.addEventListener('touchstart', event => {
    touchStart = event.touches.length === 1
      ? { x: event.touches[0].clientX, y: event.touches[0].clientY } : null;
  }, { passive: true });
  stage.addEventListener('touchcancel', () => { touchStart = null; }, { passive: true });
  stage.addEventListener('touchend', event => {
    if (!root.classList.contains('paging') || !touchStart || !event.changedTouches.length) return;
    const dx = event.changedTouches[0].clientX - touchStart.x;
    const dy = event.changedTouches[0].clientY - touchStart.y;
    touchStart = null;
    if (Math.abs(dy) > 60 && Math.abs(dy) > Math.abs(dx)) advanceScene(dy < 0 ? 1 : -1);
  }, { passive: true });

  previous.addEventListener('click', () => advanceScene(-1));
  next.addEventListener('click', () => advanceScene(1));
  document.querySelectorAll('a[href^="#"]').forEach(link => {
    link.addEventListener('click', event => {
      const target = link.getAttribute('href');
      if (target === '#top') {
        event.preventDefault();
        returnToStory();
      } else if (sections.has(target)) {
        event.preventDefault();
        enterWebsite(target);
      }
    });
  });
  window.addEventListener('popstate', () => {
    closeMenus();
    if (sections.has(location.hash)) enterWebsite(location.hash, false);
    else returnToStory(false);
  });
  reduced.addEventListener('change', () => syncArtwork(true));

  root.classList.add('enhanced');
  lockOpeningLayout();
  if (sections.has(location.hash)) enterWebsite(location.hash, false);
  else {
    root.classList.add('paging');
    website.inert = true;
    website.setAttribute('aria-hidden', 'true');
    showScene(0, true);
  }
})();
