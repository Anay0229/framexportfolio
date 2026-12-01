/* -------------------------------------------
   FrameX — easter egg: the "Director's cut"

   Opens portfolio-demo.html (three experimental portfolio layouts).
   Triggers:
     - type "action" anywhere on the site (keyboard)
     - tap the footer "© FrameX Originals" line 5 times quickly (touch)
   Loaded globally with delegated listeners, so it survives Swup page swaps.
------------------------------------------- */
(function () {
    'use strict';

    var WORD = 'action';
    var TARGET = 'portfolio-demo.html#timeline';
    var TAPS = 5, TAP_WINDOW = 2500;
    var buffer = '', taps = [], fired = false;
    var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    try {
        console.log('%cFX%c  Psst… type “action” anywhere on this site.',
            'background:#ff9800;color:#000;font-weight:700;padding:2px 6px;border-radius:3px',
            'color:#ff9800');
    } catch (e) {}

    function isTyping(el) {
        if (!el) return false;
        var tag = el.tagName;
        return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || el.isContentEditable;
    }

    document.addEventListener('keydown', function (e) {
        if (fired || e.ctrlKey || e.metaKey || e.altKey || isTyping(e.target)) return;
        if (!e.key || e.key.length !== 1) return;
        buffer = (buffer + e.key.toLowerCase()).slice(-WORD.length);
        if (buffer === WORD) roll();
    });

    document.addEventListener('click', function (e) {
        if (fired || !e.target.closest || !e.target.closest('.fx-footer-copy')) return;
        var now = Date.now();
        taps = taps.filter(function (t) { return now - t < TAP_WINDOW; });
        taps.push(now);
        if (taps.length >= TAPS) roll();
    });

    function go() {
        try { sessionStorage.setItem('fx-egg', '1'); } catch (e) {}
        window.location.href = TARGET;
    }

    function roll() {
        fired = true;
        if (reduced) { go(); return; }

        var css = document.createElement('style');
        css.textContent =
            '.fx-egg{position:fixed;inset:0;z-index:99999;background:#0e0e0f;display:grid;place-items:center;animation:fxEggIn .25s ease both}' +
            '.fx-egg-board{width:min(420px,82vw);font-family:"IBM Plex Mono",ui-monospace,monospace;color:#f2f2f2}' +
            '.fx-egg-sticks{height:46px;transform-origin:0 100%;transform:rotate(-24deg);animation:fxEggClap .32s .45s cubic-bezier(.6,0,.9,.4) forwards;' +
                'background:repeating-linear-gradient(115deg,#f2f2f2 0 26px,#0e0e0f 26px 52px);border:3px solid #f2f2f2;border-radius:4px 4px 0 0}' +
            '.fx-egg-slate{border:3px solid #f2f2f2;border-top:0;padding:18px 20px 20px;display:grid;grid-template-columns:1fr 1fr;gap:14px 20px;font-size:12px;letter-spacing:.12em;text-transform:uppercase}' +
            '.fx-egg-slate b{display:block;font-weight:500;color:#ff9800;font-size:11px;margin-bottom:4px}' +
            '.fx-egg-slate .wide{grid-column:1/-1;font-family:Fraunces,Georgia,serif;font-style:italic;text-transform:none;letter-spacing:0;font-size:30px;color:#fff}' +
            '.fx-egg-call{margin-top:22px;text-align:center;font-family:Fraunces,Georgia,serif;font-style:italic;font-size:22px;color:#ff9800;opacity:0;animation:fxEggIn .2s .8s forwards}' +
            '@keyframes fxEggIn{from{opacity:0}to{opacity:1}}' +
            '@keyframes fxEggClap{to{transform:rotate(0)}}';
        document.head.appendChild(css);

        var el = document.createElement('div');
        el.className = 'fx-egg';
        el.setAttribute('role', 'status');
        el.setAttribute('aria-live', 'assertive');
        el.innerHTML =
            '<div class="fx-egg-board">' +
                '<div class="fx-egg-sticks"></div>' +
                '<div class="fx-egg-slate">' +
                    '<div class="wide">Director’s cut</div>' +
                    '<div><b>Production</b>FrameX Originals</div>' +
                    '<div><b>Scene</b>Portfolio</div>' +
                    '<div><b>Take</b>01</div>' +
                    '<div><b>Roll</b>A · B · C</div>' +
                '</div>' +
                '<div class="fx-egg-call">Action.</div>' +
            '</div>';
        document.body.appendChild(el);
        setTimeout(go, 1500);
    }
})();
