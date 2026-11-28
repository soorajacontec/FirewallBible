/* Firewall Bible app: router, views, search, command pop-up, help tour, about, theme, install */
(function () {
  'use strict';
  var esc = FB.esc, icon = FB.icon, $ = FB.$, $$ = FB.$$, V = FB.vendors;
  var view, results, route = 'home', cleanup = [], sheet = null, deferredInstall = null;
  var VCH = ['all', 'gen', 'fgt', 'pan', 'sfos', 'snw'];
  var TABS = [['explain', 'Explain'], ['anim', 'Animate'], ['cli', 'CLI & GUI'], ['how', 'How to'], ['live', 'Lab']];

  /* ---------- helpers ---------- */
  function allCards() { var l = []; FB.sections.forEach(function (s) { s.cards.forEach(function (c) { l.push(c); }); }); return l; }
  function secOf(id) { return FB.sections.filter(function (s) { return s.id === id; })[0]; }
  function vm(v) { return '<span class="vmark" style="--c:' + V[v].color + '">' + V[v].short + '</span>'; }
  function tag(v) { return '<span class="tag" style="--c:' + V[v].color + '"><i></i>' + esc(V[v].name) + '</span>'; }
  function countCmds() { var n = 0; allCards().forEach(function (c) { n += (c.cmds || []).length; }); return n; }
  function stats() { var c = allCards(); return { sections: FB.sections.length, cards: c.length, cmds: countCmds(), anims: c.filter(function (x) { return x.anim; }).length, labs: FB.labOrder.length, gui: c.reduce(function (a, x) { return a + (x.gui || []).length; }, 0) }; }
  function cleanupAll() { cleanup.forEach(function (f) { try { f(); } catch (e) {} }); cleanup = []; }

  /* ---------- router ---------- */
  function go(r, opt) {
    opt = opt || {};
    route = r || 'home';
    try { if (location.hash.slice(1) !== route) history.pushState(null, '', '#' + route); } catch (e) {}
    clearSearch();
    render(opt);
  }
  function fromHash() { var h = ''; try { h = decodeURIComponent(location.hash.slice(1)); } catch (e) {} return h || 'home'; }
  function render(opt) {
    opt = opt || {};
    cleanupAll();
    var r = route, html;
    if (r === 'home') html = vHome();
    else if (r === 'learn') html = vLearn();
    else if (r === 'labs') html = vLabs();
    else if (r === 'cli') html = '<div class="crumb"><a href="#home">Home</a>' + icon('right') + '<span>Terminal</span></div><h2 style="margin-bottom:10px">Multi-vendor CLI playground</h2><div id="termHost"></div>';
    else if (r === 'compare') html = vCompare();
    else if (r.indexOf('lab-') === 0 && FB.live[r.slice(4)]) html = vLab(r.slice(4));
    else if (secOf(r)) html = vSection(secOf(r));
    else if (FB.cards[r]) html = vCard(FB.cards[r]);
    else { route = 'home'; html = vHome(); }
    view.innerHTML = '<div class="fade-in">' + html + foot() + '</div>';
    $$('#nav a').forEach(function (a) {
      var h = a.getAttribute('href').slice(1), on = h === route || (h === 'learn' && (secOf(route) || FB.cards[route])) || (h === 'labs' && route.indexOf('lab-') === 0);
      if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    if (!opt.keep) window.scrollTo(0, 0);
    after(opt);
  }
  function after(opt) {
    if (route === 'home') heroGate();
    if (route === 'cli') { FB.termApi = FB.term.mount($('#termHost')); if (opt.run) setTimeout(function () { FB.termApi.run(opt.run); }, 120); }
    if (route.indexOf('lab-') === 0) FB.live[route.slice(4)].run($('#labHost'), FB.state.vendor);
    if (FB.cards[route]) { var c = FB.cards[route]; FB.store.set('last', c.id); openTab(c, opt.tab || 'explain'); FB.emit('visit', { type: 'card', id: c.id }); }
    var cnt = $('.stats'); if (cnt) countUp(cnt);
  }
  function foot() {
    return '<footer class="foot"><div><b>Created By SSK-BLUM</b> · Firewall Bible v' + FB.VERSION + '</div><div>Simulated output: nothing runs on a real firewall or on your device. Sample values use documentation IP ranges.</div>' +
      '<div>Fortinet, FortiGate and FortiOS are trademarks of Fortinet, Inc. Palo Alto Networks, PAN-OS, GlobalProtect and WildFire are trademarks of Palo Alto Networks, Inc. Sophos is a trademark of Sophos Ltd. SonicWall and SonicOS are trademarks of SonicWall Inc. This is an unofficial study reference, not affiliated with or endorsed by any vendor. Check vendor documentation for your exact version.</div></footer>';
  }

  /* ---------- views ---------- */
  function vHome() {
    var s = stats(), last = FB.cards[FB.store.get('last', '')];
    return '<section class="hero"><h1>Firewall Bible</h1><p>A visual field guide to FortiGate, Palo Alto, Sophos and SonicWall: animated packet flows, live labs that really compute, and a simulated CLI for every platform.</p>' +
      '<div class="row"><a class="btn p" href="#gen">' + icon('book') + 'Start with concepts</a><a class="btn" href="#labs">' + icon('flask') + 'Open the labs</a></div>' +
      '<div class="gate" id="gate" aria-label="Animated firewall checkpoint: allowed packets pass, blocked packets bounce"></div>' +
      '<div class="stats"><div><b data-n="4">0</b><span>vendors</span></div><div><b data-n="' + s.cards + '">0</b><span>topics</span></div><div><b data-n="' + s.cmds + '">0</b><span>commands</span></div><div><b data-n="' + s.labs + '">0</b><span>live labs</span></div></div></section>' +
      (last ? '<a class="card titem" id="cont" href="#' + last.id + '" style="margin-top:12px;--c:' + V[last.vendor].color + '"><span class="n">' + icon('right') + '</span><span><b>Continue: ' + esc(last.title) + '</b><span>' + esc(V[last.vendor].name) + ' · ' + esc(last.sum) + '</span></span></a>' : '') +
      '<div class="sec-head"><h2>Choose a platform</h2><a class="small" href="#compare">Compare all four</a></div>' +
      '<div class="grid" id="vgrid">' + FB.vendorOrder.map(function (v) {
        var sc = secOf(v), n = sc ? sc.cards.length : 0;
        return '<a class="card vcard" href="#' + v + '" style="--c:' + V[v].color + '"><div class="top">' + vm(v) + '<div><h3>' + esc(V[v].name) + '</h3><span class="small muted">' + esc(V[v].os) + '</span></div></div><p>' + esc(V[v].desc) + '</p><div class="meta"><span class="tag">' + n + ' topics</span><span class="tag">' + (sc ? sc.cards.filter(function (c) { return c.anim; }).length : 0) + ' animations</span></div></a>';
      }).join('') + '</div>' +
      '<div class="sec-head"><h2>Try a live lab</h2><a class="small" href="#labs">All labs</a></div>' +
      '<div class="grid">' + ['policy', 'nat', 'vpn', 'ha'].map(labCard).join('') + '</div>';
  }
  function labCard(id) {
    var L = FB.live[id];
    return '<a class="card titem" href="#lab-' + id + '"><span class="n" style="--c:var(--ok)">' + icon('flask') + '</span><span><b>' + esc(L.title) + '</b><span>' + esc(L.desc) + '</span></span></a>';
  }
  function topicList(sc) {
    return '<div class="tlist">' + sc.cards.map(function (c, i) {
      return '<a class="card titem" href="#' + c.id + '" style="--c:' + V[c.vendor].color + '"><span class="n">' + (i + 1) + '</span><span><b>' + esc(c.title) + '</b><span>' + esc(c.sum) + '</span><span class="meta">' +
        (c.anim ? '<span class="tag">Animation</span>' : '') + (c.cmds ? '<span class="tag">' + c.cmds.length + ' commands</span>' : '') + (c.live ? '<span class="tag">Live lab</span>' : '') + '</span></span></a>';
    }).join('') + '</div>';
  }
  function vLearn() {
    var f = FB.state.vendor;
    return '<div class="crumb"><a href="#home">Home</a>' + icon('right') + '<span>Learn</span></div><h2>All topics</h2><p class="muted" style="margin:6px 0 0">Every topic has an explanation, an animation, commands and GUI paths, steps, and usually a live lab.</p>' +
      FB.sections.filter(function (s) { return f === 'all' || s.vendor === f; }).map(function (s) {
        return '<div class="sec-head"><div class="row">' + vm(s.vendor) + '<h2>' + esc(s.title) + '</h2></div><a class="small" href="#' + s.id + '">Open</a></div>' + topicList(s);
      }).join('');
  }
  function vSection(sc) {
    var n = sc.cards.reduce(function (a, c) { return a + (c.cmds || []).length; }, 0);
    return '<div class="crumb"><a href="#home">Home</a>' + icon('right') + '<a href="#learn">Learn</a>' + icon('right') + '<span>' + esc(V[sc.vendor].name) + '</span></div>' +
      '<div class="vhead">' + vm(sc.vendor) + '<div><h1 style="font-size:clamp(28px,6vw,42px)">' + esc(sc.title) + '</h1><span class="muted small">' + esc(V[sc.vendor].os) + '</span></div></div>' +
      '<p class="muted" style="max-width:70ch">' + esc(sc.desc) + '</p>' +
      (sc.vendor !== 'gen' ? '<div class="row" style="margin:4px 0 14px"><button class="btn sm" type="button" data-term="' + sc.vendor + '">' + icon('term') + 'Open ' + esc(V[sc.vendor].name) + ' terminal (' + n + ' commands)</button></div>' : '<div style="height:10px"></div>') +
      topicList(sc);
  }
  function vCard(c) {
    var sc = secOf(c.sec), i = sc.cards.indexOf(c), prev = sc.cards[i - 1], next = sc.cards[i + 1];
    var tabs = TABS.filter(function (t) { return t[0] !== 'live' || c.live; }).filter(function (t) { return t[0] !== 'anim' || c.anim; }).filter(function (t) { return t[0] !== 'cli' || c.cmds || c.gui; });
    return '<div class="crumb"><a href="#learn">Learn</a>' + icon('right') + '<a href="#' + sc.id + '">' + esc(V[c.vendor].name) + '</a>' + icon('right') + '<span>' + (i + 1) + ' of ' + sc.cards.length + '</span></div>' +
      '<div class="vhead">' + vm(c.vendor) + '<div><h2>' + esc(c.title) + '</h2><span class="muted small">' + esc(c.sum) + '</span></div></div>' +
      '<div class="tabs" role="tablist">' + tabs.map(function (t) { return '<button type="button" role="tab" data-tab="' + t[0] + '" aria-selected="false">' + t[1] + '</button>'; }).join('') + '</div>' +
      '<div id="pane" class="pane"></div>' +
      '<div class="row pn" style="justify-content:space-between;margin-top:18px">' + (prev ? '<a class="btn sm" href="#' + prev.id + '">' + icon('prev') + esc(prev.title) + '</a>' : '<span></span>') + (next ? '<a class="btn sm" href="#' + next.id + '">' + esc(next.title) + icon('next') + '</a>' : '') + '</div>';
  }
  var curAnim = null;
  function openTab(c, t) {
    var pane = $('#pane'); if (!pane) return;
    if (!$('[data-tab="' + t + '"]')) t = 'explain';
    $$('[data-tab]').forEach(function (b) { b.setAttribute('aria-selected', b.getAttribute('data-tab') === t); });
    if (curAnim) { curAnim.destroy(); curAnim = null; }
    var h = '';
    if (t === 'explain') {
      h = '<div class="card prose">' + (c.explain || []).map(function (p) { return '<p>' + p + '</p>'; }).join('') + '</div>';
      if (c.terms) h += '<div class="terms">' + c.terms.map(function (x) { return '<div class="term"><b>' + esc(x[0]) + '</b><span>' + esc(x[1]) + '</span></div>'; }).join('') + '</div>';
      if (c.table) h += '<div class="card"><table class="stack"><thead><tr>' + c.table.head.map(function (x) { return '<th>' + esc(x) + '</th>'; }).join('') + '</tr></thead><tbody>' + c.table.rows.map(function (r) { return '<tr>' + r.map(function (x, k) { return '<td data-l="' + esc(c.table.head[k]) + '">' + esc(x) + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div>';
      if (c.code) h += '<div><div class="codehead"><b class="small">' + esc(c.code.label) + '</b><button class="btn sm" type="button" data-copy="code">' + icon('copy') + 'Copy</button></div><pre><code>' + esc(c.code.text) + '</code></pre></div>';
      h += callouts(c);
    } else if (t === 'anim') {
      h = '<div id="animHost"></div><p class="small muted" style="margin:0">Green dots are allowed packets, hollow dots are replies, blue is encrypted, coral is dropped. Use the controls to step through.</p>';
    } else if (t === 'cli') {
      if (c.cmds) h += '<div class="row" style="justify-content:space-between"><b>Commands</b><span class="small muted">Tap a command for parts, output and Try</span></div><div class="cmds">' + c.cmds.map(function (r) {
        return '<button class="cmd" type="button" data-cmd="' + esc(r[0]) + '" data-v="' + c.vendor + '" style="--v:' + V[c.vendor].color + '">' + (r[3] && r[3] !== 'menu' ? '<span class="mode">' + modeName(r[3]) + '</span>' : '') + '<code>' + esc(r[0]) + '</code><span>' + esc(r[1]) + '</span></button>';
      }).join('') + '</div>';
      if (c.gui) h += '<b style="margin-top:6px">Where in the GUI</b><div class="gui">' + c.gui.map(function (g) { return '<div><code>' + esc(g[0]) + '</code><span class="muted">' + esc(g[1]) + '</span></div>'; }).join('') + '</div>';
      if (c.note) h += '<div class="callout note">' + icon('note') + '<span>' + esc(c.note) + '</span></div>';
    } else if (t === 'how') {
      h = c.how ? '<ol class="how">' + c.how.map(function (x) { return '<li><span>' + esc(x) + '</span></li>'; }).join('') + '</ol>' : '<p class="muted">See the Explain tab.</p>';
      h += callouts(c, true);
    } else if (t === 'live') {
      h = '<div class="small muted">' + esc(FB.live[c.live].desc) + '</div><div id="liveHost"></div>';
    }
    pane.innerHTML = '<div class="pane fade-in">' + h + '</div>';
    if (t === 'anim') curAnim = FB.anim.mount($('#animHost'), c.anim);
    if (t === 'live') FB.live[c.live].run($('#liveHost'), c.vendor === 'gen' ? FB.state.vendor : c.vendor);
  }
  function modeName(m) { return { shell: 'Advanced Shell', console: 'Device Console', config: 'Config mode', cli: 'CLI' }[m] || m; }
  function callouts(c, tipsOnly) {
    var h = '';
    (c.tips || []).forEach(function (x) { h += '<div class="callout tip">' + icon('bulb') + '<span>' + esc(x) + '</span></div>'; });
    if (!tipsOnly) (c.warn || []).forEach(function (x) { h += '<div class="callout warn">' + icon('alert') + '<span>' + esc(x) + '</span></div>'; });
    if (tipsOnly) (c.warn || []).forEach(function (x) { h += '<div class="callout warn">' + icon('alert') + '<span>' + esc(x) + '</span></div>'; });
    return h;
  }
  function vLabs() {
    return '<div class="crumb"><a href="#home">Home</a>' + icon('right') + '<span>Labs</span></div><h2>Live labs</h2><p class="muted" style="margin:6px 0 12px">Each lab computes a real result and animates it. Vendor chips inside a lab switch the log and terminology style.</p>' +
      '<div class="grid" id="labgrid">' + FB.labOrder.map(labCard).join('') + '</div>';
  }
  function vLab(id) {
    var L = FB.live[id];
    return '<div class="crumb"><a href="#labs">Labs</a>' + icon('right') + '<span>' + esc(L.title) + '</span></div><h2>' + esc(L.title) + '</h2><p class="muted" style="margin:6px 0 12px">' + esc(L.desc) + '</p><div id="labHost"></div>';
  }
  function vCompare() {
    var C = FB.compare, vs = ['fgt', 'pan', 'sfos', 'snw'];
    return '<div class="crumb"><a href="#home">Home</a>' + icon('right') + '<span>Compare</span></div><h2>Side by side</h2><p class="muted" style="margin:6px 0 12px">The same ideas in four dialects. Tap a command to open it.</p>' +
      '<div class="card" id="cmpTable" style="padding:6px 10px"><table class="stack"><thead><tr><th>Topic</th>' + vs.map(function (v) { return '<th>' + esc(V[v].name) + '</th>'; }).join('') + '</tr></thead><tbody>' +
      C.rows.map(function (r) { return '<tr>' + r.map(function (x, k) { return '<td data-l="' + (k ? esc(V[vs[k - 1]].name) : '') + '">' + (k ? esc(x) : '<b>' + esc(x) + '</b>') + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div>' +
      '<div class="sec-head"><h2>Same task, four CLIs</h2></div><div class="grid" id="taskGrid">' + C.tasks.map(function (t) {
        return '<div class="card"><h3 style="margin-bottom:8px">' + esc(t.t) + '</h3><div class="cmds">' + vs.map(function (v) {
          var x = t[v], known = FB.term.find(v, x);
          return known ? '<button class="cmd" type="button" data-cmd="' + esc(x) + '" data-v="' + v + '" style="--v:' + V[v].color + '"><span class="mode">' + esc(V[v].name) + '</span><code>' + esc(x) + '</code></button>'
            : '<div class="cmd" style="--v:' + V[v].color + '"><span class="mode">' + esc(V[v].name) + '</span><span>' + esc(x) + '</span></div>';
        }).join('') + '</div></div>';
      }).join('') + '</div>';
  }

  /* ---------- hero gate animation ---------- */
  function heroGate() {
    var host = $('#gate'); if (!host) return;
    var H = 200, W = Math.max(380, Math.min(900, Math.round(H * host.clientWidth / Math.max(1, host.clientHeight)))), GX = Math.round(W * 0.55), lanes = [52, 100, 148];
    var PORTS = [['443', 1], ['53', 1], ['80', 1], ['23', 0], ['445', 0], ['3389', 0], ['22', 1], ['8080', 0]];
    var bricks = '';
    for (var r = 0; r < 9; r++) for (var c2 = 0; c2 < 2; c2++) bricks += '<rect x="' + (GX - 15 + c2 * 15 + (r % 2 ? 7 : 0)) + '" y="' + (12 + r * 20) + '" width="13" height="17" rx="2" fill="#0b5a4c" stroke="#137766"/>';
    host.innerHTML = '<svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Firewall checkpoint animation">' +
      '<defs><linearGradient id="beam" x1="0" x2="1"><stop offset="0" stop-color="#c9f07a" stop-opacity="0"/><stop offset=".5" stop-color="#c9f07a" stop-opacity=".55"/><stop offset="1" stop-color="#c9f07a" stop-opacity="0"/></linearGradient></defs>' +
      lanes.map(function (y) { return '<line x1="0" y1="' + y + '" x2="' + W + '" y2="' + y + '" stroke="#1d6b5c" stroke-width="1.5" stroke-dasharray="2 8"/>'; }).join('') +
      '<g id="gPk"></g><rect x="' + (GX - 18) + '" y="6" width="40" height="188" rx="8" fill="#063a31" stroke="#c9f07a" stroke-opacity=".35"/>' + bricks +
      '<rect id="gBeam" x="' + (GX - 60) + '" y="0" width="22" height="200" fill="url(#beam)"/>' +
      '<text x="' + (W - 12) + '" y="24" text-anchor="end" style="font:700 15px Inter Tight,Inter,sans-serif;fill:#c9f07a" id="gA">0 allowed</text><text x="' + (W - 12) + '" y="44" text-anchor="end" style="font:700 15px Inter Tight,Inter,sans-serif;fill:#ff8b78" id="gD">0 blocked</text></svg>';
    var gp = host.querySelector('#gPk'), beam = host.querySelector('#gBeam'), aT = host.querySelector('#gA'), dT = host.querySelector('#gD');
    var pk = [], allow = 0, deny = 0, last = 0, t0 = performance.now(), alive = true, raf;
    function spawn(x) {
      var p = PORTS[Math.floor(Math.random() * PORTS.length)], y = lanes[Math.floor(Math.random() * 3)];
      var g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
      g.innerHTML = '<rect x="-26" y="-12" width="52" height="24" rx="7" fill="#e6f5c8"/><text y="4.5" text-anchor="middle" style="font:700 12px JetBrains Mono,monospace;fill:#06271f">' + p[0] + '</text>';
      gp.appendChild(g);
      pk.push({ g: g, x: x, y: y, ok: p[1], st: 0, v: 70 + Math.random() * 30, a: 1 });
    }
    if (FB.reduced) {
      [[90, 1], [200, 0], [470, 1], [300, 1]].forEach(function (s, i) { spawn(s[0]); var q = pk[i]; q.y = lanes[i % 3]; q.g.setAttribute('transform', 'translate(' + s[0] + ' ' + q.y + ')'); });
      return;
    }
    function frame(ts) {
      if (!alive || !host.isConnected) return;
      var dt = Math.min(0.05, (ts - (frame.p || ts)) / 1000); frame.p = ts;
      if (ts - last > 850) { spawn(-30); last = ts; }
      beam.setAttribute('x', GX - 60 + Math.sin((ts - t0) / 500) * 3);
      pk = pk.filter(function (p) {
        if (p.st === 0) { p.x += p.v * dt; if (p.x > GX - 46) { p.st = p.ok ? 1 : 2; p.g.firstChild.setAttribute('fill', p.ok ? '#c9f07a' : '#ff8b78'); if (p.ok) aT.textContent = (++allow) + ' allowed'; else dT.textContent = (++deny) + ' blocked'; } }
        else if (p.st === 1) { p.x += p.v * 1.3 * dt; }
        else { p.x -= 60 * dt; p.a -= 0.9 * dt; p.g.setAttribute('opacity', Math.max(0, p.a)); }
        p.g.setAttribute('transform', 'translate(' + p.x.toFixed(1) + ' ' + p.y + ')' + (p.st === 2 ? ' rotate(' + ((1 - p.a) * -25).toFixed(1) + ')' : ''));
        if (p.x > W + 40 || p.a <= 0) { p.g.remove(); return false; }
        return true;
      });
      raf = requestAnimationFrame(frame);
    }
    spawn(60); spawn(190);
    raf = requestAnimationFrame(frame);
    cleanup.push(function () { alive = false; cancelAnimationFrame(raf); });
  }
  function countUp(el) {
    $$('[data-n]', el).forEach(function (b) {
      var n = +b.getAttribute('data-n'), t0 = performance.now(), d = FB.reduced ? 0 : 1100;
      (function f(ts) { var p = d ? Math.min(1, (ts - t0) / d) : 1; b.textContent = Math.round(n * (1 - Math.pow(1 - p, 3))); if (p < 1) requestAnimationFrame(f); })(t0);
    });
  }

  /* ---------- search ---------- */
  function clearSearch() { var q = $('#q'); if (q && q.value) { q.value = ''; } document.body.classList.remove('searching'); $('#sbox').classList.remove('has'); }
  function hl(text, q) { var t = esc(text); if (!q) return t; var i = text.toLowerCase().indexOf(q); if (i < 0) return t; return esc(text.slice(0, i)) + '<mark>' + esc(text.slice(i, i + q.length)) + '</mark>' + esc(text.slice(i + q.length)); }
  function search(q) {
    q = q.trim().toLowerCase();
    $('#sbox').classList.toggle('has', !!q);
    document.body.classList.toggle('searching', !!q);
    if (!q) return;
    var f = FB.state.vendor, cs = [], cm = [];
    allCards().forEach(function (c) {
      if (f !== 'all' && c.vendor !== f) return;
      var hay = (c.title + ' ' + c.sum + ' ' + (c.explain || []).join(' ') + ' ' + (c.terms || []).map(function (x) { return x.join(' '); }).join(' ') + ' ' + (c.gui || []).map(function (x) { return x.join(' '); }).join(' ')).toLowerCase();
      if (hay.indexOf(q) > -1) cs.push(c);
      (c.cmds || []).forEach(function (r) { if ((r[0] + ' ' + r[1]).toLowerCase().indexOf(q) > -1) cm.push([r, c]); });
    });
    var labs = FB.labOrder.filter(function (id) { return (FB.live[id].title + ' ' + FB.live[id].desc).toLowerCase().indexOf(q) > -1; });
    results.innerHTML = '<div class="row" style="justify-content:space-between;margin-bottom:8px"><b>' + (cs.length + cm.length + labs.length) + ' results</b><span class="small muted">' + (f === 'all' ? 'All vendors' : esc(V[f].name)) + '</span></div>' +
      (cs.length ? '<h3 style="margin:10px 2px 6px">Topics</h3><div class="res">' + cs.slice(0, 30).map(function (c) { return '<a href="#' + c.id + '">' + hl(c.title, q) + '<small>' + esc(V[c.vendor].name) + ' · ' + hl(c.sum, q) + '</small></a>'; }).join('') + '</div>' : '') +
      (cm.length ? '<h3 style="margin:14px 2px 6px">Commands</h3><div class="res">' + cm.slice(0, 40).map(function (x) { return '<button type="button" data-cmd="' + esc(x[0][0]) + '" data-v="' + x[1].vendor + '"><code>' + hl(x[0][0], q) + '</code><small>' + esc(V[x[1].vendor].name) + ' · ' + hl(x[0][1], q) + '</small></button>'; }).join('') + '</div>' : '') +
      (labs.length ? '<h3 style="margin:14px 2px 6px">Labs</h3><div class="res">' + labs.map(function (id) { return '<a href="#lab-' + id + '">' + hl(FB.live[id].title, q) + '<small>' + esc(FB.live[id].desc) + '</small></a>'; }).join('') + '</div>' : '') +
      (!cs.length && !cm.length && !labs.length ? (f !== 'all' ? '<p class="muted">Nothing for ' + esc(V[f].name) + '.</p><button class="btn" type="button" id="sAll">Search all vendors</button>' : '<p class="muted">Nothing found. Try "nat", "ha", "sniffer" or "ike".</p>') : '');
    var sa = $('#sAll'); if (sa) sa.addEventListener('click', function () { FB.state.vendor = 'all'; FB.store.set('vendor', 'all'); syncChips(); search($('#q').value); });
  }

  /* ---------- sheets ---------- */
  function openSheet(title, body, onReady) {
    closeSheet(true);
    var s = FB.h('<div class="scrim" role="dialog" aria-modal="true" aria-label="' + esc(title) + '"><div class="sheet"><div class="sh"><h2>' + esc(title) + '</h2><button class="iconbtn" type="button" data-close aria-label="Close">' + icon('close') + '</button></div><div class="sb">' + body + '</div></div></div>');
    document.body.appendChild(s);
    sheet = s;
    s.addEventListener('click', function (e) { if (e.target === s || e.target.closest('[data-close]')) closeSheet(); });
    try { history.pushState({ sheet: 1 }, '', location.href); s._pushed = true; } catch (e) {}
    if (onReady) onReady(s);
    var b = s.querySelector('[data-close]'); if (b) b.focus();
    return s;
  }
  function closeSheet(silent, fromPop) {
    if (!sheet) return;
    var s = sheet; sheet = null; s.remove();
    if (s._pushed && !fromPop && !silent) { try { s._skipPop = true; skipPop = true; history.back(); } catch (e) {} }
  }
  var skipPop = false;

  function cmdPopup(cmd, v) {
    var hit = FB.term.find(v, cmd), card = hit ? FB.cards[hit.card] : null, tools = FB.tools[v] || {};
    var parts = [], seen = {};
    cmd.replace(/'[^']*'|"[^"]*"|\S+/g, function (tk) {
      var k = tk.toLowerCase();
      if (seen[k]) return tk; seen[k] = 1;
      if (tools[k]) parts.push([tk, tools[k]]);
      else if (/^\d{1,3}(\.\d{1,3}){3}(\/\d+)?$/.test(tk)) parts.push([tk, 'IP address (documentation range in examples).']);
      else if (/^['"]/.test(tk)) parts.push([tk, 'Filter expression (tcpdump / BPF style).']);
      else if (/^\d+$/.test(tk)) parts.push([tk, 'Number: ID, count, port or level.']);
      return tk;
    });
    var eq = '';
    FB.compare.tasks.forEach(function (t) {
      if (t[v] && t[v].toLowerCase() === cmd.toLowerCase()) eq = '<b>Same task on other platforms</b><div class="cmds">' + ['fgt', 'pan', 'sfos', 'snw'].filter(function (x) { return x !== v; }).map(function (x) { return '<div class="cmd" style="--v:' + V[x].color + '"><span class="mode">' + esc(V[x].name) + '</span><code>' + esc(t[x]) + '</code></div>'; }).join('') + '</div>';
    });
    var body = '<div class="row">' + tag(v) + (hit && hit.mode && hit.mode !== 'menu' ? '<span class="tag">' + modeName(hit.mode) + '</span>' : '') + '</div>' +
      '<div><div class="codehead"><b class="small">Command</b><button class="btn sm" type="button" data-pc>' + icon('copy') + 'Copy</button></div><pre><code>' + esc(cmd) + '</code></pre></div>' +
      (hit ? '<p style="margin:0">' + esc(hit.desc) + '</p>' : '') +
      (parts.length ? '<b>What each part means</b><div class="terms">' + parts.map(function (p) { return '<div class="term"><b><code>' + esc(p[0]) + '</code></b><span>' + esc(p[1]) + '</span></div>'; }).join('') + '</div>' : '') +
      '<b>Sample output</b>' + (hit && hit.out ? '<pre>' + esc(hit.out) + '</pre>' : '<p class="muted small" style="margin:0">No output: this command changes a setting, starts or stops a debug, or prints only when traffic matches.</p>') +
      eq +
      '<div class="row"><button class="btn p" type="button" data-try>' + icon('term') + 'Try in terminal</button>' + (card ? '<button class="btn" type="button" data-topic>' + icon('book') + 'Open topic</button>' : '') + '</div>';
    openSheet('Command', body, function (s) {
      s.querySelector('[data-pc]').addEventListener('click', function () { FB.copy(cmd); });
      s.querySelector('[data-try]').addEventListener('click', function () { closeSheet(true); FB.state.vendor = v; syncChips(); go('cli', { run: cmd }); });
      var tp = s.querySelector('[data-topic]'); if (tp) tp.addEventListener('click', function () { closeSheet(true); go(card.id, { tab: 'cli' }); });
    });
  }

  /* ---------- about ---------- */
  function about() {
    var s = stats();
    var standalone = false; try { standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone; } catch (e) {}
    var body = '<div class="row" style="gap:12px"><img src="icons/icon.svg" alt="" width="56" height="56" style="border-radius:14px"><div><h2 style="font-size:24px">Firewall Bible</h2><span class="muted small">Version ' + FB.VERSION + '</span></div></div>' +
      '<div class="card" style="box-shadow:none"><b>Created by SSK-BLUM</b><div class="row" style="margin-top:6px"><span>' + icon('mail') + '</span><a href="mailto:soorajsknairqa@gmail.com">soorajsknairqa@gmail.com</a><button class="btn sm" type="button" data-mail>' + icon('copy') + 'Copy</button></div>' +
      '<p class="small muted" style="margin:8px 0 0">An offline study companion for network and security engineers working with FortiGate, Palo Alto, Sophos and SonicWall firewalls.</p></div>' +
      '<div class="kv">' + [['Sections', s.sections], ['Topics', s.cards], ['Commands', s.cmds], ['Animations', s.anims], ['Live labs', s.labs], ['GUI paths', s.gui]].map(function (x) { return '<div><span>' + x[0] + '</span><b>' + x[1] + '</b></div>'; }).join('') + '</div>' +
      '<div class="card" style="box-shadow:none"><b>Install and offline use</b><p class="small muted" style="margin:6px 0 10px">' + (standalone ? 'Installed: running as an app.' : 'Install Firewall Bible as an app. Once loaded from its web address it also works offline.') + ' On iPhone or iPad: Share, then Add to Home Screen. On Android or desktop Chrome and Edge: use the button or the browser menu, Install app.</p>' +
      '<button class="btn p" type="button" data-install' + (deferredInstall ? '' : ' disabled') + '>' + icon('install') + (deferredInstall ? 'Install app' : 'Install from the browser menu') + '</button></div>' +
      '<button class="btn" type="button" data-howto>' + icon('help') + 'How to use (every button explained)</button>' +
      '<p class="small muted" style="margin:0">Simulated output: nothing runs on a real firewall. All trademarks belong to their owners; this is an unofficial reference. Vendors change menus and commands between versions, so check the official documentation for yours.</p>';
    openSheet('About', body, function (sh) {
      sh.querySelector('[data-mail]').addEventListener('click', function () { FB.copy('soorajsknairqa@gmail.com'); });
      sh.querySelector('[data-howto]').addEventListener('click', function () { help(); });
      sh.querySelector('[data-install]').addEventListener('click', function () {
        if (!deferredInstall) return;
        deferredInstall.prompt(); deferredInstall.userChoice.then(function () { deferredInstall = null; closeSheet(); });
      });
    });
  }

  /* ---------- help + spotlight tour ---------- */
  var firstCard = 'fgt-policy';
  var HELP = [
    ['Header', [
      ['shield', 'Logo and name', 'Tap to go back to the home page from anywhere.', { sel: '#bHome' }],
      ['help', 'How to use (?)', 'Opens this guide. Every item has a Show me button that jumps to the real control and highlights it.', { sel: '#bHelp' }],
      ['music', 'Ambience music', 'Starts the ambience player with three generated soundscapes. Tap again to stop and hide it.', { sel: '#bMusic' }],
      ['sun', 'Dark and light theme', 'Switches between dark and light. Your choice is remembered on this device.', { sel: '#bTheme' }],
      ['info', 'About', 'Credits, live stats, install and offline instructions.', { sel: '#bAbout' }]
    ]],
    ['Search and filters', [
      ['search', 'Search', 'Searches topics, commands, GUI paths and labs as you type. Press / to jump here, Esc to clear.', { sel: '#sbox' }],
      ['cols', 'Vendor chips', 'Pick All, Concepts, FortiGate, Palo Alto, Sophos or SonicWall. Filters search and the Learn page, opens that vendor, and sets the terminal and lab style.', { sel: '#vchips' }]
    ]],
    ['Bottom navigation', [
      ['home', 'Home', 'Live checkpoint animation, stats, platforms and quick labs.', { sel: '#nav a[href="#home"]' }],
      ['book', 'Learn', 'All topics grouped by vendor.', { sel: '#nav a[href="#learn"]' }],
      ['flask', 'Labs', 'Eight interactive labs that compute and animate results.', { sel: '#nav a[href="#labs"]' }],
      ['term', 'CLI', 'The simulated multi-vendor terminal.', { sel: '#nav a[href="#cli"]' }],
      ['cols', 'Compare', 'Side-by-side terminology and the same task in four CLIs.', { sel: '#nav a[href="#compare"]' }]
    ]],
    ['Home', [
      ['anim', 'Checkpoint animation', 'Packets queue at the firewall: allowed ports turn lime and pass, blocked ports turn coral and bounce. The counters keep score.', { route: 'home', sel: '#gate' }],
      ['info', 'Stats', 'How many vendors, topics, commands and labs are in the app.', { route: 'home', sel: '.stats' }],
      ['shield', 'Platform cards', 'Open a vendor section with all its topics.', { route: 'home', sel: '#vgrid' }]
    ]],
    ['Topic pages', [
      ['book', 'Tabs', 'Each topic has Explain, Animation, CLI & GUI, How to and Live lab tabs.', { route: firstCard, sel: '.tabs' }],
      ['note', 'Explain', 'Plain-language explanation, key terms, comparison tables and copyable config examples.', { route: firstCard, tab: 'explain', sel: '#pane' }],
      ['anim', 'Animation controls', 'Previous, play or pause, next and restart. Tap a dot to jump to a step. Green is allowed, hollow is a reply, blue is encrypted, coral is dropped.', { route: firstCard, tab: 'anim', sel: '.anim .ctl' }],
      ['term', 'Commands', 'Tap any command to open the command pop-up: parts explained, sample output, copy, Try in terminal.', { route: firstCard, tab: 'cli', sel: '.cmds' }],
      ['cols', 'GUI paths', 'Where to click in the web interface for the same job.', { route: firstCard, tab: 'cli', sel: '.gui' }],
      ['right', 'How to', 'Numbered steps to actually do it, plus tips and warnings.', { route: firstCard, tab: 'how', sel: 'ol.how' }],
      ['flask', 'Live lab tab', 'The matching lab, ready to use inside the topic.', { route: firstCard, tab: 'live', sel: '#liveHost' }],
      ['next', 'Previous and next topic', 'Move through a vendor section in order.', { route: firstCard, sel: '.pn' }]
    ]],
    ['Labs', [
      ['flask', 'Policy match simulator', 'Send a packet through an ordered rule base. Flip actions and reorder rules to see first-match in action, with vendor-style logs.', { route: 'lab-policy', sel: '.lab' }],
      ['flask', 'NAT translator', 'Watch SNAT/PAT and DNAT rewrite headers, then read the session in each vendor\'s format.', { route: 'lab-nat', sel: '.lab' }],
      ['flask', 'Packet flow walkthrough', 'Follow a packet through each vendor\'s pipeline: new vs existing session, deny, malware.', { route: 'lab-flow', sel: '.lab' }],
      ['flask', 'IPsec tunnel negotiator', 'Set both ends of a tunnel and see IKE_SA_INIT, IKE_AUTH and the real error names.', { route: 'lab-vpn', sel: '.lab' }],
      ['flask', 'HA failover simulator', 'Fail links, power off, cut heartbeats, toggle preemption.', { route: 'lab-ha', sel: '.lab' }],
      ['flask', 'SD-WAN link steering', 'Move latency, jitter and loss sliders and see which link each app uses.', { route: 'lab-sdwan', sel: '.lab' }],
      ['flask', 'Subnet calculator', 'Network, mask, wildcard and host range, with a bit view and an "is this IP inside?" check.', { route: 'lab-cidr', sel: '.lab' }],
      ['flask', 'Quiz', 'Fifteen questions across all vendors with explanations.', { route: 'lab-quiz', sel: '.lab' }],
      ['cols', 'Vendor style chips in labs', 'Switch the log format and terms between FortiGate, Palo Alto, Sophos and SonicWall.', { route: 'lab-policy', sel: '.lab .chips' }]
    ]],
    ['Terminal', [
      ['term', 'Terminal screen', 'Every documented command answers with sample output. Prompts and modes behave like the real CLI (FortiOS config tables, PAN-OS configure/commit, Sophos menu, SonicOS configure).', { route: 'cli', sel: '#tty' }],
      ['send', 'Command input', 'Type and press Enter or the arrow button. Tab completes; up and down browse history.', { route: 'cli', sel: '#tForm' }],
      ['run', 'Quick keys', 'Tab, history, help, commands and clear for phones without a keyboard.', { route: 'cli', sel: '.keys' }],
      ['cols', 'Terminal vendor', 'Switch the terminal between the four platforms (or type vendor fgt, pan, sfos, snw).', { route: 'cli', sel: '#tV' }],
      ['search', 'Command browser', 'Filter the list, press Enter or Run to run what you typed, or tap a command to run it.', { route: 'cli', sel: '#tF' }]
    ]],
    ['Compare', [
      ['cols', 'Comparison table', 'Architecture, policy model, NAT, identity, sandbox, VPN, HA and tools across all four.', { route: 'compare', sel: '#cmpTable' }],
      ['term', 'Same task, four CLIs', 'Routing table, sessions, captures, drops, HA and VPN status per vendor. Tap to open.', { route: 'compare', sel: '#taskGrid' }]
    ]],
    ['Ambience player', [
      ['play', 'Play and pause', 'Start or stop the current soundscape. Sounds are generated live, so they work offline.', { player: 1, sel: '#aPP' }],
      ['next', 'Previous and next track', 'Cycle through SOC Night Shift, Packet Rain and Deep Inspection with a crossfade.', { player: 1, sel: '#aNext' }],
      ['music', 'Track picker', 'Jump straight to a soundscape.', { player: 1, sel: '#player .tracks' }],
      ['vol', 'Volume', 'Set the ambience volume; remembered on this device.', { player: 1, sel: '#aVol' }],
      ['min', 'Minimise', 'Shrinks the player into a small bubble so music keeps playing while you work. Tap the bubble to bring it back.', { player: 1, sel: '#aMin' }]
    ]]
  ];
  function help() {
    var flat = [];
    var body = '<div class="search" style="height:42px">' + icon('search') + '<input id="hq" placeholder="Search the guide" aria-label="Search the guide"></div>' +
      '<button class="btn p" type="button" data-tour>' + icon('run') + 'Take the guided tour</button>' +
      HELP.map(function (g) {
        return '<div class="hgroup" data-g><h3>' + esc(g[0]) + '</h3>' + g[1].map(function (it) {
          var i = flat.push(it) - 1;
          return '<div class="hitem" data-h="' + esc((it[1] + ' ' + it[2]).toLowerCase()) + '"><span class="ico">' + icon(it[0]) + '</span><span><b>' + esc(it[1]) + '</b><span>' + esc(it[2]) + '</span></span><button class="btn sm go" type="button" data-go="' + i + '">Show me</button></div>';
        }).join('') + '</div>';
      }).join('');
    openSheet('How to use', body, function (s) {
      s.addEventListener('click', function (e) {
        var b = e.target.closest('[data-go]'); if (b) { closeSheet(true); setTimeout(function () { spotlight(flat, +b.getAttribute('data-go'), false); }, 80); }
        if (e.target.closest('[data-tour]')) { closeSheet(true); setTimeout(function () { spotlight(flat, 0, true); }, 80); }
      });
      s.querySelector('#hq').addEventListener('input', function (e) {
        var q = e.target.value.trim().toLowerCase();
        $$('.hitem', s).forEach(function (h) { h.style.display = !q || h.getAttribute('data-h').indexOf(q) > -1 ? '' : 'none'; });
        $$('[data-g]', s).forEach(function (g) { g.style.display = $$('.hitem', g).some(function (h) { return h.style.display !== 'none'; }) ? '' : 'none'; });
      });
    });
  }
  function spotEnd() { ['#spot', '#spottip', '#spotcatch'].forEach(function (s) { var e = $(s); if (e) e.remove(); }); window.removeEventListener('resize', spotPos); window.removeEventListener('scroll', spotPos, true); }
  var spotTarget = null;
  function spotPos() {
    var t = spotTarget, sp = $('#spot'), tip = $('#spottip'); if (!t || !sp) return;
    var b = t.getBoundingClientRect(), pad = 6, fixed = !!t.closest('#hdr,#sbar,#nav,#player');
    var lo = fixed ? 0 : parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--top')) || 0;
    var hi = fixed ? innerHeight : innerHeight - ($('#nav') ? $('#nav').offsetHeight : 0);
    var top = Math.max(b.top, lo + pad), bot = Math.min(b.bottom, hi - pad);
    if (bot < top + 20) { top = b.top; bot = b.bottom; }
    var r = { left: b.left, width: b.width, top: top, bottom: bot, height: bot - top };
    sp.style.left = (r.left - pad) + 'px'; sp.style.top = (r.top - pad) + 'px'; sp.style.width = (r.width + pad * 2) + 'px'; sp.style.height = (r.height + pad * 2) + 'px';
    var vw = innerWidth, vh = innerHeight, tw = tip.offsetWidth, th = tip.offsetHeight;
    var top = r.bottom + 14; if (top + th > vh - 10) top = Math.max(10, r.top - th - 14);
    if (top < 10 || (top + th > vh - 10)) top = Math.max(10, vh - th - 20);
    tip.style.top = top + 'px'; tip.style.left = Math.max(12, Math.min(vw - tw - 12, r.left + r.width / 2 - tw / 2)) + 'px';
  }
  function spotlight(list, i, tour) {
    spotEnd();
    var it = list[i], o = it[3];
    function show() {
      var t = $(o.sel);
      if (!t) { if (tour && i < list.length - 1) return spotlight(list, i + 1, tour); FB.toast('That control is not on screen right now'); return; }
      t.scrollIntoView({ block: t.getBoundingClientRect().height > innerHeight * 0.5 ? 'start' : 'center', behavior: FB.reduced ? 'auto' : 'smooth' });
      spotTarget = t;
      document.body.appendChild(FB.h('<div id="spotcatch"></div>'));
      document.body.appendChild(FB.h('<div id="spot" class="pulse"></div>'));
      var tip = FB.h('<div id="spottip" role="dialog" aria-live="polite"><b>' + esc(it[1]) + '</b>' + esc(it[2]) +
        '<div class="row">' + (tour ? '<span class="small muted" style="margin-right:auto">' + (i + 1) + ' / ' + list.length + '</span><button class="btn sm" type="button" data-end>End</button><button class="btn sm p" type="button" data-nx>' + (i < list.length - 1 ? 'Next' : 'Finish') + '</button>' : '<button class="btn sm" type="button" data-more>All tips</button><button class="btn sm p" type="button" data-end>Got it</button>') + '</div></div>');
      document.body.appendChild(tip);
      spotPos(); setTimeout(spotPos, 380); setTimeout(spotPos, 800);
      window.addEventListener('resize', spotPos); window.addEventListener('scroll', spotPos, true);
      $('#spotcatch').addEventListener('click', function () { if (tour && i < list.length - 1) spotlight(list, i + 1, true); else spotEnd(); });
      tip.addEventListener('click', function (e) {
        if (e.target.closest('[data-end]')) spotEnd();
        if (e.target.closest('[data-more]')) { spotEnd(); help(); }
        if (e.target.closest('[data-nx]')) { if (i < list.length - 1) spotlight(list, i + 1, true); else spotEnd(); }
      });
      var nb = tip.querySelector('[data-nx],[data-end]'); if (nb) nb.focus({ preventScroll: true });
    }
    if (o.player) { FB.amb.show(); setTimeout(show, 120); return; }
    if (o.route && (o.route !== route || o.tab)) {
      if (o.route !== route) go(o.route, { tab: o.tab });
      else if (FB.cards[route]) openTab(FB.cards[route], o.tab);
      setTimeout(show, 260); return;
    }
    show();
  }

  /* ---------- theme ---------- */
  function effectiveDark() { var t = document.documentElement.getAttribute('data-theme'); if (t) return t === 'dark'; try { return matchMedia('(prefers-color-scheme: dark)').matches; } catch (e) { return false; } }
  function themeIcon() { $('#bTheme').innerHTML = icon(effectiveDark() ? 'sun' : 'moon'); $('#bTheme').setAttribute('aria-label', effectiveDark() ? 'Switch to light theme' : 'Switch to dark theme'); var m = $('meta[name=theme-color]'); if (m) m.setAttribute('content', effectiveDark() ? '#06271f' : '#00463c'); }

  /* ---------- chips + layout ---------- */
  function syncChips() { $$('#vchips [data-vc]').forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-vc') === FB.state.vendor); }); }
  function layout() {
    var h = $('#hdr').offsetHeight, s = $('#sbar');
    s.style.top = h + 'px';
    document.documentElement.style.setProperty('--top', (h + s.offsetHeight) + 'px');
  }

  /* ---------- boot ---------- */
  function boot() {
    view = $('#view'); results = $('#results');
    try { var th = FB.store.get('theme', ''); if (th) document.documentElement.setAttribute('data-theme', th); } catch (e) {}
    $('#hdr').innerHTML = '<div class="bar"><a class="brand" id="bHome" href="#home" aria-label="Firewall Bible home"><img src="icons/icon.svg" alt=""><b>Firewall Bible</b></a>' +
      '<button class="hb q" id="bHelp" type="button" aria-label="How to use">?</button><button class="hb" id="bMusic" type="button" aria-label="Ambience music" aria-pressed="false">' + icon('music') + '</button>' +
      '<button class="hb" id="bTheme" type="button"></button><button class="hb" id="bAbout" type="button" aria-label="About">' + icon('info') + '</button></div>';
    $('#sbar').innerHTML = '<div class="sin"><div class="search" id="sbox">' + icon('search') + '<input id="q" type="search" placeholder="Search topics, commands, labs" aria-label="Search" autocomplete="off" enterkeyhint="search"><button class="x" type="button" aria-label="Clear search">' + icon('close') + '</button></div>' +
      '<div class="chips" id="vchips" role="group" aria-label="Vendor filter">' + VCH.map(function (v) { return '<button type="button" class="chip" data-vc="' + v + '" style="--c:' + (v === 'all' ? 'var(--ink)' : V[v].color) + '" aria-pressed="false">' + (v === 'all' ? '' : '<i></i>') + (v === 'all' ? 'All' : esc(V[v].name)) + '</button>'; }).join('') + '</div></div>';
    $('#nav').innerHTML = '<div class="in">' + [['home', 'Home', 'home'], ['learn', 'Learn', 'book'], ['labs', 'Labs', 'flask'], ['cli', 'CLI', 'term'], ['compare', 'Compare', 'cols']].map(function (n) { return '<a href="#' + n[0] + '">' + icon(n[2]) + n[1] + '</a>'; }).join('') + '</div>';
    FB.state.vendor = FB.store.get('vendor', 'all'); syncChips(); themeIcon();

    $('#bHelp').addEventListener('click', help);
    $('#bAbout').addEventListener('click', about);
    $('#bMusic').addEventListener('click', function () { FB.amb.headerToggle(); });
    $('#bTheme').addEventListener('click', function () { var t = effectiveDark() ? 'light' : 'dark'; document.documentElement.setAttribute('data-theme', t); FB.store.set('theme', t); themeIcon(); });
    var q = $('#q');
    q.addEventListener('input', function () { search(q.value); window.scrollTo(0, 0); });
    $('#sbox .x').addEventListener('click', function () { clearSearch(); q.focus(); });
    $('#vchips').addEventListener('click', function (e) {
      var b = e.target.closest('[data-vc]'); if (!b) return;
      FB.state.vendor = b.getAttribute('data-vc'); FB.store.set('vendor', FB.state.vendor); syncChips();
      if (q.value) return search(q.value);
      var v = FB.state.vendor;
      if (route === 'cli' && FB.termApi && v !== 'all' && v !== 'gen') FB.termApi.setVendor(v);
      else if (route === 'learn' || route === 'home' || secOf(route) || FB.cards[route]) go(v === 'all' ? 'learn' : v);
      else if (route.indexOf('lab-') === 0) render({ keep: true });
    });
    document.addEventListener('fb:vendor', function (e) { FB.state.vendor = e.detail; FB.store.set('vendor', e.detail); syncChips(); });

    document.addEventListener('click', function (e) {
      var a = e.target.closest('a[href^="#"]');
      if (a) { e.preventDefault(); closeSheet(true); go(a.getAttribute('href').slice(1)); return; }
      var tb = e.target.closest('[data-tab]');
      if (tb && FB.cards[route]) { openTab(FB.cards[route], tb.getAttribute('data-tab')); return; }
      var cm = e.target.closest('[data-cmd]');
      if (cm) { cmdPopup(cm.getAttribute('data-cmd'), cm.getAttribute('data-v')); return; }
      var tm = e.target.closest('[data-term]');
      if (tm) { FB.state.vendor = tm.getAttribute('data-term'); syncChips(); go('cli'); return; }
      var cp = e.target.closest('[data-copy]');
      if (cp) { var pre = cp.closest('div').parentNode.querySelector('pre'); if (pre) FB.copy(pre.textContent); }
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { if ($('#spot')) spotEnd(); else if (sheet) closeSheet(); else if (q.value) clearSearch(); }
      if (e.key === '/' && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) { e.preventDefault(); q.focus(); }
    });
    window.addEventListener('popstate', function () {
      if (skipPop) { skipPop = false; return; }
      if (sheet) { closeSheet(true, true); return; }
      var h = fromHash(); if (h !== route) { route = h; render({}); }
    });
    window.addEventListener('hashchange', function () { var h = fromHash(); if (h !== route) { route = h; clearSearch(); render({}); } });
    window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); deferredInstall = e; });

    layout();
    try { new ResizeObserver(layout).observe($('#hdr')); new ResizeObserver(layout).observe($('#sbar')); } catch (e) { window.addEventListener('resize', layout); }
    FB.amb.ui();
    route = fromHash();
    render({});
  }

  FB.go = go; FB.help = help;
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
