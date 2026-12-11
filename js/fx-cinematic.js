/* ==========================================================================
   FrameX Originals — cinematic demo
   Needs: gsap, ScrollTrigger, Lenis, portfolio-data.js (window.FX_WORK)
   ========================================================================== */
(() => {
    'use strict';

    const gsap = window.gsap;
    const ST = window.ScrollTrigger;
    if (!gsap || !ST) return;
    gsap.registerPlugin(ST);
    ST.config({ ignoreMobileResize: true });

    /* ------------------------------------------------------------------ */
    /* data                                                                */
    /* ------------------------------------------------------------------ */
    const WORK = window.FX_WORK || [];
    const byId = new Map(WORK.map((o) => [o.id, o]));
    const CAT = {
        cinema: 'Cinematography',
        commercial: 'Commercial',
        motion: 'Motion design',
        talking: 'Talking head',
        event: 'Event film'
    };
    const nameOf = (o) => (o.sub ? `${o.title} — ${o.sub}` : o.title);
    const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const $ = (s, c = document) => c.querySelector(s);
    const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));

    // curved gallery walls: 3 hinged strips per side, 6 films per strip.
    // Films are dealt from the portfolio in order; each wall starts at its own offset.
    const WALL_STRIPS = 3;
    const WALL_PER_STRIP = 6;
    const WALL_OFFSET = { 'hero-l': 0, 'hero-r': 18, 'fin-l': 9, 'fin-r': 27 };
    const WALL_DUR = { 'hero-l': 46, 'hero-r': 56, 'fin-l': 52, 'fin-r': 42 };   // seconds per loop
    const SPACE = [33, 13, 1, 20, 23, 4, 11, 12, 27, 8, 2, 31, 9, 15, 3, 32, 17, 21, 6, 24, 10, 34, 22, 28, 14, 36];

    const SHOWREEL = [
        {
            id: 13, title: ['Satvik'], kicker: 'Brand film', client: 'Satvik',
            desc: 'A brand film for Satvik — shot, cut and graded in-house.',
            src: 'assets/videos/showcase/satvik-brand-film.mp4',
            poster: 'assets/videos/showcase/satvik-brand-film_poster.webp'
        },
        {
            id: 5, title: ['Story', 'Film II'], kicker: 'Cinematography', client: 'FrameX Originals',
            desc: 'An original short film, written and shot by the studio.',
            src: 'assets/videos/showcase/story-film-ii.mp4',
            poster: 'assets/videos/showcase/story-film-ii_poster.webp'
        },
        {
            id: 21, title: ['Motion', 'Reel II'], kicker: 'Motion design', client: 'FrameX Originals',
            desc: 'Type, graphics and rhythm, cut to the beat.',
            src: 'assets/videos/showcase/motion-reel-ii.mp4',
            poster: 'assets/videos/showcase/motion-reel-ii_poster.webp'
        }
    ];

    // [service, tags, preview film id]
    const SERVICES = [
        ['Film Production', 'Shorts · Documentary · Narrative', 5],
        ['Photography', 'Product · Portrait · Event', 4],
        ['Cinematography', 'Camera · Lighting · Look', 1],
        ['Video Production', 'Events · Social · Corporate', 33],
        ['Post Production', 'Edit · Colour · Sound', 16],
        ['Commercial Films', 'TVC · Digital · Social ads', 14],
        ['Brand Films', 'Story · Identity · Launch', 17],
        ['Creative Direction', 'Concept · Script · Moodboard', 2],
        ['Graphic Design', 'Identity · Print · Motion', 20],
        ['Website Creation', 'Design · Build · Launch', 22],
        ['AI-powered Visual Production', 'Generative · Previs · VFX', 9]
    ];

    /* ------------------------------------------------------------------ */
    /* environment                                                         */
    /* ------------------------------------------------------------------ */
    const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const finePointer = matchMedia('(pointer: fine)').matches;
    const saveData = !!(navigator.connection && navigator.connection.saveData);

    const state = {
        colVideo: false,     // columns may play previews (off on phones / reduced motion)
        spaceVideo: false,
        heroCovered: false,
        heroST: null,
        heroDur: 1,
        introDone: false     // wall previews wait until the page has landed
    };

    if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
    window.scrollTo(0, 0);
    if (!reduceMotion) document.documentElement.classList.add('cx-intro');

    /* ------------------------------------------------------------------ */
    /* smooth scroll (Lenis) driving ScrollTrigger                         */
    /* ------------------------------------------------------------------ */
    let lenis = null;
    if (!reduceMotion && window.Lenis) {
        lenis = new window.Lenis({ lerp: 0.085, smoothWheel: true, wheelMultiplier: 0.9 });
        lenis.on('scroll', ST.update);
        gsap.ticker.add((t) => lenis.raf(t * 1000));
        gsap.ticker.lagSmoothing(0);
        lenis.stop();
    }
    const scrollToY = (y) => {
        if (lenis) lenis.scrollTo(y, { duration: 1.8 });
        else window.scrollTo({ top: y, behavior: reduceMotion ? 'auto' : 'smooth' });
    };

    /* ------------------------------------------------------------------ */
    /* helpers                                                             */
    /* ------------------------------------------------------------------ */
    const splitChars = (text) => [...text].map((c) =>
        `<span class="cx-char">${c === ' ' ? '&nbsp;' : esc(c)}</span>`).join('');

    function mulberry32(a) {
        return function () {
            a |= 0; a = (a + 0x6D2B79F5) | 0;
            let t = Math.imul(a ^ (a >>> 15), 1 | a);
            t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
            return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
        };
    }
    const wait = (ms) => new Promise((r) => setTimeout(r, ms));

    /* ------------------------------------------------------------------ */
    /* video manager — previews only play while on screen                 */
    /* ------------------------------------------------------------------ */
    const VM = {
        visible: new Set(),
        play(el) {
            let v = el._v;
            if (!v) {
                const o = byId.get(+el.dataset.id);
                if (!o) return;
                v = document.createElement('video');
                v.muted = true; v.loop = true; v.playsInline = true;
                v.setAttribute('playsinline', ''); v.setAttribute('muted', '');
                v.preload = 'auto';
                v.src = o.preview;
                v.addEventListener('playing', () => el.classList.add('is-playing'), { once: true });
                el.querySelector('.cx-tile__media, .cx-ftile__media').appendChild(v);
                el._v = v;
            }
            const p = v.play();
            if (p && p.catch) p.catch(() => {});
        },
        pause(el) { if (el._v && !el._v.paused) el._v.pause(); },
        sync(el) {
            const g = el.dataset.group;
            // only the outer strip of each wall plays previews, and only once the intro has landed
            const allowed = state.colVideo && state.introDone && el.dataset.video === '1' &&
                !(g === 'hero' && state.heroCovered);
            if (allowed && VM.visible.has(el)) VM.play(el); else VM.pause(el);
        }
    };
    const io = new IntersectionObserver((entries) => {
        entries.forEach((e) => {
            if (e.isIntersecting) VM.visible.add(e.target); else VM.visible.delete(e.target);
            VM.sync(e.target);
        });
    }, { rootMargin: '-14% 0px' });   // only the unfaded middle band of the walls plays

    /* ------------------------------------------------------------------ */
    /* build DOM                                                           */
    /* ------------------------------------------------------------------ */
    const AR_P = ['3 / 4', '4 / 5', '2 / 3', '9 / 13'];
    const AR_L = ['16 / 10', '4 / 3', '3 / 2'];
    const WIDTHS = ['100%', '84%', '92%', '78%'];

    function makeTile(o, i, clone, group) {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'cx-tile' + (i % 2 ? ' is-right' : '');
        b.tabIndex = -1; // columns are decorative; the work is reachable in the 3D space below
        b.dataset.id = o.id;
        b.dataset.group = group;
        b.dataset.cursor = 'Play';
        b.style.setProperty('--ar', o.orient === 'landscape' ? AR_L[i % AR_L.length] : AR_P[i % AR_P.length]);
        b.style.setProperty('--w', WIDTHS[i % WIDTHS.length]);
        b.innerHTML =
            `<span class="cx-tile__media"><img src="${esc(o.poster)}" alt="" decoding="async"${clone ? ' loading="lazy"' : ''}></span>` +
            `<span class="cx-tile__cap"><span>${esc(nameOf(o))}</span><span>${esc(CAT[o.cat] || '')}</span></span>`;
        return b;
    }

    // curved walls: a chain of hinged strips, each strip an endless track of films.
    // Each track holds its set three times so a -1/3 loop never shows a seam.
    $$('.cx-wall[data-wall]').forEach((wall) => {
        const key = wall.dataset.wall;
        const group = key.startsWith('hero') ? 'hero' : 'finale';
        let parent = wall;
        for (let s = 0; s < WALL_STRIPS; s++) {
            const col = document.createElement('div');
            col.className = 'cx-col' + (s === WALL_STRIPS - 1 ? ' cx-col--inner' : '');
            const track = document.createElement('div');
            track.className = 'cx-col__track';
            track.dataset.col = `${key}-${s}`;
            // neighbouring strips drift at slightly different speeds for depth
            track.dataset.dur = (WALL_DUR[key] * (1 + (s - 1) * 0.08)).toFixed(1);
            col.appendChild(track);
            parent.appendChild(col);

            const ids = Array.from({ length: WALL_PER_STRIP }, (_, k) =>
                WORK[(WALL_OFFSET[key] + s * WALL_PER_STRIP + k) % WORK.length].id);
            // three copies: a strip is taller than one set, so the -1/3 loop needs two sets on screen
            [false, true, true].forEach((clone) => {
                ids.forEach((id, i) => {
                    const o = byId.get(id);
                    if (!o) return;
                    const t = makeTile(o, i + s, clone, group);
                    t.style.setProperty('--w', '100%');
                    t.classList.remove('is-right');
                    // previews only on every other tile of the outer strip: keeps ~6 decoders busy, not ~12
                    if (s === 0 && i % 2 === 0) t.dataset.video = '1';
                    track.appendChild(t);
                    io.observe(t);
                });
            });

            if (s < WALL_STRIPS - 1) {
                const hinge = document.createElement('div');
                hinge.className = 'cx-hinge';
                parent.appendChild(hinge);
                parent = hinge;
            }
        }
    });

    // the page below the hero, glimpsed while the sheet lies tilted during the intro
    const tail = $('.cx-sheet__tail');
    if (tail) {
        const peek = [23, 1, 4, 12].map((id) => byId.get(id)).filter(Boolean);
        tail.innerHTML =
            `<p class="cx-tail__lead">Films, photography, post, brand films and websites — <em>one crew</em> from the first frame to the final pixel, for brands that want to be remembered.</p>` +
            `<div class="cx-tail__grid">${SHOWREEL.map((s) =>
                `<div class="cx-tail__card"><img src="${esc(s.poster)}" alt="" decoding="async"><span>${esc(s.kicker)} · ${esc(s.client)}</span></div>`).join('')}</div>` +
            `<div class="cx-tail__head"><p class="cx-eyebrow">(02) Selected work</p><h2>Our work speaks.</h2></div>` +
            `<div class="cx-tail__row">${peek.map((o) => `<img src="${esc(o.poster)}" alt="" decoding="async">`).join('')}</div>`;
    }

    // showreel slides inside the hero canvas
    $('.cx-show').innerHTML = SHOWREEL.map((s, i) => `
        <article class="cx-slide" data-i="${i}">
            <div class="cx-slide__media">
                <video muted loop playsinline preload="${i === 0 ? 'auto' : 'metadata'}" poster="${esc(s.poster)}" src="${esc(s.src)}"></video>
            </div>
            <div class="cx-slide__shade"></div>
            <div class="cx-slide__top"><span>Showreel — 0${i + 1} / 0${SHOWREEL.length}</span><span>${esc(s.kicker)} · ${esc(s.client)}</span></div>
            <div class="cx-slide__cap">
                <div>
                    <h3 class="cx-slide__title">${s.title.map((t) => `<span class="cx-line"><span class="cx-chars">${splitChars(t)}</span></span>`).join('')}</h3>
                    <p class="cx-slide__desc">${esc(s.desc)}</p>
                </div>
                <button class="cx-slide__play" type="button" data-play="${s.id}" data-cursor="Play">Play film</button>
            </div>
        </article>`).join('');

    // floating frames in the dark space
    $('.cx-space__world').innerHTML = SPACE.map((id, i) => {
        const o = byId.get(id);
        if (!o) return '';
        const ar = o.orient === 'landscape' ? '16 / 10' : (i % 3 ? '3 / 4' : '4 / 5');
        return `<div class="cx-ftile" data-id="${o.id}" data-group="space" style="--ar:${ar}">
            <div class="cx-ftile__float">
                <button class="cx-ftile__card" type="button" data-cursor="Play" aria-label="Play ${esc(nameOf(o))}">
                    <span class="cx-ftile__media"><img src="${esc(o.poster)}" alt="" loading="lazy" decoding="async"></span>
                    <span class="cx-ftile__cap"><span>${esc(nameOf(o))}</span><span>${esc(CAT[o.cat] || '')}</span></span>
                </button>
            </div>
        </div>`;
    }).join('');

    // services list
    $('.cx-svc').innerHTML = SERVICES.map(([name, tags, pid], i) => {
        const o = byId.get(pid);
        return `<li class="cx-svc__row" data-peek="${o ? esc(o.preview) : ''}" data-poster="${o ? esc(o.poster) : ''}">
            <span class="cx-svc__n">${String(i + 1).padStart(2, '0')}</span>
            <span class="cx-svc__name">${esc(name)}</span>
            <span class="cx-svc__tag">${esc(tags)}</span>
        </li>`;
    }).join('');

    // space title → characters
    const spaceTitle = $('.cx-space__title');
    spaceTitle.innerHTML = spaceTitle.textContent.trim().split(' ')
        .map((w) => `<span class="cx-line" style="display:inline-block"><span class="cx-chars">${splitChars(w)}</span></span>`)
        .join('<span class="cx-char">&nbsp;</span>');

    /* ------------------------------------------------------------------ */
    /* infinite column loops, coupled to scroll velocity                   */
    /* ------------------------------------------------------------------ */
    const loops = [];
    const heroLoops = [];
    function startLoops() {
        $$('.cx-col__track').forEach((track) => {
            const key = track.dataset.col;
            const up = key.includes('-l-');   // left walls rise, right walls fall
            const dur = parseFloat(track.dataset.dur) || 50;
            const third = -100 / 3;   // tracks hold their set three times
            const tw = gsap.fromTo(track,
                { yPercent: up ? 0 : third },
                { yPercent: up ? third : 0, duration: dur, ease: 'none', repeat: -1 });
            tw.totalTime(dur * 400); // start deep into the repeat so reversing never hits time 0
            loops.push(tw);
            if (key.startsWith('hero')) heroLoops.push(tw);
        });
    }
    let boost = 0;
    gsap.ticker.add(() => {
        const v = lenis ? lenis.velocity : 0;
        boost += (v * 0.06 - boost) * 0.08;
        const ts = gsap.utils.clamp(-4, 7, 1 + boost);
        for (let i = 0; i < loops.length; i++) loops[i].timeScale(ts);
    });

    /* ------------------------------------------------------------------ */
    /* per-breakpoint numbers                                              */
    /* ------------------------------------------------------------------ */
    const PRESETS = {
        // rot / rotOut: the outer strip's angle at rest / swung out (inner strips add --step each)
        // intro: sheet pose at the white close-up (a) and lying tilted (b)
        desk: {
            ix: '22vw', iy: '9vh', rot: 4, rotOut: 46, colOut: '16vw',
            intro: { a: { y: '22vh', scale: 2.1, rx: 18 }, b: { y: '14vh', scale: 0.58, rx: 56 }, c: { y: '10vh', rx: 52 } },
            endIx: '40vw', endIy: '33vh', finIx: '43vw', finIy: '38vh', heroLen: '+=560%',
            space: { count: 26, xMin: 14, xMax: 40, yMax: 30, wMin: 11, wMax: 18, z0: 250, step: 150, zEnd: 4150, len: '+=340%' }
        },
        tab: {
            ix: '19vw', iy: '10vh', rot: 4, rotOut: 44, colOut: '18vw',
            intro: { a: { y: '22vh', scale: 2.0, rx: 18 }, b: { y: '14vh', scale: 0.64, rx: 54 }, c: { y: '10vh', rx: 50 } },
            endIx: '38vw', endIy: '33vh', finIx: '42vw', finIy: '38vh', heroLen: '+=520%',
            space: { count: 18, xMin: 16, xMax: 42, yMax: 30, wMin: 14, wMax: 22, z0: 250, step: 190, zEnd: 3700, len: '+=300%' }
        },
        mob: {
            ix: '5vw', iy: '19vh', rot: 12, rotOut: 40, colOut: '30vw',
            intro: { a: { y: '20vh', scale: 1.8, rx: 16 }, b: { y: '16vh', scale: 0.8, rx: 48 }, c: { y: '12vh', rx: 44 } },
            endIx: '32vw', endIy: '36vh', finIx: '40vw', finIy: '40vh', heroLen: '+=460%',
            space: { count: 10, xMin: 18, xMax: 34, yMax: 32, wMin: 26, wMax: 36, z0: 250, step: 260, zEnd: 2800, len: '+=260%' }
        }
    };

    /* ------------------------------------------------------------------ */
    /* 01 · hero → showreel → dark                                         */
    /* ------------------------------------------------------------------ */
    const HUD_LABELS = ['(01) Studio', 'Showreel 01 / 03', 'Showreel 02 / 03', 'Showreel 03 / 03', '(02) Selected work'];

    function buildHero(P) {
        const hero = $('.cx-hero');
        const stage = $('.cx-stage', hero);
        const world = $('.cx-world', stage);
        const colL = $('.cx-wall--l', stage);
        const colR = $('.cx-wall--r', stage);
        const wrapL = $('.cx-col-wrap--l', stage);
        const wrapR = $('.cx-col-wrap--r', stage);
        const canvas = $('.cx-canvas', stage);
        const shadow = $('.cx-canvas-shadow', stage);
        const content = $('.cx-canvas__hero', stage);
        const show = $('.cx-show', stage);
        const slides = $$('.cx-slide', stage);
        const medias = slides.map((s) => $('.cx-slide__media', s));
        const vids = slides.map((s) => $('video', s));
        const caps = slides.map((s) => $$('.cx-char', s));
        const metas = slides.map((s) => $$('.cx-slide__top, .cx-slide__desc, .cx-slide__play', s));
        const hudLabel = $('.cx-hud__label', stage);
        const hudBar = $('.cx-hud__track i', stage);

        gsap.set(colL, { transformOrigin: '0% 50%', x: 0, y: 0, z: -60, rotationY: P.rot, rotationX: 4 });
        gsap.set(colR, { transformOrigin: '100% 50%', x: 0, y: 0, z: -60, rotationY: -P.rot, rotationX: 4 });
        gsap.set(canvas, { '--ix': P.ix, '--iy': P.iy, '--r': '4px' });
        gsap.set(slides, { autoAlpha: 0 });

        let lastIdx = -2;
        let lastCover = null;
        const onUpdate = (self) => {
            const u = self.progress * state.heroDur;
            hudBar.style.transform = `scaleX(${self.progress.toFixed(4)})`;
            const idx = u < 0.5 ? 0 : u < 2.35 ? 1 : u < 4.05 ? 2 : u < 5.15 ? 3 : 4;
            if (idx !== lastIdx) {
                lastIdx = idx;
                hudLabel.textContent = HUD_LABELS[idx];
                show.classList.toggle('is-live', idx >= 1 && idx <= 3);
            }
            // which reel is playing
            const active = u < 0.3 ? -1 : u < 2.2 ? 0 : u < 3.9 ? 1 : u < 5.9 ? 2 : -1;
            vids.forEach((v, i) => {
                if (i === active && !reduceMotion) { if (v.paused) v.play().catch(() => {}); }
                else if (!v.paused) v.pause();
            });
            // columns sit behind the full-bleed canvas — stop paying for them
            const covered = u > 0.9 && u < 5.3;
            if (covered !== lastCover) {
                lastCover = covered;
                state.heroCovered = covered;
                heroLoops.forEach((t) => t.paused(covered));
                $$('.cx-tile[data-group="hero"]').forEach(VM.sync);
            }
        };

        const tl = gsap.timeline({
            defaults: { ease: 'none' },
            scrollTrigger: {
                trigger: hero,
                start: 'top top',
                end: P.heroLen,
                pin: true,
                scrub: P.rm ? true : 1,
                anticipatePin: 1,
                onUpdate
            }
        });

        if (P.rm) {
            // reduced motion: cuts and cross-fades only
            tl.to(content, { autoAlpha: 0, duration: 0.4 }, 0)
                .set(canvas, { '--ix': '0vw', '--iy': '0vh', '--r': '0px' }, 0.4)
                .set(shadow, { autoAlpha: 0 }, 0.4)
                .to(slides[0], { autoAlpha: 1, duration: 0.4 }, 0.4)
                .to(slides[1], { autoAlpha: 1, duration: 0.4 }, 2.0)
                .to(slides[2], { autoAlpha: 1, duration: 0.4 }, 3.7)
                .to(stage, { backgroundColor: '#090909', duration: 0.01 }, 5.0)
                .to(world, { autoAlpha: 0, duration: 0.01 }, 5.0)
                .to(canvas, { autoAlpha: 0, duration: 0.5 }, 5.1)
                .to({}, { duration: 0.5 });
        } else {
            // A — the camera pushes into the canvas; the columns swing past
            tl.to(content, { autoAlpha: 0, yPercent: -6, scale: 0.92, filter: 'blur(14px)', duration: 0.55, ease: 'power1.in' }, 0)
                .to(shadow, { autoAlpha: 0, duration: 0.35 }, 0)
                .to(canvas, { '--ix': '0vw', '--iy': '0vh', '--r': '0px', duration: 1, ease: 'power2.inOut' }, 0)
                .to(colL, { x: '-' + P.colOut, rotationY: P.rotOut, z: 240, duration: 1, ease: 'power2.in' }, 0)
                .to(colR, { x: P.colOut, rotationY: -P.rotOut, z: 240, duration: 1, ease: 'power2.in' }, 0)
                .to(wrapL, { y: '-14vh', duration: 1 }, 0)
                .to(wrapR, { y: '14vh', duration: 1 }, 0)
                .fromTo(slides[0], { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.45 }, 0.35)
                .fromTo(medias[0], { scale: 1.35, filter: 'blur(10px)' }, { scale: 1, filter: 'blur(0px)', duration: 0.85, ease: 'power2.out' }, 0.35)
                .from(caps[0], { yPercent: 110, stagger: 0.025, duration: 0.4, ease: 'power3.out' }, 0.8)
                .from(metas[0], { autoAlpha: 0, y: 16, stagger: 0.05, duration: 0.3 }, 0.9);

            // B, C — the next films wipe up over the last
            [1, 2].forEach((k, n) => {
                const at = 1.9 + n * 1.7;
                tl.to(caps[k - 1], { yPercent: -110, stagger: 0.015, duration: 0.35, ease: 'power2.in' }, at)
                    .to(metas[k - 1], { autoAlpha: 0, duration: 0.25 }, at)
                    .to(medias[k - 1], { scale: 1.12, filter: 'blur(8px) brightness(0.55)', duration: 0.8 }, at)
                    .fromTo(slides[k], { autoAlpha: 1, clipPath: 'inset(100% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.8, ease: 'power2.inOut' }, at + 0.1)
                    .fromTo(medias[k], { scale: 1.3, yPercent: 8 }, { scale: 1, yPercent: 0, duration: 0.9, ease: 'power2.out' }, at + 0.1)
                    .from(caps[k], { yPercent: 110, stagger: 0.025, duration: 0.4, ease: 'power3.out' }, at + 0.55)
                    .from(metas[k], { autoAlpha: 0, y: 16, stagger: 0.05, duration: 0.3 }, at + 0.65);
            });

            // D — pull back out into the dark
            const D = 5.0;
            tl.to(caps[2], { yPercent: -110, stagger: 0.015, duration: 0.35, ease: 'power2.in' }, D)
                .to(metas[2], { autoAlpha: 0, duration: 0.25 }, D)
                .to(stage, { backgroundColor: '#090909', duration: 0.5 }, D)
                .fromTo(world, { autoAlpha: 1 }, { autoAlpha: 0, duration: 0.3, immediateRender: false }, D)
                .to(canvas, { '--ix': P.endIx, '--iy': P.endIy, '--r': '4px', duration: 1, ease: 'power2.inOut' }, D)
                .to(medias[2], { scale: 1.2, filter: 'blur(0px) brightness(0.75)', duration: 0.7 }, D)
                .to(medias[2], { filter: 'blur(14px) brightness(0.4)', duration: 0.35 }, D + 0.7)
                .to(canvas, { autoAlpha: 0, duration: 0.35 }, D + 0.75)
                .fromTo($('.cx-hud', stage), { autoAlpha: 1 }, { autoAlpha: 0, duration: 0.3, immediateRender: false }, D + 0.8)
                .to({}, { duration: 0.15 });
        }

        state.heroDur = tl.duration();
        state.heroST = tl.scrollTrigger;
    }

    /* ------------------------------------------------------------------ */
    /* 02 · dark 3D space — the camera flies through floating frames       */
    /* ------------------------------------------------------------------ */
    function buildSpace(P, cleanups) {
        const S = P.space;
        const sec = $('.cx-space');
        const rig = $('.cx-space__rig', sec);
        const world = $('.cx-space__world', sec);
        const copy = $('.cx-space__copy', sec);
        const depthEl = $('.cx-space__depth', sec);
        const all = $$('.cx-ftile', world);
        const tiles = all.slice(0, S.count);
        all.forEach((el, i) => { el.style.display = i < S.count ? '' : 'none'; });

        const rnd = mulberry32(11);
        const data = tiles.map((el, i) => {
            const side = i % 2 ? 1 : -1;
            const z = -S.z0 - i * S.step - rnd() * S.step * 0.5;
            // push far frames wider so they don't all converge on the vanishing point (and the headline)
            const spread = 1 + (Math.abs(z) / 900) * 0.6;
            const x = side * (S.xMin + rnd() * (S.xMax - S.xMin)) * spread;
            const y = (rnd() * 2 - 1) * S.yMax * spread;
            el.style.setProperty('--w', (S.wMin + rnd() * (S.wMax - S.wMin)).toFixed(1) + 'vw');
            el.style.setProperty('--ry', (-side * (8 + rnd() * 14)).toFixed(1) + 'deg');
            el.style.setProperty('--rx', ((rnd() * 2 - 1) * 6).toFixed(1) + 'deg');
            el.style.setProperty('--fd', (5 + rnd() * 4).toFixed(2) + 's');
            el.style.setProperty('--fdl', (-rnd() * 6).toFixed(2) + 's');
            el.style.transform = `translate3d(${x.toFixed(2)}vw, ${y.toFixed(2)}vh, ${z.toFixed(0)}px) translate(-50%, -50%)`;
            el.style.opacity = '';
            el.style.visibility = '';
            return { el, z, op: -1, on: false };
        });

        let active = false;
        const depth = () => {
            const wz = gsap.getProperty(world, 'z') || 0;
            for (const d of data) {
                const e = d.z + wz;
                let op = e < -2700 ? 0 : e < -1900 ? (e + 2700) / 800 : e < 120 ? 1 : e < 520 ? 1 - (e - 120) / 400 : 0;
                op = Math.round(op * 100) / 100;
                if (op !== d.op) {
                    d.op = op;
                    d.el.style.opacity = op === 1 ? '' : op;
                    d.el.style.visibility = op === 0 ? 'hidden' : '';
                }
                const want = active && state.spaceVideo && e > -1500 && e < 300;
                if (want !== d.on) { d.on = want; if (want) VM.play(d.el); else VM.pause(d.el); }
            }
            depthEl.textContent = String(Math.max(0, Math.round(wz))).padStart(4, '0');
        };

        if (P.rm) {
            gsap.set(world, { z: S.zEnd * 0.45 });
            depth();
            return;
        }

        const tl = gsap.timeline({
            defaults: { ease: 'none' },
            scrollTrigger: {
                trigger: sec,
                start: 'top top',
                end: S.len,
                pin: true,
                scrub: 1.2,
                anticipatePin: 1,
                onUpdate: depth,
                onToggle: (self) => { active = self.isActive; depth(); }
            }
        });
        tl.fromTo(world, { z: 0 }, { z: S.zEnd, duration: 1 }, 0)
            .to(copy, { autoAlpha: 0, scale: 1.12, filter: 'blur(10px)', duration: 0.14, ease: 'power1.in' }, 0.86);
        depth();

        // the headline rises in as the section arrives
        const chars = $$('.cx-char', spaceTitle);
        gsap.fromTo(chars, { yPercent: 110 }, {
            yPercent: 0, stagger: 0.03, duration: 1.1, ease: 'expo.out',
            scrollTrigger: { trigger: sec, start: 'top 65%', toggleActions: 'play none none reverse' }
        });
        gsap.fromTo($$('.cx-eyebrow, .cx-space__sub', copy), { autoAlpha: 0, y: 18 }, {
            autoAlpha: 1, y: 0, stagger: 0.1, duration: 1, delay: 0.25, ease: 'power3.out',
            scrollTrigger: { trigger: sec, start: 'top 65%', toggleActions: 'play none none reverse' }
        });

        // mouse parallax on the whole rig
        if (finePointer && !P.mob) {
            const rx = gsap.quickTo(rig, 'rotationX', { duration: 1.4, ease: 'power3' });
            const ry = gsap.quickTo(rig, 'rotationY', { duration: 1.4, ease: 'power3' });
            const cx = gsap.quickTo(copy, 'x', { duration: 1.6, ease: 'power3' });
            const cy = gsap.quickTo(copy, 'y', { duration: 1.6, ease: 'power3' });
            const onMove = (e) => {
                const nx = e.clientX / innerWidth - 0.5;
                const ny = e.clientY / innerHeight - 0.5;
                ry(nx * 12); rx(-ny * 8);
                cx(nx * -24); cy(ny * -16);
            };
            window.addEventListener('pointermove', onMove, { passive: true });
            cleanups.push(() => window.removeEventListener('pointermove', onMove));
        }
    }

    /* ------------------------------------------------------------------ */
    /* 03 · services — dark back to light                                  */
    /* ------------------------------------------------------------------ */
    function buildServices(P) {
        const sec = $('.cx-services');
        gsap.fromTo(sec,
            { '--bg': '#090909', '--fg': '#F7F7F5', '--mute': 'rgba(247, 247, 245, 0.5)', '--rule': 'rgba(247, 247, 245, 0.14)' },
            {
                '--bg': '#F7F7F5', '--fg': '#090909', '--mute': 'rgba(9, 9, 9, 0.5)', '--rule': 'rgba(9, 9, 9, 0.12)',
                ease: 'none',
                scrollTrigger: { trigger: sec, start: 'top 55%', end: 'top 10%', scrub: true }
            });
        if (P.rm) return;

        $$('.cx-tagline__w', sec).forEach((w) => {
            const dx = parseFloat(w.dataset.x) || 0;
            gsap.fromTo(w,
                { x: () => dx * innerWidth / 100 },
                {
                    x: () => -dx * 0.35 * innerWidth / 100, ease: 'none',
                    scrollTrigger: { trigger: w, start: 'top bottom', end: 'bottom top', scrub: true, invalidateOnRefresh: true }
                });
        });
        gsap.fromTo($$('.cx-svc__row', sec), { y: 40, autoAlpha: 0 }, {
            y: 0, autoAlpha: 1, stagger: 0.05, duration: 1, ease: 'power3.out',
            scrollTrigger: { trigger: $('.cx-svc', sec), start: 'top 82%' }
        });
    }

    // hover preview that trails the cursor over the services list
    (function servicesPeek() {
        if (!finePointer) return;
        const list = $('.cx-svc');
        const peek = $('.cx-peek');
        const pv = $('video', peek);
        const px = gsap.quickTo(peek, 'x', { duration: 0.6, ease: 'power3' });
        const py = gsap.quickTo(peek, 'y', { duration: 0.6, ease: 'power3' });
        const pr = gsap.quickTo(peek, 'rotation', { duration: 0.8, ease: 'power3' });
        let shown = false;
        let lastX = 0;
        list.addEventListener('pointermove', (e) => {
            if (!shown) { gsap.set(peek, { x: e.clientX, y: e.clientY }); }
            px(e.clientX); py(e.clientY);
            pr(gsap.utils.clamp(-8, 8, (e.clientX - lastX) * 0.4));
            lastX = e.clientX;
        });
        $$('.cx-svc__row', list).forEach((row) => {
            row.addEventListener('pointerenter', () => {
                const src = row.dataset.peek;
                if (src && pv.dataset.src !== src) {
                    pv.dataset.src = src;
                    pv.poster = row.dataset.poster;
                    pv.src = src;
                }
                if (!reduceMotion) pv.play().catch(() => {});
                if (!shown) gsap.to(peek, { autoAlpha: 1, scale: 1, duration: 0.5, ease: 'power3.out' });
                shown = true;
            });
        });
        list.addEventListener('pointerleave', () => {
            shown = false;
            gsap.to(peek, { autoAlpha: 0, scale: 0.6, duration: 0.4, ease: 'power2.in' });
            pv.pause();
        });
    })();

    /* ------------------------------------------------------------------ */
    /* 04 · finale — the hero composition assembles again                  */
    /* ------------------------------------------------------------------ */
    function buildFinale(P) {
        const sec = $('.cx-finale');
        const stage = $('.cx-stage', sec);
        const world = $('.cx-world', stage);
        const colL = $('.cx-wall--l', stage);
        const colR = $('.cx-wall--r', stage);
        const canvas = $('.cx-canvas', stage);
        const shadow = $('.cx-canvas-shadow', stage);
        const content = $('.cx-canvas__hero', stage);
        const lines = $$('.cx-h1 .cx-line > span', stage);

        gsap.set(colL, { transformOrigin: '0% 50%', x: 0, y: 0, z: -60, rotationY: P.rot, rotationX: 4 });
        gsap.set(colR, { transformOrigin: '100% 50%', x: 0, y: 0, z: -60, rotationY: -P.rot, rotationX: 4 });
        gsap.set(canvas, { '--ix': P.ix, '--iy': P.iy, '--r': '4px' });
        if (P.rm) return;

        gsap.timeline({
            defaults: { ease: 'none' },
            scrollTrigger: { trigger: sec, start: 'top top', end: '+=130%', pin: true, scrub: 1, anticipatePin: 1 }
        })
            .fromTo(canvas, { '--ix': P.finIx, '--iy': P.finIy }, { '--ix': P.ix, '--iy': P.iy, duration: 1, ease: 'power2.out' }, 0)
            .fromTo(world, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.4 }, 0)
            .fromTo(colL, { x: '-' + P.colOut, rotationY: P.rotOut, z: 240 }, { x: 0, rotationY: P.rot, z: -60, duration: 1, ease: 'power2.out' }, 0)
            .fromTo(colR, { x: P.colOut, rotationY: -P.rotOut, z: 240 }, { x: 0, rotationY: -P.rot, z: -60, duration: 1, ease: 'power2.out' }, 0)
            .fromTo(shadow, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.5 }, 0.55)
            .fromTo(content, { autoAlpha: 0, scale: 0.94, filter: 'blur(12px)' }, { autoAlpha: 1, scale: 1, filter: 'blur(0px)', duration: 0.6 }, 0.45)
            .from(lines, { yPercent: 110, stagger: 0.08, duration: 0.45, ease: 'power3.out' }, 0.6)
            .to({}, { duration: 0.35 });
    }

    /* ------------------------------------------------------------------ */
    /* responsive setup                                                    */
    /* ------------------------------------------------------------------ */
    const mm = gsap.matchMedia();
    mm.add({
        desk: '(min-width: 1200px)',
        tab: '(min-width: 768px) and (max-width: 1199px)',
        mob: '(max-width: 767px)',
        rm: '(prefers-reduced-motion: reduce)'
    }, (ctx) => {
        const c = ctx.conditions;
        const P = Object.assign({}, c.mob ? PRESETS.mob : c.tab ? PRESETS.tab : PRESETS.desk, { rm: c.rm, mob: c.mob });
        state.P = P;
        const cleanups = [];

        state.colVideo = !c.rm && !c.mob && !saveData;
        state.spaceVideo = !c.rm && !saveData;
        $$('.cx-tile').forEach(VM.sync);

        if (!c.rm) startLoops();
        buildHero(P);
        buildSpace(P, cleanups);
        buildServices(P);
        buildFinale(P);

        return () => {
            cleanups.forEach((fn) => fn());
            loops.length = 0;
            heroLoops.length = 0;
        };
    });

    /* ------------------------------------------------------------------ */
    /* intro — white close-up → pull back to the page lying tilted in 3D  */
    /*         → it swings flat and lands on the hero                     */
    /* ------------------------------------------------------------------ */
    (function intro() {
        const flash = $('.cx-flash');
        const bar = $('.cx-flash__bar i', flash);
        const sheet = $('.cx-sheet');
        const stage = $('.cx-stage[data-stage="hero"]');
        const chrome = ['.cx-nav', $('.cx-hud', stage)];

        const done = () => {
            document.documentElement.classList.remove('cx-intro');
            document.body.classList.remove('is-loading');
            gsap.set(sheet, { clearProps: 'transform,filter' });
            gsap.set(flash, { display: 'none' });
            state.introDone = true;
            $$('.cx-tile').forEach(VM.sync);
            if (lenis) lenis.start();
            ST.refresh();
        };

        const firstImgs = $$('.cx-col__track img', stage).filter((img) => img.loading !== 'lazy').slice(0, 12);
        const decode = (img) => (img.decode ? img.decode().catch(() => {}) : Promise.resolve());
        const ready = Promise.race([
            Promise.all([document.fonts ? document.fonts.ready : null].concat(firstImgs.map(decode))),
            wait(3500)
        ]);

        if (reduceMotion) {
            ready.then(() => gsap.to(flash, { autoAlpha: 0, duration: 0.4, onComplete: done }));
            return;
        }

        // A — the camera pressed against the page: huge, blurred, washed out
        const I = (state.P || PRESETS.desk).intro;
        gsap.set(sheet, {
            transformOrigin: '50% 0%',
            y: I.a.y, scale: I.a.scale, rotationX: I.a.rx,
            filter: 'blur(16px) brightness(1.08)'
        });
        gsap.set(chrome, { autoAlpha: 0 });
        gsap.to(bar, { scaleX: 0.9, duration: 2.4, ease: 'power2.out' });

        Promise.all([ready, wait(700)]).then(() => {
            gsap.timeline({ onComplete: done })
                .to(bar, { scaleX: 1, duration: 0.25, ease: 'power2.out' })
                // B — pull back: the page tips away into a sheet lying on the table
                .to(flash, { autoAlpha: 0, duration: 0.5, ease: 'power1.out' }, 0.15)
                .to(sheet, {
                    y: I.b.y, scale: I.b.scale, rotationX: I.b.rx,
                    filter: 'blur(0px) brightness(1)',
                    duration: 1.6, ease: 'expo.out'
                }, 0.15)
                // C — a slow drift forward, so the camera never stops dead
                .to(sheet, { y: I.c.y, rotationX: I.c.rx, duration: 1.1, ease: 'sine.inOut' }, 1.35)
                // D — the sheet swings flat and the hero fills the screen
                .to(sheet, { y: 0, scale: 1, rotationX: 0, duration: 1.4, ease: 'power3.inOut' }, 2.25)
                .to(chrome, { autoAlpha: 1, duration: 0.8, ease: 'power1.out' }, 3.05);
        });
    })();

    /* ------------------------------------------------------------------ */
    /* navigation                                                          */
    /* ------------------------------------------------------------------ */
    document.addEventListener('click', (e) => {
        const a = e.target.closest('a[data-scroll], a[data-goto]');
        if (!a) return;
        e.preventDefault();
        if (a.dataset.goto === 'showreel' && state.heroST) {
            const s = state.heroST;
            scrollToY(s.start + (s.end - s.start) * (1.35 / state.heroDur));
            return;
        }
        const id = a.getAttribute('href');
        if (id === '#top') { scrollToY(0); return; }
        const t = document.querySelector(id);
        if (t) scrollToY(t.getBoundingClientRect().top + window.scrollY);
    });

    /* ------------------------------------------------------------------ */
    /* lightbox — plays the full film                                      */
    /* ------------------------------------------------------------------ */
    const lb = $('.cx-lb');
    const lbVideo = $('.cx-lb__video', lb);
    const lbTitle = $('.cx-lb__title', lb);
    const lbClose = $('.cx-lb__close', lb);
    let lastFocus = null;

    function openFilm(id) {
        const o = byId.get(+id);
        if (!o) return;
        lastFocus = document.activeElement;
        lbTitle.textContent = `${nameOf(o)} — ${CAT[o.cat] || ''}`;
        lbVideo.poster = o.poster;
        lbVideo.src = o.video;
        lb.hidden = false;
        if (lenis) lenis.stop();
        gsap.fromTo(lb, { autoAlpha: 0 }, { autoAlpha: 1, duration: reduceMotion ? 0 : 0.45 });
        lbVideo.play().catch(() => {});
        lbClose.focus();
    }
    function closeFilm() {
        if (lb.hidden) return;
        gsap.to(lb, {
            autoAlpha: 0, duration: reduceMotion ? 0 : 0.3,
            onComplete: () => {
                lb.hidden = true;
                lbVideo.pause();
                lbVideo.removeAttribute('src');
                lbVideo.load();
            }
        });
        if (lenis) lenis.start();
        if (lastFocus) lastFocus.focus({ preventScroll: true });
    }
    document.addEventListener('click', (e) => {
        const t = e.target.closest('.cx-tile, .cx-ftile__card, [data-play]');
        if (!t) return;
        const id = t.dataset.play || t.dataset.id || (t.closest('.cx-ftile') || {}).dataset?.id;
        if (id) openFilm(id);
    });
    lbClose.addEventListener('click', closeFilm);
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeFilm(); });

    /* ------------------------------------------------------------------ */
    /* cursor                                                              */
    /* ------------------------------------------------------------------ */
    if (finePointer) {
        const cur = $('.cx-cursor');
        const label = $('.cx-cursor__label', cur);
        const qx = gsap.quickTo(cur, 'x', { duration: 0.25, ease: 'power3' });
        const qy = gsap.quickTo(cur, 'y', { duration: 0.25, ease: 'power3' });
        window.addEventListener('pointermove', (e) => { qx(e.clientX); qy(e.clientY); }, { passive: true });
        document.addEventListener('pointerover', (e) => {
            const t = e.target.closest('[data-cursor]');
            if (t) { label.textContent = t.dataset.cursor; cur.classList.add('is-big'); }
            else cur.classList.remove('is-big');
        });
    }
})();
