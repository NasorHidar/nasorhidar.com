/**
 * app.js — UI shell & motion choreography for the "Sakura Sky" anime portfolio.
 * Injects nav/footer, runs the anime scene-wipe page transitions, split-text
 * title drops, scroll reveals, counters, tilt cards, flip card, filters, form.
 * Requires gsap + ScrollTrigger (vendored). Degrades to plain content without them.
 */
(function () {
  'use strict';

  const root = document.documentElement;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(pointer: fine)').matches;
  const hasGsap = typeof gsap !== 'undefined';
  const page = (location.pathname.split('/').pop() || 'index.html').replace('.html', '') || 'index';

  if (!hasGsap) root.classList.remove('js'); // content stays visible, no veil
  if (hasGsap && typeof ScrollTrigger !== 'undefined') gsap.registerPlugin(ScrollTrigger);

  const PAGES = [
    { id: 'index', label: 'About', href: 'index.html', ep: '01', title: 'Hello, World!', sub: 'Full-Stack Engineer · AI · Cybersecurity' },
    { id: 'projects', label: 'Projects', href: 'projects.html', ep: '02', title: 'Creations', sub: 'Systems & intelligent architectures' },
    { id: 'open-source', label: 'Open Source', href: 'open-source.html', ep: '03', title: 'Open Source Saga', sub: 'Upstream security engineering' },
    { id: 'achievements', label: 'Achievements', href: 'achievements.html', ep: '04', title: 'Hall of Fame', sub: 'Honors & algorithmic triumphs' }
  ];
  const current = PAGES.find(p => p.id === page) || PAGES[0];

  /* ───────────── 1. NAV, FOOTER, WIPE ───────────── */
  const links = PAGES.map(p => `<a href="${p.href}" class="${p.id === current.id ? 'active' : ''}" ${p.id === current.id ? 'aria-current="page"' : ''}>${p.label}</a>`).join('');
  const contactHref = page === 'index' ? '#contact' : 'index.html#contact';

  document.body.insertAdjacentHTML('afterbegin', `
    <div id="progress" aria-hidden="true"></div>
    <header class="site-header" id="site-header">
      <div class="nav">
        <a href="index.html" class="brand" aria-label="Nasor Hidar — home"><span class="mark">NH</span><span>Nasor</span></a>
        <nav class="nav-links" aria-label="Primary">${links}</nav>
        <div class="nav-actions">
          <button class="theme-toggle" id="theme-toggle" aria-label="Toggle day / night"><span class="knob"></span></button>
          <a href="Nasor_Hidar_Resume.pdf" target="_blank" rel="noopener noreferrer" class="btn paper sm resume">Resume</a>
          <a href="${contactHref}" class="btn sm">Hire me!</a>
          <button class="burger" id="burger" aria-label="Menu" aria-expanded="false"><span></span></button>
        </div>
      </div>
      <div class="drawer" id="drawer">
        ${links}
        <a href="Nasor_Hidar_Resume.pdf" target="_blank" rel="noopener noreferrer" class="btn paper sm">Download Resume</a>
        <a href="${contactHref}" class="btn sm">Hire me!</a>
      </div>
    </header>`);

  document.body.insertAdjacentHTML('beforeend', `
    <footer class="site-footer">
      <div class="wrap footer-in">
        <p>&copy; 2026 <b>Nasor Hidar</b> &middot; Drawn in 3D with Three.js &amp; GSAP &middot; <span class="jp">またね！</span></p>
        <nav aria-label="Footer">
          ${PAGES.map(p => `<a href="${p.href}">${p.label}</a>`).join('')}
          <a href="https://github.com/NasorHidar" target="_blank" rel="noopener noreferrer">GitHub</a>
          <a href="https://www.linkedin.com/in/nasor-hidar" target="_blank" rel="noopener noreferrer">LinkedIn</a>
          <a href="Nasor_Hidar_Resume.pdf" target="_blank" rel="noopener noreferrer">Resume</a>
        </nav>
      </div>
    </footer>`);

  // Scene-wipe overlay
  const wipe = document.createElement('div');
  wipe.id = 'wipe';
  wipe.setAttribute('aria-hidden', 'true');
  wipe.innerHTML = Array.from({ length: 9 }, () => '<div class="strip"></div>').join('') +
    `<div class="card"><div><span class="ep">Episode ${current.ep}</span><h2>${current.title}</h2><p><span class="petal">✿</span>&nbsp; ${current.sub}</p></div></div>`;
  document.body.appendChild(wipe);
  const strips = wipe.querySelectorAll('.strip');
  const card = wipe.querySelector('.card');

  /* ───────────── 2. THEME (DAY / NIGHT) ───────────── */
  const themeBtn = document.getElementById('theme-toggle');
  themeBtn.addEventListener('click', () => {
    const night = root.dataset.theme !== 'night';
    root.classList.add('theme-anim');
    if (night) root.dataset.theme = 'night'; else delete root.dataset.theme;
    try { localStorage.setItem('theme', night ? 'night' : 'day'); } catch (e) { /* private mode */ }
    window.dispatchEvent(new CustomEvent('themechange', { detail: { night } }));
    setTimeout(() => root.classList.remove('theme-anim'), 800);
  });

  /* ───────────── 3. NAV BEHAVIOUR ───────────── */
  const header = document.getElementById('site-header');
  const burger = document.getElementById('burger');
  const drawer = document.getElementById('drawer');
  burger.addEventListener('click', () => {
    const open = drawer.classList.toggle('open');
    burger.setAttribute('aria-expanded', String(open));
  });
  drawer.querySelectorAll('a').forEach(a => a.addEventListener('click', () => { drawer.classList.remove('open'); burger.setAttribute('aria-expanded', 'false'); }));

  const progress = document.getElementById('progress');
  let lastY = 0;
  addEventListener('scroll', () => {
    const y = scrollY;
    const max = root.scrollHeight - innerHeight;
    progress.style.width = (max > 0 ? (y / max) * 100 : 0) + '%';
    const down = y > lastY;
    header.classList.toggle('hide', down && y > 260 && !drawer.classList.contains('open'));
    lastY = y;
  }, { passive: true });

  /* ───────────── 4. PAGE TRANSITIONS ───────────── */
  function coverThenGo(href) {
    if (!hasGsap || reduced) { location.href = href; return; }
    const target = PAGES.find(p => href.split('#')[0].endsWith(p.href));
    if (target) {
      wipe.querySelector('.ep').textContent = 'Episode ' + target.ep;
      wipe.querySelector('h2').textContent = target.title;
      wipe.querySelector('p').innerHTML = '<span class="petal">✿</span>&nbsp; ' + target.sub;
    }
    gsap.set(strips, { transformOrigin: i => (i % 2 ? 'bottom' : 'top') });
    gsap.timeline({ onComplete: () => { location.href = href; } })
      .to(strips, { scaleY: 1, duration: 0.45, ease: 'power3.in', stagger: { each: 0.035, from: 'start' } })
      .to(card, { opacity: 1, duration: 0.2 }, '-=0.1')
      .to({}, { duration: 0.25 });
  }
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href]');
    if (!a || a.target === '_blank' || e.metaKey || e.ctrlKey || e.shiftKey) return;
    const href = a.getAttribute('href');
    if (!href || /^(https?:|mailto:|tel:)/.test(href) || href.endsWith('.pdf')) return;
    if (href.startsWith('#')) return;
    const [file, hash] = href.split('#');
    if (file === page + '.html' || (file === 'index.html' && page === 'index')) { return; } // same page → native anchor
    e.preventDefault();
    coverThenGo(href);
  });
  addEventListener('pageshow', e => { if (e.persisted && hasGsap) gsap.set(strips, { scaleY: 0 }); });

  /* ───────────── 5. INTRO ───────────── */
  let animsStarted = false;
  function startAnimations() {
    if (animsStarted) return;
    animsStarted = true;
    try { initAnimations(); } catch (err) { console.warn('Animation init failed — showing static content.', err); root.classList.remove('js'); }
  }

  function intro() {
    const firstVisit = !sessionStorage.getItem('intro-seen');
    try { sessionStorage.setItem('intro-seen', '1'); } catch (e) { /* ignore */ }
    if (!hasGsap || reduced) { document.body.classList.add('ready'); wipe.style.display = 'none'; startAnimations(); return; }

    gsap.set(strips, { scaleY: 1 });
    gsap.set(card, { opacity: firstVisit ? 1 : 0 });
    document.body.classList.add('ready');
    const tl = gsap.timeline({ onComplete: () => { wipe.style.display = 'none'; } });
    if (firstVisit) {
      gsap.from(card.firstElementChild.children, { y: 40, opacity: 0, duration: 0.6, stagger: 0.12, ease: 'back.out(1.8)', delay: 0.1 });
      tl.to({}, { duration: 1.25 });
    } else {
      tl.to({}, { duration: 0.1 });
    }
    tl.to(card, { opacity: 0, duration: 0.25 })
      .to(strips, { scaleY: 0, duration: 0.55, ease: 'power3.inOut', stagger: { each: 0.045, from: 'random' } }, '-=0.05')
      .add(startAnimations, '-=0.35');
    setTimeout(startAnimations, 4000); // fail-safe
  }

  /* ───────────── 6. SCROLL / ENTRANCE ANIMATIONS ───────────── */
  function splitText(el) {
    // words stay unbreakable (nowrap), characters animate individually
    const walk = node => {
      [...node.childNodes].forEach(n => {
        if (n.nodeType === 3) {
          const frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach(part => {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(' ')); return; }
            const w = document.createElement('span'); w.className = 'word';
            [...part].forEach(ch => { const s = document.createElement('span'); s.className = 'ch'; s.textContent = ch; w.appendChild(s); });
            frag.appendChild(w);
          });
          n.replaceWith(frag);
        } else if (n.nodeType === 1) walk(n);
      });
    };
    el.setAttribute('aria-label', el.textContent.trim());
    walk(el);
    return el.querySelectorAll('.ch');
  }

  function initAnimations() {
    const hasST = typeof ScrollTrigger !== 'undefined';

    // Split titles
    document.querySelectorAll('.split').forEach(el => {
      const chars = splitText(el);
      const inHero = !!el.closest('.hero');
      const vars = { y: -70, rotate: () => gsap.utils.random(-25, 25), opacity: 0, duration: 0.8, ease: 'bounce.out', stagger: 0.04 };
      if (inHero || !hasST) gsap.from(chars, { ...vars, delay: 0.1 });
      else gsap.from(chars, { ...vars, scrollTrigger: { trigger: el, start: 'top 88%', once: true } });
    });

    // Reveals
    const reveals = gsap.utils.toArray('.reveal');
    gsap.set(reveals, { y: 36, transition: 'none' });
    const heroReveals = reveals.filter(el => el.closest('.hero'));
    gsap.to(heroReveals, { opacity: 1, y: 0, duration: 0.8, stagger: 0.1, ease: 'power3.out', delay: 0.15, clearProps: 'transform,transition' });
    const rest = reveals.filter(el => !el.closest('.hero'));
    if (hasST) {
      ScrollTrigger.batch(rest, {
        start: 'top 90%', once: true,
        onEnter: b => gsap.to(b, { opacity: 1, y: 0, duration: 0.8, stagger: 0.12, ease: 'power3.out', overwrite: true, clearProps: 'transform,transition' })
      });
    } else gsap.to(rest, { opacity: 1, y: 0, clearProps: 'transform,transition' });

    // Pops (stickers, badges)
    gsap.utils.toArray('.pop').forEach(el => {
      const vars = { opacity: 1, scale: 1, rotate: 0, duration: 0.7, ease: 'back.out(2.2)' };
      gsap.set(el, { scale: 0.5, rotate: -8 });
      if (hasST && !el.closest('.hero')) gsap.to(el, { ...vars, scrollTrigger: { trigger: el, start: 'top 92%', once: true } });
      else gsap.to(el, { ...vars, delay: 0.5 });
    });

    // Hanko stamps slam down
    gsap.utils.toArray('.stamp[data-stamp]').forEach(el => {
      const rot = parseFloat(el.dataset.rot || '-14');
      gsap.set(el, { opacity: 0, scale: 3.2, rotate: rot - 40 });
      const slam = () => gsap.timeline()
        .to(el, { opacity: 1, scale: 1, rotate: rot, duration: 0.55, ease: 'power4.in' })
        .to(el.closest('.panel') || el, { x: 6, y: 4, duration: 0.05, yoyo: true, repeat: 3, clearProps: 'x,y' })
        .fromTo(el, { boxShadow: '0 0 0 0 rgba(255,77,109,.6)' }, { boxShadow: '0 0 0 26px rgba(255,77,109,0)', duration: 0.7, ease: 'power2.out' }, '<');
      if (hasST) ScrollTrigger.create({ trigger: el, start: 'top 85%', once: true, onEnter: slam }); else slam();
    });

    // Progress bars fill
    gsap.utils.toArray('.progress > i').forEach(bar => {
      gsap.set(bar, { scaleX: 0 });
      const fill = () => gsap.to(bar, { scaleX: 1, duration: 1.4, ease: 'power3.out' });
      if (hasST) ScrollTrigger.create({ trigger: bar, start: 'top 92%', once: true, onEnter: fill }); else fill();
    });

    // Parallax floaters
    if (hasST && !reduced) {
      gsap.utils.toArray('[data-speed]').forEach(el => {
        gsap.to(el, { y: () => -parseFloat(el.dataset.speed) * 320, ease: 'none', scrollTrigger: { trigger: el.parentElement, start: 'top bottom', end: 'bottom top', scrub: 0.6 } });
      });
    }

    // Hero sparkles
    const hero = document.querySelector('.hero');
    if (hero && !reduced) {
      for (let i = 0; i < 12; i++) {
        const s = document.createElement('i');
        s.className = 'sparkle';
        s.style.cssText = `left:${Math.random() * 100}%;top:${10 + Math.random() * 75}%;animation-delay:${(Math.random() * 3).toFixed(2)}s;width:${10 + Math.random() * 16}px;height:${10 + Math.random() * 16}px`;
        hero.appendChild(s);
      }
    }
  }

  /* ───────────── 7. COUNTERS ───────────── */
  const counters = document.querySelectorAll('[data-counter]');
  if (counters.length) {
    const io = new IntersectionObserver(entries => {
      entries.forEach(en => {
        if (!en.isIntersecting) return;
        const el = en.target; io.unobserve(el);
        const to = parseFloat(el.dataset.counter), suffix = el.dataset.suffix || '', t0 = performance.now(), dur = reduced ? 1 : 1700;
        const tick = now => {
          const p = Math.min((now - t0) / dur, 1), e = 1 - Math.pow(1 - p, 4);
          el.textContent = Math.floor(to * e) + suffix;
          if (p < 1) requestAnimationFrame(tick); else el.textContent = to + suffix;
        };
        requestAnimationFrame(tick);
      });
    }, { threshold: 0.4 });
    counters.forEach(c => io.observe(c));
  }

  /* ───────────── 8. TYPEWRITER ───────────── */
  const typed = document.getElementById('typed-text');
  if (typed) {
    const phrases = [
      'Internship at Al-Arafah Islami Bank: complete! 🎉',
      'Architecting scalable full-stack systems ✨',
      'Human-centered AI & computer vision 🧠',
      'Usable privacy & enterprise cybersecurity 🛡️',
      'Merged OWASP DefectDojo contributor 🌸',
      '500+ algorithmic problems solved ⚔️'
    ];
    let p = 0, c = 0, del = false;
    const run = () => {
      const s = [...phrases[p]];
      typed.textContent = s.slice(0, c).join('');
      if (!del) {
        if (++c > s.length) { del = true; return setTimeout(run, 2200); }
        setTimeout(run, 48);
      } else {
        if (--c < 1) { del = false; p = (p + 1) % phrases.length; return setTimeout(run, 400); }
        setTimeout(run, 22);
      }
    };
    if (reduced) typed.textContent = phrases[0]; else setTimeout(run, 900);
  }

  /* ───────────── 9. TILT + GLARE CARDS ───────────── */
  if (fine && !reduced) {
    document.querySelectorAll('.tilt').forEach(card => {
      card.addEventListener('mousemove', e => {
        const r = card.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
        card.style.setProperty('--glare-x', x + 'px'); card.style.setProperty('--glare-y', y + 'px');
        card.style.transform = `perspective(900px) rotateX(${((y / r.height) - 0.5) * -12}deg) rotateY(${((x / r.width) - 0.5) * 12}deg) translateY(-6px)`;
      });
      card.addEventListener('mouseleave', () => { card.style.transform = ''; });
    });
    document.querySelectorAll('.btn').forEach(btn => {
      btn.addEventListener('mousemove', e => {
        const r = btn.getBoundingClientRect();
        btn.style.translate = `${(e.clientX - r.left - r.width / 2) * 0.12}px ${(e.clientY - r.top - r.height / 2) * 0.2}px`;
      });
      btn.addEventListener('mouseleave', () => { btn.style.translate = ''; });
    });
  }

  /* ───────────── 10. FLIP CARD ───────────── */
  const flip = document.querySelector('.flip-inner');
  if (flip) {
    const toggle = () => flip.classList.toggle('is-flipped');
    flip.addEventListener('click', toggle);
    flip.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(); } });
    document.getElementById('flip-btn')?.addEventListener('click', e => { e.stopPropagation(); toggle(); });
    flip.addEventListener('mousemove', e => {
      const r = flip.getBoundingClientRect();
      flip.style.setProperty('--glare-x', ((e.clientX - r.left) / r.width) * 100 + '%');
      flip.style.setProperty('--glare-y', ((e.clientY - r.top) / r.height) * 100 + '%');
    });
  }

  /* ───────────── 11. PROJECT FILTERS ───────────── */
  const chips = document.querySelectorAll('[data-filter]');
  const items = document.querySelectorAll('[data-category]');
  chips.forEach(chip => chip.addEventListener('click', () => {
    chips.forEach(c => { c.classList.toggle('active', c === chip); c.setAttribute('aria-pressed', String(c === chip)); });
    const f = chip.dataset.filter;
    items.forEach(it => {
      const show = f === 'all' || it.dataset.category.split(' ').includes(f);
      it.style.display = show ? '' : 'none';
      if (show && hasGsap && !reduced) gsap.fromTo(it, { opacity: 0, y: 30, scale: 0.94, rotate: -1.5 }, { opacity: 1, y: 0, scale: 1, rotate: 0, duration: 0.55, ease: 'back.out(1.6)' });
    });
    if (typeof ScrollTrigger !== 'undefined') ScrollTrigger.refresh();
  }));

  /* ───────────── 12. CONTACT FORM ───────────── */
  const form = document.getElementById('contact-form');
  if (form) {
    form.addEventListener('submit', async e => {
      e.preventDefault();
      const btn = form.querySelector('#submit-btn'), status = document.getElementById('form-status'), orig = btn.innerHTML;
      btn.innerHTML = '<span>Sending your message…</span> ✈️'; btn.disabled = true;
      try {
        const res = await fetch(form.action, { method: 'POST', body: new FormData(form), headers: { Accept: 'application/json' } });
        if (!res.ok) throw new Error('bad status');
        btn.innerHTML = '<span>Message delivered!</span> 🎉';
        status.textContent = "Thank you! Your message arrived safely. I'll reply as soon as I can.";
        status.style.color = 'var(--mint)'; status.className = 'show';
        form.reset(); burst(innerWidth / 2, innerHeight / 2, 18);
      } catch (err) {
        btn.innerHTML = '<span>Delivery failed</span> 💦';
        status.textContent = 'Network hiccup. Feel free to email me directly: nasorhidar@gmail.com';
        status.style.color = 'var(--red)'; status.className = 'show';
      } finally {
        setTimeout(() => { btn.innerHTML = orig; btn.disabled = false; }, 4500);
      }
    });
  }

  /* ───────────── 13. CLICK SPARKLE BURST ───────────── */
  function burst(x, y, n = 9) {
    if (!hasGsap || reduced) return;
    const glyphs = ['✿', '✦', '❀', '✧', '♥'];
    for (let i = 0; i < n; i++) {
      const s = document.createElement('span');
      s.className = 'burst'; s.textContent = glyphs[(Math.random() * glyphs.length) | 0];
      s.style.left = x + 'px'; s.style.top = y + 'px';
      s.style.color = ['#ff7eb6', '#ffc93c', '#5cc8ff', '#8b7bff', '#4fd6b5'][(Math.random() * 5) | 0];
      document.body.appendChild(s);
      const a = Math.random() * Math.PI * 2, d = 40 + Math.random() * 70;
      gsap.fromTo(s, { scale: 0.4, opacity: 1 }, {
        x: Math.cos(a) * d, y: Math.sin(a) * d + 24, rotate: gsap.utils.random(-200, 200), scale: gsap.utils.random(0.8, 1.6),
        opacity: 0, duration: 0.9 + Math.random() * 0.4, ease: 'power2.out', onComplete: () => s.remove()
      });
    }
  }
  addEventListener('pointerdown', e => { if (e.pointerType !== 'touch' || !e.target.closest('input,textarea')) burst(e.clientX, e.clientY); });
  window.addEventListener('stage-burst', e => burst(e.detail.x, e.detail.y, 14));

  /* ───────────── 14. CHIBI SPEECH BUBBLE ───────────── */
  const bubble = document.getElementById('chibi-bubble');
  if (bubble) {
    const lines = [
      'Internship complete! 🎉', 'Ready for the next quest!', 'I merged a PR into OWASP DefectDojo! 🌸',
      'Hire me? (｡•̀ᴗ-)✧', 'Debugging is my side quest.', '500+ problems solved. Still hungry! ⚔️', 'Thanks for stopping by! ✨'
    ];
    let i = 0;
    window.addEventListener('chibi-click', () => {
      bubble.textContent = lines[i = (i + 1) % lines.length];
      if (hasGsap) gsap.fromTo(bubble, { scale: 0.7, rotate: -5 }, { scale: 1, rotate: 0, duration: 0.5, ease: 'back.out(3)' });
    });
  }

  intro();
})();
