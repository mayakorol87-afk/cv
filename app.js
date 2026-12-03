/* =========================================================
   COVER — the CV as a living magazine cover.
   The cover breathes in four layers; a cover line opens its spread
   by turning the page; Back closes the page onto the same line.
   ========================================================= */
(function () {
  'use strict';

  const CV = window.CV;
  const WX = window.WORK_EXPERIENCE || [];
  const UI = CV.UI;
  const L = UI.labels;
  const $ = (s, r = document) => r.querySelector(s);
  const body = document.body;
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const SECTIONS = ['work', 'projects', 'about', 'contact'];
  const PROJECTS = CV.projects.list.map((p) => p.id);
  const NAME = 'Maiia Korol';
  const ROLE = 'Marketing & Communications Specialist';
  const CV_PDF = { url: 'media/cv/Maiia_Korol_CV.pdf', filename: 'Maiia_Korol_CV.pdf', dataScript: 'media/cv/cv-pdf.js', dataGlobal: 'MAIIA_CV_PDF_BASE64' };
  const photo = (id) => CV.about.photos.find((p) => p.id === id);

  const coverEl = $('#cv-cover');
  const fx = $('#fx');

  /* ---------------- motion: system setting + visible toggle ---------------- */
  const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
  let userMotion = null;
  try { const v = localStorage.getItem('cover-motion'); if (v) userMotion = v === 'on'; } catch (e) { /* storage off */ }
  let motion = userMotion == null ? !mq.matches : userMotion;
  const motionBtn = $('#motion-btn');
  function applyMotion() {
    body.classList.toggle('no-motion', !motion);
    motionBtn.setAttribute('aria-pressed', String(motion));
    motionBtn.querySelector('.hud-state').textContent = motion ? 'on' : 'off';
  }
  motionBtn.addEventListener('click', () => {
    motion = !motion;
    userMotion = motion;
    try { localStorage.setItem('cover-motion', motion ? 'on' : 'off'); } catch (e) { /* ignore */ }
    applyMotion();
  });
  (mq.addEventListener ? mq.addEventListener.bind(mq, 'change') : mq.addListener.bind(mq))(() => {
    if (userMotion == null) { motion = !mq.matches; applyMotion(); }
  });
  applyMotion();

  /* =========================================================
     THE COVER
     ========================================================= */
  function barcode(str) {
    let x = 0; const bars = [];
    for (const ch of str) { const c = ch.charCodeAt(0); for (let k = 0; k < 3; k++) { const w = 1 + ((c >> k) & 1) * 2; bars.push(`<rect x="${x}" y="0" width="${w}" height="34"/>`); x += w + 1 + ((c >> (k + 3)) & 1); } }
    return `<svg viewBox="0 0 ${x} 34" preserveAspectRatio="none" aria-hidden="true">${bars.join('')}</svg>`;
  }
  /* "a little more about me": five snapshots tossed out of the line, each landing at its own angle.
     x / y in snapshot sizes inside the cluster, r = landing tilt, fx / fy = where it flies in from, d = delay, w = idle drift period */
  const SCATTER = [
    { id: 'coffee', x: 0.95, y: 0.0, r: 7, fx: 0.4, fy: 1.6, d: 0, w: 5.2 },
    { id: 'brick-corridor', x: 2.1, y: 0.32, r: -5, fx: -0.6, fy: 1.3, d: 140, w: 6.1 },
    { id: 'child-hat', x: 0.0, y: 0.9, r: -9, fx: 0.9, fy: 0.9, d: 70, w: 5.7 },
    { id: 'pier-peace', x: 1.22, y: 1.12, r: 10, fx: 0.1, fy: 0.7, d: 210, w: 6.6 },
    { id: 'sea-station', x: 2.28, y: 1.5, r: -3, fx: -0.9, fy: 0.5, d: 280, w: 5.9 },
  ];
  function buildCover() {
    const [lune, bth] = CV.projects.list;
    const email = CV.contact.contacts.find((c) => c.id === 'email');
    const phone = CV.contact.contacts.find((c) => c.id === 'phone');
    const now = WX[0];
    const duo = SECTIONS.map((k) => `<img class="cv-p cv-duo" data-ink="${k}" src="media/cover/maiia-${k}.webp" alt="" decoding="async">`).join('');
    coverEl.innerHTML = `
      <div class="cv-page" id="cv-page">
        <div class="cv-tilt">
          <div class="cv-l cv-l--mast"><p class="cv-mast" aria-hidden="true"><span>MAIIA</span></p><p class="cv-by" aria-hidden="true"><i>by</i> <b>${esc(NAME)}</b></p></div>
          <div class="cv-l cv-l--person">
            <div class="cv-person"><div class="cv-breathe">
              <img class="cv-shadow" src="media/cover/maiia-shadow.webp" alt="" aria-hidden="true" decoding="async">
              <img class="cv-p" src="media/cover/maiia.webp" alt="Майя в окулярах і чорному бомбері з білими смужками" decoding="async">${duo}
            </div></div>
          </div>
          <div class="cv-l cv-l--lines">
            <div class="cv-top"><span>Issue Nº 01 · CV edition</span><span>${esc(ROLE)}</span><span></span></div>
            <h1 class="sr" id="cv-title">${esc(NAME)} — ${esc(ROLE)}</h1>
            <nav class="cv-lines" aria-label="CV">
              <p class="cv-quote" lang="en" style="--i:1">${esc(CV.intro.lines[0])} ${esc(CV.intro.lines[1])}</p>
              <a class="cl cl--work" href="#work" data-go="work" id="go-work" style="--i:0">
                  <span class="cl-n">01</span><span class="cl-t">${esc(L.work)}</span>
                  <span class="cl-s">${esc(now.title)} — ${esc(now.company)}</span>
                  <span class="cl-prev" aria-hidden="true"><ol class="pv-roles">${WX.map((j) => `<li><span>${esc(j.listPeriod)}</span>${esc(j.title)}</li>`).join('')}</ol></span>
                </a>
              <a class="cl cl--projects" href="#projects/${lune.id}" data-go="projects" data-project="${lune.id}" id="go-projects" style="--i:1">
                  <span class="cl-n">02</span><span class="cl-t">${esc(L.projects)}</span>
                  <span class="cl-s">${esc(lune.title)} · ${esc(bth.title)}</span>
                  <span class="cl-prev" aria-hidden="true"><span class="pv-thumbs">
                    <figure><img src="${esc(CV.projects.covers[lune.id].src)}" alt="" style="object-position:62% 50%"><figcaption>${esc(lune.title)}</figcaption></figure>
                    <figure><img src="media/cover/bth-wave.jpg" alt=""><figcaption>${esc(bth.title)}</figcaption></figure>
                  </span></span>
                </a>
              <a class="cl cl--about" href="#about" data-go="about" id="go-about" style="--i:2">
                  <span class="cl-n">03</span><span class="cl-t">${esc(L.about)}</span>
                  <span class="cl-prev cl-prev--scatter" aria-hidden="true">${SCATTER.map((p, k) => `<i class="pv-snap" style="--x:${p.x};--y:${p.y};--r:${p.r}deg;--fx:${p.fx};--fy:${p.fy};--d:${p.d}ms;--w:${p.w}s"><img src="media/about/thumbs/${p.id}.jpg" alt="" decoding="async"></i>`).join('')}</span>
                </a>
              <a class="cl cl--contact" href="#contact" data-go="contact" id="go-contact" style="--i:3">
                  <span class="cl-n">04</span><span class="cl-t">${esc(L.contact)}</span>
                  <span class="cl-s">${esc(UI.contact.status)}</span>
                  <span class="cl-prev" aria-hidden="true"><span class="pv-contact"><span>${esc(email.value)}</span><span>${esc(phone.value)}</span></span></span>
                </a>
            </nav>
            <div class="cv-meta">
              <button type="button" class="cv-dl" data-cv id="go-cv">download my CV <span aria-hidden="true">↓</span></button>
              ${barcode(NAME.toUpperCase())}
            </div>
          </div>
        </div>
        <div class="cv-shade"></div>
      </div>`;

    // hover / focus: one ink per section, the photo turns duotone, the other lines step back
    const lines = [...coverEl.querySelectorAll('.cl')];
    let hot = null;
    function setHot(a) {
      if (hot === a) return;
      hot = a;
      lines.forEach((l) => l.classList.toggle('is-on', l === a));
      coverEl.classList.toggle('has-hot', !!a);
      if (a) coverEl.dataset.ink = a.dataset.go; else delete coverEl.dataset.ink;
    }
    lines.forEach((a) => {
      a.addEventListener('pointerenter', (e) => { if (e.pointerType !== 'touch') setHot(a); });
      a.addEventListener('pointerleave', (e) => { if (e.pointerType !== 'touch' && document.activeElement !== a) setHot(null); });
      a.addEventListener('focus', () => setHot(a));
      a.addEventListener('blur', () => { if (!a.matches(':hover')) setHot(null); });
    });
    coverEl.addEventListener('click', (e) => {
      const cv = e.target.closest('[data-cv]');
      if (cv) { openCV(cv); return; }
      const a = e.target.closest('[data-go]');
      if (!a) return;
      e.preventDefault();
      navigate(a.dataset.go, { trigger: a, project: a.dataset.project });
    });
    coverEl.clearHot = () => setHot(null);
    // the cover never scrolls, even when focus lands near an edge
    [coverEl, $('#cv-page', coverEl)].forEach((el) => el.addEventListener('scroll', () => { el.scrollTop = 0; el.scrollLeft = 0; }));

    // the cover is a physical object: four layers follow the pointer
    let tx = 0, ty = 0, cx = 0, cy = 0, raf = 0;
    const step = () => {
      cx += (tx - cx) * 0.07; cy += (ty - cy) * 0.07;
      coverEl.style.setProperty('--mx', cx.toFixed(4));
      coverEl.style.setProperty('--my', cy.toFixed(4));
      raf = Math.abs(tx - cx) + Math.abs(ty - cy) > 0.0005 ? requestAnimationFrame(step) : 0;
    };
    window.addEventListener('pointermove', (e) => {
      if (e.pointerType === 'touch' || !motion || view !== 'cover') return;
      tx = (e.clientX / innerWidth) * 2 - 1;
      ty = (e.clientY / innerHeight) * 2 - 1;
      if (!raf) raf = requestAnimationFrame(step);
    });
    document.addEventListener('pointerleave', () => { tx = 0; ty = 0; if (!raf) raf = requestAnimationFrame(step); });
  }

  function openCV(trigger) {
    window.Media.open({
      kind: 'pdf',
      title: `${NAME} — CV`,
      trigger,
      pdf: Object.assign({}, CV_PDF, { download: true, caption: (n) => `PDF · ${n} ${n === 1 ? 'сторінка' : n < 5 ? 'сторінки' : 'сторінок'}` }),
    });
  }

  /* =========================================================
     NAVIGATION — the page turns
     ========================================================= */
  let view = 'boot';
  let busy = false;
  let pending = null;
  let returnTo = { id: 'go-work' };

  const hashFor = (v, project) => (v === 'projects' && project ? `#projects/${project}` : `#${v}`);
  function parse(hash) {
    const h = (hash || '').replace(/^#/, '');
    if (!h) return null;
    if (h === 'cover' || h === 'index') return { view: 'cover' };
    const [v, sub] = h.split('/');
    if (!SECTIONS.includes(v)) return null;
    return { view: v, project: v === 'projects' ? (PROJECTS.includes(sub) ? sub : PROJECTS[0]) : null };
  }
  function clearFx() { fx.innerHTML = ''; fx.className = 'fx'; fx.removeAttribute('style'); }

  function showSection(v, { project } = {}) {
    SECTIONS.forEach((k) => { if (k !== v && !Sections.el(k).hidden) Sections.hide(k); });
    if (v === 'projects') Sections.project(project || PROJECTS[0]);
    Sections.show(v);
    Sections.enter(v);
    body.classList.add('in-section');
    view = v;
  }
  function hideCover() {
    coverEl.hidden = true;
    body.classList.remove('on-cover');
    if (coverEl.clearHot) coverEl.clearHot();
  }
  function focusSection(v) {
    const go = () => {
      if (view !== v) return;
      const t = v === 'projects' ? $(`#pj-title-${Sections.currentProject()}`) : null;
      if (t) t.focus({ preventScroll: true });
      else Sections.focus(v);
    };
    go();
    setTimeout(go, 160);
  }

  const TURN = { duration: 1050, easing: 'cubic-bezier(.6,.02,.25,1)' };
  async function turnPage(go) {
    const page = $('#cv-page');
    const shade = $('.cv-shade', coverEl);
    go(); // the spread is already lying underneath
    const gutter = document.createElement('i');
    gutter.className = 'fx-gutter';
    fx.appendChild(gutter);
    fx.classList.add('is-on', 'is-clear');
    coverEl.style.zIndex = '310';
    await Promise.all([
      page.animate([{ transform: 'rotateY(0deg)' }, { transform: 'rotateY(-96deg)' }], Object.assign({ fill: 'forwards' }, TURN)).finished,
      shade.animate([{ opacity: 0 }, { opacity: 1 }], Object.assign({ fill: 'forwards' }, TURN)).finished,
      gutter.animate([{ opacity: 1 }, { opacity: 0 }], { duration: TURN.duration * 1.1, easing: 'ease-out', fill: 'forwards' }).finished,
    ]);
    hideCover();
    coverEl.style.zIndex = '';
    page.getAnimations().forEach((a) => a.cancel());
    shade.getAnimations().forEach((a) => a.cancel());
    clearFx();
  }
  async function closePage() {
    const page = $('#cv-page');
    const shade = $('.cv-shade', coverEl);
    coverEl.hidden = false;
    coverEl.style.zIndex = '310';
    const gutter = document.createElement('i');
    gutter.className = 'fx-gutter';
    fx.appendChild(gutter);
    fx.classList.add('is-on', 'is-clear');
    const T = { duration: 900, easing: 'cubic-bezier(.45,0,.2,1)', fill: 'forwards' };
    await Promise.all([
      page.animate([{ transform: 'rotateY(-96deg)' }, { transform: 'rotateY(0deg)' }], T).finished,
      shade.animate([{ opacity: 1 }, { opacity: 0 }], T).finished,
      gutter.animate([{ opacity: 0 }, { opacity: 1 }], T).finished,
    ]);
    page.getAnimations().forEach((a) => a.cancel());
    shade.getAnimations().forEach((a) => a.cancel());
    coverEl.style.zIndex = '';
    clearFx();
  }

  async function navigate(v, { trigger = null, project = null, push = true } = {}) {
    if (busy) { pending = { view: v, project }; return; }
    if (v === view && v !== 'projects') return;
    if (v === 'projects' && view === 'projects') { setProject(project, { push }); return; }
    busy = true;
    const from = view;
    if (from === 'cover' && trigger && trigger.id) returnTo = { id: trigger.id };
    if (push) history.pushState({ view: v, project, fromCover: from === 'cover' }, '', hashFor(v, project));
    const go = () => showSection(v, { project });
    if (from === 'cover' && motion) await turnPage(go);
    else if (from === 'cover') { go(); hideCover(); }
    else {
      // between spreads: a quick cut through black
      fx.classList.add('is-on');
      await wait(90);
      go();
      clearFx();
    }
    coverEl.classList.remove('is-intro');
    focusSection(v);
    busy = false;
    flushPending();
  }
  function setProject(id, { push = true } = {}) {
    if (!PROJECTS.includes(id)) id = PROJECTS[0];
    if (push) history.replaceState(Object.assign({}, history.state, { view: 'projects', project: id }), '', hashFor('projects', id));
    Sections.project(id, { focus: true });
  }

  function requestCover() {
    if (busy) { pending = { view: 'cover' }; return; }
    if (window.Media.isOpen()) window.Media.close({ instant: true });
    if (history.state && history.state.fromCover && SECTIONS.includes(history.state.view)) history.back();
    else {
      history.replaceState({ view: 'cover' }, '', '#cover');
      closeToCover();
    }
  }
  async function closeToCover() {
    if (!SECTIONS.includes(view)) return;
    busy = true;
    body.classList.add('on-cover');
    if (motion) await closePage();
    else coverEl.hidden = false;
    SECTIONS.forEach((k) => { if (!Sections.el(k).hidden) Sections.hide(k); });
    body.classList.remove('in-section');
    view = 'cover';
    const back = document.getElementById(returnTo.id) || $('#go-work');
    back.focus({ preventScroll: true });
    if (motion) { back.classList.add('is-back'); setTimeout(() => back.classList.remove('is-back'), 1500); }
    busy = false;
    flushPending();
  }
  function flushPending() {
    if (!pending) return;
    const p = pending;
    pending = null;
    if (p.view === 'cover') { if (SECTIONS.includes(view)) requestCover(); }
    else navigate(p.view, { project: p.project, push: false });
  }

  window.addEventListener('popstate', () => {
    const r = parse(location.hash);
    if (busy) { pending = r && SECTIONS.includes(r.view) ? r : { view: 'cover' }; return; }
    if (window.Media.isOpen()) window.Media.close({ instant: true });
    if (!r || r.view === 'cover') { closeToCover(); return; }
    if (r.view === 'projects' && view === 'projects') { setProject(r.project, { push: false }); return; }
    navigate(r.view, { project: r.project, push: false });
  });
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (window.Media.isOpen()) { window.Media.close(); return; }
    if (SECTIONS.includes(view)) requestCover();
  });
  window.addEventListener('keydown', () => body.classList.remove('input-pointer'), true);
  // a keyboard visitor never waits for the entrance: everything is reachable at once
  window.addEventListener('keydown', (e) => { if (e.key === 'Tab') coverEl.classList.remove('is-intro'); }, true);
  window.addEventListener('pointerdown', () => body.classList.add('input-pointer'), true);
  $('#skip-link').addEventListener('click', (e) => {
    e.preventDefault();
    if (SECTIONS.includes(view)) Sections.focus(view);
    else $('#go-work').focus();
  });

  /* =========================================================
     BOOT
     ========================================================= */
  function boot() {
    buildCover();
    Sections.build($('#sections'), {
      back: () => requestCover(),
      go: (v, el) => navigate(v, { trigger: el }),
      cv: (el) => openCV(el),
      project: (id) => setProject(id),
    });
    body.classList.remove('is-booting');
    const r = parse(location.hash);
    history.replaceState({ view: 'cover' }, '', '#cover');
    if (!r || r.view === 'cover') {
      coverEl.hidden = false;
      body.classList.add('on-cover');
      view = 'cover';
      if (motion && !r) {
        coverEl.classList.add('is-intro');
        setTimeout(() => coverEl.classList.remove('is-intro'), 2600);
      }
      coverEl.focus({ preventScroll: true });
      return;
    }
    // direct access to a spread: the cover is the page before it
    history.pushState({ view: r.view, project: r.project, fromCover: true }, '', hashFor(r.view, r.project));
    view = 'cover';
    showSection(r.view, { project: r.project });
    focusSection(r.view);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
