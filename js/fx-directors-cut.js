/* -------------------------------------------
   FrameX — Director's cut (portfolio-demo.html)
   A · Timeline   B · Contact sheet   C · Reel wall
   Needs window.FX_WORK from js/portfolio-data.js.
------------------------------------------- */
(function () {
  'use strict';
  var W = window.FX_WORK || [];
  if (!W.length || !document.getElementById('cuts')) return;

  /* This page manages its own state, so let every link do a normal page load
     instead of a Swup content swap. Capture phase runs before Swup's handler. */
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href]');
    if (a) a.setAttribute('data-no-swup', '');
  }, true);

  var RM = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var CATS = {
    talking:    { label: 'Talking head',    short: 'Talking',    track: 'V5' },
    event:      { label: 'Event coverage',  short: 'Events',     track: 'V4' },
    motion:     { label: 'Motion graphics', short: 'Motion',     track: 'V3' },
    commercial: { label: 'Commercial',      short: 'Commercial', track: 'V2' },
    cinema:     { label: 'Cinematography',  short: 'Cinema',     track: 'V1' }
  };
  var TRACKS = ['talking', 'event', 'motion', 'commercial', 'cinema'];
  var SERIES = { dholi: 'Dholi Taara 5.0', talkinghead: 'Talking heads', tfx: 'TFX', motionreel: 'Motion reels' };

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var pad = function (n) { return String(n).padStart(2, '0'); };
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var name = function (o) { return o.sub ? o.title + ' — ' + o.sub : o.title; };
  var fx = function (o) { return 'FX-' + String(o.id).padStart(3, '0'); };
  var fmt = function (s) { var t = Math.round(s); return Math.floor(t / 60) + ':' + pad(t % 60); };
  var tc = function (s) { var f = Math.floor(s * 25); return [Math.floor(f / 90000), Math.floor(f / 1500) % 60, Math.floor(f / 25) % 60, f % 25].map(pad).join(':'); };
  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  var docTop = function (el) { return el.getBoundingClientRect().top + window.scrollY; };
  var current = null;

  /* ---------- preview helpers ---------- */
  function previewVideo(o, cls) {
    var v = document.createElement('video');
    v.className = 'pv' + (cls ? ' ' + cls : '');
    v.muted = true; v.loop = true; v.playsInline = true; v.preload = 'none';
    v.setAttribute('muted', ''); v.setAttribute('playsinline', ''); v.setAttribute('aria-hidden', 'true');
    v.poster = o.poster; v.setAttribute('data-preview', o.preview);
    return v;
  }
  function playV(v, userIntent) {
    if (!v || (RM && !userIntent)) return;
    if (!v.getAttribute('src')) v.src = v.getAttribute('data-preview');
    var p = v.play(); if (p && p.catch) p.catch(function () {});
  }
  function pauseV(v) { if (v && !v.paused) v.pause(); }
  var autoIO = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      var v = e.target.querySelector('video.pv');
      if (!v) return;
      if (e.isIntersecting && !e.target.closest('[hidden]')) playV(v); else pauseV(v);
    });
  }, { threshold: 0.6 });

  /* ---------- lightbox ---------- */
  var lb = { el: $('#lb'), v: $('#lbVideo'), list: [], i: 0, back: null };
  function lbRender() {
    var o = lb.list[lb.i];
    lb.v.poster = o.poster; lb.v.src = o.video;
    var p = lb.v.play(); if (p && p.catch) p.catch(function () {});
    $('#lbTitle').textContent = name(o);
    $('#lbMeta').textContent = fx(o) + ' · ' + CATS[o.cat].label + ' · ' + fmt(o.dur);
    $('#lbLink').href = 'project-' + o.id + '.html';
    $('#lbCount').textContent = (lb.i + 1) + ' / ' + lb.list.length;
    $('#lbPrev').hidden = $('#lbNext').hidden = lb.list.length < 2;
  }
  function openLB(list, i) {
    lb.list = list; lb.i = i; lb.back = document.activeElement;
    document.querySelectorAll('video.pv, #tlMonVideo').forEach(pauseV);
    lb.el.hidden = false; document.body.classList.add('dc-no-scroll');
    lbRender(); $('#lbClose').focus();
  }
  function closeLB() {
    lb.v.pause(); lb.v.removeAttribute('src'); lb.v.load();
    lb.el.hidden = true;
    if ($('#dr').hidden) document.body.classList.remove('dc-no-scroll');
    if (lb.back && lb.back.focus) lb.back.focus({ preventScroll: true });
    if (current === 'timeline') tl.resumeMonitor();
  }
  function stepLB(d) { lb.i = (lb.i + d + lb.list.length) % lb.list.length; lbRender(); }
  $('#lbClose').addEventListener('click', closeLB);
  $('#lbPrev').addEventListener('click', function () { stepLB(-1); });
  $('#lbNext').addEventListener('click', function () { stepLB(1); });
  lb.el.addEventListener('click', function (e) { if (e.target === lb.el || e.target.classList.contains('lb-stage')) closeLB(); });

  function trapFocus(container, e) {
    var f = Array.prototype.filter.call(container.querySelectorAll('button, a[href], video[controls]'), function (x) { return !x.hidden && x.offsetParent !== null; });
    if (!f.length) return;
    var first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }

  document.addEventListener('keydown', function (e) {
    if (!lb.el.hidden) {
      if (e.key === 'Escape') closeLB();
      else if (e.key === 'Tab') trapFocus(lb.el, e);
      else if (e.target.tagName !== 'VIDEO' && e.key === 'ArrowRight') stepLB(1);
      else if (e.target.tagName !== 'VIDEO' && e.key === 'ArrowLeft') stepLB(-1);
      return;
    }
    if (!$('#dr').hidden) {
      if (e.key === 'Escape') closeDrawer();
      else if (e.key === 'Tab') trapFocus($('#dr'), e);
      return;
    }
    if (current === 'timeline' && tl.inView() && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) {
      e.preventDefault(); tl.step(e.key === 'ArrowRight' ? 1 : -1);
    }
  });

  /* =========================================================
     A · TIMELINE
     ========================================================= */
  var tl = (function () {
    var sec = $('#tl'), lanes = $('#tlLanes'), content = $('#tlContent'), ruler = $('#tlRuler'), ph = $('#tlPlayhead');
    var mon = $('#tlMonVideo'), monBg = $('#tlMonBg');
    var PPS = 7, SPS = 6, RULER = 26, TH = 40;
    var muted = {}, solo = null, total = 0, phX = 0, vis = [], active = null, monTimer = null, ticking = false;
    var mq = window.matchMedia('(max-width: 900px)');

    function init() {
      TRACKS.forEach(function (c, i) {
        var h = document.createElement('div');
        h.className = 'tl-th'; h.style.setProperty('--c', 'var(--c-' + c + ')'); h.dataset.cat = c;
        h.innerHTML = '<span class="tl-tid">' + CATS[c].track + '</span><span class="tl-tname" title="' + CATS[c].label + '">' + CATS[c].short + '</span>' +
          '<button class="tl-ms tl-m" aria-pressed="false" title="Hide this track" aria-label="Hide ' + CATS[c].label + ' track">M</button>' +
          '<button class="tl-ms tl-s" aria-pressed="false" title="Play only this track" aria-label="Play only ' + CATS[c].label + '">S</button>';
        $('#tlHeads').appendChild(h);
        var line = document.createElement('div');
        line.className = 'tl-trackline'; line.style.top = (RULER + i * TH) + 'px';
        lanes.insertBefore(line, content);
        h.querySelector('.tl-m').addEventListener('click', function () { toggle('mute', c); });
        h.querySelector('.tl-s').addEventListener('click', function () { toggle('solo', c); });
      });
      W.forEach(function (o) {
        var b = document.createElement('button');
        b.className = 'tl-clip';
        b.style.setProperty('--c', 'var(--c-' + o.cat + ')');
        b.style.top = (RULER + TRACKS.indexOf(o.cat) * TH + 4) + 'px';
        b.innerHTML = '<img src="' + esc(o.poster) + '" alt="" loading="lazy" class="' + o.orient + '"><span class="tl-cname">' + esc(name(o)) + '</span>';
        b.setAttribute('aria-label', name(o) + ', ' + CATS[o.cat].label + ', ' + fmt(o.dur) + '. Jump to clip');
        b.addEventListener('click', function () { jumpTo(o); });
        o._clip = b; content.appendChild(b);
      });
      $('#tlMon').addEventListener('click', watch);
      $('#tlWatch').addEventListener('click', watch);
      buildFeed();
      layout(); measure(); update(true);
      window.addEventListener('scroll', onScroll, { passive: true });
      window.addEventListener('resize', function () { if (current === 'timeline') { layout(); measure(); update(true); } });
    }
    function watch() { if (active) openLB(vis, vis.indexOf(active)); }

    function layout() {
      var t = 0;
      vis = W.filter(function (o) { return solo ? o.cat === solo : !muted[o.cat]; });
      W.forEach(function (o) {
        var on = vis.indexOf(o) !== -1;
        o._len = clamp(o.dur, 8, 40);
        o._start = t;
        if (on) t += o._len;
        o._clip.classList.toggle('is-off', !on);
        o._clip.tabIndex = on ? 0 : -1;
        o._clip.style.left = (o._start * PPS) + 'px';
        o._clip.style.width = on ? (o._len * PPS - 3) + 'px' : '0px';
      });
      total = t;
      content.style.width = (total * PPS + 2400) + 'px';
      ruler.innerHTML = '';
      for (var s = 0; s <= total; s += 30) {
        var l = document.createElement('span'); l.style.left = (s * PPS) + 'px'; l.textContent = tc(s).slice(0, 8); ruler.appendChild(l);
      }
      sec.style.height = mq.matches ? '' : (window.innerHeight + total * SPS) + 'px';
    }
    function measure() { phX = Math.round(lanes.clientWidth * 0.28); ph.style.left = phX + 'px'; }
    function range() { return Math.max(1, sec.offsetHeight - window.innerHeight); }
    function progress() { return clamp((window.scrollY - docTop(sec)) / range(), 0, 1); }
    function onScroll() { if (current !== 'timeline' || ticking) return; ticking = true; requestAnimationFrame(function () { ticking = false; update(); }); }
    function update(force) {
      if (mq.matches || !vis.length) return;
      var time = progress() * total * 0.99999;
      content.style.transform = 'translateX(' + (phX - time * PPS) + 'px)';
      $('#tlTc').textContent = tc(time);
      var a = null;
      for (var i = 0; i < vis.length; i++) { if (time >= vis[i]._start && time < vis[i]._start + vis[i]._len) { a = vis[i]; break; } }
      a = a || vis[vis.length - 1];
      if (a && (a !== active || force)) setActive(a);
    }
    function setActive(o) {
      if (active) active._clip.classList.remove('is-active');
      active = o; o._clip.classList.add('is-active');
      var c = CATS[o.cat];
      $('#tlChip').textContent = c.track; $('#tlChip').style.setProperty('--c', 'var(--c-' + o.cat + ')');
      $('#tlTrack').textContent = c.label;
      $('#tlTitle').textContent = name(o);
      $('#tlDur').textContent = fmt(o.dur);
      $('#tlId').textContent = fx(o);
      $('#tlIdx').textContent = (vis.indexOf(o) + 1) + ' / ' + vis.length;
      $('#tlLink').href = 'project-' + o.id + '.html';
      monBg.style.backgroundImage = 'url("' + o.poster + '")';
      mon.poster = o.poster;
      clearTimeout(monTimer);
      monTimer = setTimeout(function () {
        mon.src = o.preview;
        if (!RM && lb.el.hidden && inView()) { var p = mon.play(); if (p && p.catch) p.catch(function () {}); }
      }, 140);
    }
    function inView() { var r = sec.getBoundingClientRect(); return r.top < window.innerHeight * 0.5 && r.bottom > window.innerHeight * 0.5; }
    function scrollToTime(time, smooth) {
      var y = docTop(sec) + (time / total) * range();
      window.scrollTo({ top: y, behavior: smooth && !RM ? 'smooth' : 'auto' });
    }
    function jumpTo(o) { scrollToTime(o._start + Math.min(1, o._len / 2), true); }
    function step(d) { var i = vis.indexOf(active) + d; if (i >= 0 && i < vis.length) jumpTo(vis[i]); }
    function toggle(kind, c) {
      var keep = active;
      if (kind === 'mute') {
        muted[c] = !muted[c];
        if (TRACKS.every(function (t) { return muted[t]; })) { muted[c] = false; return; }
        if (solo === c) solo = null;
      } else {
        solo = solo === c ? null : c;
        if (solo) muted[c] = false;
      }
      document.querySelectorAll('.tl-th').forEach(function (h) {
        var cat = h.dataset.cat, off = solo ? cat !== solo : !!muted[cat];
        h.classList.toggle('is-off', off);
        h.querySelector('.tl-m').setAttribute('aria-pressed', String(!!muted[cat]));
        h.querySelector('.tl-s').setAttribute('aria-pressed', String(solo === cat));
      });
      layout();
      var target = vis.indexOf(keep) !== -1 ? keep : vis[0];
      scrollToTime(target._start + 0.5, false);
      update(true);
    }
    function buildFeed() {
      var feed = $('#tlFeed');
      W.forEach(function (o, i) {
        var b = document.createElement('button');
        b.className = 'tl-fi';
        b.setAttribute('aria-label', name(o) + ', ' + CATS[o.cat].label + '. Watch film');
        b.appendChild(previewVideo(o, o.orient));
        var m = document.createElement('span'); m.className = 'tl-fi-meta';
        m.innerHTML = '<span class="tl-chip" style="--c:var(--c-' + o.cat + ')">' + CATS[o.cat].track + ' · ' + CATS[o.cat].label + '</span>' +
          '<span class="tl-title">' + esc(name(o)) + '</span><p>' + fx(o) + ' · ' + fmt(o.dur) + ' · Tap to watch</p>';
        b.appendChild(m);
        b.addEventListener('click', function () { openLB(W, i); });
        feed.appendChild(b); autoIO.observe(b);
      });
      mq.addEventListener('change', function () { layout(); measure(); update(true); });
    }
    return {
      init: init,
      show: function () { layout(); measure(); update(true); },
      hide: function () { pauseV(mon); },
      step: step,
      inView: inView,
      resumeMonitor: function () { if (!RM && active && !mq.matches && inView()) { var p = mon.play(); if (p && p.catch) p.catch(function () {}); } }
    };
  })();

  /* =========================================================
     B · CONTACT SHEET
     ========================================================= */
  var cs = (function () {
    var sec = $('#cs'), strip = $('#csStrip');
    var ROLLS = [{ key: 'all', label: 'All work' }].concat(['cinema', 'commercial', 'event', 'motion', 'talking'].map(function (k) { return { key: k, label: CATS[k].label }; }));
    var list = [], frames = [], c0 = 0, cN = 0, centerI = -1, ticking = false;

    function init() {
      var hint = $('.cs-hint');
      ROLLS.forEach(function (r, i) {
        var n = r.key === 'all' ? W.length : W.filter(function (o) { return o.cat === r.key; }).length;
        var b = document.createElement('button');
        b.className = 'cs-roll'; b.setAttribute('aria-pressed', String(i === 0));
        b.innerHTML = '<b>' + String.fromCharCode(65 + i) + '</b>' + r.label + ' <small>' + n + '</small>';
        b.addEventListener('click', function () {
          document.querySelectorAll('.cs-roll').forEach(function (x) { x.setAttribute('aria-pressed', 'false'); });
          b.setAttribute('aria-pressed', 'true');
          render(r, i);
          window.scrollTo({ top: docTop(sec), behavior: 'auto' });
        });
        $('#csRolls').insertBefore(b, hint);
      });
      $('#csWatch').addEventListener('click', function () { if (centerI >= 0) openLB(list, centerI); });
      render(ROLLS[0], 0);
      window.addEventListener('scroll', function () {
        if (current !== 'contact' || ticking) return;
        ticking = true; requestAnimationFrame(function () { ticking = false; update(); });
      }, { passive: true });
      window.addEventListener('resize', function () { if (current === 'contact') { measure(); update(); } });
    }
    function render(roll, ri) {
      list = roll.key === 'all' ? W : W.filter(function (o) { return o.cat === roll.key; });
      strip.innerHTML = '<span class="cs-leader start">FrameX Originals ▸ Roll ' + String.fromCharCode(65 + ri) + ' · ' + esc(roll.label) + '</span>' +
                        '<span class="cs-leader end">End of roll ' + String.fromCharCode(65 + ri) + '</span>';
      frames = list.map(function (o, i) {
        var f = document.createElement('button');
        f.className = 'cs-frame ' + o.orient;
        f.setAttribute('aria-label', name(o) + ', ' + CATS[o.cat].label + ', ' + fmt(o.dur) + '. Watch film');
        f.innerHTML = '<span class="cs-edge top">' + fx(o) + ' ▸ ' + (i + 1) + 'A</span>' +
                      '<span class="cs-win"><img src="' + esc(o.poster) + '" alt=""></span>' +
                      '<span class="cs-edge bot">FRAMEX 5219 · ' + esc(CATS[o.cat].label.toUpperCase()) + ' · ' + fmt(o.dur) + '</span>';
        var win = f.querySelector('.cs-win');
        f.addEventListener('mouseenter', function () { ensureVideo(f, o); playV(win.querySelector('video'), true); });
        f.addEventListener('mouseleave', function () { if (frames[centerI] !== f) pauseV(win.querySelector('video')); });
        f.addEventListener('focus', function () { if (current === 'contact') scrollToFrame(i); });
        f.addEventListener('click', function () { openLB(list, i); });
        strip.appendChild(f);
        return f;
      });
      centerI = -1;
      measure(); update();
    }
    function ensureVideo(f, o) {
      var win = f.querySelector('.cs-win');
      if (!win.querySelector('video')) win.appendChild(previewVideo(o));
    }
    function measure() {
      if (!frames.length) return;
      var first = frames[0], last = frames[frames.length - 1];
      c0 = first.offsetLeft + first.offsetWidth / 2;
      cN = last.offsetLeft + last.offsetWidth / 2;
      sec.style.height = (window.innerHeight + (cN - c0)) + 'px';
    }
    function range() { return Math.max(1, sec.offsetHeight - window.innerHeight); }
    function progress() { return clamp((window.scrollY - docTop(sec)) / range(), 0, 1); }
    function scrollToFrame(i) {
      var f = frames[i]; var c = f.offsetLeft + f.offsetWidth / 2;
      var p = (cN - c0) ? (c - c0) / (cN - c0) : 0;
      window.scrollTo({ top: docTop(sec) + p * range(), behavior: 'auto' });
    }
    function update() {
      if (!frames.length) return;
      var x = c0 + progress() * (cN - c0);
      strip.style.transform = 'translateX(' + (window.innerWidth / 2 - x) + 'px)';
      var best = 0, bd = Infinity;
      for (var i = 0; i < frames.length; i++) {
        var d = Math.abs(frames[i].offsetLeft + frames[i].offsetWidth / 2 - x);
        if (d < bd) { bd = d; best = i; }
      }
      if (best !== centerI) {
        if (centerI >= 0 && frames[centerI]) { frames[centerI].classList.remove('is-center'); pauseV(frames[centerI].querySelector('video')); }
        centerI = best;
        var f = frames[best], o = list[best];
        f.classList.add('is-center');
        ensureVideo(f, o); playV(f.querySelector('video'));
        $('#csTitle').textContent = name(o);
        $('#csMeta').textContent = fx(o) + ' · ' + CATS[o.cat].label + ' · ' + fmt(o.dur) + ' · Frame ' + (best + 1) + ' of ' + list.length;
      }
    }
    return {
      init: init,
      show: function () { measure(); update(); if (centerI >= 0) playV(frames[centerI].querySelector('video')); },
      hide: function () { frames.forEach(function (f) { pauseV(f.querySelector('video')); }); }
    };
  })();

  /* =========================================================
     C · REEL WALL
     ========================================================= */
  var rw = (function () {
    var wall = $('#rwWall');
    function card(o, list, i) {
      var b = document.createElement('button');
      b.className = 'rw-card ' + o.orient;
      b.setAttribute('aria-label', name(o) + ', ' + CATS[o.cat].label + ', ' + fmt(o.dur) + '. Watch film');
      var s = document.createElement('span'); s.className = 'rw-screen';
      s.appendChild(previewVideo(o));
      b.appendChild(s);
      b.insertAdjacentHTML('beforeend', '<span class="rw-meta"><span class="rw-title">' + esc(name(o)) + '</span><span class="rw-sub">' + esc(CATS[o.cat].label) + ' · ' + fmt(o.dur) + '</span></span>');
      b.addEventListener('click', function () { openLB(list, i); });
      return b;
    }
    function deck(key, members) {
      var o = members[0];
      var tot = members.reduce(function (a, m) { return a + m.dur; }, 0);
      var b = document.createElement('button');
      b.className = 'rw-card rw-deck ' + o.orient;
      b.setAttribute('aria-label', SERIES[key] + ', series of ' + members.length + ' films. Open series');
      b.innerHTML = '<span class="rw-stack">' +
        '<span class="rw-layer l1" style="background-image:url(&quot;' + esc(members[1].poster) + '&quot;)"></span>' +
        '<span class="rw-layer l2" style="background-image:url(&quot;' + esc(members[2].poster) + '&quot;)"></span>' +
        '</span><span class="rw-meta"><span class="rw-series">' + esc(SERIES[key]) + '</span><span class="rw-sub">Series · ' + members.length + ' films · ' + fmt(tot) + '</span></span>';
      var s = document.createElement('span'); s.className = 'rw-screen';
      s.appendChild(previewVideo(o));
      s.insertAdjacentHTML('beforeend', '<span class="rw-badge">' + members.length + ' films</span>');
      b.querySelector('.rw-stack').appendChild(s);
      b.addEventListener('click', function () { openDrawer(key, members); });
      return b;
    }
    function render(filter) {
      wall.querySelectorAll('.rw-card').forEach(function (c) { autoIO.unobserve(c); });
      wall.innerHTML = '';
      var items = W.filter(function (o) { return filter === 'all' || o.cat === filter; });
      var groups = {};
      items.forEach(function (o) { if (o.series && SERIES[o.series]) (groups[o.series] = groups[o.series] || []).push(o); });
      var done = {};
      var singles = items.filter(function (o) { return !(o.series && groups[o.series] && groups[o.series].length >= 3); });
      items.forEach(function (o) {
        var g = o.series && groups[o.series];
        var el;
        if (g && g.length >= 3) { if (done[o.series]) return; done[o.series] = true; el = deck(o.series, g); }
        else el = card(o, singles, singles.indexOf(o));
        wall.appendChild(el); autoIO.observe(el);
      });
    }
    function init() {
      var chips = [{ key: 'all', label: 'All' }].concat(['cinema', 'commercial', 'event', 'motion', 'talking'].map(function (k) { return { key: k, label: CATS[k].label }; }));
      chips.forEach(function (c, i) {
        var b = document.createElement('button');
        b.className = 'rw-chip'; b.textContent = c.label; b.setAttribute('aria-pressed', String(i === 0));
        b.addEventListener('click', function () {
          document.querySelectorAll('.rw-chip').forEach(function (x) { x.setAttribute('aria-pressed', 'false'); });
          b.setAttribute('aria-pressed', 'true'); render(c.key);
        });
        $('#rwChips').appendChild(b);
      });
      render('all');
    }
    return { init: init, show: function () {}, hide: function () { wall.querySelectorAll('video.pv').forEach(pauseV); } };
  })();

  /* ---------- series drawer ---------- */
  var drBack = null;
  function openDrawer(key, members) {
    drBack = document.activeElement;
    var tot = members.reduce(function (a, m) { return a + m.dur; }, 0);
    $('#drTitle').textContent = SERIES[key];
    $('#drMeta').textContent = members.length + ' films · ' + fmt(tot) + ' total runtime';
    var row = $('#drRow'); row.innerHTML = '';
    members.forEach(function (o, i) {
      var b = document.createElement('button');
      b.className = 'rw-card ' + o.orient;
      b.setAttribute('aria-label', name(o) + '. Watch film');
      var s = document.createElement('span'); s.className = 'rw-screen'; s.appendChild(previewVideo(o)); b.appendChild(s);
      b.insertAdjacentHTML('beforeend', '<span class="rw-meta"><span class="rw-title">' + esc(name(o)) + '</span><span class="rw-sub">' + fmt(o.dur) + '</span></span>');
      b.addEventListener('click', function () { openLB(members, i); });
      row.appendChild(b); autoIO.observe(b);
    });
    $('#dr').hidden = false; document.body.classList.add('dc-no-scroll');
    $('#drClose').focus();
  }
  function closeDrawer() {
    $('#drRow').querySelectorAll('.rw-card').forEach(function (c) { autoIO.unobserve(c); pauseV(c.querySelector('video')); });
    $('#dr').hidden = true; document.body.classList.remove('dc-no-scroll');
    if (drBack && drBack.focus) drBack.focus({ preventScroll: true });
  }
  $('#drClose').addEventListener('click', closeDrawer);

  /* ---------- layout switch ---------- */
  var VIEWS = { timeline: tl, contact: cs, wall: rw };
  var ready = {};
  function show(v, jump) {
    if (!VIEWS[v]) v = 'timeline';
    if (current && current !== v) VIEWS[current].hide();
    document.querySelectorAll('.dc-view').forEach(function (s) { s.hidden = s.dataset.view !== v; });
    document.querySelectorAll('.dc-switch button').forEach(function (b) { b.setAttribute('aria-current', String(b.dataset.view === v)); });
    current = v;
    if (!ready[v]) { VIEWS[v].init(); ready[v] = true; }
    VIEWS[v].show();
    if (jump) window.scrollTo({ top: docTop($('#cuts')), behavior: 'auto' });
    if (window.ScrollTrigger) window.ScrollTrigger.refresh();
    try { history.replaceState(null, '', '#' + v); } catch (e) {}
  }
  document.querySelectorAll('.dc-switch button').forEach(function (b) {
    b.addEventListener('click', function () { show(b.dataset.view, true); });
  });

  /* fade the frame's side labels while a layout fills the screen */
  var cutsEl = $('#cuts'), inCutsTick = false;
  function markInCuts() {
    inCutsTick = false;
    var r = cutsEl.getBoundingClientRect();
    document.body.classList.toggle('dc-in-cuts', r.top <= 1 && r.bottom >= window.innerHeight * 0.6);
  }
  window.addEventListener('scroll', function () { if (!inCutsTick) { inCutsTick = true; requestAnimationFrame(markInCuts); } }, { passive: true });
  window.addEventListener('resize', markInCuts);
  show(location.hash.slice(1), false);

  /* ---------- arrived via the easter egg ---------- */
  var fromEgg = false;
  try { fromEgg = sessionStorage.getItem('fx-egg') === '1'; sessionStorage.removeItem('fx-egg'); } catch (e) {}
  if (fromEgg) {
    var t = document.createElement('div');
    t.className = 'egg-toast'; t.setAttribute('role', 'status');
    t.innerHTML = '<p><strong>You found the director’s cut.</strong><br>Three portfolio layouts we’re trying out. Pick one below.</p><button type="button">Got it</button>';
    document.body.appendChild(t);
    var hideToast = function () { t.classList.remove('is-in'); setTimeout(function () { t.remove(); }, 400); };
    t.querySelector('button').addEventListener('click', hideToast);
    requestAnimationFrame(function () { requestAnimationFrame(function () { t.classList.add('is-in'); }); });
    setTimeout(hideToast, 9000);
  }
})();
