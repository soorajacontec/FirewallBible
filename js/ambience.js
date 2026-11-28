/* Generative ambience: three soundscapes made live with the Web Audio API (no audio files) */
FB.amb = (function () {
  'use strict';
  var esc = FB.esc, icon = FB.icon, $ = FB.$;
  var ctx = null, master = null, analyser = null, noiseBuf = null;
  var cur = FB.store.get('track', 0), playing = false, stopFn = null, vol = FB.store.get('vol', 0.55);

  function noise() {
    if (noiseBuf) return noiseBuf;
    var len = ctx.sampleRate * 2, b = ctx.createBuffer(1, len, ctx.sampleRate), d = b.getChannelData(0), last = 0;
    for (var i = 0; i < len; i++) { var w = Math.random() * 2 - 1; last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5 + w * 0.15; }
    noiseBuf = b; return b;
  }
  function osc(type, f, g, dest, det) {
    var o = ctx.createOscillator(), a = ctx.createGain();
    o.type = type; o.frequency.value = f; if (det) o.detune.value = det; a.gain.value = g;
    o.connect(a); a.connect(dest); o.start();
    return { o: o, g: a };
  }
  function delayFx(dest, time, fb, mix) {
    var inp = ctx.createGain(), d = ctx.createDelay(2), f = ctx.createGain(), w = ctx.createGain(), lp = ctx.createBiquadFilter();
    lp.type = 'lowpass'; lp.frequency.value = 2600;
    d.delayTime.value = time; f.gain.value = fb; w.gain.value = mix;
    inp.connect(dest); inp.connect(d); d.connect(lp); lp.connect(f); f.connect(d); lp.connect(w); w.connect(dest);
    return inp;
  }
  function blip(f, t, dur, g, dest, type) {
    var o = ctx.createOscillator(), a = ctx.createGain();
    o.type = type || 'sine'; o.frequency.value = f;
    a.gain.setValueAtTime(0.0001, t); a.gain.exponentialRampToValueAtTime(g, t + 0.01); a.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(a); a.connect(dest); o.start(t); o.stop(t + dur + 0.05);
  }

  /* 1. SOC Night Shift: server-room drone, minor-seventh pad, soft radar pings */
  function soc(out) {
    var nodes = [], timers = [];
    var lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 190; lp.Q.value = 0.8; lp.connect(out);
    nodes.push(osc('sawtooth', 55, 0.09, lp), osc('sawtooth', 55.35, 0.09, lp), osc('sine', 110, 0.03, out));
    var lfo = osc('sine', 0.05, 70, lp.frequency); nodes.push(lfo);
    [220, 261.63, 329.63, 392].forEach(function (f, i) { var n = osc('sine', f, 0.018, out); var t = osc('sine', 0.07 + i * 0.03, 0.01, n.g.gain); nodes.push(n, t); });
    var src = ctx.createBufferSource(); src.buffer = noise(); src.loop = true;
    var nf = ctx.createBiquadFilter(); nf.type = 'lowpass'; nf.frequency.value = 500; var ng = ctx.createGain(); ng.gain.value = 0.05;
    src.connect(nf); nf.connect(ng); ng.connect(out); src.start();
    var fx = delayFx(out, 0.42, 0.38, 0.5);
    var notes = [1318.5, 1174.7, 1568, 987.8];
    timers.push(setInterval(function () { blip(notes[Math.floor(Math.random() * notes.length)], ctx.currentTime + 0.05, 1.4, 0.035, fx); }, 3600));
    return function () { timers.forEach(clearInterval); nodes.forEach(function (n) { try { n.o.stop(); } catch (e) {} }); try { src.stop(); } catch (e) {} };
  }

  /* 2. Packet Rain: filtered rain, glassy pentatonic plucks with echo */
  function rain(out) {
    var nodes = [], timers = [], alive = true;
    var src = ctx.createBufferSource(); src.buffer = noise(); src.loop = true;
    var bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1400; bp.Q.value = 0.5;
    var hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 3500;
    var g1 = ctx.createGain(); g1.gain.value = 0.11; var g2 = ctx.createGain(); g2.gain.value = 0.035;
    src.connect(bp); bp.connect(g1); g1.connect(out); src.connect(hp); hp.connect(g2); g2.connect(out); src.start();
    nodes.push(osc('sine', 0.08, 0.04, g1.gain), osc('sine', 65.4, 0.035, out));
    var fx = delayFx(out, 0.46, 0.42, 0.55);
    var scale = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66];
    (function next() {
      if (!alive) return;
      blip(scale[Math.floor(Math.random() * scale.length)], ctx.currentTime + 0.03, 1.8, 0.04, fx, 'triangle');
      timers.push(setTimeout(next, 700 + Math.random() * 1500));
    })();
    return function () { alive = false; timers.forEach(clearTimeout); nodes.forEach(function (n) { try { n.o.stop(); } catch (e) {} }); try { src.stop(); } catch (e) {} };
  }

  /* 3. Deep Inspection: slow warm pads Am - G - F - E with a sub bass */
  function pads(out) {
    var alive = true, timers = [], i = 0;
    var chords = [[220, 261.63, 329.63], [196, 246.94, 293.66], [174.61, 220, 261.63], [164.81, 207.65, 246.94]];
    var lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 900; lp.Q.value = 0.6; lp.connect(out);
    function chord(t) {
      var c = chords[i++ % chords.length], len = 8.5;
      c.concat([c[0] / 2]).forEach(function (f, k) {
        [-5, 5].forEach(function (det) {
          var o = ctx.createOscillator(), a = ctx.createGain();
          o.type = k === 3 ? 'sine' : 'triangle'; o.frequency.value = f; o.detune.value = det;
          var peak = k === 3 ? 0.06 : 0.026;
          a.gain.setValueAtTime(0.0001, t); a.gain.linearRampToValueAtTime(peak, t + 2.6); a.gain.setValueAtTime(peak, t + len - 3); a.gain.linearRampToValueAtTime(0.0001, t + len + 1);
          o.connect(a); a.connect(lp); o.start(t); o.stop(t + len + 1.2);
        });
      });
      lp.frequency.setValueAtTime(600, t); lp.frequency.linearRampToValueAtTime(1500, t + 4); lp.frequency.linearRampToValueAtTime(700, t + 8);
    }
    (function loop() { if (!alive) return; chord(ctx.currentTime + 0.05); timers.push(setTimeout(loop, 8000)); })();
    return function () { alive = false; timers.forEach(clearTimeout); };
  }

  var TRACKS = [
    { name: 'SOC Night Shift', sub: 'Server-room hum and soft radar pings', fn: soc },
    { name: 'Packet Rain', sub: 'Filtered rain with glassy echoes', fn: rain },
    { name: 'Deep Inspection', sub: 'Slow warm pads for focus', fn: pads }
  ];

  function ensure() {
    if (!ctx) {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) { FB.toast('Audio is not supported in this browser'); return false; }
      ctx = new AC(); master = ctx.createGain(); master.gain.value = vol * 0.7;
      analyser = ctx.createAnalyser(); analyser.fftSize = 64;
      master.connect(analyser); analyser.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') ctx.resume();
    return true;
  }
  function start(i) {
    if (!ensure()) return;
    if (stopFn) stopFn();
    cur = (i + TRACKS.length) % TRACKS.length; FB.store.set('track', cur);
    var bus = ctx.createGain(); bus.gain.value = 0.0001; bus.connect(master);
    bus.gain.linearRampToValueAtTime(1, ctx.currentTime + 2.2);
    var stop = TRACKS[cur].fn(bus);
    stopFn = function () {
      var t = ctx.currentTime; bus.gain.cancelScheduledValues(t); bus.gain.setValueAtTime(bus.gain.value, t); bus.gain.linearRampToValueAtTime(0.0001, t + 1.2);
      setTimeout(function () { stop(); try { bus.disconnect(); } catch (e) {} }, 1400);
    };
    playing = true; sync(); media();
  }
  function pause() { if (stopFn) stopFn(); stopFn = null; playing = false; sync(); }
  function toggle() { if (playing) pause(); else start(cur); }
  function media() {
    try {
      if (!('mediaSession' in navigator)) return;
      navigator.mediaSession.metadata = new MediaMetadata({ title: TRACKS[cur].name, artist: 'Firewall Bible ambience', album: 'Generated live' });
      navigator.mediaSession.setActionHandler('play', function () { start(cur); });
      navigator.mediaSession.setActionHandler('pause', pause);
      navigator.mediaSession.setActionHandler('nexttrack', function () { start(cur + 1); });
      navigator.mediaSession.setActionHandler('previoustrack', function () { start(cur - 1); });
    } catch (e) {}
  }

  var P, B, cv, raf;
  function ui() {
    P = FB.h('<section id="player" aria-label="Ambience player"><div class="top"><canvas width="92" height="92" aria-hidden="true"></canvas><div class="ti"><b id="aT"></b><span id="aS"></span></div>' +
      '<button class="iconbtn" type="button" id="aMin" aria-label="Minimise player">' + icon('min') + '</button></div>' +
      '<div class="ctr"><button type="button" id="aPrev" aria-label="Previous track">' + icon('prev') + '</button><button type="button" class="pp" id="aPP" aria-label="Play or pause"></button><button type="button" id="aNext" aria-label="Next track">' + icon('next') + '</button>' +
      '<span style="color:var(--muted)">' + icon('vol') + '</span><input type="range" min="0" max="1" step="0.01" id="aVol" aria-label="Volume"></div>' +
      '<div class="tracks" role="group" aria-label="Tracks">' + TRACKS.map(function (t, i) { return '<button type="button" data-t="' + i + '">' + esc(t.name) + '</button>'; }).join('') + '</div></section>');
    B = FB.h('<button id="pbub" type="button" aria-label="Open ambience player">' + icon('music') + '</button>');
    document.body.appendChild(P); document.body.appendChild(B);
    cv = P.querySelector('canvas');
    $('#aVol').value = vol;
    $('#aPP').addEventListener('click', toggle);
    $('#aPrev').addEventListener('click', function () { start(cur - 1); });
    $('#aNext').addEventListener('click', function () { start(cur + 1); });
    $('#aMin').addEventListener('click', function () { P.classList.remove('open'); B.classList.add('show'); });
    B.addEventListener('click', function () { B.classList.remove('show'); P.classList.add('open'); });
    $('#aVol').addEventListener('input', function (e) { vol = +e.target.value; FB.store.set('vol', vol); if (master) master.gain.setTargetAtTime(vol * 0.7, ctx.currentTime, 0.05); });
    P.querySelector('.tracks').addEventListener('click', function (e) { var b = e.target.closest('[data-t]'); if (b) start(+b.getAttribute('data-t')); });
    sync(); draw();
  }
  function sync() {
    if (!P) return;
    $('#aT').textContent = TRACKS[cur].name; $('#aS').textContent = (playing ? 'Playing · ' : 'Paused · ') + TRACKS[cur].sub;
    $('#aPP').innerHTML = icon(playing ? 'pause' : 'play');
    FB.$$('[data-t]', P).forEach(function (b, i) { b.setAttribute('aria-pressed', i === cur && playing); });
    B.classList.toggle('playing', playing);
    var hb = $('#bMusic'); if (hb) hb.setAttribute('aria-pressed', playing);
  }
  function draw() {
    var c = cv.getContext('2d'), w = cv.width, h = cv.height, data = new Uint8Array(32);
    (function fr() {
      c.clearRect(0, 0, w, h);
      if (analyser && playing) analyser.getByteFrequencyData(data);
      for (var i = 0; i < 8; i++) {
        var v = playing && analyser ? data[i * 2 + 1] / 255 : 0.08 + 0.04 * Math.sin(Date.now() / 600 + i);
        var bh = Math.max(4, v * (h - 20));
        c.fillStyle = i % 3 === 0 ? '#c9f07a' : '#9fe06a';
        c.globalAlpha = 0.55 + v * 0.45;
        c.fillRect(10 + i * 9.5, h - 10 - bh, 6, bh);
      }
      c.globalAlpha = 1;
      raf = requestAnimationFrame(fr);
    })();
  }
  function open() {
    if (!P) ui();
    B.classList.remove('show'); P.classList.add('open');
    if (!playing) start(cur);
  }
  function headerToggle() {
    if (!P) ui();
    if (playing) { pause(); P.classList.remove('open'); B.classList.remove('show'); }
    else open();
  }

  function show() { if (!P) ui(); B.classList.remove('show'); P.classList.add('open'); }

  return { ui: ui, open: open, show: show, toggle: toggle, headerToggle: headerToggle, tracks: TRACKS, isPlaying: function () { return playing; } };
})();
