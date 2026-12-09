/* =====================================================================
   FrameX Originals — homepage redesign demo (home-v2.html)
   Needs: gsap, ScrollTrigger, Lenis, portfolio-data.js (window.FX_WORK)
   ===================================================================== */
(() => {
    'use strict';

    const $ = (s, r = document) => r.querySelector(s);
    const $$ = (s, r = document) => [...r.querySelectorAll(s)];
    const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;
    const WORK = window.FX_WORK || [];
    const byId = (id) => WORK.find((w) => w.id === id);
    const gsap = window.gsap;
    const ST = window.ScrollTrigger;
    if (gsap && ST) gsap.registerPlugin(ST);

    /* ------------------------------------------------------------------ */
    /* smooth scroll                                                      */
    /* ------------------------------------------------------------------ */
    let lenis = null;
    if (!reduceMotion && window.Lenis && gsap) {
        lenis = new window.Lenis({ lerp: 0.09, smoothWheel: true });
        lenis.on('scroll', ST.update);
        gsap.ticker.add((t) => lenis.raf(t * 1000));
        // keep GSAP's default lag smoothing: after a hitch, animations carry on
        // from where they were instead of jumping ahead
    }
    const scrollToEl = (el) => {
        if (lenis) lenis.scrollTo(el, { duration: 1.4 });
        else el.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth' });
    };
    $$('a[href^="#"]').forEach((a) => a.addEventListener('click', (e) => {
        const target = $(a.getAttribute('href'));
        if (!target) return;
        e.preventDefault();
        scrollToEl(target);
    }));

    let booted = false;   // true once fonts are in and the page has been measured

    const fmtDur = (s) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`;
    const fmtTC = (frames, fps = 25) => {
        const f = Math.max(0, Math.floor(frames));
        const pad = (n) => String(n).padStart(2, '0');
        return `${pad(Math.floor(f / (fps * 3600)))}:${pad(Math.floor(f / (fps * 60)) % 60)}:${pad(Math.floor(f / fps) % 60)}:${pad(f % fps)}`;
    };

    /* ------------------------------------------------------------------ */
    /* lightbox                                                           */
    /* ------------------------------------------------------------------ */
    const lb = $('.gc-lb');
    const lbVideo = $('.gc-lb__video');
    const openFilm = (title, src, poster) => {
        $('.gc-lb__title').textContent = title;
        lbVideo.poster = poster || '';
        lbVideo.src = src;
        lb.showModal();
        if (lenis) lenis.stop();
        lbVideo.play().catch(() => {});
    };
    lb.addEventListener('close', () => {
        lbVideo.pause();
        lbVideo.removeAttribute('src');
        lbVideo.load();
        if (lenis) lenis.start();
    });
    $('.gc-lb__close').addEventListener('click', () => lb.close());

    /* ------------------------------------------------------------------ */
    /* reel: cycles the showcase films inside the viewfinder              */
    /* ------------------------------------------------------------------ */
    const REEL = [
        { title: 'Satvik — Brand film', src: 'assets/videos/showcase/satvik-brand-film.mp4', poster: 'assets/videos/showcase/satvik-brand-film_poster.webp', film: 13 },
        { title: 'FrameX — Story film II', src: 'assets/videos/showcase/story-film-ii.mp4', poster: 'assets/videos/showcase/story-film-ii_poster.webp', film: 5 },
        { title: 'Motion reel II', src: 'assets/videos/showcase/motion-reel-ii.mp4', poster: 'assets/videos/showcase/motion-reel-ii_poster.webp', film: 21 },
    ];
    const vf = $('.gc-vf');
    const vfVideo = $('.gc-vf__video');
    const vfTitle = $('.gc-vf__title');
    const vfTC = $('.gc-vf__tc');
    let reelIdx = 0;

    const loadReel = (i, play) => {
        reelIdx = (i + REEL.length) % REEL.length;
        const r = REEL[reelIdx];
        vfVideo.poster = r.poster;
        vfVideo.src = r.src;
        vfTitle.textContent = r.title;
        if (play) vfVideo.play().catch(() => {});
    };
    loadReel(0, false);
    vfVideo.addEventListener('ended', () => loadReel(reelIdx + 1, true));
    $('.gc-vf__sound').addEventListener('click', () => {
        const r = REEL[reelIdx];
        const film = byId(r.film);
        openFilm(r.title, film ? film.video : r.src, r.poster);
    });

    // the reel starts rolling once the intro has finished, so video start-up
    // doesn't compete with the opening animation
    const startReel = () => {
        if (reduceMotion) return;
        // play only while the viewfinder is on screen
        new IntersectionObserver(([e]) => {
            if (e.isIntersecting && !lb.open) vfVideo.play().catch(() => {});
            else vfVideo.pause();
        }, { threshold: 0.05 }).observe(vf);
    };

    // timecode: only touch the DOM while the video plays and the frame number changes
    let tcFrame = -1;
    let tcRaf = 0;
    const tickTC = () => {
        const f = Math.floor(vfVideo.currentTime * 25);
        if (f !== tcFrame) { tcFrame = f; vfTC.textContent = fmtTC(f); }
        tcRaf = requestAnimationFrame(tickTC);
    };
    vfVideo.addEventListener('playing', () => { cancelAnimationFrame(tcRaf); tcRaf = requestAnimationFrame(tickTC); });
    vfVideo.addEventListener('pause', () => cancelAnimationFrame(tcRaf));

    /* ------------------------------------------------------------------ */
    /* hero: the viewfinder opens from a letterbox to full bleed          */
    /* ------------------------------------------------------------------ */
    const hero = $('.gc-hero');
    const heroHead = $('.gc-hero__head');
    const wide = matchMedia('(min-width: 768px)');

    const setupHeroScroll = () => {
        if (!(gsap && ST && !reduceMotion && wide.matches)) return;
        hero.classList.add('is-pinned');
        const css = getComputedStyle(document.documentElement);
        const px = (v) => parseFloat(css.getPropertyValue(v)) || 0;
        const insets = () => {
            const vh = window.innerHeight;
            const g = parseFloat(getComputedStyle($('.gc-hero__pin')).paddingLeft) || 24;
            const b = px('--tl-h') + px('--tl-gap') * 2;
            let t = heroHead.offsetTop + heroHead.offsetHeight + 24;
            t = Math.min(t, vh - b - 180);          // never thinner than 180px
            return { t, r: g, b, l: g };
        };

        gsap.timeline({
            scrollTrigger: {
                trigger: hero,
                start: 'top top',
                end: 'bottom bottom',             // the hero is 210vh tall; its pin is CSS sticky
                scrub: 0.6,
                invalidateOnRefresh: true,
            },
        })
            .fromTo(vf,
                { '--t': () => insets().t + 'px', '--r': () => insets().r + 'px', '--b': () => insets().b + 'px', '--l': () => insets().l + 'px' },
                { '--t': '0px', '--r': '0px', '--b': '0px', '--l': '0px', ease: 'power2.inOut' }, 0)
            .to(heroHead, { yPercent: -18, ease: 'none' }, 0)
            .to({}, { duration: 0.25 });             // hold on full bleed before releasing
    };

    /* page-load: headline rises, the shutter opens. Transforms and opacity
       only, so every frame stays on the compositor.
       The timeline is built paused (its starting poses applied), the hero is
       revealed, and it only plays two frames later: the browser's first, heavy
       paint of the hero happens on a still frame instead of the first frame of
       motion. */
    const INTRO_FADES = '.gc-hero__meta, .gc-hero__lead, .gc-vf__ui, .gc-vf__cap, .gc-tl';
    const playIntro = () => {
        const root = document.documentElement;
        if (!gsap || reduceMotion) {
            root.classList.remove('gc-wait', 'gc-anim');
            startReel();
            return;
        }
        // fades start at 0.01, not 0, on their own layers: Chrome skips painting
        // fully transparent content, so a 0 start would paint it mid-animation
        gsap.set(INTRO_FADES, { willChange: 'opacity, transform' });
        const tl = gsap.timeline({
            paused: true,
            defaults: { ease: 'expo.out' },
            onComplete: () => {
                gsap.set(INTRO_FADES, { clearProps: 'willChange' });
                startReel();
            },
        })
            .from('.gc-hero__title .gc-line > span', { yPercent: 108, duration: 1.2, stagger: 0.09, force3D: true }, 0.05)
            .from('.gc-hero__meta, .gc-hero__lead', { opacity: 0.01, y: 12, duration: 1 }, 0.45)
            .to('.gc-vf__blade--t', { yPercent: -101, duration: 1.3, ease: 'expo.inOut', force3D: true }, 0.3)
            .to('.gc-vf__blade--b', { yPercent: 101, duration: 1.3, ease: 'expo.inOut', force3D: true }, 0.3)
            .add(() => root.classList.remove('gc-anim'))
            .from('.gc-vf__ui, .gc-vf__cap', { opacity: 0.01, duration: 0.5 }, 1.2)
            .from('.gc-tl', { opacity: 0.01, y: 18, duration: 1, force3D: true }, 1.0);
        root.classList.remove('gc-wait');
        requestAnimationFrame(() => requestAnimationFrame(() => tl.play()));
    };

    /* ------------------------------------------------------------------ */
    /* work: a contact sheet of real films, filterable                    */
    /* ------------------------------------------------------------------ */
    const CAT = { commercial: 'Commercial', cinema: 'Cinematography', motion: 'Motion', event: 'Event', talking: 'Talking head' };
    const FEATURED = [13, 1, 2, 10, 3, 33, 9, 11, 4, 19, 20, 12, 5, 14, 22, 34];
    const isDayCut = (w) => /Dholi Taara 5\.0 — Day/.test(w.title);   // ten daily cuts: show the highlights instead
    const pool = WORK.filter((w) => !isDayCut(w));
    const sheet = $('.gc-sheet');

    const tileHTML = (w) => {
        const ar = w.orient === 'landscape' ? 16 / 9 : 9 / 16;
        const name = w.sub ? `${w.title} <small>${w.sub}</small>` : w.title;
        const label = w.sub ? `${w.title} — ${w.sub}` : w.title;
        return `<li class="gc-tile" style="--ar:${ar.toFixed(4)}">
            <button class="gc-tile__btn" type="button" data-id="${w.id}" aria-label="Play ${label}">
                <span class="gc-tile__media">
                    <img src="${w.poster}" alt="" loading="lazy" decoding="async">
                    <video muted loop playsinline preload="none" data-src="${w.preview}"></video>
                </span>
                <span class="gc-tile__cap">
                    <span class="gc-tile__name">${name}</span>
                    <span class="gc-meta gc-tile__meta">${CAT[w.cat] || ''} · ${fmtDur(w.dur)}</span>
                </span>
            </button>
        </li>`;
    };

    const playTile = (li, on) => {
        const v = $('video', li);
        if (on) {
            if (!v.src) v.src = v.dataset.src;
            v.play().then(() => li.classList.add('is-playing')).catch(() => {});
        } else {
            v.pause();
            li.classList.remove('is-playing');
        }
    };

    // touch screens: a tile plays while it sits in the middle of the screen
    const tileIO = !finePointer && !reduceMotion
        ? new IntersectionObserver((entries) => entries.forEach((e) => playTile(e.target, e.isIntersecting)),
            { rootMargin: '-35% 0px -35% 0px' })
        : null;

    const renderSheet = (filter) => {
        const items = filter === 'all'
            ? FEATURED.map(byId).filter(Boolean)
            : pool.filter((w) => w.cat === filter);
        sheet.innerHTML = items.map(tileHTML).join('');
        $$('.gc-tile', sheet).forEach((li) => {
            if (tileIO) tileIO.observe(li);
            if (finePointer && !reduceMotion) {
                li.addEventListener('mouseenter', () => playTile(li, true));
                li.addEventListener('mouseleave', () => playTile(li, false));
            }
        });
        if (ST && booted) ST.refresh();       // filter changes only; the first render is measured at boot
    };

    sheet.addEventListener('click', (e) => {
        const btn = e.target.closest('.gc-tile__btn');
        if (!btn) return;
        const w = byId(+btn.dataset.id);
        $$('.gc-tile.is-playing').forEach((li) => playTile(li, false));
        openFilm(w.sub ? `${w.title} — ${w.sub}` : w.title, w.video, w.poster);
    });

    const chips = $$('.gc-chip');
    chips.forEach((c) => {
        const f = c.dataset.filter;
        const n = f === 'all' ? FEATURED.length : pool.filter((w) => w.cat === f).length;
        c.insertAdjacentHTML('beforeend', `<sup>${n}</sup>`);
        c.addEventListener('click', () => {
            if (c.classList.contains('is-on')) return;
            chips.forEach((o) => { o.classList.toggle('is-on', o === c); o.setAttribute('aria-pressed', o === c); });
            if (reduceMotion) return renderSheet(f);
            sheet.classList.add('is-swapping');
            setTimeout(() => { renderSheet(f); sheet.classList.remove('is-swapping'); }, 250);
        });
    });
    renderSheet('all');

    /* ------------------------------------------------------------------ */
    /* services: a preview follows the cursor over each line              */
    /* ------------------------------------------------------------------ */
    const peek = $('.gc-svc__peek');
    const peekVideo = $('video', peek);
    if (finePointer && !reduceMotion && gsap) {
        const xTo = gsap.quickTo(peek, 'x', { duration: 0.5, ease: 'power3' });
        const yTo = gsap.quickTo(peek, 'y', { duration: 0.5, ease: 'power3' });
        $$('.gc-svc__row').forEach((row) => {
            row.addEventListener('mouseenter', (e) => {
                const src = row.dataset.preview;
                if (!peekVideo.src.endsWith(src)) peekVideo.src = src;
                peekVideo.play().catch(() => {});
                gsap.set(peek, { x: e.clientX + 28, y: e.clientY - 150 });
                peek.classList.add('is-on');
            });
            row.addEventListener('mousemove', (e) => {
                // keep it on the side with room
                const left = e.clientX > window.innerWidth * 0.62;
                xTo(left ? e.clientX - 328 : e.clientX + 28);
                yTo(e.clientY - 150);
            });
            row.addEventListener('mouseleave', () => {
                peek.classList.remove('is-on');
                peekVideo.pause();
            });
        });
    }

    /* section headings settle in */
    const setupReveals = () => {
        if (!(gsap && ST && !reduceMotion)) return;
        $$('.gc-sechead, .gc-end__title').forEach((el) => {
            gsap.from(el, { y: 36, autoAlpha: 0, duration: 1, ease: 'expo.out', scrollTrigger: { trigger: el, start: 'top 88%' } });
        });
    };

    /* ------------------------------------------------------------------ */
    /* edit timeline: each section is a clip; the playhead is the reader  */
    /* ------------------------------------------------------------------ */
    const COLORS = [
        ['--c-yellow', '#121211'], ['--c-cyan', '#121211'], ['--c-green', '#121211'],
        ['--c-magenta', '#EEEDE8'], ['--c-red', '#EEEDE8'], ['--c-blue', '#EEEDE8'],
    ];
    const sections = $$('[data-clip]');
    const track = $('.gc-tl__track');
    const tc = $('.gc-tl__tc');
    const nowLabel = $('.gc-tl__now');
    track.innerHTML = sections.map((s, i) => {
        const [c, fg] = COLORS[i % COLORS.length];
        return `<li class="gc-tl__clip" style="--c:var(${c});--fg:${fg}"><button type="button" data-i="${i}">${s.dataset.clip}</button></li>`;
    }).join('') + '<li class="gc-tl__head" aria-hidden="true"></li>';
    const clips = $$('.gc-tl__clip', track);
    const head = $('.gc-tl__head', track);
    track.addEventListener('click', (e) => {
        const b = e.target.closest('button');
        if (b) scrollToEl(sections[+b.dataset.i]);
    });

    // every size the scroll handler needs is read here, once per refresh/resize,
    // so scrolling itself only writes (no forced layout per frame)
    const nav = $('.gc-nav');
    const endSection = $('#contact');
    let bounds = [];
    let clipBox = [];
    let geo = { vh: 1, max: 1, endTop: Infinity, navH: 64 };
    const measure = () => {
        bounds = sections.map((s) => {
            const r = s.getBoundingClientRect();
            return { top: r.top + window.scrollY, h: r.height };
        });
        clips.forEach((c, i) => c.style.setProperty('--len', Math.max(1, Math.round(bounds[i].h))));
        clipBox = clips.map((c) => ({ x: c.offsetLeft, w: c.offsetWidth }));   // read after the --len writes
        geo = {
            vh: window.innerHeight,
            max: Math.max(1, document.documentElement.scrollHeight - window.innerHeight),
            endTop: endSection.getBoundingClientRect().top + window.scrollY,
            navH: nav.offsetHeight,
        };
    };

    let current = -1;
    let lastTC = '';
    const update = () => {
        const y = window.scrollY;
        const p = Math.min(1, y / geo.max);
        const line = y + geo.vh * p;             // reading line: top of screen at the start, bottom at the end

        let i = bounds.findIndex((b) => line < b.top + b.h);
        if (i < 0) i = bounds.length - 1;
        const b = bounds[i];
        const frac = Math.min(1, Math.max(0, (line - b.top) / b.h));
        head.style.setProperty('--x', `${clipBox[i].x + frac * clipBox[i].w - 1}px`);
        const t = fmtTC(y);                      // one pixel scrolled = one frame at 25 fps
        if (t !== lastTC) { lastTC = t; tc.textContent = t; }

        if (i !== current) {
            current = i;
            clips.forEach((c, k) => c.classList.toggle('is-on', k === i));
            nowLabel.textContent = sections[i].dataset.clip;
        }

        nav.classList.toggle('is-scrolled', y > 8);
        nav.classList.toggle('is-dark', geo.endTop - y <= geo.navH);
    };

    let ticking = false;
    window.addEventListener('scroll', () => {
        if (ticking) return;
        ticking = true;
        requestAnimationFrame(() => { ticking = false; update(); });
    }, { passive: true });

    const remeasure = () => { measure(); update(); };
    if (ST) ST.addEventListener('refresh', remeasure);
    else window.addEventListener('resize', remeasure);   // ScrollTrigger already refreshes on resize

    /* ------------------------------------------------------------------ */
    /* boot: wait for the web fonts, then measure once and start the      */
    /* intro. Starting earlier means the headline re-lays out mid-        */
    /* animation when the fonts swap in.                                  */
    /* ------------------------------------------------------------------ */
    const fontsReady = Promise.race([
        document.fonts ? document.fonts.ready : Promise.resolve(),
        new Promise((r) => setTimeout(r, 1800)),   // slow network: don't hold the page back
    ]);
    fontsReady.then(() => {
        setupHeroScroll();
        setupReveals();
        booted = true;
        if (ST) ST.refresh(); else remeasure();
        playIntro();
    });
})();
