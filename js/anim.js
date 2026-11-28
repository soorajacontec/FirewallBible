/* Animated packet diagrams: nodes, edges, captioned steps with travelling packets */
FB.anim = (function () {
  'use strict';
  var esc = FB.esc, icon = FB.icon;
  var W = 360, H = 230;
  var ICON = {
    user: '<circle cx="0" cy="-3" r="3"/><path d="M-5.5 5.5a5.5 5.5 0 0 1 11 0"/>',
    srv: '<rect x="-5" y="-6" width="10" height="5" rx="1"/><rect x="-5" y="1" width="10" height="5" rx="1"/><path d="M-3 -3.5h1M-3 3.5h1"/>',
    fw: '<rect x="-6" y="-6" width="12" height="12" rx="1.5"/><path d="M-6-2h12M-6 2h12M-2-6v4M2-2v4M-2 2v4"/>',
    db: '<ellipse cx="0" cy="-4" rx="5.5" ry="2"/><path d="M-5.5-4v8c0 1.1 2.5 2 5.5 2s5.5-.9 5.5-2v-8M-5.5 0c0 1.1 2.5 2 5.5 2s5.5-.9 5.5-2"/>',
    net: '<circle r="6"/><path d="M-6 0h12M0-6c-3 3.5-3 8.5 0 12M0-6c3 3.5 3 8.5 0 12"/>',
    cloud: '<path d="M-4 4h8.5a3.5 3.5 0 0 0 0-7 5 5 0 0 0-9.5 1.5A2.8 2.8 0 0 0-4 4z"/>',
    eng: '<circle r="2.4"/><path d="M0-6.5v2.5M0 4v2.5M-6.5 0H-4M4 0h2.5M-4.6-4.6l1.8 1.8M2.8 2.8l1.8 1.8M-4.6 4.6l1.8-1.8M2.8-2.8l1.8-1.8"/>',
    rule: '<path d="M-5.5-4h11M-5.5 0h11M-5.5 4h7"/>',
    lock: '<rect x="-5" y="-1" width="10" height="7.5" rx="1.5"/><path d="M-3-1v-2.5a3 3 0 0 1 6 0V-1"/>',
    bad: '<path d="M0-6.5 6.5 5.5h-13z"/><path d="M0-2v3.5M0 3.6v.1"/>'
  };

  function dims(label) {
    var lines = String(label).split('\n'), m = 0;
    lines.forEach(function (l) { m = Math.max(m, l.length); });
    return { lines: lines, w: Math.max(58, Math.round(m * 5.5 + 30)), h: lines.length > 1 ? 36 : 28 };
  }

  function mount(el, a) {
    var nodes = {}, order = [];
    a.nodes.forEach(function (n) {
      var d = dims(n[3]);
      nodes[n[0]] = { id: n[0], x: Math.min(W - d.w / 2 - 3, Math.max(d.w / 2 + 3, n[1])), y: Math.min(H - d.h / 2 - 3, Math.max(d.h / 2 + 3, n[2])), label: n[3], kind: n[4] || 'srv', w: d.w, h: d.h, lines: d.lines };
      order.push(n[0]);
    });
    var svg = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Animated diagram">';
    svg += '<g class="edges">' + (a.edges || []).map(function (e, i) {
      var A = nodes[e[0]], B = nodes[e[1]];
      if (!A || !B) return '';
      var lab = e[2] ? '<text x="' + ((A.x + B.x) / 2) + '" y="' + ((A.y + B.y) / 2 - 5) + '">' + esc(e[2]) + '</text>' : '';
      return '<g class="ed" data-i="' + i + '" data-a="' + e[0] + '" data-b="' + e[1] + '"><line x1="' + A.x + '" y1="' + A.y + '" x2="' + B.x + '" y2="' + B.y + '"/>' + lab + '</g>';
    }).join('') + '</g>';
    svg += '<g class="nodes">' + order.map(function (id) {
      var n = nodes[id], tx = 7, ly = n.lines.length > 1 ? -2.5 : 3.5;
      var txt = n.lines.map(function (l, i) { return '<tspan x="' + tx + '" y="' + (ly + i * 11) + '">' + esc(l) + '</tspan>'; }).join('');
      return '<g class="nd ' + n.kind + '" data-id="' + id + '" transform="translate(' + n.x + ' ' + n.y + ')">' +
        '<rect x="' + (-n.w / 2) + '" y="' + (-n.h / 2) + '" width="' + n.w + '" height="' + n.h + '" rx="9"/>' +
        '<g class="ic" transform="translate(' + (-n.w / 2 + 12) + ' 0) scale(.95)">' + (ICON[n.kind] || ICON.srv) + '</g>' +
        '<text>' + txt + '</text></g>';
    }).join('') + '</g><g class="badges"></g><g class="pkts"></g></svg>';

    var steps = a.steps || [];
    el.innerHTML = '<div class="anim"><div class="stage">' + svg + '</div>' +
      '<div class="cap" aria-live="polite"><b>1</b><span></span></div>' +
      '<div class="ctl"><button type="button" data-a="prev" aria-label="Previous step">' + icon('prev') + '</button>' +
      '<button type="button" data-a="play" aria-label="Play or pause">' + icon('pause') + '</button>' +
      '<button type="button" data-a="next" aria-label="Next step">' + icon('next') + '</button>' +
      '<button type="button" data-a="restart" aria-label="Restart">' + icon('restart') + '</button>' +
      '<div class="dots">' + steps.map(function (s, i) { return '<i data-i="' + i + '" title="Step ' + (i + 1) + '"></i>'; }).join('') + '</div></div></div>';

    var root = el.querySelector('.anim'), sv = root.querySelector('svg'), cap = root.querySelector('.cap');
    var pk = sv.querySelector('.pkts'), bg = sv.querySelector('.badges');
    var cur = -1, playing = !FB.reduced, token = 0, timer = null, dead = false;
    var NS = 'http://www.w3.org/2000/svg';

    function ndEl(id) { return sv.querySelector('.nd[data-id="' + id + '"]'); }

    function render(i) {
      var s = steps[i] || {};
      var shown = {}, badges = {};
      (a.hide || []).forEach(function (id) { shown[id] = false; });
      for (var k = 0; k <= i; k++) {
        var st = steps[k];
        (st.show || []).forEach(function (id) { shown[id] = true; });
        (st.hideNow || []).forEach(function (id) { shown[id] = false; });
        for (var b in (st.badge || {})) badges[b] = st.badge[b];
      }
      var hi = s.hi || [], dim = s.dim || [];
      order.forEach(function (id) {
        var g = ndEl(id);
        g.classList.toggle('hide', shown[id] === false);
        g.classList.toggle('hi', hi.indexOf(id) > -1);
        g.classList.toggle('dim', dim.indexOf(id) > -1);
      });
      Array.prototype.forEach.call(sv.querySelectorAll('.ed'), function (g) {
        var A = g.getAttribute('data-a'), B = g.getAttribute('data-b');
        g.classList.toggle('hide', shown[A] === false || shown[B] === false);
        g.classList.toggle('dim', dim.indexOf(A) > -1 || dim.indexOf(B) > -1);
      });
      bg.innerHTML = Object.keys(badges).map(function (id) {
        var n = nodes[id]; if (!n || shown[id] === false) return '';
        var t = String(badges[id]), w = Math.round(t.length * 5.3 + 12);
        var y = n.y - n.h / 2 - 10; if (y < 9) y = n.y + n.h / 2 + 10;
        var x = Math.min(W - w / 2 - 2, Math.max(w / 2 + 2, n.x));
        return '<g class="badge bfade" transform="translate(' + x + ' ' + y + ')"><rect x="' + (-w / 2) + '" y="-7.5" width="' + w + '" height="15" rx="7.5"/><text y="3">' + esc(t) + '</text></g>';
      }).join('');
      cap.innerHTML = '<b>' + (i + 1) + '</b><span>' + esc(s.t || '') + '</span>';
      Array.prototype.forEach.call(root.querySelectorAll('.dots i'), function (d, j) { d.classList.toggle('on', j === i); });
    }

    function clip(n, dx, dy) {
      var tx = dx ? (n.w / 2 + 2) / Math.abs(dx) : 9, ty = dy ? (n.h / 2 + 2) / Math.abs(dy) : 9;
      return Math.min(tx, ty, 0.45);
    }

    function move(f, my) {
      return new Promise(function (res) {
        var A = nodes[f[0]], B = nodes[f[1]], type = f[2] || 'ok';
        if (!A || !B) return res();
        var dx = B.x - A.x, dy = B.y - A.y, t0 = clip(A, dx, dy), t1 = 1 - clip(B, dx, dy);
        var tEnd = type === 'deny' ? t0 + (t1 - t0) * 0.6 : t1;
        var c = document.createElementNS(NS, 'circle');
        c.setAttribute('r', '5');
        c.setAttribute('class', 'pk');
        var col = { ok: 'var(--ok)', ret: 'var(--ok)', enc: 'var(--enc)', deny: 'var(--bad)' }[type] || 'var(--ok)';
        c.style.fill = type === 'ret' ? 'var(--surface)' : col; c.style.stroke = col; c.style.strokeWidth = '2.5'; c.style.color = col;
        pk.appendChild(c);
        var dur = FB.reduced ? 1 : 780, st = null;
        function frame(ts) {
          if (dead || my !== token) { c.remove(); return res(); }
          if (st === null) st = ts;
          var p = Math.min(1, (ts - st) / dur), e = p < .5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
          var t = t0 + (tEnd - t0) * e;
          c.setAttribute('cx', A.x + dx * t); c.setAttribute('cy', A.y + dy * t);
          if (p < 1) return requestAnimationFrame(frame);
          if (type === 'deny') {
            var x = A.x + dx * tEnd, y = A.y + dy * tEnd, g = document.createElementNS(NS, 'path');
            g.setAttribute('d', 'M' + (x - 7) + ' ' + (y - 7) + 'l14 14M' + (x + 7) + ' ' + (y - 7) + 'l-14 14');
            g.style.stroke = 'var(--bad)'; g.style.strokeWidth = '3.2'; g.style.strokeLinecap = 'round';
            pk.appendChild(g);
            setTimeout(function () { g.remove(); }, 1500);
          }
          setTimeout(function () { c.remove(); res(); }, type === 'deny' ? 250 : 60);
        }
        requestAnimationFrame(frame);
      });
    }

    function go(i, auto) {
      if (!steps.length) return;
      i = Math.max(0, Math.min(steps.length - 1, i));
      cur = i; token++; var my = token;
      clearTimeout(timer); pk.innerHTML = '';
      render(i);
      var flows = steps[i].flow || [];
      var p = Promise.resolve();
      flows.forEach(function (f) { p = p.then(function () { if (my === token) return move(f, my); }); });
      p.then(function () {
        if (my !== token || dead) return;
        if (playing) {
          if (cur < steps.length - 1) timer = setTimeout(function () { go(cur + 1, true); }, 1700);
          else { playing = false; syncBtn(); }
        }
      });
    }
    function syncBtn() { root.querySelector('[data-a=play]').innerHTML = icon(playing ? 'pause' : 'play'); }

    root.querySelector('.ctl').addEventListener('click', function (e) {
      var b = e.target.closest('button'), d = e.target.closest('.dots i');
      if (d) { playing = false; syncBtn(); return go(+d.getAttribute('data-i')); }
      if (!b) return;
      var act = b.getAttribute('data-a');
      if (act === 'prev') { playing = false; go(cur - 1); }
      else if (act === 'next') { playing = false; go(cur + 1); }
      else if (act === 'restart') { playing = true; go(0); }
      else if (act === 'play') {
        playing = !playing;
        if (playing) { if (cur >= steps.length - 1) go(0); else go(cur + 1); } else { clearTimeout(timer); }
      }
      syncBtn();
    });
    syncBtn();
    go(0);
    return { destroy: function () { dead = true; clearTimeout(timer); token++; } };
  }

  return { mount: mount };
})();
