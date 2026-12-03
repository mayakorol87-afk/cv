/* =========================================================
   Scenes — the four destinations. All copy comes from
   window.CV (generated verbatim) and window.WORK_EXPERIENCE
   (the original data file, loaded as-is).
   ========================================================= */
(function () {
  'use strict';

  const CV = window.CV;
  const WX = window.WORK_EXPERIENCE || [];
  const UI = CV.UI;
  const LABEL = UI.labels;

  const esc = (s) =>
    String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const inline = (s) => esc(s).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
  const isBoldOnly = (s) => /^\*\*[^*]+\*\*$/.test(s.trim());
  const stripBold = (s) => s.trim().replace(/^\*\*|\*\*$/g, '');
  const pad2 = (n) => String(n).padStart(2, '0');
  const d = (s) => `style="--d:${s}s"`;


  let handlers = { back() {}, go() {}, cv() {}, project() {} };
  const scenes = {};

  /* ---------------- shared shell ---------------- */
  const NUM = { work: '01', projects: '02', about: '03', contact: '04' };
  function shell(dest, cls, inner) {
    const right = dest === 'contact'
      ? `<button type="button" class="sx-link" data-cv>download my CV <span aria-hidden="true">↓</span></button>`
      : `<a class="sx-link" href="#contact" data-goto="contact">${esc(LABEL.contact)} <span aria-hidden="true">↗</span></a>`;
    return `
      <section class="scene ${cls}" id="scene-${dest}" data-dest="${dest}" aria-labelledby="${dest}-title" hidden>
        <div class="sx-bar">
          <a class="sx-back" href="#cover" data-back><span aria-hidden="true">←</span> cover</a>
          <span class="sx-where" aria-hidden="true"><b>${NUM[dest]}</b> ${esc(LABEL[dest])}</span>
          ${right}
        </div>
        <div class="scene-inner">${inner}</div>
      </section>`;
  }

  /* =========================================================
     WORK EXPERIENCE
     ========================================================= */
  const PDF_CASE = 'Media Intelligence Tracker';
  const PDF_HOST = 'Marketing Automation & Product Initiatives';

  function workBlocks(blocks, reveal) {
    const r = reveal ? ' data-reveal' : '';
    return blocks
      .map((b) => {
        if (b.t === 'ul') return `<ul>${b.items.map((it) => `<li${r}>${inline(it)}</li>`).join('')}</ul>`;
        if (b.t === 'p') return `<p${r}>${inline(b.text)}</p>`;
        if (b.t === 'table') return workTable(b);
        return '';
      })
      .join('');
  }
  function workTable(b) {
    const num = (s) => /^[\d\s.,%+-]+$/.test(s);
    return `<div class="w-table-wrap" role="region" aria-label="${esc(b.head[0])}" tabindex="0"><table class="w-table">
      <thead><tr>${b.head.map((h, i) => `<th scope="col" class="${i ? 'num' : ''}">${inline(h)}</th>`).join('')}</tr></thead>
      <tbody>${b.rows.map((r) => `<tr>${r.map((c, i) => (i === 0 ? `<th scope="row">${inline(c)}</th>` : `<td class="${num(c) ? 'num' : ''}">${inline(c)}</td>`)).join('')}</tr>`).join('')}</tbody>
    </table></div>`;
  }
  function workResults(blocks) {
    let html = '';
    const used = new Set();
    blocks.forEach((b, idx) => {
      if (used.has(idx)) return;
      if (b.t === 'ul') {
        html += `<ul class="w-stats">${b.items
          .map((it) => {
            const m = it.match(/^\*\*(.+?)\*\*\s*(?:—\s*)?(.+)$/);
            if (!m) return `<li><span class="w-stat-l">${inline(it)}</span></li>`;
            return `<li><span class="w-stat-v${m[1].length > 6 ? ' w-stat-v--text' : ''}">${esc(m[1])}</span> <span class="w-stat-l">${inline(m[2])}</span></li>`;
          })
          .join('')}</ul>`;
      } else if (b.t === 'table') {
        html += workTable(b);
      } else if (b.t === 'p' && isBoldOnly(b.text)) {
        const text = stripBold(b.text);
        const m = text.match(/^(\d+)\s+(.+)$/);
        const next = blocks[idx + 1];
        const desc = next && next.t === 'p' && !isBoldOnly(next.text) ? next : null;
        if (desc) used.add(idx + 1);
        html += `<div class="w-highlight">${m ? `<span class="w-highlight-v">${esc(m[1])}</span>` : ''}<div><p class="w-highlight-l">${esc(m ? m[2] : text)}</p>${desc ? `<p>${inline(desc.text)}</p>` : ''}</div></div>`;
      } else if (b.t === 'p') {
        html += `<p class="w-foot-note">${inline(b.text)}</p>`;
      }
    });
    return html;
  }
  function workCase(section) {
    const bl = section.blocks.filter((b) => b.t === 'p').map((b) => b.text);
    const pairs = [];
    let attach = null;
    for (let i = 1; i < bl.length; i++) {
      if (!isBoldOnly(bl[i])) continue;
      const label = stripBold(bl[i]);
      const value = bl[i + 1] && !isBoldOnly(bl[i + 1]) ? bl[++i] : '';
      if (/Walkthrough/i.test(label)) attach = { title: label, sub: value };
      else pairs.push({ label, value });
    }
    const items = pairs
      .map((p) => {
        const chips = p.value.includes(' · ') && p.value.split(' · ').every((x) => x.length < 30);
        return `<div><dt>${esc(p.label)}</dt><dd>${chips ? `<ul class="w-chips">${p.value.split(' · ').map((c) => `<li>${esc(c)}</li>`).join('')}</ul>` : `<span data-reveal>${inline(p.value)}</span>`}</dd></div>`;
      })
      .join('');
    return `<div class="w-case">
      <p class="w-case-kicker">${esc(bl[0])}</p>
      <h4 class="w-case-title">${esc(section.title)}</h4>
      <dl class="w-case-grid">${items}</dl>
      ${attach ? `<div class="w-attach">
          <span class="w-attach-text"><span class="w-attach-title">${esc(attach.title)}</span><span class="w-attach-sub">${esc(attach.sub)}</span></span>
          <button type="button" class="btn-signal" data-open-pdf="media-tracker" data-caption="${esc(attach.sub)}">${esc(UI.work.pdfButton)} <span aria-hidden="true">↗</span></button>
        </div>
        <p class="w-attach-note">${esc(UI.work.pdfNote)}</p>` : ''}
    </div>`;
  }
  /* ---------- role detail (same structure as the original window) ---------- */
  function workDetail(i) {
    const job = WX[i];
    const next = WX[i + 1];
    const caseSec = job.sections.find((s) => s.title === PDF_CASE);
    let body = '';
    job.sections.forEach((s, k) => {
      if (s === caseSec) return; // rendered inside its host section
      if (s.title === 'Про мою роль') {
        body += `<section class="w-sec w-sec--intro"><h4 class="w-sec-title">${esc(s.title)}</h4><div class="w-sec-body">${workBlocks(s.blocks, true)}</div></section>`;
        return;
      }
      if (s.title === 'Ключові компетенції') {
        const tags = s.blocks.map((b) => b.text).join(' · ').split(' · ');
        body += `<section class="w-sec"><h4 class="w-sec-title">${esc(s.title)}</h4><div class="w-sec-body"><ul class="w-tags">${tags.map((t, n) => `<li style="--i:${n}">${esc(t)}</li>`).join('')}</ul></div></section>`;
        return;
      }
      if (s.title === 'Результати') {
        body += `<section class="w-sec w-sec--results"><h4 class="w-sec-title">${esc(s.title)}</h4><div class="w-sec-body">${workResults(s.blocks)}</div></section>`;
        return;
      }
      const host = s.title === PDF_HOST && caseSec ? workCase(caseSec) : '';
      const count = s.blocks.reduce((n, b) => n + (b.t === 'ul' ? b.items.length : 0), 0);
      const sid = `w-area-${i}-${k}`;
      body += `<section class="w-area is-open">
          <h4 class="w-area-head"><button type="button" class="w-area-toggle" aria-expanded="true" aria-controls="${sid}">
            <span class="w-area-icon" aria-hidden="true"></span><span class="w-area-title">${esc(s.title)}</span>${count ? `<span class="w-area-count">${pad2(count)}</span>` : ''}
          </button></h4>
          <div class="w-area-body" id="${sid}"><div class="w-area-inner">${workBlocks(s.blocks, true)}${host}</div></div>
        </section>`;
    });
    const track = WX.map((_, k) => `<i class="${k === i ? 'is-here' : ''}${k > i ? ' is-before' : ''}"></i>`).join('');
    return `
      <article class="w-page w-detail" data-index="${i}">
        <div class="w-bar">
          <button type="button" class="btn-line w-back" data-w-back><span aria-hidden="true">←</span> ${esc(UI.work.back)}</button>
          <span class="w-track" aria-hidden="true">${track}</span>
          <span class="w-count">${pad2(i + 1)} / ${pad2(WX.length)}</span>
        </div>
        <header class="w-role-head">
          <p class="w-role-period">${esc(job.period)}</p>
          <h3 class="w-role-title" id="w-role-title" tabindex="-1">${esc(job.title)}</h3>
          <p class="w-role-company">${esc(job.company)}</p>
          <p class="w-role-meta">${esc(job.meta)}</p>
        </header>
        ${body}
        <footer class="w-foot">
          <button type="button" class="btn-line" data-w-back><span aria-hidden="true">←</span> ${esc(UI.work.back)}</button>
          ${next ? `<button type="button" class="w-next" data-w-go="${i + 1}"><small>${esc(UI.work.next)} <span aria-hidden="true">→</span></small><b>${esc(next.title)}</b></button>` : ''}
        </footer>
      </article>`;
  }

  /* ---------- the list: four roles on a rising level meter ---------- */
  function workList() {
    const rows = WX.map(
      (job, i) => `<li class="w-step${i === 0 ? ' is-now' : ''}" style="--i:${i}">
          <button type="button" class="w-row" data-w="${i}">
            <span class="w-row-node" aria-hidden="true"></span>
            <span class="w-row-period">${esc(job.listPeriod)}</span>
            <span class="w-row-title">${esc(job.title)}</span>
            <span class="w-row-co">${esc(job.company)}</span>
            <span class="w-row-arrow" aria-hidden="true">→</span>
          </button>
        </li>`
    ).join('');
    return `
      <div class="w-page w-list">
        <header class="w-list-head">
          <h3 class="w-list-title" tabindex="-1">${esc(UI.work.heading)}</h3>
          <span class="w-list-count">${pad2(WX.length)} ${esc(UI.work.positions)}</span>
        </header>
        <div class="w-steps-wrap">
          <span class="w-level" aria-hidden="true"><span class="w-level-fill"></span></span>
          <ol class="w-steps">${rows}</ol>
        </div>
      </div>`;
  }

  function buildWork() {
    return shell(
      'work',
      'scene--work',
      `<header class="w-head">
        <h2 class="huge" id="work-title" tabindex="-1" data-enter>${esc(LABEL.work)}</h2>
      </header>
      <div class="w-view" id="w-view"></div>`
    );
  }

  /* fast typewriter for long copy: per block, only when it scrolls into view */
  function typeBlock(el) {
    el.classList.remove('rv-pending');
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    const nodes = [];
    while (walker.nextNode()) if (walker.currentNode.nodeValue.trim()) nodes.push(walker.currentNode);
    if (!nodes.length) return;
    const parts = nodes.map((n) => {
      const full = n.nodeValue;
      const on = document.createTextNode('');
      const off = document.createElement('span');
      off.className = 'rv-off';
      off.textContent = full;
      n.parentNode.insertBefore(on, n);
      n.parentNode.replaceChild(off, n);
      return { full, on, off };
    });
    const total = parts.reduce((s, p) => s + p.full.length, 0);
    const caret = document.createElement('span');
    caret.className = 'rv-caret';
    caret.setAttribute('aria-hidden', 'true');
    const dur = Math.max(140, Math.min(520, total * 3)); // never more than ~0.5s per block
    const t0 = performance.now();
    const tick = (now) => {
      const t = Math.min(1, (now - t0) / dur);
      let n = Math.round(total * (1 - Math.pow(1 - t, 1.6)));
      for (const p of parts) {
        const k = Math.max(0, Math.min(p.full.length, n));
        n -= p.full.length;
        p.on.nodeValue = p.full.slice(0, k);
        p.off.textContent = p.full.slice(k);
        if (k > 0 && k < p.full.length) p.off.before(caret);
      }
      if (t < 1) requestAnimationFrame(tick);
      else {
        parts.forEach((p) => {
          p.on.nodeValue = p.full;
          p.off.remove();
        });
        caret.remove();
      }
    };
    requestAnimationFrame(tick);
  }

  function initWork(el) {
    const view = el.querySelector('#w-view');
    const motion = () => !document.body.classList.contains('no-motion');
    let mode = 'list';
    let index = -1;
    let listScroll = 0;
    let io = null;

    function armReveal(root) {
      if (io) io.disconnect();
      const blocks = Array.from(root.querySelectorAll('[data-reveal]'));
      return; // the cut keeps the reading still: no typewriter here
      if (!motion() || !('IntersectionObserver' in window)) return;
      blocks.forEach((b) => b.classList.add('rv-pending'));
      let q = 0;
      io = new IntersectionObserver(
        (entries) => {
          entries.filter((e) => e.isIntersecting).forEach((e) => {
            io.unobserve(e.target);
            const delay = q++ * 28;
            setTimeout(() => { typeBlock(e.target); q = Math.max(0, q - 1); }, delay);
          });
        },
        { root: el, rootMargin: '0px 0px 8% 0px' }
      );
      blocks.forEach((b) => io.observe(b));
    }

    function viewTop() {
      return view.getBoundingClientRect().top - el.getBoundingClientRect().top + el.scrollTop - 70;
    }

    function swap(html, { dir = 1, scrollTo = null, after } = {}) {
      const old = view.firstElementChild;
      const go = () => {
        view.innerHTML = html;
        const page = view.firstElementChild;
        if (scrollTo != null) el.scrollTop = scrollTo;
        if (motion()) {
          page.style.setProperty('--dir', dir);
          page.classList.add('is-entering');
          requestAnimationFrame(() => requestAnimationFrame(() => page.classList.remove('is-entering')));
        }
        armReveal(page);
        after && after(page);
      };
      if (old && motion()) {
        old.style.setProperty('--dir', dir);
        old.classList.add('is-leaving');
        setTimeout(go, 170);
      } else go();
    }

    function fillLevel(page, animate) {
      const fill = page.querySelector('.w-level-fill');
      const steps = Array.from(page.querySelectorAll('.w-step'));
      if (!fill) return;
      if (!animate) {
        fill.style.transform = 'scaleY(1)';
        steps.forEach((s) => s.classList.add('is-lit'));
        return;
      }
      fill.style.transform = 'scaleY(0)';
      // progression: the level rises from the first job (bottom) to the present one (top)
      steps.slice().reverse().forEach((s, n) => setTimeout(() => s.classList.add('is-lit'), 300 + n * 190));
      requestAnimationFrame(() => requestAnimationFrame(() => (fill.style.transform = 'scaleY(1)')));
    }

    function showList({ focusIndex = null, animate = false } = {}) {
      mode = 'list';
      const from = index;
      index = -1;
      swap(workList(), {
        dir: -1,
        scrollTo: listScroll,
        after(page) {
          fillLevel(page, animate && motion());
          const f = focusIndex != null ? page.querySelector(`[data-w="${focusIndex}"]`) : null;
          if (f) f.focus({ preventScroll: false });
        },
      });
      return from;
    }

    function showDetail(i) {
      if (mode === 'list') listScroll = el.scrollTop;
      mode = 'detail';
      index = i;
      swap(workDetail(i), {
        dir: 1,
        scrollTo: Math.max(0, viewTop()),
        after(page) { page.querySelector('#w-role-title').focus({ preventScroll: true }); },
      });
    }

    el.addEventListener('click', (e) => {
      const row = e.target.closest('[data-w]');
      if (row) return showDetail(+row.dataset.w);
      const go = e.target.closest('[data-w-go]');
      if (go) return showDetail(+go.dataset.wGo);
      if (e.target.closest('[data-w-back]')) {
        if (window.Media.isOpen()) window.Media.close();
        return showList({ focusIndex: index });
      }
      const tog = e.target.closest('.w-area-toggle');
      if (tog) {
        const sec = tog.closest('.w-area');
        const open = !sec.classList.contains('is-open');
        sec.classList.toggle('is-open', open);
        tog.setAttribute('aria-expanded', String(open));
        return;
      }
      const pdf = e.target.closest('[data-open-pdf]');
      if (pdf) {
        window.Media.open({
          kind: 'pdf',
          title: UI.work.pdfTitle,
          trigger: pdf,
          dock: { scene: el, anchor: pdf.closest('.w-case') || pdf },
          pdf: { url: 'media/work/media-tracker.pdf', dataScript: 'media/work/media-tracker-pdf.js', dataGlobal: 'MEDIA_TRACKER_PDF_BASE64', caption: pdf.dataset.caption },
        });
      }
    });
    el.addEventListener('keydown', (e) => {
      if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
      const rows = Array.from(el.querySelectorAll('.w-row'));
      const k = rows.indexOf(document.activeElement);
      if (k < 0) return;
      e.preventDefault();
      rows[Math.max(0, Math.min(rows.length - 1, k + (e.key === 'ArrowDown' ? 1 : -1)))].focus();
    });

    return {
      enter() {
        listScroll = 0;
        showList({ animate: true });
      },
      leave() {
        if (io) io.disconnect();
      },
    };
  }

  /* =========================================================
     MY PROJECTS
     ========================================================= */
  function projectCase(p) {
    const secs = p.sections
      .map((s) => {
        const paras = s.paras.map((t) => `<p>${inline(t)}</p>`).join('');
        const steps = s.steps.length ? `<ol>${s.steps.map((t) => `<li>${inline(t)}</li>`).join('')}</ol>` : '';
        return `<section class="p-sec"><h4>${esc(s.title)}</h4>${paras}${steps}</section>`;
      })
      .join('');
    let actions;
    if (p.id === 'lunemora') {
      actions = `<button type="button" class="btn-signal" data-gallery="0">${esc(p.actions[0])}</button>`;
    } else {
      const demo = p.actions[1].replace(/\s*↗\s*$/, '');
      actions = `<button type="button" class="btn-signal" data-pdf="bth">${esc(p.actions[0])}</button>
        <a class="btn-line" href="${CV.projects.demoUrl}" target="_blank" rel="noopener noreferrer">${esc(demo)} <span aria-hidden="true">↗</span><span class="sr"> (відкривається в новій вкладці)</span></a>`;
    }
    return `<div class="p-case-head"><p class="p-case-status">${esc(p.status)}</p><p class="p-case-title">${esc(p.title)}</p><p class="p-tagline">${esc(p.tagline)}</p></div>
      ${secs}<div class="p-actions">${actions}</div>`;
  }

  /* Before the Hit: frames from the original deck (page numbers in the PDF) */
  const BTH_FRAMES = [
    { src: 'media/before-the-hit/frames/slide-02.jpg', page: 2 },
    { src: 'media/before-the-hit/frames/slide-03.jpg', page: 3 },
    { src: 'media/before-the-hit/frames/slide-06.jpg', page: 6 },
    { src: 'media/before-the-hit/frames/slide-09.jpg', page: 9 },
  ];
  /* ---------- Lunemora in motion: one fragment per row, captions and chapters beside it ---------- */
  const FILMS = window.LUNEMORA_FILMS || { items: [] };
  const GALLERY_IMAGES = CV.projects.gallery.filter((g) => g.type !== 'video');
  const tc = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
  function films() {
    if (!FILMS.items.length) return '';
    let vi = 0;
    const rows = FILMS.items
      .map((f, k) => {
        const n = pad2(k + 1);
        const isVideo = f.type === 'video';
        const media = isVideo
          ? `<video muted loop playsinline preload="none" poster="${f.poster}" aria-hidden="true" tabindex="-1"><source src="${f.src}" type="video/mp4" /></video>
             <span class="pf-bar" aria-hidden="true"><i></i></span>
             <span class="pf-tc" aria-hidden="true"><span class="pf-now">0:00</span> / ${tc(f.duration)}</span>`
          : `<img src="${f.src}" alt="" loading="lazy" decoding="async" />`;
        const chapters = isVideo && f.chapters
          ? `<ol class="pf-chapters" aria-label="${esc(FILMS.chaptersLabel)}: ${esc(f.title)}">${f.chapters
              .map(([t, label], c) => `<li><button type="button" class="pf-ch" data-seek="${t}" data-ch="${c}"><span class="pf-ch-t">${tc(t)}</span>${esc(label)}</button></li>`)
              .join('')}</ol>`
          : '';
        const flip = isVideo && vi++ % 2 === 1 ? ' pf--flip' : '';
        return `<li class="pf pf--${isVideo ? 'video' : 'still'}${flip}" data-film="${k}" id="pf-${f.id}">
            <div class="pf-media">
              <button type="button" class="pf-frame" data-film-open="${k}" aria-label="${esc(FILMS.open)}: ${esc(f.title)}. ${esc(f.alt)}">${media}
                <b class="pj-tag" aria-hidden="true">${isVideo ? `MP4 · ${tc(f.duration)}` : esc(FILMS.still)}</b></button>
            </div>
            <div class="pf-text">
              <p class="pf-n" aria-hidden="true">${n}</p>
              <h5 class="pf-title">${esc(f.title)}</h5>
              <p class="pf-copy">${esc(f.text)}</p>
              ${chapters}
              <button type="button" class="pf-open" data-film-open="${k}">${esc(FILMS.open)} <span aria-hidden="true">↗</span></button>
            </div>
          </li>`;
      })
      .join('');
    return `<section class="pf-wrap" aria-labelledby="pf-heading">
        <header class="pf-head"><h4 id="pf-heading">${esc(FILMS.heading)} <span>· ${pad2(FILMS.items.length)}</span></h4><p>${esc(FILMS.note)}</p></header>
        <ol class="pf-list">${rows}</ol>
      </section>`;
  }

  function buildProjects() {
    const P = CV.projects;
    const media = (p) => {
      if (p.id === 'lunemora') {
        const grid = `<ul class="pj-gallery pj-gallery--four" aria-label="${esc(UI.projects.galleryTitle)}">${GALLERY_IMAGES
          .map(
            (g, k) => `<li><button type="button" data-gallery="${k}" aria-label="${esc(UI.projects.galleryTitle)}: ${esc(g.title)}">
              <img src="${g.src}" alt="" loading="lazy" decoding="async" />
              <span class="pj-cap" aria-hidden="true">${pad2(k + 1)} · ${esc(g.title)}</span></button></li>`
          )
          .join('')}</ul>`;
        return `${films()}<header class="pf-head pf-head--gallery"><h4>${esc(UI.projects.galleryTitle)} <span>· ${pad2(GALLERY_IMAGES.length)}</span></h4></header>${grid}`;
      }
      const c = P.covers[p.id];
      return `<ul class="pj-gallery pj-gallery--deck" aria-label="${esc(UI.projects.pdfTitle)}">
          <li class="pj-wide"><button type="button" data-pdf="bth" data-page="1" aria-label="${esc(UI.projects.pdfTitle)}"><img src="${c.src}" alt="${esc(c.alt)}" loading="lazy" decoding="async" /><b class="pj-tag" aria-hidden="true">PDF</b></button></li>
          ${BTH_FRAMES.map((f) => `<li><button type="button" data-pdf="bth" data-page="${f.page}" aria-label="${esc(UI.projects.pdfTitle)} · ${f.page}"><img src="${f.src}" alt="" loading="lazy" decoding="async" /><span class="pj-cap" aria-hidden="true">${pad2(f.page)}</span></button></li>`).join('')}
        </ul>`;
    };
    const page = (p, other, i) => `<article class="pj-case" id="pj-${p.id}" role="tabpanel" aria-labelledby="pj-title-${p.id}" data-case-page="${p.id}"${i ? ' hidden' : ''}>
          <header class="pj-head">
            <p class="pj-status">${esc(p.status)}</p>
            <h3 class="pj-title" id="pj-title-${p.id}" tabindex="-1">${esc(p.title)}</h3>
            <p class="pj-tagline" lang="en">${esc(p.tagline)}</p>
            <p class="pj-card">${esc(p.card)}</p>
          </header>
          <div class="pj-body">${projectCase(p).replace(/^<div class="p-case-head">[\s\S]*?<\/div>/, '')}</div>
          <div class="pj-media">${media(p)}</div>
          <div class="pj-foot"><a class="pj-next" href="#projects/${other.id}" data-project="${other.id}"><small>${esc(UI.projects.next)}</small><b>${esc(other.title)} →</b></a></div>
        </article>`;
    const [A, B] = P.list;
    const tabs = P.list
      .map((p, i) => `<a class="pj-tab" role="tab" href="#projects/${p.id}" id="pj-tab-${p.id}" aria-controls="pj-${p.id}" aria-selected="${i === 0}" data-project="${p.id}">
          <span class="pj-tab-n">${pad2(i + 1)}</span><span class="pj-tab-t">${esc(p.title)}</span></a>`)
      .join('');
    return shell(
      'projects',
      'scene--projects',
      `<header class="pj-top">
        <h2 class="huge pj-heading" id="projects-title" tabindex="-1">${esc(UI.projects.heading)}</h2>
        <nav class="pj-tabs" role="tablist" aria-label="${esc(LABEL.projects)}">${tabs}</nav>
      </header>
      ${page(A, B, 0)}${page(B, A, 1)}`
    );
  }

  function initProjects(el) {
    const P = CV.projects;
    const galleryItems = GALLERY_IMAGES.map((g) => ({ type: g.type, title: g.title, src: g.src, full: g.src, alt: g.alt }));
    const filmItems = FILMS.items.map((f) => ({ type: f.type, title: f.title, src: f.src, full: f.src, alt: f.alt, poster: f.poster, thumb: f.poster || f.src }));
    const motionOn = () => !document.body.classList.contains('no-motion');
    const rows = Array.from(el.querySelectorAll('.pf--video'));
    // each video row: plays muted while it is on screen, chapters follow the playhead
    rows.forEach((row) => {
      const v = row.querySelector('video');
      const f = FILMS.items[+row.dataset.film];
      const bar = row.querySelector('.pf-bar i');
      const now = row.querySelector('.pf-now');
      const chs = Array.from(row.querySelectorAll('.pf-ch'));
      row._video = v;
      v.addEventListener('timeupdate', () => {
        const t = v.currentTime;
        const d = v.duration || f.duration;
        bar.style.transform = `scaleX(${Math.min(1, t / d)})`;
        now.textContent = tc(t);
        let on = -1;
        (f.chapters || []).forEach(([s0], c) => { if (t + 0.05 >= s0) on = c; });
        chs.forEach((b, c) => b.classList.toggle('is-on', c === on));
      });
      v.addEventListener('play', () => row.classList.add('is-playing'));
      v.addEventListener('pause', () => row.classList.remove('is-playing'));
    });
    let io = null;
    const visible = new Set();
    function watch() {
      if (io || !('IntersectionObserver' in window)) return;
      io = new IntersectionObserver((entries) => {
        entries.forEach((en) => {
          const v = en.target._video;
          if (en.isIntersecting && en.intersectionRatio >= 0.55) {
            visible.add(en.target);
            if (motionOn() && !en.target.closest('[hidden]') && !window.Media.isOpen()) v.play().catch(() => {});
          } else {
            visible.delete(en.target);
            v.pause();
          }
        });
      }, { threshold: [0, 0.55] });
      rows.forEach((r) => io.observe(r));
    }
    function stopAll() {
      if (io) { io.disconnect(); io = null; }
      visible.clear();
      rows.forEach((r) => r._video.pause());
    }
    let current = P.list[0].id;
    function setProject(id, { focus = false } = {}) {
      if (!P.list.some((p) => p.id === id)) id = P.list[0].id;
      current = id;
      el.querySelectorAll('.pj-case').forEach((c) => (c.hidden = c.dataset.casePage !== id));
      el.querySelectorAll('.pj-tab').forEach((t) => t.setAttribute('aria-selected', String(t.dataset.project === id)));
      el.dataset.project = id;
      if (focus) {
        el.scrollTop = 0;
        el.querySelector(`#pj-title-${id}`).focus({ preventScroll: true });
      }
    }
    el.addEventListener('click', (e) => {
      const ch = e.target.closest('[data-seek]');
      if (ch) {
        const row = ch.closest('.pf');
        const v = row._video;
        const t = +ch.dataset.seek;
        const go = () => { v.currentTime = t + 0.01; v.play().catch(() => {}); };
        if (v.readyState >= 1) go();
        else { v.preload = 'auto'; v.addEventListener('loadedmetadata', go, { once: true }); v.load(); }
        return;
      }
      const fo = e.target.closest('[data-film-open]');
      if (fo) {
        rows.forEach((r) => r._video.pause());
        window.Media.open({ kind: 'images', title: FILMS.heading, items: filmItems, index: +fo.dataset.filmOpen, trigger: fo, thumbs: true, fullscreen: true, labels: { fullscreen: UI.projects.fullscreen } });
        return;
      }
      const g = e.target.closest('[data-gallery]');
      if (g) {
        window.Media.open({ kind: 'images', title: UI.projects.galleryTitle, items: galleryItems, index: +g.dataset.gallery, trigger: g, thumbs: true, fullscreen: true, labels: { fullscreen: UI.projects.fullscreen } });
        return;
      }
      const pdf = e.target.closest('[data-pdf]');
      if (pdf) {
        window.Media.open({
          kind: 'pdf',
          title: UI.projects.pdfTitle,
          trigger: pdf,
          pdf: Object.assign({}, P.pdf, { download: true, startPage: +pdf.dataset.page || 1, caption: (n) => `PDF · ${n} ${UI.projects.slides}` }),
        });
        return;
      }
      const o = e.target.closest('[data-project]');
      if (o) {
        e.preventDefault();
        handlers.project(o.dataset.project);
      }
    });
    el.addEventListener('keydown', (e) => {
      const t = e.target.closest('.pj-tab');
      if (!t || (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight')) return;
      e.preventDefault();
      const tabs = Array.from(el.querySelectorAll('.pj-tab'));
      const n = tabs[(tabs.indexOf(t) + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length];
      n.focus();
      handlers.project(n.dataset.project, { focus: false });
    });
    // motion switched off: everything stops where it is
    new MutationObserver(() => { if (!motionOn()) rows.forEach((r) => r._video.pause()); }).observe(document.body, { attributes: true, attributeFilter: ['class'] });
    // the viewer closes: the rows on screen pick up again
    document.addEventListener('focusin', () => {
      if (!io || window.Media.isOpen() || !motionOn()) return;
      visible.forEach((r) => { if (!r.closest('[hidden]') && r._video.paused) r._video.play().catch(() => {}); });
    });
    return {
      enter() { watch(); },
      leave() { stopAll(); },
      set(id, o) {
        setProject(id, o);
        if (id !== 'lunemora') rows.forEach((r) => r._video.pause());
        else if (io) { stopAll(); watch(); }
      },
      get: () => current,
    };
  }

  /* =========================================================
     A LITTLE MORE ABOUT ME
     ========================================================= */
  const PHOTO_DIMS = { odesa: [800, 555], 'painting-angel': [600, 800], 'painting-lilies': [600, 800], gym: [600, 800], improv: [503, 800], 'behind-the-scenes': [600, 800], urban: [800, 600] };
  function monogram(t) {
    if (t.mono) return t.mono;
    return t.name.replace(/[^A-Za-z]/g, '').slice(0, 2).replace(/^(.)(.)/, (m, a, b) => a.toUpperCase() + b.toLowerCase());
  }
  const AP = window.ABOUT_PHOTOS || { extra: [], order: [], crop: {} };
  function crateItems() {
    const all = CV.about.photos.concat(AP.extra);
    const byId = Object.fromEntries(all.map((p) => [p.id, p]));
    const ids = AP.order.length ? AP.order.filter((id) => byId[id]) : all.map((p) => p.id);
    all.forEach((p) => { if (!ids.includes(p.id)) ids.push(p.id); });
    return ids.map((id) => Object.assign({}, byId[id], { crop: AP.crop[id] || '50% 50%' }));
  }
  /* About me: a short lead, then two paragraphs side by side;
     the roles she names become pills that sync with a badge on the portrait */
  const ROLES = [
    { uk: 'маркетолог', en: 'a marketer' },
    { uk: 'аналітиком', en: 'an analyst' },
    { uk: 'психологом', en: 'a psychologist' },
    { uk: 'стратегом', en: 'a strategist' },
    { uk: 'креативником', en: 'a creative' },
    { uk: 'діджей', en: 'a DJ' },
  ];
  // wrap exact substrings of the (already verbatim) text; nothing is added or changed
  function dress(text) {
    let html = esc(text);
    ROLES.forEach((r, i) => { html = html.replace(new RegExp(`(^|[^\\p{L}])(${r.uk})(?=[^\\p{L}]|$)`, 'u'), `$1<span class="a-role" data-role="${i}">$2</span>`); });
    return html;
  }
  function aboutMe(A) {
    // the lead and the two paragraphs come straight from the data (Maiia's text, 3 Dec)
    let lead = A.aboutLead;
    let body = A.aboutText;
    if (!lead) { // older data: the first sentence of the first paragraph is the lead
      const [first, ...rest] = A.aboutText;
      const cut = first.indexOf('. ');
      lead = cut > 0 ? first.slice(0, cut + 1) : first;
      body = [cut > 0 ? first.slice(cut + 2) : '', ...rest].filter(Boolean);
    }
    return `<div class="a-about">
        <figure class="a-portrait">
          <img src="${A.portrait.src}" alt="${esc(A.portrait.alt)}" width="${A.portrait.w}" height="${A.portrait.h}" decoding="async" />
          <figcaption class="a-badge" lang="en" aria-hidden="true"><small>today I'm</small><span class="a-badge-roll"><b class="a-badge-word">${ROLES[0].en}</b></span></figcaption>
        </figure>
        <div class="a-copy">
          <p class="a-lead" data-enter ${d(0.2)}>${dress(lead)}</p>
          <div class="a-body" data-enter ${d(0.32)}>${body.map((p) => `<p>${dress(p)}</p>`).join('')}</div>
        </div>
      </div>`;
  }
  function buildAbout() {
    const A = CV.about;
    const S = UI.about.sections;
    const sec = (n, title, inner) => `<section class="a-sec" aria-labelledby="a-t${n}">
        <div class="a-sec-head" data-enter><span class="a-num">${pad2(n)}</span><h3 class="a-title" id="a-t${n}">${esc(title)}</h3></div>${inner}</section>`;
    // the crate: every photo is a record sleeve of the same size, standing in one straight row in three-quarter view
    const crate = crateItems();
    const records = crate
      .map((p, k) => `<button type="button" class="a-rec" data-photo="${k}" aria-label="${esc(p.alt)}">
            <span class="a-rec-sleeve"><img src="media/about/thumbs/${p.id}.jpg" alt="" width="400" height="400" decoding="async" /></span></button>`)
      .join('');
    const photos = `<div class="a-vibe">
        <header class="a-vibe-head">
          <h4 class="a-vibe-title" lang="en">a little vibe <span>from my life</span></h4>
          <p class="a-vibe-meta" lang="en" aria-hidden="true"><b>${pad2(crate.length)} frames</b><span class="a-vibe-hint">hover to pull one out</span><span class="a-vibe-hint a-vibe-hint--touch">swipe to flip through</span></p>
        </header>
        <div class="a-crate" data-crate>
          <div class="a-crate-track">${records}<div class="a-crate-lip" aria-hidden="true"></div></div>
        </div>
      </div>`;
    const hard = A.hard
      .map(
        (c, i) => `<div class="a-cat"><h5 style="font:inherit"><button type="button" class="a-cat-btn" aria-expanded="false" aria-controls="a-hard-${i}">
          <span class="a-cat-icon" aria-hidden="true"></span><span class="a-cat-name">${esc(c.name)}</span><span class="a-cat-count">${pad2(c.items.length)}</span></button></h5>
          <div class="a-cat-panel" id="a-hard-${i}" hidden><ul class="a-chips">${c.items.map((it) => `<li>${esc(it)}</li>`).join('')}</ul></div></div>`
      )
      .join('');
    // tools, grouped: 01 Design & Content · 02 AI & Development · 03 Workspace & Automation
    const toolRow = (t) => `<li class="a-tool"><span class="a-tool-mono" aria-hidden="true">${t.logo ? `<img src="${esc(t.logo)}" alt="" />` : esc(monogram(t))}</span>
          <span class="a-tool-name">${esc(t.name)}${t.note ? ` <span class="a-tool-note">— ${esc(t.note)}</span>` : ''}</span></li>`;
    const groups = A.toolGroups && A.toolGroups.length ? A.toolGroups : [null];
    const tools = groups
      .map((g, gi) => {
        const list = A.tools.filter((t) => (g == null ? true : t.group === gi));
        return `<div class="a-tgroup">${g == null ? '' : `<h5 class="a-tgroup-title"><span>${pad2(gi + 1)} /</span> ${esc(g)} <i aria-hidden="true">${pad2(list.length)}</i></h5>`}
          <ul class="a-tools">${list.map(toolRow).join('')}</ul></div>`;
      })
      .join('');
    return shell(
      'about',
      'scene--about',
      `<header class="a-head">
        <p class="kicker" data-enter>Maiia Korol</p>
        <h2 class="huge" id="about-title" tabindex="-1" data-enter ${d(0.08)}>${esc(LABEL.about)}</h2>
      </header>
      ${sec(1, S[0], aboutMe(A))}
      ${sec(2, S[1], `<div class="prose a-beyond-text">${A.beyondText.map((p) => `<p>${esc(p)}</p>`).join('')}</div>
        ${photos}`)}
      ${sec(3, S[2], `<div class="a-sub"><h4 class="a-sub-title">${esc(UI.about.subs[0])}</h4><ul class="a-soft">${A.soft.map((s) => `<li>${esc(s)}</li>`).join('')}</ul></div>
        <div class="a-sub"><h4 class="a-sub-title">${esc(UI.about.subs[1])}</h4><div class="a-cats">${hard}</div></div>
        <div class="a-sub"><h4 class="a-sub-title">${esc(UI.about.subs[2])}</h4><div class="a-tgroups">${tools}</div></div>`)}
      ${sec(4, S[3], `<ul class="a-explore">${A.exploring.map((x) => `<li><h4>${esc(x.title)}</h4><p>${esc(x.text)}</p></li>`).join('')}</ul>`)}`
    );
  }
  function initAbout(el) {
    const crate = crateItems();
    const items = crate.map((p) => ({ type: 'image', src: p.src, full: p.full, alt: p.alt }));
    const crateApi = initCrate(el.querySelector('[data-crate]'), crate);
    el.addEventListener('click', (e) => {
      const ph = e.target.closest('[data-photo]');
      if (ph) {
        window.Media.open({ kind: 'images', title: AP.title || 'Фотогалерея', items, index: +ph.dataset.photo, trigger: ph, zoom: false });
        return;
      }
      const c = e.target.closest('.a-cat-btn');
      if (c) {
        const open = c.getAttribute('aria-expanded') !== 'true';
        c.setAttribute('aria-expanded', String(open));
        el.querySelector(`#${c.getAttribute('aria-controls')}`).hidden = !open;
      }
    });
    // About me: the lead is sized so the copy runs the photo's full height (lead at the top, body ending at the bottom)
    const about = el.querySelector('.a-about');
    const copy = about && about.querySelector('.a-copy');
    const lead = about && about.querySelector('.a-lead');
    const portrait = about && about.querySelector('.a-portrait');
    function fitAbout() {
      if (!copy || !portrait || el.hidden) return;
      const twoCols = getComputedStyle(about).gridTemplateColumns.split(' ').length > 1;
      if (!twoCols) { ['--fit', '--fit-top', '--body'].forEach((k) => copy.style.removeProperty(k)); return; }
      const box = portrait.getBoundingClientRect();
      if (!box.height) return;
      const LH = 1.12, CAP = 0.06;
      const set = (m) => {
        copy.style.setProperty('--fit', `${m}px`);
        copy.style.setProperty('--fit-top', `${-((LH - 1) / 2 * m + CAP * m).toFixed(1)}px`);
      };
      // compact: the lead stays modest (≤ 3.2vw, ≤ 54px) and the body follows right under it;
      // both grow only as far as the photo's height allows
      copy.style.setProperty('--body', '15px');
      let lo = 20, hi = Math.min(54, innerWidth * 0.032);
      for (let i = 0; i < 16; i++) {
        const m = (lo + hi) / 2;
        set(m);
        if (copy.getBoundingClientRect().bottom > box.bottom + 1) hi = m; else lo = m;
      }
      set(Math.floor(lo * 10) / 10);
      let blo = 15, bhi = 18;
      for (let i = 0; i < 12; i++) {
        const m = (blo + bhi) / 2;
        copy.style.setProperty('--body', `${m}px`);
        if (copy.getBoundingClientRect().bottom > box.bottom + 1) bhi = m; else blo = m;
      }
      copy.style.setProperty('--body', `${Math.floor(blo * 10) / 10}px`);
    }
    // the badge on the portrait walks through the roles she names; the matching word lights up in the text
    const badgeWord = about && about.querySelector('.a-badge-word');
    const roleEls = about ? Array.from(about.querySelectorAll('.a-role')) : [];
    let role = 0, roleTimer = 0, hoverRole = false;
    const motionOk = () => !document.body.classList.contains('no-motion');
    function showRole(i, animate = true) {
      if (!badgeWord) return;
      role = i;
      roleEls.forEach((r) => r.classList.toggle('is-on', +r.dataset.role === i));
      const next = ROLES[i].en;
      if (!animate || !motionOk() || !badgeWord.animate) { badgeWord.textContent = next; return; }
      badgeWord.animate([{ transform: 'translateY(0)', opacity: 1 }, { transform: 'translateY(-105%)', opacity: 0 }], { duration: 220, easing: 'cubic-bezier(.6,0,.4,1)' }).onfinish = () => {
        badgeWord.textContent = next;
        badgeWord.animate([{ transform: 'translateY(105%)', opacity: 0 }, { transform: 'translateY(0)', opacity: 1 }], { duration: 320, easing: 'cubic-bezier(.16,1,.3,1)' });
      };
    }
    function startRoles() {
      clearInterval(roleTimer);
      if (!motionOk()) return;
      roleTimer = setInterval(() => { if (!hoverRole && !el.hidden) showRole((role + 1) % ROLES.length); }, 2400);
    }
    roleEls.forEach((r) => {
      r.addEventListener('pointerenter', () => { hoverRole = true; showRole(+r.dataset.role); });
      r.addEventListener('pointerleave', () => { hoverRole = false; });
    });
    let ft = 0;
    window.addEventListener('resize', () => { clearTimeout(ft); ft = setTimeout(fitAbout, 100); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitAbout);
    return {
      enter() {
        crateApi.layout();
        fitAbout();
        showRole(0, false);
        startRoles();
        if (document.fonts && document.fonts.load) document.fonts.load('300 30px Unbounded', 'Майя').then(fitAbout).catch(() => {});
      },
      leave() { crateApi.reset(); clearInterval(roleTimer); },
    };
  }

  /* the crate: records stand side-on; the one under the pointer (or in the middle of the strip on a phone)
     turns to face you and rises, its neighbours follow a little — a smooth wave as you move */
  function initCrate(root, list) {
    const noop = { layout() {}, reset() {} };
    if (!root) return noop;
    const track = root.querySelector('.a-crate-track');
    const recs = Array.from(root.querySelectorAll('.a-rec'));
    const n = recs.length;
    const coarse = window.matchMedia('(hover: none), (pointer: coarse)');
    const motionOn = () => !document.body.classList.contains('no-motion');
    const cur = new Float32Array(n), want = new Float32Array(n);
    let card = 200, step = 100, offset = 0, scrollMode = false, kf = null, focusK = null, raf = 0, shown = -2;
    function layout() {
      const W = track.clientWidth;
      if (!W) return;
      card = recs[0].offsetWidth;
      const fitStep = (W - card) / Math.max(1, n - 1);
      scrollMode = coarse.matches || fitStep < card * 0.14;
      root.classList.toggle('is-scroll', scrollMode);
      if (scrollMode) {
        step = card * 0.34;
        offset = (W - card) / 2;
      } else {
        step = Math.min(card * 0.36, fitStep);
        offset = (W - (card + step * (n - 1))) / 2;
      }
      recs.forEach((r, k) => { r.style.left = `${Math.round(offset + k * step)}px`; });
      track.style.setProperty('--content', `${Math.ceil(offset * 2 + card + step * (n - 1))}px`);
      if (scrollMode) fromScroll();
      paint(true);
    }
    // where the pointer is, in "records": 0 = the first sleeve, 1 = the second…
    function setFromX(clientX) {
      const r = track.getBoundingClientRect();
      const x = clientX - r.left + track.scrollLeft - offset - Math.min(step, card) / 2;
      kf = Math.max(-0.6, Math.min(n - 0.4, x / step));
      aim();
    }
    function fromScroll() {
      kf = (track.scrollLeft + track.clientWidth / 2 - offset - card / 2) / step;
      aim();
    }
    let pick = null, last = 0;
    function aim() {
      const at = focusK != null ? focusK : kf;
      if (at == null) pick = null;
      else if (focusK != null) pick = focusK;
      else if (pick == null || Math.abs(at - pick) > 0.62) pick = Math.max(0, Math.min(n - 1, Math.round(at)));
      for (let k = 0; k < n; k++) {
        if (at == null) { want[k] = 0; continue; }
        if (k === pick) { want[k] = 1; continue; }
        const w = Math.max(0, 1 - Math.abs(k - at) / 2.4);
        want[k] = 0.34 * w * w * (3 - 2 * w); // a neighbour only peeks out, still side-on
      }
      if (!motionOn()) { cur.set(want); paint(true); return; }
      if (!raf) raf = requestAnimationFrame(tick);
    }
    function tick() {
      raf = 0;
      let moving = false;
      const now = performance.now();
      const dt = Math.min(0.05, (now - (last || now)) / 1000);
      last = now;
      for (let k = 0; k < n; k++) {
        const d = want[k] - cur[k];
        const v = d > 0 ? 1 / 0.75 : 1 / 0.45; // out: ~0.3 s sideways + ~0.45 s turning; back: quicker
        if (Math.abs(d) > 0.001) { cur[k] += Math.sign(d) * Math.min(Math.abs(d), v * dt); moving = true; } else cur[k] = want[k];
      }
      paint();
      if (moving) raf = requestAnimationFrame(tick); else last = 0;
    }
    const ease = (t) => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
    function paint(force) {
      let best = -1, bestA = 0.5;
      for (let k = 0; k < n; k++) {
        const a = cur[k];
        const r = recs[k];
        // two beats: first it slides up out of the crate still side-on, then it turns to face you
        r.style.setProperty('--lift', ease(a / 0.42).toFixed(3));
        r.style.setProperty('--turn', ease((a - 0.42) / 0.58).toFixed(3));
        r.style.zIndex = String(k === pick && a > 0.02 ? 300 : a > 0.02 ? 100 + k : k + 1);
        if (a > bestA) { bestA = a; best = k; }
      }
      if (best !== shown || force) {
        shown = best;
        root.classList.toggle('has-pick', best >= 0);
      }
    }
    track.addEventListener('pointermove', (e) => { if (e.pointerType !== 'touch' && !scrollMode) setFromX(e.clientX); });
    track.addEventListener('pointerleave', (e) => { if (e.pointerType !== 'touch' && !scrollMode) { kf = null; aim(); } });
    // on a phone the strip settles on the nearest record when the finger lets go
    let st = 0;
    track.addEventListener('scroll', () => {
      if (!scrollMode) return;
      fromScroll();
      clearTimeout(st);
      st = setTimeout(() => {
        const k = Math.max(0, Math.min(n - 1, Math.round(kf)));
        const left = offset + k * step + card / 2 - track.clientWidth / 2;
        if (Math.abs(left - track.scrollLeft) > 2) track.scrollTo({ left, behavior: motionOn() ? 'smooth' : 'auto' });
      }, 140);
    }, { passive: true });
    recs.forEach((r, k) => {
      r.addEventListener('focus', () => {
        focusK = k;
        if (scrollMode) r.scrollIntoView({ inline: 'center', block: 'nearest', behavior: motionOn() ? 'smooth' : 'auto' });
        aim();
      });
      r.addEventListener('blur', () => { focusK = null; aim(); });
    });
    let rt = 0;
    window.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(layout, 120); });
    if (coarse.addEventListener) coarse.addEventListener('change', layout);
    paint(true);
    return {
      layout() { requestAnimationFrame(layout); },
      reset() { kf = null; focusK = null; pick = null; cur.fill(0); want.fill(0); paint(true); },
    };
  }

  /* =========================================================
     CONTACT ME
     ========================================================= */
  function buildContact() {
    const C = CV.contact;
    const U = UI.contact;
    const rows = C.contacts
      .map((c, i) => {
        const ext = c.external ? ' target="_blank" rel="noopener noreferrer"' : '';
        return `<li class="c-row" data-enter ${d(0.34 + i * 0.07)}>
          <span class="c-label">${esc(c.label)}</span>
          <a class="c-link" href="${esc(c.href)}"${ext}>${esc(c.value)}${c.external ? ' <span class="c-ext" aria-hidden="true">↗</span><span class="sr">(opens in a new tab)</span>' : ''}</a>
          <button type="button" class="c-copy" data-copy="${esc(c.copy || c.href)}" aria-label="Copy ${esc(c.label)}">copy</button>
        </li>`;
      })
      .join('');
    return shell(
      'contact',
      'scene--contact',
      `<div class="c-wrap">
        <div>
          <p class="c-file" data-enter>${esc(C.title)}</p>
          <h2 class="c-title" id="contact-title" tabindex="-1" data-enter ${d(0.06)}>${esc(U.heading)}</h2>
          <p class="c-sub" data-enter ${d(0.16)}>${esc(U.sub)}</p>
          <p class="c-status" data-enter ${d(0.24)}><i aria-hidden="true"></i>${esc(U.status)}</p>
        </div>
        <ul class="c-list" aria-label="${esc(LABEL.contact)}">${rows}</ul>
        <p class="c-cv-row" data-enter ${d(0.8)}><button type="button" class="c-cv" data-cv>download my CV <span aria-hidden="true">· PDF ↓</span></button></p>
        <p class="c-eof" data-enter ${d(0.9)}>${esc(U.eof)}</p>
      </div>`
    );
  }
  async function copyText(text) {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch (e) { /* fall back */ }
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0;';
    document.body.appendChild(ta);
    ta.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
    ta.remove();
    return ok;
  }
  function initContact(el) {
    const toast = document.getElementById('toast');
    let timer = null;
    el.addEventListener('click', async (e) => {
      const b = e.target.closest('[data-copy]');
      if (!b) return;
      const ok = await copyText(b.dataset.copy);
      toast.textContent = ok ? UI.contact.copied : 'copy failed — select the text instead';
      toast.classList.add('is-on');
      if (ok) {
        b.classList.add('is-copied');
        setTimeout(() => b.classList.remove('is-copied'), 1400);
      }
      clearTimeout(timer);
      timer = setTimeout(() => toast.classList.remove('is-on'), 1900);
    });
    return { enter() {}, leave() {} };
  }

  /* =========================================================
     PUBLIC API
     ========================================================= */
  const BUILD = { work: [buildWork, initWork], projects: [buildProjects, initProjects], about: [buildAbout, initAbout], contact: [buildContact, initContact] };

  function build(root, h) {
    handlers = Object.assign(handlers, h || {});
    root.innerHTML = Object.keys(BUILD).map((k) => BUILD[k][0]()).join('');
    Object.keys(BUILD).forEach((k) => {
      const el = root.querySelector(`#scene-${k}`);
      scenes[k] = { el, api: BUILD[k][1](el) };
      el.addEventListener('click', (e) => {
        const back = e.target.closest('[data-back]');
        if (back) { e.preventDefault(); handlers.back(k); return; }
        const go = e.target.closest('[data-goto]');
        if (go) { e.preventDefault(); handlers.go(go.dataset.goto, go); return; }
        const cv = e.target.closest('[data-cv]');
        if (cv) handlers.cv(cv);
      });
    });
  }

  window.Sections = {
    build,
    show(k) {
      const s = scenes[k];
      s.el.hidden = false;
      s.el.scrollTop = 0;
    },
    enter(k) {
      const s = scenes[k];
      if (s.el.classList.contains('is-in')) return;
      s.el.classList.add('is-in');
      s.api.enter();
    },
    hide(k) {
      const s = scenes[k];
      s.el.classList.remove('is-in');
      s.el.hidden = true;
      s.api.leave();
    },
    el(k) { return scenes[k].el; },
    focus(k) {
      const t = scenes[k].el.querySelector(`#${k}-title`);
      (t || scenes[k].el).focus({ preventScroll: true });
    },
    project(id, opts) { scenes.projects.api.set(id, opts); },
    currentProject() { return scenes.projects.api.get(); },
    openRole(i) {
      const row = scenes.work.el.querySelector(`[data-w="${i}"]`);
      if (row) row.click();
    },
  };
})();
