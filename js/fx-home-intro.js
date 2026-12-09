/* ==========================================================================
   FrameX Originals — home page starting animation
   Modelled on the Halvo template intro:
     A  white close-up: the camera pressed against the page, blurred
     B  pull back: the page tips away into a sheet lying tilted on grey, and
        curved film strips of edited videos sweep in on both sides of it
     C  a slow drift while the film runs, so the camera never stops dead
     D  the sheet swings flat, the film is carried off and fades, and the
        hero fills the screen
   The sheet is the real page (.mil-wrapper), so the home page design is
   untouched. Runs only when <html> has .fx-sheet-intro (set in <head>).
   Fires `fx:intro-reveal` (pull-back starts) and `fx:intro-done` (landed).
   Needs: gsap, ScrollTrigger, js/portfolio-data.js (window.FX_WORK).
   Styles: css/fx-home-intro.css
   ========================================================================== */
(function () {
    'use strict';

    var root = document.documentElement;
    if (!root.classList.contains('fx-sheet-intro')) return;

    var gsap = window.gsap;
    var ST = window.ScrollTrigger;
    var sheet = document.querySelector('.mil-wrapper');
    var veil = document.querySelector('.fx-intro-veil');
    var lens = document.querySelector('.fx-intro-blur');
    var film = document.querySelector('.fx-intro-film');
    var shadow = document.querySelector('.fx-intro-shadow');
    var bar = veil ? veil.querySelector('.fx-intro-veil__bar i') : null;

    var emit = function (name) {
        var ev;
        try { ev = new CustomEvent(name); } catch (e) {
            ev = document.createEvent('Event');
            ev.initEvent(name, false, false);
        }
        document.dispatchEvent(ev);
    };

    /* ---- the page always starts at the top while the intro plays ---- */
    if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
    window.scrollTo(0, 0);

    var block = function (e) { e.preventDefault(); };
    var blockKeys = function (e) {
        if ([' ', 'PageDown', 'PageUp', 'ArrowDown', 'ArrowUp', 'Home', 'End'].indexOf(e.key) > -1) e.preventDefault();
    };
    window.addEventListener('wheel', block, { passive: false, capture: true });
    window.addEventListener('touchmove', block, { passive: false, capture: true });
    window.addEventListener('keydown', blockKeys, true);

    // ScrollTrigger must not measure the page while it is tilted
    var AUTO_REFRESH = 'visibilitychange,DOMContentLoaded,load,resize';
    if (ST) ST.config({ autoRefreshEvents: 'visibilitychange,DOMContentLoaded' });

    var loops = [];
    var finished = false;
    function done() {
        if (finished) return;
        finished = true;
        window.removeEventListener('wheel', block, { capture: true });
        window.removeEventListener('touchmove', block, { capture: true });
        window.removeEventListener('keydown', blockKeys, true);

        // the film has left the shot: stop the reels and free the decoders
        loops.forEach(function (t) { t.kill(); });
        if (film) {
            Array.prototype.forEach.call(film.querySelectorAll('video'), function (v) {
                v.pause();
                v.removeAttribute('src');
                v.load();
            });
            var stage = film.parentNode;
            stage.parentNode.removeChild(stage);
        }

        if (shadow && shadow.parentNode) shadow.parentNode.removeChild(shadow);
        if (gsap && sheet) gsap.set(sheet, { clearProps: 'transform,borderRadius,boxShadow' });
        window.scrollTo(0, 0);
        if (ST) {
            // re-measure on the flat page; the hero's reveals were shown during the
            // intro, so settle them as played instead of letting them fade in again
            ST.refresh();
            ST.getAll().forEach(function (st) {
                var t = st.trigger;
                if (st.animation && t && t.closest && t.closest('.mil-banner')) st.animation.progress(1);
            });
        }
        root.classList.remove('fx-sheet-intro');
        window.FX_INTRO_DONE = true;
        if (ST) {
            ST.config({ autoRefreshEvents: AUTO_REFRESH });
            ST.refresh();
        }
        emit('fx:intro-reveal');
        emit('fx:intro-done');
    }

    // safety net: never leave the visitor on a white screen
    setTimeout(done, 10000);

    if (!gsap || !sheet || !veil) { done(); return; }

    // the layout viewport, not innerWidth (which can grow if content overflows on phones)
    var w = root.clientWidth || window.innerWidth;
    var H = root.clientHeight || window.innerHeight;
    var mobile = w < 768;

    /* ------------------------------------------------------------------ */
    /* the film — curved strips of edited videos                           */
    /* ------------------------------------------------------------------ */
    var COLS = 3;          // hinged strips per side
    var PER = 6;           // films per strip
    var VIDS = mobile ? 0 : 4;   // live previews per side (inner strip only)
    var saveData = !!(navigator.connection && navigator.connection.saveData);
    if (saveData) VIDS = 0;

    var WORK = (window.FX_WORK || []).filter(function (o) { return o && o.poster; });
    var walls = [];
    var cols = [];
    var decodes = [];
    var decoded = {};

    // Tiles are only ~12vw wide, but some posters are 4K: decoding those mid-
    // animation stalled the pull-back. Use the 480px thumbnails made for the
    // intro (assets/images/intro-thumbs/<id>.webp), falling back to the poster.
    var thumbOf = function (o) { return 'assets/images/intro-thumbs/' + o.id + '.webp'; };

    function tile(o, withVideo) {
        var t = document.createElement('div');
        t.className = 'fx-film-tile';
        t.style.aspectRatio = o.orient === 'landscape' ? '16 / 10' : '4 / 5';
        var img = document.createElement('img');
        img.onerror = function () { img.onerror = null; img.src = o.poster; };
        img.src = thumbOf(o);
        img.alt = '';
        img.decoding = 'async';
        // decode each picture once, while the white veil still covers the screen
        if (img.decode && !decoded[o.id]) {
            decoded[o.id] = true;
            decodes.push(img.decode().catch(function () {}));
        }
        t.appendChild(img);
        if (withVideo && o.preview) {
            var v = document.createElement('video');
            v.muted = true; v.loop = true; v.playsInline = true; v.autoplay = true;
            v.setAttribute('muted', ''); v.setAttribute('playsinline', '');
            v.preload = 'auto';
            v.poster = thumbOf(o);
            v.src = o.preview;
            t.appendChild(v);
            var p = v.play();
            if (p && p.catch) p.catch(function () {});
        }
        return t;
    }

    function buildWall(side, offset) {
        var wall = document.createElement('div');
        wall.className = 'fx-film-wall fx-film-wall--' + side;
        var parent = wall;
        for (var s = 0; s < COLS; s++) {
            var col = document.createElement('div');
            col.className = 'fx-film-col';
            var track = document.createElement('div');
            track.className = 'fx-film-track';
            track.dataset.dir = side === 'l' ? 'up' : 'down';
            track.dataset.dur = (24 + s * 3 + (side === 'r' ? 2 : 0)).toFixed(1);
            col.appendChild(track);

            var items = [];
            for (var k = 0; k < PER; k++) items.push(WORK[(offset + s * PER + k) % WORK.length]);
            // the set twice, so a -50% loop never shows a seam
            for (var copy = 0; copy < 2; copy++) {
                for (var i = 0; i < items.length; i++) {
                    track.appendChild(tile(items[i], copy === 0 && s === 0 && i < VIDS));
                }
            }
            parent.appendChild(col);
            cols.push(col);
            if (s < COLS - 1) {
                var hinge = document.createElement('div');
                hinge.className = 'fx-film-hinge';
                parent.appendChild(hinge);
                parent = hinge;
            }
        }
        film.appendChild(wall);
        walls.push(wall);
    }

    if (film && WORK.length) {
        film.style.setProperty('--fx-film-col', mobile ? '24vw' :w <= 1200 ? '15vw' : '12vw');
        buildWall('l', 0);
        buildWall('r', Math.floor(WORK.length / 2));
    } else if (film) {
        film.parentNode.style.display = 'none';
        film = null;
    }

    /* ---- per-breakpoint poses (from the cinematic demo's tuning) ---- */
    var I = mobile
        ? { a: { y: 20, scale: 1.8, rx: 16 }, b: { y: 16, scale: 0.62, rx: 50 }, c: { y: 12, rx: 46 } }
        : w <= 1200
            ? { a: { y: 22, scale: 2.0, rx: 18 }, b: { y: 14, scale: 0.64, rx: 54 }, c: { y: 10, rx: 50 } }
            : { a: { y: 22, scale: 2.1, rx: 18 }, b: { y: 14, scale: 0.58, rx: 56 }, c: { y: 10, rx: 52 } };
    var vh = function (n) { return (H * n / 100) + 'px'; };
    // perspective scales with the viewport so the pose reads the same on any screen
    var persp = Math.round(H * 1.55);
    // everything that takes the sheet's pose: the page, the film and the
    // shadow layer under the page
    var planes = [sheet];
    if (film) planes.push(film);
    if (shadow) planes.push(shadow);

    // A — the camera pressed against the page: huge and washed out. Posed now,
    // under the opaque veil, so the big tilted layer is painted before it shows.
    gsap.set(planes, {
        transformOrigin: '50% 0%',
        transformPerspective: persp,
        y: vh(I.a.y), scale: I.a.scale, rotationX: I.a.rx
    });
    // Performance: the page is one huge layer. Animating its box-shadow or
    // border-radius repaints the whole page on every frame, so the shadow lives
    // on its own layer (.fx-intro-shadow, painted once, then only moved and
    // faded) and the corners are rounded once here, under the white veil, where
    // the close-up hides them.
    gsap.set(sheet, { borderRadius: 22 });
    if (shadow) gsap.set(shadow, { opacity: 0 });
    if (film) {
        gsap.set(walls[0], { x: '-34vw' });
        gsap.set(walls[1], { x: '34vw' });
        // nearly transparent rather than hidden: hidden strips are only set up
        // (layers, raster) the moment they appear, which stalled the sweep-in
        gsap.set(cols, { opacity: 0.01 });
    }

    if (bar) gsap.to(bar, { scaleX: 0.9, duration: 2.4, ease: 'power2.out' });

    /* ---- wait for type and the first frame, but never long ---- */
    var wait = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
    var ready = Promise.race([
        Promise.all([document.fonts ? document.fonts.ready : null, wait(700), Promise.all(decodes)]),
        wait(3500)
    ]);

    ready.then(function () {
        if (finished) return;
        window.scrollTo(0, 0);

        var tl = gsap.timeline({ onComplete: done })
            .to(bar, { scaleX: 1, duration: 0.25, ease: 'power2.out' }, 0)
            .add(function () { emit('fx:intro-reveal'); }, 0.5)
            // B — pull back: the page tips away into a sheet lying on the table
            .to(veil, { autoAlpha: 0, duration: 0.5, ease: 'power1.out' }, 0.15)
            .to(lens, { autoAlpha: 0, duration: 0.9, ease: 'power2.out' }, 0.35)
            .to(planes, {
                y: vh(I.b.y), scale: I.b.scale, rotationX: I.b.rx,
                duration: 1.6, ease: 'expo.out'
            }, 0.15)
            .to(shadow, { opacity: 1, duration: 1.6, ease: 'expo.out' }, 0.15)
            // C — a slow drift forward while the film runs
            .to(planes, { y: vh(I.c.y), rotationX: I.c.rx, duration: 1.6, ease: 'sine.inOut' }, 1.35)
            // D — the sheet swings flat and the hero fills the screen
            .to(planes, {
                y: 0, scale: 1, rotationX: 0,
                duration: 1.4, ease: 'power3.inOut'
            }, 2.85)
            .to(shadow, { opacity: 0, duration: 1.4, ease: 'power3.inOut' }, 2.85)
            // square the corners only in the last moment of the landing (each
            // frame of a radius change repaints the page)
            .to(sheet, { borderRadius: 0, duration: 0.3, ease: 'power1.out' }, 3.95);

        if (film) {
            // the reels: left strips rise, right strips fall
            Array.prototype.forEach.call(film.querySelectorAll('.fx-film-track'), function (track) {
                var up = track.dataset.dir === 'up';
                var dur = parseFloat(track.dataset.dur) || 26;
                loops.push(gsap.fromTo(track,
                    { yPercent: up ? 0 : -50 },
                    { yPercent: up ? -50 : 0, duration: dur, ease: 'none', repeat: -1 }));
            });
            // the film comes in fast, like a reel spinning up, and settles
            var speed = { v: 9 };
            var applySpeed = function () { loops.forEach(function (t) { t.timeScale(speed.v); }); };
            applySpeed();

            tl
                // B — the strips sweep in from the sides, inner strip first
                .to(walls, { x: 0, duration: 1.5, ease: 'expo.out' }, 0.25)
                .to(cols, { opacity: 1, duration: 0.7, ease: 'power1.out', stagger: 0.06 }, 0.3)
                .to(speed, { v: 1, duration: 2.2, ease: 'power3.out', onUpdate: applySpeed }, 0.25)
                // D — as the page lands they are carried off and fade
                .to(walls[0], { x: '-24vw', duration: 1.1, ease: 'power2.in' }, 2.95)
                .to(walls[1], { x: '24vw', duration: 1.1, ease: 'power2.in' }, 2.95)
                .to(cols, { opacity: 0, duration: 0.8, ease: 'power1.in' }, 3.2);
        }
    });
})();
