/* Future Composites v2: shared behavior, following Modern Web Guidance. */
(function(){
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* Popover polyfill only where the browser lacks it */
  if (!Object.hasOwn(HTMLElement.prototype, 'popover')) {
    const s = document.createElement('script');
    s.src = 'https://unpkg.com/@oddbird/popover-polyfill@0.5.2/dist/popover.min.js';
    document.head.append(s);
  }

  /* Navigation: inline when every link fits, popover menu when it does not */
  const header = document.querySelector('.site-header');
  if (header) {
    const inner = header.querySelector('.header-inner');
    const menu = header.querySelector('#site-menu');
    let lastWidth = 0;
    const layout = () => {
      const width = header.clientWidth;
      const wasWide = header.classList.contains('is-wide');
      if (!wasWide && width <= lastWidth) { lastWidth = width; return; }
      lastWidth = width;
      const wasOpen = menu.matches(':is(:popover-open, .\\:popover-open)');
      header.classList.add('is-measuring', 'is-wide');
      menu.removeAttribute('popover');
      const wide = inner.scrollWidth <= inner.clientWidth;
      if (!wide) {
        header.classList.remove('is-wide');
        menu.setAttribute('popover', 'auto');
        if (wasOpen) menu.showPopover();
      }
      requestAnimationFrame(() => header.classList.remove('is-measuring'));
    };
    const ro = new ResizeObserver(layout);
    ro.observe(header); ro.observe(menu);
    /* Web fonts change the row width while the list is hidden, so measure again once they are in */
    document.fonts?.ready.then(() => { lastWidth = 0; layout(); });
  }

  /* Hero honeycomb: draws only while the hero is on screen */
  const hero = document.querySelector('.fc-hero');
  const c = hero && hero.querySelector('canvas.hexbg');
  if (c) {
    const x = c.getContext('2d'); let W, H, cells = [], m = { x: -999, y: -999 }, t = 0, visible = true, raf = 0; const R = 34;
    function build(){ const d = Math.min(devicePixelRatio || 1, 2); W = c.clientWidth; H = c.clientHeight; c.width = W*d; c.height = H*d; x.setTransform(d,0,0,d,0,0);
      cells = []; const w = Math.sqrt(3)*R, h = 1.5*R; for (let r=-1; r*h < H+R; r++) for (let q=-1; q*w < W+w; q++) cells.push({ x: q*w + (r&1 ? w/2 : 0), y: r*h, g: 0 }); }
    function hex(cx, cy, r){ x.beginPath(); for (let i=0;i<6;i++){ const a = Math.PI/180*(60*i-30); x.lineTo(cx + r*Math.cos(a), cy + r*Math.sin(a)); } x.closePath(); }
    function draw(){ raf = 0; t += .012; x.clearRect(0,0,W,H);
      for (const k of cells){ const d = Math.hypot(k.x-m.x, k.y-m.y), wave = (Math.sin(k.x*.008 + k.y*.006 - t*2)+1)/2;
        k.g += (Math.max(0, 1-d/220) - k.g)*.08; const g = Math.min(1, k.g + wave*.1);
        hex(k.x, k.y, R-3); x.fillStyle = `rgba(33,189,214,${.03+g*.2})`; x.fill(); x.strokeStyle = `rgba(33,189,214,${.1+g*.6})`; x.lineWidth = 1; x.stroke();
        if (k.g > .6){ x.strokeStyle = `rgba(247,148,30,${(k.g-.6)*1.5})`; x.stroke(); } }
      if (!reduce && visible && !document.hidden) raf = requestAnimationFrame(draw); }
    const kick = () => { if (!raf && !reduce && visible && !document.hidden) raf = requestAnimationFrame(draw); };
    new ResizeObserver(() => { build(); if (reduce) draw(); }).observe(c);
    new IntersectionObserver(es => { visible = es.at(-1).isIntersecting; kick(); }).observe(hero);
    document.addEventListener('visibilitychange', kick);
    hero.addEventListener('pointermove', e => { const b = c.getBoundingClientRect(); m.x = e.clientX - b.left; m.y = e.clientY - b.top; });
    hero.addEventListener('pointerleave', () => { m.x = m.y = -999; });
    build(); draw();
  }

  /* Lightbox: native modal dialog with light dismiss */
  const lb = document.getElementById('lightbox');
  if (lb) {
    const big = lb.querySelector('img'), cap = lb.querySelector('.lb-cap');
    document.querySelectorAll('.zoom').forEach(btn => btn.addEventListener('click', () => {
      const img = btn.querySelector('img');
      big.src = img.dataset.zoom || img.currentSrc || img.src; big.alt = img.alt;
      const fc = btn.closest('figure')?.querySelector('figcaption');
      cap.textContent = fc ? fc.textContent : img.alt;
      lb.showModal();
    }));
    if (!('closedBy' in HTMLDialogElement.prototype)) {
      lb.addEventListener('click', e => {
        if (e.target !== lb) return;
        const r = lb.getBoundingClientRect();
        const inside = r.top <= e.clientY && e.clientY <= r.top + r.height && r.left <= e.clientX && e.clientX <= r.left + r.width;
        if (!inside) lb.close();
      });
    }
  }

  /* Material picker (only where the page has one) */
  const rows = document.getElementById('pick-rows');
  if (rows) {
    const M = {
      carbon: { name: 'Carbon fiber', s: { light:3, stiff:3, cost:1, impact:1, insul:0, outdoor:2, look:3 }, why: 'Carbon gives the most stiffness for the least weight and the classic carbon look.' },
      glass:  { name: 'Glass fiber',  s: { light:1, stiff:1, cost:3, impact:2, insul:3, outdoor:3, look:1 }, why: 'Glass is tough, does not conduct electricity, handles weather well and costs far less.' },
      hybrid: { name: 'Hybrid',       s: { light:2, stiff:2, cost:2, impact:3, insul:1, outdoor:2, look:2 }, why: 'A hybrid puts carbon where stiffness matters and glass elsewhere, balancing weight, toughness and cost.' } };
    rows.innerHTML = Object.entries(M).map(([k, v]) => `<div class="row" id="r-${k}"><span>${v.name.split(' ')[0]}</span><div class="track"><div class="fill"></div></div><span class="pct">0</span></div>`).join('');
    const upd = () => { const ks = [...document.querySelectorAll('.opt.on')].map(b => b.dataset.k), sc = {}; let best = 'carbon';
      for (const k in M){ sc[k] = ks.length ? ks.reduce((a, q) => a + M[k].s[q], 0)/(3*ks.length) : 0; if (sc[k] > sc[best]) best = k; }
      for (const k in M){ const r = document.getElementById('r-'+k); r.querySelector('.fill').style.width = Math.round(sc[k]*100) + '%'; r.querySelector('.pct').textContent = Math.round(sc[k]*100); r.classList.toggle('win', k === best && ks.length > 0); }
      document.getElementById('pick-best').textContent = ks.length ? M[best].name : 'pick a need';
      document.getElementById('pick-why').textContent = ks.length ? M[best].why : ''; };
    document.querySelectorAll('.opt').forEach(b => { b.setAttribute('aria-pressed', 'false'); b.addEventListener('click', () => { b.setAttribute('aria-pressed', b.classList.toggle('on')); upd(); }); });
    upd();
  }

  /* Quote form: error state for screen readers matches what sighted visitors see */
  const form = document.querySelector('form.qf');
  if (form) {
    const native = CSS.supports('selector(:user-invalid)');
    const linkError = (el, shown) => { const id = el.dataset.error; if (!id) return;
      const ids = (el.getAttribute('aria-describedby') || '').split(/\s+/).filter(i => i && i !== id);
      if (shown) ids.push(id); if (ids.length) el.setAttribute('aria-describedby', ids.join(' ')); else el.removeAttribute('aria-describedby'); };
    const announcer = document.createElement('div'); announcer.setAttribute('aria-live', 'polite'); announcer.className = 'visually-hidden'; document.body.append(announcer);
    let timer, announcedField;
    const spoken = n => { const k = n.cloneNode(true); k.querySelectorAll('[aria-hidden="true"]').forEach(a => a.remove());
      k.querySelectorAll('[role="img"][aria-label]').forEach(a => a.replaceWith(`${a.getAttribute('aria-label')}: `)); return k.textContent.replace(/\s+/g, ' ').trim(); };
    const announce = el => { const err = document.getElementById(el.dataset.error); if (!err) return;
      const label = el.labels?.[0] ? `${spoken(el.labels[0])}: ` : ''; clearTimeout(timer); announcer.textContent = ''; announcedField = el;
      timer = setTimeout(() => { announcer.textContent = label + spoken(err); }, 500); };
    const dirty = new WeakMap(), flagged = new WeakSet(), announced = new WeakSet();
    const isInvalid = el => native ? el.matches(':user-invalid') : !!(dirty.get(el) && !el.validity.valid);
    const sync = (el, say = false) => {
      if (!el.matches?.('input, select, textarea') || el.type === 'hidden' || el.classList.contains('qf-hp')) return;
      const bad = isInvalid(el);
      if (!native) { const d = dirty.get(el); el.classList.toggle('user-invalid-fallback', bad); el.classList.toggle('user-valid-fallback', !!d && el.validity.valid); }
      if (bad) { if (say && !announced.has(el)) { announce(el); announced.add(el); } el.setAttribute('aria-invalid', 'true'); linkError(el, true); flagged.add(el); }
      else if (flagged.has(el) || el.getAttribute('aria-invalid') !== 'true') { el.setAttribute('aria-invalid', 'false'); linkError(el, false); flagged.delete(el); announced.delete(el);
        if (announcedField === el) { clearTimeout(timer); announcer.textContent = ''; } } };
    form.querySelectorAll('input, select, textarea').forEach(el => sync(el));
    form.addEventListener('input', e => { if (!native) dirty.set(e.target, dirty.get(e.target) || false); if (e.target.hasAttribute('aria-invalid')) sync(e.target); });
    form.addEventListener('blur', e => { if (!native && e.target.value) dirty.set(e.target, true); sync(e.target, true); }, true);
    form.addEventListener('change', e => { if (!native) dirty.set(e.target, true); sync(e.target, true); }, true);
    form.addEventListener('invalid', e => { if (!native) dirty.set(e.target, true); announced.add(e.target); sync(e.target); }, true);
    /* Stop double sends: the button is disabled only once the browser has accepted the form */
    form.addEventListener('submit', () => { const b = form.querySelector('.qf-send'); b.disabled = true; b.textContent = 'Sending…';
      document.getElementById('qf-status').textContent = 'Sending your request…'; });
  }

  /* Scroll reveal fallback where CSS scroll-driven animations are missing */
  if (!reduce && !CSS.supports('(animation-timeline: view()) and (animation-range: entry)') && 'IntersectionObserver' in window) {
    const els = document.querySelectorAll('.fc-section > h2, .fc-section > .wp-block-columns, .fc-section > .wp-block-table, .fc-section > p, .fx .in > *');
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting){ e.target.classList.add('in-view'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
    els.forEach(el => { el.classList.add('reveal'); io.observe(el); });
  }
})();
