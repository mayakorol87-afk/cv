/* =========================================================
   Media viewer — photos, the Lunemora gallery (incl. video),
   and PDFs (PDF.js from the original project's vendor folder).
   Reveal: a scan that opens from the thing you clicked.
   ========================================================= */
(function () {
  'use strict';

  const esc = (s) =>
    String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const onHttp = /^https?:$/.test(location.protocol);
  const motionOn = () => !document.body.classList.contains('no-motion');
  const FOCUSABLE = 'a[href], button:not([disabled]), select:not([disabled]), video[controls], [tabindex]:not([tabindex="-1"])';

  let V = null; // open viewer state
  const WIDE = window.matchMedia('(min-width: 960px)');

  // keep an element visually still while its scroll container changes width
  function holdAnchor(scroller, anchor, ms, fixedOff) {
    if (!scroller || !anchor || !anchor.isConnected) return;
    // keep it where it is on screen (or bring it into view if a resize pushed it off-screen)
    const raw = anchor.getBoundingClientRect().top - scroller.getBoundingClientRect().top;
    const off = fixedOff != null ? fixedOff : Math.max(90, Math.min(scroller.clientHeight * 0.55, raw));
    const end = performance.now() + ms;
    const step = () => {
      if (!anchor.isConnected) return;
      scroller.scrollTop += anchor.getBoundingClientRect().top - scroller.getBoundingClientRect().top - off;
      if (performance.now() < end) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }
  function setDocked(on) {
    if (!V || !V.dock) return;
    const { root, dock } = V;
    V.docked = on;
    root.classList.toggle('viewer--docked', on);
    dock.scene.classList.toggle('is-docked', on);
    if (on) {
      root.removeAttribute('aria-modal');
      clearInert();
    } else {
      root.setAttribute('aria-modal', 'true');
      inertOthers(document.getElementById('viewer-root'));
    }
    if (motionOn()) holdAnchor(dock.scene, dock.anchor, 700);
  }
  WIDE.addEventListener ? WIDE.addEventListener('change', () => V && V.dock && setDocked(WIDE.matches)) : WIDE.addListener(() => V && V.dock && setDocked(WIDE.matches));

  /* ---------------- script / pdf loading ---------------- */
  const loadScript = (src) =>
    new Promise((resolve, reject) => {
      const found = document.querySelector(`script[data-src="${src}"]`);
      if (found) {
        if (found.dataset.loaded) return resolve();
        found.addEventListener('load', resolve);
        found.addEventListener('error', reject);
        return;
      }
      const s = document.createElement('script');
      s.src = src;
      s.dataset.src = src;
      s.onload = () => {
        s.dataset.loaded = '1';
        resolve();
      };
      s.onerror = () => reject(new Error(`Could not load ${src}`));
      document.head.appendChild(s);
    });

  let pdfjs = null;
  function loadPdfJs() {
    if (!pdfjs) {
      pdfjs = (async () => {
        if (!window.pdfjsLib) await loadScript('vendor/pdfjs/pdf.min.js');
        const lib = window.pdfjsLib;
        if (onHttp) {
          if (!lib.GlobalWorkerOptions.workerSrc) lib.GlobalWorkerOptions.workerSrc = 'vendor/pdfjs/pdf.worker.min.js';
        } else if (!window.pdfjsWorker) {
          await loadScript('vendor/pdfjs/pdf.worker.min.js'); // file:// → run the worker on the main thread
        }
        return lib;
      })();
      pdfjs.catch(() => (pdfjs = null));
    }
    return pdfjs;
  }
  async function pdfBytes(pdf) {
    if (onHttp) {
      const r = await fetch(pdf.url);
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      return new Uint8Array(await r.arrayBuffer());
    }
    await loadScript(pdf.dataScript);
    const bin = atob(window[pdf.dataGlobal]);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }

  /* ---------------- inert / focus ---------------- */
  const inerted = [];
  function inertOthers(keep) {
    Array.from(document.body.children).forEach((el) => {
      if (el === keep || el.contains(keep) || el.tagName === 'SCRIPT' || el.inert) return;
      el.inert = true;
      inerted.push(el);
    });
  }
  function clearInert() {
    while (inerted.length) inerted.pop().inert = false;
  }

  /* ---------------- pan / zoom for images ---------------- */
  function panZoom(stage, img, onChange) {
    let z = 1, tx = 0, ty = 0, drag = null;
    const fitted = () => {
      const sw = stage.clientWidth - 32, sh = stage.clientHeight - 32;
      const nw = img.naturalWidth || sw, nh = img.naturalHeight || sh;
      const s = Math.min(1, sw / nw, sh / nh);
      return { w: nw * s, h: nh * s, sw, sh };
    };
    const apply = () => {
      const f = fitted();
      const mx = Math.max(0, (f.w * z - f.sw) / 2), my = Math.max(0, (f.h * z - f.sh) / 2);
      tx = clamp(tx, -mx, mx);
      ty = clamp(ty, -my, my);
      img.style.transform = `translate(${tx}px, ${ty}px) scale(${z})`;
      stage.classList.toggle('is-zoomed', z > 1.001);
      onChange && onChange(z);
    };
    const set = (nz) => {
      const o = z;
      z = clamp(Math.round(nz * 100) / 100, 1, 4);
      tx *= z / o;
      ty *= z / o;
      apply();
    };
    const down = (e) => {
      if (z <= 1.001 || e.button > 0) return;
      drag = { x: e.clientX, y: e.clientY, tx, ty, id: e.pointerId };
      stage.setPointerCapture(e.pointerId);
      stage.classList.add('is-panning');
    };
    const move = (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      tx = drag.tx + e.clientX - drag.x;
      ty = drag.ty + e.clientY - drag.y;
      apply();
    };
    const up = () => {
      drag = null;
      stage.classList.remove('is-panning');
    };
    const wheel = (e) => {
      if (!e.ctrlKey) return;
      e.preventDefault();
      set(z * Math.exp(-e.deltaY * 0.0025));
    };
    stage.addEventListener('pointerdown', down);
    stage.addEventListener('pointermove', move);
    stage.addEventListener('pointerup', up);
    stage.addEventListener('pointercancel', up);
    stage.addEventListener('wheel', wheel, { passive: false });
    const ro = new ResizeObserver(apply);
    ro.observe(stage);
    if (!img.complete) img.addEventListener('load', apply, { once: true });
    apply();
    return {
      get zoom() { return z; },
      zoomIn: () => set(z * 1.4),
      zoomOut: () => set(z / 1.4),
      reset: () => { z = 1; tx = 0; ty = 0; apply(); },
      zoomed: () => z > 1.001,
      destroy() {
        ro.disconnect();
        stage.removeEventListener('pointerdown', down);
        stage.removeEventListener('pointermove', move);
        stage.removeEventListener('pointerup', up);
        stage.removeEventListener('pointercancel', up);
        stage.removeEventListener('wheel', wheel);
      },
    };
  }

  /* =========================================================
     OPEN
     opts: { kind: 'images' | 'pdf', title, items, index, trigger, labels, thumbs, zoom, pdf }
     ========================================================= */
  function open(opts) {
    if (V) close({ instant: true });
    const L = Object.assign(
      { prev: 'Попередній', next: 'Наступний', zoomIn: 'Збільшити', zoomOut: 'Зменшити', fit: 'Вписати', close: 'Закрити', fullscreen: 'На весь екран' },
      opts.labels || {}
    );
    const root = document.createElement('div');
    root.className = 'viewer';
    root.setAttribute('role', 'dialog');
    root.setAttribute('aria-modal', 'true');
    root.setAttribute('aria-label', opts.title);
    const isPdf = opts.kind === 'pdf';
    root.innerHTML = `
      <div class="viewer-scan" aria-hidden="true"></div>
      <div class="viewer-bar">
        <p class="viewer-title">${esc(opts.title)}</p>
        <span class="viewer-count" aria-hidden="true"></span>
        <button type="button" class="v-btn v-btn--x" data-v="close" aria-label="${esc(L.close)}">×</button>
      </div>
      <div class="viewer-stage" tabindex="0" aria-roledescription="viewer"></div>
      <div class="viewer-foot">
        <p class="viewer-caption" aria-live="polite"></p>
        <div class="viewer-controls">
          <button type="button" class="v-btn" data-v="prev" aria-label="${esc(L.prev)}">‹</button>
          ${isPdf ? `<label class="sr" for="v-page">Слайд</label><select class="v-select" id="v-page" disabled></select>` : ''}
          <button type="button" class="v-btn" data-v="next" aria-label="${esc(L.next)}">›</button>
          ${opts.zoom !== false ? `
          <button type="button" class="v-btn" data-v="zoom-out" aria-label="${esc(L.zoomOut)}">−</button>
          <button type="button" class="v-btn" data-v="zoom-in" aria-label="${esc(L.zoomIn)}">+</button>
          <button type="button" class="v-btn" data-v="fit">${esc(L.fit)}</button>` : ''}
          ${opts.fullscreen ? `<button type="button" class="v-btn" data-v="fs">${esc(L.fullscreen)}</button>` : ''}
          ${isPdf && opts.pdf.download ? `<a class="v-btn" href="${opts.pdf.url}" download="${esc(opts.pdf.filename)}">PDF ↓</a>` : ''}
        </div>
      </div>
      ${opts.thumbs ? `<div class="viewer-thumbs" role="tablist" aria-label="${esc(opts.title)}"></div>` : ''}`;
    document.getElementById('viewer-root').appendChild(root);

    V = { root, opts, L, trigger: opts.trigger, stage: root.querySelector('.viewer-stage'), api: null, dock: opts.dock || null, docked: false };
    if (V.dock) {
      V.savedScroll = V.dock.scene.scrollTop;
      V.openOff = V.dock.anchor.getBoundingClientRect().top - V.dock.scene.getBoundingClientRect().top;
    }
    V.api = isPdf ? pdfMode(V) : imageMode(V);

    root.addEventListener('click', (e) => {
      const b = e.target.closest('[data-v]');
      if (!b || b.disabled) return;
      if (b.dataset.v === 'close') close();
      else V.api.act(b.dataset.v, b);
    });
    root.addEventListener('keydown', (e) => {
      if (e.key === 'Tab') return V.docked ? undefined : trap(e);
      if (e.target.closest('select, video, input')) return;
      if (e.key === 'ArrowRight' || e.key === 'PageDown') {
        e.preventDefault();
        V.api.act('next');
      } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
        e.preventDefault();
        V.api.act('prev');
      } else if (e.key === '+' || e.key === '=') V.api.act('zoom-in');
      else if (e.key === '-') V.api.act('zoom-out');
      else if (e.key === '0') V.api.act('fit');
    });
    // swipe on touch (images only, not while zoomed)
    let sx = null;
    V.stage.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'touch') sx = e.clientX;
    });
    V.stage.addEventListener('pointerup', (e) => {
      if (sx == null) return;
      const dx = e.clientX - sx;
      sx = null;
      if (!isPdf && Math.abs(dx) > 50 && !(V.api.zoomed && V.api.zoomed())) V.api.act(dx < 0 ? 'next' : 'prev');
    });

    if (V.dock && WIDE.matches) setDocked(true);
    else inertOthers(document.getElementById('viewer-root'));
    reveal(root, opts.trigger);
    window.KnotSound && window.KnotSound.play('media');
    setTimeout(() => V && V.root === root && V.stage.focus({ preventScroll: true }), motionOn() ? 120 : 0);
  }

  function trap(e) {
    const items = Array.from(V.root.querySelectorAll(FOCUSABLE)).filter((el) => el.offsetParent !== null);
    if (!items.length) return;
    const first = items[0], last = items[items.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  }

  /* the media reveal: a clip that opens from the trigger, with a scanning line */
  function rectInset(r) {
    const w = innerWidth, h = innerHeight;
    return `inset(${Math.max(0, r.top)}px ${Math.max(0, w - r.right)}px ${Math.max(0, h - r.bottom)}px ${Math.max(0, r.left)}px round 14px)`;
  }
  function reveal(root, trigger) {
    if (!motionOn() || !root.animate) return;
    const r = trigger && trigger.isConnected ? trigger.getBoundingClientRect() : null;
    const from = r ? rectInset(r) : 'inset(48% 0 48% 0)';
    root.animate([{ clipPath: from }, { clipPath: 'inset(0 0 0 0 round 0px)' }], { duration: 520, easing: 'cubic-bezier(.16,1,.3,1)' });
    root.querySelector('.viewer-scan').animate(
      [{ opacity: 1, transform: 'translateY(0)' }, { opacity: 1, offset: 0.85 }, { opacity: 0, transform: `translateY(${innerHeight}px)` }],
      { duration: 640, easing: 'cubic-bezier(.65,0,.35,1)' }
    );
  }

  function close({ instant = false } = {}) {
    if (!V) return;
    const { root, trigger, api, dock, docked, savedScroll, openOff } = V;
    V = null;
    api.destroy();
    clearInert();
    if (dock) {
      // the case expands back to full width and lands exactly where the visitor was
      dock.scene.classList.remove('is-docked');
      if (docked && motionOn()) holdAnchor(dock.scene, dock.anchor, 720, openOff);
      else if (savedScroll != null) dock.scene.scrollTop = savedScroll;
    }
    const done = () => root.remove();
    if (instant || !motionOn() || !root.animate) done();
    else {
      const r = trigger && trigger.isConnected ? trigger.getBoundingClientRect() : null;
      root.animate([{ clipPath: 'inset(0 0 0 0 round 0px)', opacity: 1 }, { clipPath: r ? rectInset(r) : 'inset(50% 0 50% 0)', opacity: 0.4 }], {
        duration: 360,
        easing: 'cubic-bezier(.65,0,.35,1)',
        fill: 'forwards',
      }).onfinish = done;
    }
    if (trigger && trigger.isConnected) trigger.focus({ preventScroll: true });
  }

  /* ---------------- images (+ optional video items) ---------------- */
  function imageMode(V) {
    const { root, opts, stage, L } = V;
    const items = opts.items;
    const count = root.querySelector('.viewer-count');
    const caption = root.querySelector('.viewer-caption');
    const thumbs = root.querySelector('.viewer-thumbs');
    const btn = (a) => root.querySelector(`[data-v="${a}"]`);
    let i = -1, pz = null, video = null;

    if (thumbs) {
      thumbs.innerHTML = items
        .map(
          (it, k) => `<button type="button" role="tab" class="viewer-thumb" data-k="${k}" aria-selected="false" tabindex="-1" aria-label="${esc(it.title || it.alt)}">
            <img src="${it.thumb || it.poster || it.src}" alt="" loading="lazy" />${it.type === 'video' ? '<b class="p-mp4" aria-hidden="true">MP4</b>' : ''}
            <span aria-hidden="true">${esc(it.title || '')}</span></button>`
        )
        .join('');
      thumbs.addEventListener('click', (e) => {
        const t = e.target.closest('[data-k]');
        if (t) show(+t.dataset.k);
      });
      thumbs.addEventListener('keydown', (e) => {
        const map = { ArrowLeft: i - 1, ArrowRight: i + 1, Home: 0, End: items.length - 1 };
        if (!(e.key in map)) return;
        e.preventDefault();
        e.stopPropagation();
        show(map[e.key]);
        thumbs.children[i].focus();
      });
    }

    function stopVideo() {
      if (video) try { video.pause(); } catch (e) { /* noop */ }
    }
    function sync() {
      const it = items[i];
      btn('prev').disabled = i === 0;
      btn('next').disabled = i === items.length - 1;
      const isImg = it.type !== 'video';
      if (btn('zoom-in')) {
        btn('zoom-in').disabled = !isImg || (pz && pz.zoom >= 3.99);
        btn('zoom-out').disabled = !isImg || !pz || !pz.zoomed();
        btn('fit').disabled = !isImg || !pz || !pz.zoomed();
      }
    }
    function show(n) {
      n = clamp(n, 0, items.length - 1);
      if (n === i) return;
      stopVideo();
      if (pz) pz.destroy();
      pz = null;
      video = null;
      i = n;
      const it = items[i];
      stage.innerHTML = '';
      const frame = document.createElement('div');
      frame.className = 'viewer-frame';
      if (it.type === 'video') {
        frame.innerHTML = `<video class="viewer-video" controls playsinline preload="metadata" poster="${it.poster}" aria-label="${esc(it.title)}" aria-describedby="v-desc"><source src="${it.src}" type="video/mp4" /></video><p class="sr" id="v-desc">${esc(it.alt)}</p>`;
        stage.appendChild(frame);
        video = frame.querySelector('video');
        const fail = () => failed(frame, 'Не вдалося завантажити відео.');
        video.addEventListener('error', fail);
        video.querySelector('source').addEventListener('error', fail);
      } else {
        frame.innerHTML = `<img class="viewer-img" src="${it.full || it.src}" alt="${esc(it.alt)}" draggable="false" decoding="async" />`;
        stage.appendChild(frame);
        const img = frame.querySelector('img');
        img.addEventListener('error', () => failed(frame, 'Не вдалося завантажити зображення.'));
        if (opts.zoom !== false) pz = panZoom(stage, img, sync);
      }
      count.textContent = `${i + 1} / ${items.length}`;
      caption.innerHTML = it.title ? `<b>${esc(it.title)}</b> — ${i + 1} з ${items.length}` : `${i + 1} / ${items.length}`;
      if (thumbs) {
        Array.from(thumbs.children).forEach((t, k) => {
          t.setAttribute('aria-selected', String(k === i));
          t.tabIndex = k === i ? 0 : -1;
        });
        thumbs.children[i].scrollIntoView({ block: 'nearest', inline: 'nearest' });
      }
      // preload neighbours
      [i - 1, i + 1].forEach((k) => {
        if (items[k] && items[k].type !== 'video') new Image().src = items[k].full || items[k].src;
      });
      sync();
    }
    function failed(frame, msg) {
      stopVideo();
      frame.innerHTML = `<div class="viewer-status"><span>${esc(msg)}</span><button type="button" class="v-btn" data-retry>Спробувати ще раз</button></div>`;
      frame.querySelector('[data-retry]').addEventListener('click', () => {
        const k = i;
        i = -1;
        show(k);
      });
    }

    show(opts.index || 0);
    return {
      zoomed: () => !!(pz && pz.zoomed()),
      act(a, b) {
        if (a === 'prev') show(i - 1);
        else if (a === 'next') show(i + 1);
        else if (a === 'zoom-in' && pz) pz.zoomIn();
        else if (a === 'zoom-out' && pz) pz.zoomOut();
        else if (a === 'fit' && pz) pz.reset();
        else if (a === 'fs') {
          const target = video || stage;
          if (video && !video.requestFullscreen && video.webkitEnterFullscreen) video.webkitEnterFullscreen();
          else if (target.requestFullscreen) target.requestFullscreen().catch(() => {});
        }
        if (b && b.disabled && (a === 'prev' || a === 'next')) btn(a === 'prev' ? 'next' : 'prev').focus();
      },
      destroy() {
        stopVideo();
        if (pz) pz.destroy();
        if (document.fullscreenElement && root.contains(document.fullscreenElement)) document.exitFullscreen().catch(() => {});
      },
    };
  }

  /* ---------------- PDF, one page at a time ---------------- */
  function pdfMode(V) {
    const { root, opts, stage } = V;
    const pdf = opts.pdf;
    stage.innerHTML = `
      <div class="viewer-pdf"><div class="viewer-pdf-pad"><div class="viewer-sheet"></div></div></div>
      <div class="viewer-status"><span class="bar"></span><span>loading pdf…</span></div>`;
    const scroller = stage.querySelector('.viewer-pdf');
    const sheet = stage.querySelector('.viewer-sheet');
    const status = stage.querySelector('.viewer-status');
    const sel = root.querySelector('#v-page');
    const count = root.querySelector('.viewer-count');
    const caption = root.querySelector('.viewer-caption');
    const btn = (a) => root.querySelector(`[data-v="${a}"]`);
    let doc = null, n = 0, page = 1, zoom = 1, aspect = 16 / 9, seq = 0, task = null, dead = false, timer = null, drag = null;
    let blobUrl = null;
    const dpr = Math.min(devicePixelRatio || 1, 2);

    const sizes = () => {
      const aw = Math.max(60, scroller.clientWidth - 32), ah = Math.max(60, scroller.clientHeight - 32);
      const w = Math.round(Math.min(aw, ah * aspect) * zoom);
      return { w, h: Math.round(w / aspect) };
    };
    const layout = () => {
      const { w, h } = sizes();
      sheet.style.width = `${w}px`;
      sheet.style.height = `${h}px`;
      stage.classList.toggle('is-zoomed', zoom > 1.001);
    };
    const sync = () => {
      btn('prev').disabled = !doc || page <= 1;
      btn('next').disabled = !doc || page >= n;
      btn('zoom-out').disabled = !doc || zoom <= 0.501;
      btn('zoom-in').disabled = !doc || zoom >= 2.999;
      btn('fit').disabled = !doc || Math.abs(zoom - 1) < 0.001;
      sel.disabled = !doc;
      if (doc) sel.value = String(page);
      count.textContent = doc ? `${page} / ${n}` : '';
      const cap = typeof pdf.caption === 'function' ? pdf.caption(n) : pdf.caption;
      caption.textContent = doc ? `${cap ? cap + ' · ' : ''}${page} / ${n}` : '';
    };
    async function render() {
      if (!doc) return;
      const my = ++seq;
      if (task) { task.cancel(); task = null; }
      const pg = await doc.getPage(page);
      if (dead || my !== seq) return;
      const v1 = pg.getViewport({ scale: 1 });
      aspect = v1.width / v1.height;
      layout();
      const { w } = sizes();
      const vp = pg.getViewport({ scale: Math.min(w * dpr, 3600) / v1.width });
      const c = document.createElement('canvas');
      c.width = Math.round(vp.width);
      c.height = Math.round(vp.height);
      c.setAttribute('aria-hidden', 'true');
      const t = pg.render({ canvasContext: c.getContext('2d', { alpha: false }), viewport: vp });
      task = t;
      try { await t.promise; } catch (e) { return; } // cancelled by newer navigation
      if (task === t) task = null;
      if (dead || my !== seq) return;
      sheet.replaceChildren(c);
    }
    function go(p) {
      if (!doc) return;
      p = clamp(p, 1, n);
      if (p === page) return;
      page = p;
      scroller.scrollTop = 0;
      scroller.scrollLeft = 0;
      sync();
      render();
    }
    function setZoom(z) {
      z = clamp(Math.round(z * 100) / 100, 0.5, 3);
      if (Math.abs(z - zoom) < 0.001) return;
      const cx = (scroller.scrollLeft + scroller.clientWidth / 2) / Math.max(1, scroller.scrollWidth);
      const cy = (scroller.scrollTop + scroller.clientHeight / 2) / Math.max(1, scroller.scrollHeight);
      zoom = z;
      layout();
      scroller.scrollLeft = cx * scroller.scrollWidth - scroller.clientWidth / 2;
      scroller.scrollTop = cy * scroller.scrollHeight - scroller.clientHeight / 2;
      sync();
      clearTimeout(timer);
      timer = setTimeout(render, 140);
    }
    function fail(err) {
      console.error('[pdf]', err);
      status.hidden = false;
      status.innerHTML = `<span>Не вдалося відкрити PDF тут.</span>
        <span style="display:flex;gap:8px;flex-wrap:wrap;justify-content:center">
          <button type="button" class="v-btn" data-retry>Спробувати ще раз</button>
          ${pdf.download ? `<a class="v-btn" href="${blobUrl || pdf.url}" download="${esc(pdf.filename)}">PDF ↓</a>` : ''}
        </span>`;
      status.querySelector('[data-retry]').addEventListener('click', load);
    }
    async function load() {
      status.hidden = false;
      status.innerHTML = '<span class="bar"></span><span>loading pdf…</span>';
      try {
        const [lib, data] = await Promise.all([loadPdfJs(), pdfBytes(pdf)]);
        if (dead) return;
        if (pdf.download && !onHttp && !blobUrl) {
          blobUrl = URL.createObjectURL(new Blob([data], { type: 'application/pdf' }));
          root.querySelectorAll('a[download]').forEach((l) => (l.href = blobUrl));
        }
        const d = await lib.getDocument({ data, isEvalSupported: false }).promise;
        if (dead) { d.destroy(); return; }
        doc = d;
        n = doc.numPages; // re-read the real page count
        sel.innerHTML = Array.from({ length: n }, (_, k) => `<option value="${k + 1}">${k + 1} / ${n}</option>`).join('');
        page = Math.min(n, Math.max(1, pdf.startPage || 1)); // a slide can open the deck at its own page
        status.hidden = true;
        sync();
        await render();
      } catch (err) {
        if (!dead) fail(err);
      }
    }
    sel.addEventListener('change', () => go(parseInt(sel.value, 10)));
    scroller.addEventListener('wheel', (e) => {
      if (!e.ctrlKey || !doc) return;
      e.preventDefault();
      setZoom(zoom * Math.exp(-e.deltaY * 0.0025));
    }, { passive: false });
    scroller.addEventListener('pointerdown', (e) => {
      if (zoom <= 1.001 || e.button > 0 || e.pointerType === 'touch') return;
      drag = { x: e.clientX, y: e.clientY, l: scroller.scrollLeft, t: scroller.scrollTop, id: e.pointerId };
      scroller.setPointerCapture(e.pointerId);
      stage.classList.add('is-panning');
    });
    scroller.addEventListener('pointermove', (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      scroller.scrollLeft = drag.l - (e.clientX - drag.x);
      scroller.scrollTop = drag.t - (e.clientY - drag.y);
    });
    const end = () => { drag = null; stage.classList.remove('is-panning'); };
    scroller.addEventListener('pointerup', end);
    scroller.addEventListener('pointercancel', end);
    let last = '';
    const ro = new ResizeObserver(() => {
      const s = `${scroller.clientWidth}x${scroller.clientHeight}`;
      if (s === last) return;
      last = s;
      layout();
      clearTimeout(timer);
      timer = setTimeout(render, 160);
    });
    ro.observe(scroller);
    layout();
    sync();
    load();
    return {
      act(a, b) {
        if (a === 'prev') go(page - 1);
        else if (a === 'next') go(page + 1);
        else if (a === 'zoom-in') setZoom(zoom + 0.25);
        else if (a === 'zoom-out') setZoom(zoom - 0.25);
        else if (a === 'fit') setZoom(1);
        if (b && b.disabled && (a === 'prev' || a === 'next')) btn(a === 'prev' ? 'next' : 'prev').focus();
      },
      destroy() {
        dead = true;
        ro.disconnect();
        clearTimeout(timer);
        if (task) task.cancel();
        if (doc) doc.destroy();
        if (blobUrl) { const u = blobUrl; setTimeout(() => URL.revokeObjectURL(u), 60000); }
      },
    };
  }

  window.Media = {
    open,
    close: () => close(),
    isOpen: () => !!V,
  };
})();
