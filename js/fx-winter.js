/* -------------------------------------------
   FrameX — winter theme (seasonal)

   Active 1 Dec – 6 Jan only, so it switches itself off after the holidays.
   Preview any time with ?winter=on (or force off with ?winter=off).

   - light snowfall (canvas, behind menu / header bar / players, never blocks clicks)
   - a snow cap on the FX logo
   - a seasonal line above the footer call to action
   - a ❄ button next to the menu to turn the snow off (remembered per visitor)
   Reduced-motion visitors get the cap and greeting, but no falling snow.
   Loaded globally; survives Swup page swaps.
------------------------------------------- */
(function () {
    'use strict';

    var q = (location.search.match(/[?&]winter=(on|off)/) || [])[1];
    var now = new Date(), m = now.getMonth(), d = now.getDate();
    var inSeason = (m === 11) || (m === 0 && d <= 6);
    if (q === 'off' || (!inSeason && q !== 'on')) return;

    var root = document.documentElement;
    var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var KEY = 'fx-snow';
    var store = {
        get: function () { try { return localStorage.getItem(KEY); } catch (e) { return null; } },
        set: function (v) { try { localStorage.setItem(KEY, v); } catch (e) {} }
    };

    /* ---------- styles ---------- */
    var CAP = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 60 22'%3E%3Cpath d='M3 14C3 6 12 3 20 5c6-4 16-4 22 0 8-2 16 2 15 9 0 3-3 3-5 1-2 4-6 4-7 0-3 2-7 2-8 0-3 5-8 5-9 0-4 2-9 2-11-1-3 4-8 4-9 0-2 3-5 3-5 0z' fill='%23fff' stroke='%239fb8d1' stroke-width='1.3' stroke-linejoin='round'/%3E%3C/svg%3E";
    var FLAKE = "%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='1.8' stroke-linecap='round'%3E%3Cpath d='M12 2v20M3.3 7l17.4 10M3.3 17L20.7 7M9 4l3 2 3-2M9 20l3-2 3 2M4 10.5l3.4-.4-1.2-3.2M20 13.5l-3.4.4 1.2 3.2M4 13.5l3.4.4-1.2 3.2M20 10.5l-3.4-.4 1.2-3.2'/%3E%3C/svg%3E";
    var css = document.createElement('style');
    css.id = 'fx-winter-css';
    css.textContent =
        /* snow cap on the logo: its own fixed layer above the theme's invert() dark sections,
           so it stays white whether the logo is over a light or a dark section */
        '.fx-snowcap{position:fixed;z-index:3;pointer-events:none;background:url("' + CAP + '") no-repeat center/100% 100%;' +
            'filter:drop-shadow(0 1px 1px rgba(60,90,120,.25));transition:opacity .3s}' +
        'html.is-animating .fx-snowcap{opacity:0}' +
        '@media (max-width:1200px){.fx-snowcap{z-index:1000}}' +
        /* snow layer */
        '.fx-snow{position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:3;transition:opacity .6s}' +
        '.fx-snow.is-off{opacity:0}' +
        /* toggle beside the menu button */
        '.fx-snow-btn{position:fixed;z-index:1000;top:52px;right:112px;width:36px;height:36px;border-radius:50%;display:grid;place-items:center;cursor:pointer;' +
            'border:1px solid rgba(0,0,0,.12);background:rgba(255,255,255,.88);color:#0e0e0f;-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px);' +
            'box-shadow:0 4px 14px rgba(0,0,0,.12);transition:transform .25s,opacity .25s;opacity:.85;padding:0}' +
        '.fx-snow-btn:hover{opacity:1;transform:rotate(30deg)}' +
        'html.fx-intro .fx-snow-btn,html.fx-intro .fx-snowcap{opacity:0 !important;pointer-events:none}' +
        '.fx-snow-btn:focus-visible{outline:2px solid #ff9800;outline-offset:3px}' +
        '.fx-snow-btn svg{width:18px;height:18px}' +
        '.fx-snow-btn[aria-pressed="false"]{opacity:.55}' +
        '.fx-snow-btn[aria-pressed="false"]::after{content:"";position:absolute;width:22px;height:2px;background:currentColor;transform:rotate(-45deg);border-radius:2px}' +
        '@media (max-width:1200px){.fx-snow-btn{top:27px;right:84px;border-color:rgba(255,255,255,.2);background:rgba(255,255,255,.12);color:#fff}}' +
        /* footer greeting */
        '.fx-winter-greet{display:flex;align-items:center;gap:10px;margin:0 0 22px;font-size:13px;font-weight:500;letter-spacing:.14em;text-transform:uppercase;color:#ff9800}' +
        '.fx-winter-greet svg{width:16px;height:16px;flex:none}';
    document.head.appendChild(css);
    root.classList.add('fx-winter');

    /* the homepage intro (preloader) covers the screen: hold the cap and ❄ button until it's done */
    function watchIntro() {
        if (root.classList.contains('fx-sheet-intro') && !window.FX_INTRO_DONE) {
            root.classList.add('fx-intro');
            var off = function () { root.classList.remove('fx-intro'); };
            document.addEventListener('fx:intro-done', off);
            setTimeout(off, 12000);
            return;
        }
        var pre = document.querySelector('.mil-preloader');
        if (!pre || pre.classList.contains('mil-hidden')) return;
        root.classList.add('fx-intro');
        var done = function () { root.classList.remove('fx-intro'); };
        new MutationObserver(function (_, obs) {
            if (pre.classList.contains('mil-hidden')) { done(); obs.disconnect(); }
        }).observe(pre, { attributes: true, attributeFilter: ['class'] });
        setTimeout(done, 12000); // safety net if the intro never reports back
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', watchIntro); else watchIntro();

    /* ---------- footer greeting (re-added after each Swup swap) ---------- */
    var FLAKE_SVG = decodeURIComponent(FLAKE);
    function greet() {
        document.querySelectorAll('.fx-footer-cta-title').forEach(function (t) {
            if (t.previousElementSibling && t.previousElementSibling.classList.contains('fx-winter-greet')) return;
            var p = document.createElement('p');
            p.className = 'fx-winter-greet';
            p.innerHTML = FLAKE_SVG + '<span>Season’s greetings — now booking shoots for 2027</span>';
            p.querySelector('svg').setAttribute('aria-hidden', 'true');
            t.parentNode.insertBefore(p, t);
        });
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', greet); else greet();
    document.addEventListener('swup:contentReplaced', greet);

    /* ---------- snow cap, aligned to the fixed FX logo ---------- */
    var cap = null;
    function placeCap() {
        var logo = document.querySelector('.mil-frame .mil-frame-top .mil-logo');
        if (!logo) return;
        if (!cap) {
            cap = document.createElement('div');
            cap.className = 'fx-snowcap';
            cap.setAttribute('aria-hidden', 'true');
            document.body.appendChild(cap);
        }
        var r = logo.getBoundingClientRect();
        var em = parseFloat(getComputedStyle(logo).fontSize) || 42;
        cap.style.left = (r.left - 0.1 * em) + 'px';
        cap.style.top = (r.top - 0.12 * em) + 'px';
        cap.style.width = (1.32 * em) + 'px';
        cap.style.height = (0.46 * em) + 'px';
    }
    function capSoon() { requestAnimationFrame(placeCap); }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', capSoon); else capSoon();
    window.addEventListener('load', capSoon);
    window.addEventListener('resize', capSoon);
    document.addEventListener('swup:contentReplaced', function () { setTimeout(placeCap, 50); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(capSoon);

    if (reduced) return;

    /* ---------- snowfall ---------- */
    var canvas, ctx, flakes = [], W = 0, H = 0, dpr = 1, raf = 0, last = 0;
    var on = store.get() !== 'off';

    function sprite(size, draw) {
        var c = document.createElement('canvas');
        c.width = c.height = size;
        draw(c.getContext('2d'), size);
        return c;
    }
    // soft dot: white core with an icy edge so it reads on white pages too
    var DOT = sprite(32, function (g, s) {
        var r = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
        // icy-tinted core so the flake reads as a filled dot on white, and bright white on dark
        r.addColorStop(0, 'rgba(236,243,250,1)');
        r.addColorStop(0.5, 'rgba(214,228,242,.95)');
        r.addColorStop(0.78, 'rgba(160,188,216,.45)');
        r.addColorStop(1, 'rgba(160,188,216,0)');
        g.fillStyle = r; g.fillRect(0, 0, s, s);
    });
    // six-armed crystal
    var CRYSTAL = sprite(64, function (g, s) {
        g.translate(s / 2, s / 2);
        g.strokeStyle = '#fff'; g.lineWidth = 2.4; g.lineCap = 'round';
        g.shadowColor = 'rgba(110,145,182,.85)'; g.shadowBlur = 3;
        for (var i = 0; i < 6; i++) {
            g.beginPath();
            g.moveTo(0, 0); g.lineTo(0, -24);
            g.moveTo(0, -13); g.lineTo(-6, -19); g.moveTo(0, -13); g.lineTo(6, -19);
            g.stroke();
            g.rotate(Math.PI / 3);
        }
    });

    function makeFlake(randomY) {
        var crystal = Math.random() < 0.09;
        var r = crystal ? 7 + Math.random() * 6 : 1.4 + Math.random() * 2.6;
        return {
            x: Math.random() * W,
            y: randomY ? Math.random() * H : -20,
            r: r,
            vy: (crystal ? 18 : 22) + Math.random() * 28 + r * 3,  // px per second
            sway: 8 + Math.random() * 18,
            freq: 0.4 + Math.random() * 0.8,
            phase: Math.random() * Math.PI * 2,
            rot: Math.random() * Math.PI,
            vr: (Math.random() - 0.5) * 0.6,
            a: crystal ? 0.95 : 0.55 + Math.random() * 0.45,
            crystal: crystal
        };
    }
    function resize() {
        dpr = Math.min(window.devicePixelRatio || 1, 1.5);
        W = window.innerWidth; H = window.innerHeight;
        canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        var target = Math.round(Math.max(24, Math.min(80, (W * H) / 22000)));
        while (flakes.length < target) flakes.push(makeFlake(true));
        flakes.length = target;
    }
    function frame(t) {
        raf = requestAnimationFrame(frame);
        var dt = last ? Math.min(0.05, (t - last) / 1000) : 0.016;
        last = t;
        ctx.clearRect(0, 0, W, H);
        var time = t / 1000;
        for (var i = 0; i < flakes.length; i++) {
            var f = flakes[i];
            f.y += f.vy * dt;
            f.x += Math.sin(time * f.freq + f.phase) * f.sway * dt;
            if (f.y - f.r > H) { flakes[i] = makeFlake(false); continue; }
            if (f.x < -20) f.x = W + 20; else if (f.x > W + 20) f.x = -20;
            ctx.globalAlpha = f.a;
            if (f.crystal) {
                f.rot += f.vr * dt;
                ctx.save(); ctx.translate(f.x, f.y); ctx.rotate(f.rot);
                ctx.drawImage(CRYSTAL, -f.r, -f.r, f.r * 2, f.r * 2);
                ctx.restore();
            } else {
                ctx.drawImage(DOT, f.x - f.r * 1.6, f.y - f.r * 1.6, f.r * 3.2, f.r * 3.2);
            }
        }
        ctx.globalAlpha = 1;
    }
    function start() { if (!raf && on && !document.hidden) { last = 0; raf = requestAnimationFrame(frame); } }
    function stop() { if (raf) { cancelAnimationFrame(raf); raf = 0; } }

    function setOn(v) {
        on = v;
        store.set(v ? 'on' : 'off');
        canvas.classList.toggle('is-off', !v);
        btn.setAttribute('aria-pressed', String(v));
        btn.setAttribute('aria-label', v ? 'Turn snow off' : 'Turn snow on');
        btn.title = v ? 'Turn snow off' : 'Turn snow on';
        if (v) start(); else setTimeout(function () { if (!on) { stop(); ctx.clearRect(0, 0, W, H); } }, 650);
    }

    var btn;
    function mount() {
        canvas = document.createElement('canvas');
        canvas.className = 'fx-snow' + (on ? '' : ' is-off');
        canvas.setAttribute('aria-hidden', 'true');
        ctx = canvas.getContext('2d');
        document.body.appendChild(canvas);

        btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'fx-snow-btn';
        btn.innerHTML = FLAKE_SVG;
        btn.querySelector('svg').setAttribute('aria-hidden', 'true');
        btn.addEventListener('click', function () { setOn(!on); });
        document.body.appendChild(btn);
        setOn(on);

        resize();
        window.addEventListener('resize', resize);
        document.addEventListener('visibilitychange', function () { if (document.hidden) stop(); else start(); });
        start();
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount); else mount();
})();
