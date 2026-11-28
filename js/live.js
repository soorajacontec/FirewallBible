/* Live labs: each lab really computes its result and animates it */
(function () {
  'use strict';
  var esc = FB.esc, icon = FB.icon, $ = FB.$;
  var V = FB.vendors;
  var VEND = ['fgt', 'pan', 'sfos', 'snw'];

  function sleep(ms) { return new Promise(function (r) { setTimeout(r, FB.reduced ? Math.min(ms, 60) : ms); }); }
  function ip2n(ip) {
    var p = String(ip).trim().split('.');
    if (p.length !== 4) return NaN;
    var n = 0;
    for (var i = 0; i < 4; i++) { var x = +p[i]; if (!/^\d+$/.test(p[i]) || x > 255) return NaN; n = n * 256 + x; }
    return n;
  }
  function n2ip(n) { return [n >>> 24, (n >>> 16) & 255, (n >>> 8) & 255, n & 255].join('.'); }
  function inNet(ip, net) {
    if (net === 'any') return true;
    var p = net.split('/'), bits = p[1] == null ? 32 : +p[1];
    var mask = bits === 0 ? 0 : (0xFFFFFFFF << (32 - bits)) >>> 0;
    return ((ip2n(ip) & mask) >>> 0) === ((ip2n(p[0]) & mask) >>> 0);
  }
  function now() { return '2026-11-24 21:42:' + String(10 + Math.floor(Math.random() * 40)).padStart(2, '0'); }
  function pickV(v) { return VEND.indexOf(v) > -1 ? v : (VEND.indexOf(FB.state.vendor) > -1 ? FB.state.vendor : 'fgt'); }
  function vswitch(cur) {
    return '<div class="chips" role="group" aria-label="Vendor style">' + VEND.map(function (v) {
      return '<button type="button" class="chip" data-v="' + v + '" style="--c:' + V[v].color + '" aria-pressed="' + (v === cur) + '"><i></i>' + V[v].name + '</button>';
    }).join('') + '</div>';
  }
  function bindV(el, cb) {
    el.querySelector('.chips').addEventListener('click', function (e) {
      var b = e.target.closest('[data-v]'); if (!b) return;
      FB.$$('[data-v]', el.querySelector('.chips')).forEach(function (x) { x.setAttribute('aria-pressed', x === b); });
      cb(b.getAttribute('data-v'));
    });
  }

  /* ---------------- 1. Policy evaluator ---------------- */
  var RULES0 = [
    { name: 'Allow-DNS', src: '10.0.10.0/24', dst: 'any', svc: 'udp/53', act: 'allow' },
    { name: 'Block-Social', src: '10.0.10.0/24', dst: '198.51.100.128/25', svc: 'any', act: 'deny' },
    { name: 'Web-Out', src: '10.0.10.0/24', dst: 'any', svc: 'tcp/80,tcp/443', act: 'allow' },
    { name: 'Admin-SSH', src: '10.0.99.5/32', dst: '10.0.20.0/24', svc: 'tcp/22', act: 'allow' }
  ];
  var PPRE = [
    ['Browse a website', '10.0.10.25', '198.51.100.20', 'tcp', 443],
    ['DNS lookup', '10.0.10.25', '192.0.2.53', 'udp', 53],
    ['Social site', '10.0.10.25', '198.51.100.200', 'tcp', 443],
    ['Admin SSH', '10.0.99.5', '10.0.20.10', 'tcp', 22],
    ['User SSH', '10.0.10.25', '10.0.20.10', 'tcp', 22],
    ['Ping', '10.0.10.25', '198.51.100.20', 'icmp', 0]
  ];
  var IMPL = { fgt: 'Implicit deny (policy 0)', pan: 'interzone-default (deny)', sfos: 'Default drop (rule 0)', snw: 'Default rule (deny)' };
  function svcMatch(svc, proto, port) {
    if (svc === 'any') return true;
    return svc.split(',').some(function (s) { var p = s.split('/'); return p[0] === proto && (+p[1] === +port); });
  }
  function polLog(v, r, idx, pk, act) {
    var t = now().split(' ');
    var proto = { tcp: 6, udp: 17, icmp: 1 }[pk.proto];
    if (v === 'fgt') return 'date=' + t[0] + ' time=' + t[1] + ' type="traffic" subtype="forward" srcip=' + pk.src + ' dstip=' + pk.dst + ' dstport=' + pk.port + ' proto=' + proto + ' action="' + (act === 'allow' ? 'accept' : 'deny') + '" policyid=' + idx + (r ? ' policyname="' + r.name + '"' : '');
    if (v === 'pan') return 'TRAFFIC ' + (act === 'allow' ? 'end' : 'drop') + ' | from trust to untrust | src ' + pk.src + ' dst ' + pk.dst + ' dport ' + pk.port + ' proto ' + pk.proto + ' | rule "' + (r ? r.name : 'interzone-default') + '" | action ' + (act === 'allow' ? 'allow' : 'deny');
    if (v === 'sfos') return 'log_type="Firewall" log_component="Firewall Rule" log_subtype="' + (act === 'allow' ? 'Allowed' : 'Denied') + '" fw_rule_id=' + idx + (r ? ' fw_rule_name="' + r.name + '"' : '') + ' src_ip=' + pk.src + ' dst_ip=' + pk.dst + ' protocol="' + pk.proto.toUpperCase() + '" dst_port=' + pk.port;
    return (act === 'allow' ? 'Connection Opened' : 'Packet dropped - Policy drop') + ' | src ' + pk.src + ' dst ' + pk.dst + ':' + pk.port + ' (' + pk.proto.toUpperCase() + ') | ' + (r ? 'rule priority ' + idx + ' "' + r.name + '"' : 'default rule');
  }
  FB.live.policy = {
    title: 'Policy match simulator', desc: 'Send a packet through an ordered rule base and watch first-match evaluation, then reorder rules or flip actions.',
    run: function (el, vendor) {
      var v = pickV(vendor), rules = RULES0.map(function (r) { return Object.assign({}, r); }), busy = false;
      el.innerHTML = '<div class="lab">' + vswitch(v) +
        '<div class="panel"><div class="presets">' + PPRE.map(function (p, i) { return '<button class="btn sm" type="button" data-p="' + i + '">' + esc(p[0]) + '</button>'; }).join('') + '</div>' +
        '<div class="fields" style="margin-top:10px"><label>Source IP<input id="pSrc" value="10.0.10.25" inputmode="decimal"></label><label>Destination IP<input id="pDst" value="198.51.100.20" inputmode="decimal"></label>' +
        '<label>Protocol<select id="pPr"><option>tcp</option><option>udp</option><option>icmp</option></select></label><label>Port<input id="pPo" value="443" inputmode="numeric"></label></div>' +
        '<div class="row" style="margin-top:10px"><button class="btn p" id="pGo" type="button">' + icon('send') + 'Send packet</button><button class="btn" id="pReset" type="button">Reset rules</button></div></div>' +
        '<div class="panel"><div class="row" style="justify-content:space-between;margin-bottom:8px"><b>Rule base (top-down)</b><span class="small muted">Tap an action to flip it; arrows reorder</span></div><div class="rules" id="pRules"></div></div>' +
        '<div id="pOut"></div></div>';
      var out = $('#pOut', el);
      function draw() {
        $('#pRules', el).innerHTML = rules.map(function (r, i) {
          return '<div class="rule" data-i="' + i + '"><div class="id">' + (i + 1) + '</div><div><b>' + esc(r.name) + '</b><span>' + esc(r.src) + ' → ' + esc(r.dst) + ' · ' + esc(r.svc) + '</span></div>' +
            '<div class="act"><button class="pill ' + r.act + '" data-flip="' + i + '" type="button">' + r.act.toUpperCase() + '</button>' +
            '<button class="mini" data-up="' + i + '" type="button" aria-label="Move up"' + (i === 0 ? ' disabled' : '') + '>' + icon('up') + '</button></div></div>';
        }).join('') + '<div class="rule implicit" data-i="imp"><div class="id">∞</div><div><b>' + esc(IMPL[v]) + '</b><span>any → any · any</span></div><div class="act"><span class="pill deny">DENY</span></div></div>';
      }
      draw();
      bindV(el, function (nv) { v = nv; draw(); out.innerHTML = ''; });
      el.addEventListener('click', function (e) {
        var p = e.target.closest('[data-p]'), f = e.target.closest('[data-flip]'), u = e.target.closest('[data-up]');
        if (busy) return;
        if (p) { var x = PPRE[+p.getAttribute('data-p')]; $('#pSrc', el).value = x[1]; $('#pDst', el).value = x[2]; $('#pPr', el).value = x[3]; $('#pPo', el).value = x[4]; run(); }
        if (f) { var r = rules[+f.getAttribute('data-flip')]; r.act = r.act === 'allow' ? 'deny' : 'allow'; draw(); }
        if (u) { var i = +u.getAttribute('data-up'); var t = rules[i - 1]; rules[i - 1] = rules[i]; rules[i] = t; draw(); }
      });
      $('#pGo', el).addEventListener('click', run);
      $('#pReset', el).addEventListener('click', function () { rules = RULES0.map(function (r) { return Object.assign({}, r); }); draw(); out.innerHTML = ''; });
      async function run() {
        if (busy) return;
        var pk = { src: $('#pSrc', el).value.trim(), dst: $('#pDst', el).value.trim(), proto: $('#pPr', el).value, port: $('#pPo', el).value.trim() || '0' };
        if (isNaN(ip2n(pk.src)) || isNaN(ip2n(pk.dst))) { out.innerHTML = '<div class="verdict info">Enter valid IPv4 addresses, for example 10.0.10.25.</div>'; return; }
        busy = true; draw(); out.innerHTML = '<div class="verdict info">' + icon('anim') + 'Checking rules from the top…</div>';
        var rows = FB.$$('.rule', $('#pRules', el)), hit = -1;
        for (var i = 0; i < rules.length; i++) {
          rows[i].classList.add('chk'); await sleep(480);
          var r = rules[i], m = inNet(pk.src, r.src) && inNet(pk.dst, r.dst) && svcMatch(r.svc, pk.proto, pk.port);
          rows[i].classList.remove('chk');
          if (m) { rows[i].classList.add('hit', r.act); hit = i; break; }
          rows[i].classList.add('miss');
        }
        if (hit < 0) { rows[rules.length].classList.add('chk'); await sleep(420); rows[rules.length].classList.remove('chk'); rows[rules.length].classList.add('hit', 'deny'); }
        var act = hit < 0 ? 'deny' : rules[hit].act, r2 = hit < 0 ? null : rules[hit], idx = hit < 0 ? 0 : hit + 1;
        var why = hit < 0 ? 'No rule matched, so the ' + IMPL[v].toLowerCase() + ' dropped it.' : 'Rule ' + idx + ' "' + r2.name + '" was the first match after checking ' + (hit + 1) + ' rule' + (hit ? 's' : '') + '. Rules below it were never evaluated.';
        out.innerHTML = '<div class="verdict ' + act + '"><span class="stamp">' + (act === 'allow' ? 'ALLOW' : 'DENY') + '</span><span>' + esc(why) + '</span></div>' +
          '<div class="log" style="margin-top:10px"><span class="dim">' + esc(V[v].name) + ' log (simplified)</span>\n<span class="' + (act === 'allow' ? 'ok' : 'bad') + '">' + esc(polLog(v, r2, idx, pk, act)) + '</span></div>';
        busy = false;
      }
    }
  };

  /* ---------------- 2. NAT translator ---------------- */
  FB.live.nat = {
    title: 'NAT translator', desc: 'Watch source NAT (PAT) and destination NAT rewrite packet headers, then read the session as each vendor shows it.',
    run: function (el, vendor) {
      var v = pickV(vendor), mode = 'snat', busy = false;
      el.innerHTML = '<div class="lab">' + vswitch(v) +
        '<div class="panel"><div class="presets"><button class="btn sm" data-m="snat" type="button">Source NAT (outbound PAT)</button><button class="btn sm" data-m="dnat" type="button">Destination NAT (publish server)</button></div>' +
        '<div class="fields" style="margin-top:10px" id="nF"></div><div class="row" style="margin-top:10px"><button class="btn p" id="nGo" type="button">' + icon('run') + 'Translate</button></div></div>' +
        '<div class="panel"><svg class="labsvg" viewBox="0 0 360 96" id="nSvg"></svg><div class="hdrs" id="nH" style="margin-top:8px"></div></div><div id="nOut"></div></div>';
      function fields() {
        $('#nF', el).innerHTML = mode === 'snat'
          ? '<label>Inside host<input id="nA" value="10.0.10.25"></label><label>Firewall WAN IP<input id="nB" value="203.0.113.5"></label><label>Server<input id="nC" value="198.51.100.20"></label><label>Server port<input id="nD" value="443" inputmode="numeric"></label>'
          : '<label>Internet client<input id="nA" value="198.51.100.77"></label><label>Public IP<input id="nB" value="203.0.113.10"></label><label>Private server<input id="nC" value="172.16.10.10"></label><label>Port<input id="nD" value="443" inputmode="numeric"></label>';
        FB.$$('[data-m]', el).forEach(function (b) { b.classList.toggle('p', b.getAttribute('data-m') === mode); });
        stage(0); $('#nH', el).innerHTML = ''; $('#nOut', el).innerHTML = '';
      }
      function stage(x, cls) {
        var L = mode === 'snat' ? ['Inside host', 'Firewall', 'Internet'] : ['Internet', 'Firewall', 'DMZ server'];
        $('#nSvg', el).innerHTML = [40, 180, 320].map(function (cx, i) {
          return '<rect x="' + (cx - 44) + '" y="26" width="88" height="40" rx="10" fill="' + (i === 1 ? 'var(--brand2)' : 'var(--surface2)') + '" stroke="var(--line)"/><text x="' + cx + '" y="50" text-anchor="middle"' + (i === 1 ? ' style="fill:#e6f5c8"' : '') + '>' + L[i] + '</text>';
        }).join('') + '<line x1="84" y1="46" x2="136" y2="46" stroke="var(--line)" stroke-width="2"/><line x1="224" y1="46" x2="276" y2="46" stroke="var(--line)" stroke-width="2"/>' +
          (x ? '<circle cx="' + x + '" cy="46" r="7" class="pk" style="fill:' + (cls || 'var(--ok)') + ';color:' + (cls || 'var(--ok)') + '"/>' : '');
      }
      async function slide(a, b, col) { var n = FB.reduced ? 1 : 14; for (var i = 0; i <= n; i++) { stage(a + (b - a) * i / n, col); await sleep(28); } }
      function card(title, s, d, chg) {
        return '<div class="hdr fade-in"><b>' + esc(title) + '</b><div class="f' + (chg === 's' ? ' chg' : '') + '"><span>src</span>' + esc(s) + '</div><div class="f' + (chg === 'd' ? ' chg' : '') + '"><span>dst</span>' + esc(d) + '</div></div>';
      }
      function sess(a, b, c, d, sp, np) {
        if (mode === 'snat') {
          if (v === 'fgt') return 'hook=post dir=org act=snat ' + a + ':' + sp + '->' + c + ':' + d + '(' + b + ':' + np + ')\nhook=pre dir=reply act=dnat ' + c + ':' + d + '->' + b + ':' + np + '(' + a + ':' + sp + ')';
          if (v === 'pan') return 'ID     Application  State   Type Flag  Src[Sport]/Zone/Proto (translated IP[Port])\n48213  ssl          ACTIVE  FLOW  NS   ' + a + '[' + sp + ']/trust/6  (' + b + '[' + np + '])\nvsys1                                ' + c + '[' + d + ']/untrust  (' + c + '[' + d + '])';
          if (v === 'sfos') return 'tcp 6 3599 ESTABLISHED src=' + a + ' dst=' + c + ' sport=' + sp + ' dport=' + d + ' src=' + c + ' dst=' + b + ' sport=' + d + ' dport=' + np + ' [ASSURED] fwid=3 natid=2';
          return 'Connection: ' + a + ':' + sp + ' → ' + c + ':' + d + '  translated source ' + b + ':' + np + '  (X0 → X1)';
        }
        if (v === 'fgt') return 'hook=pre dir=org act=dnat ' + a + ':' + sp + '->' + b + ':' + d + '(' + c + ':' + d + ')\nhook=post dir=reply act=snat ' + c + ':' + d + '->' + a + ':' + sp + '(' + b + ':' + d + ')';
        if (v === 'pan') return 'ID     Application  State   Type Flag  Src[Sport]/Zone/Proto (translated IP[Port])\n50117  ssl          ACTIVE  FLOW  ND   ' + a + '[' + sp + ']/untrust/6  (' + a + '[' + sp + '])\nvsys1                                ' + b + '[' + d + ']/dmz  (' + c + '[' + d + '])';
        if (v === 'sfos') return 'tcp 6 3480 ESTABLISHED src=' + a + ' dst=' + b + ' sport=' + sp + ' dport=' + d + ' src=' + c + ' dst=' + a + ' sport=' + d + ' dport=' + sp + ' [ASSURED] fwid=7 natid=5';
        return 'Connection: ' + a + ':' + sp + ' → ' + b + ':' + d + '  translated destination ' + c + ':' + d + '  (X1 → X2)';
      }
      bindV(el, function (nv) { v = nv; $('#nOut', el).innerHTML = ''; });
      el.addEventListener('click', function (e) { var m = e.target.closest('[data-m]'); if (m && !busy) { mode = m.getAttribute('data-m'); fields(); } });
      $('#nGo', el).addEventListener('click', async function () {
        if (busy) return;
        var a = $('#nA', el).value.trim(), b = $('#nB', el).value.trim(), c = $('#nC', el).value.trim(), d = $('#nD', el).value.trim() || '443';
        if ([a, b, c].some(function (x) { return isNaN(ip2n(x)); })) { $('#nOut', el).innerHTML = '<div class="verdict info">Enter valid IPv4 addresses.</div>'; return; }
        busy = true;
        var sp = 49152 + Math.floor(Math.random() * 12000), np = 60000 + Math.floor(Math.random() * 5000), H = $('#nH', el);
        H.innerHTML = ''; $('#nOut', el).innerHTML = '';
        if (mode === 'snat') {
          H.insertAdjacentHTML('beforeend', card('1. Leaves the host', a + ':' + sp, c + ':' + d)); await slide(40, 180);
          H.insertAdjacentHTML('beforeend', card('2. After SNAT (PAT)', b + ':' + np, c + ':' + d, 's')); await slide(180, 320);
          H.insertAdjacentHTML('beforeend', card('3. Reply arrives', c + ':' + d, b + ':' + np)); await slide(320, 180, 'var(--enc)');
          H.insertAdjacentHTML('beforeend', card('4. Translated back', c + ':' + d, a + ':' + sp, 'd')); await slide(180, 40, 'var(--enc)');
        } else {
          H.insertAdjacentHTML('beforeend', card('1. From the internet', a + ':' + sp, b + ':' + d)); await slide(40, 180);
          H.insertAdjacentHTML('beforeend', card('2. After DNAT', a + ':' + sp, c + ':' + d, 'd')); await slide(180, 320);
          H.insertAdjacentHTML('beforeend', card('3. Server replies', c + ':' + d, a + ':' + sp)); await slide(320, 180, 'var(--enc)');
          H.insertAdjacentHTML('beforeend', card('4. Source restored', b + ':' + d, a + ':' + sp, 's')); await slide(180, 40, 'var(--enc)');
        }
        stage(0);
        var note = mode === 'snat' ? 'Many inside hosts can share ' + b + ' because each gets its own translated source port.' : (v === 'pan' ? 'Security rule on PAN-OS: destination ' + b + ' (pre-NAT IP), to zone dmz (post-NAT zone).' : 'The inbound rule must allow the translated (or VIP) destination on port ' + d + '.');
        $('#nOut', el).innerHTML = '<div class="verdict allow"><span class="stamp">NAT</span><span>' + esc(note) + '</span></div><div class="log" style="margin-top:10px"><span class="dim">Session as ' + esc(V[v].name) + ' shows it (sample)</span>\n' + esc(sess(a, b, c, d, sp, np)) + '</div>';
        busy = false;
      });
      fields();
    }
  };

  /* ---------------- 3. Packet flow ---------------- */
  var PIPE = {
    fgt: [['Ingress port2', 'Header checks, DoS policy'], ['Session lookup', 'Existing session? Use it', 'look'], ['Destination NAT (VIP)', 'Applied before routing', 'slow'], ['Route lookup', 'Egress interface and gateway', 'slow'], ['Firewall policy', 'First match, or implicit deny', 'slow pol'], ['User authentication', 'Only if the policy needs it', 'slow'], ['Security profiles', 'Flow or proxy inspection: IPS, AV, Web, App', 'insp'], ['Source NAT', 'Interface IP or IP pool'], ['Egress port1', 'Shaping, IPsec encrypt, NP offload']],
    pan: [['Ingress', 'Parse, tunnel decap, zone protection'], ['Session lookup', 'Existing session? Fast path', 'look'], ['Forwarding lookup', 'Egress interface and zone', 'slow'], ['NAT policy lookup', 'Translation decided, not applied yet', 'slow'], ['Security policy', 'Pre-NAT IP, post-NAT zone', 'slow pol'], ['Session setup', 'Session installed', 'slow'], ['App-ID', 'Identify and re-check the rule'], ['Decryption', 'If a decryption rule matches'], ['Content-ID', 'AV, spyware, vulnerability, URL, WildFire', 'insp'], ['Egress', 'NAT applied, forwarded']],
    sfos: [['Ingress Port2', 'Spoof, DoS checks'], ['Connection tracking', 'Existing connection?', 'look'], ['DNAT', 'NAT rules', 'slow'], ['Routing', 'Route and gateway', 'slow'], ['Firewall rule', 'First match, or drop (rule 0)', 'slow pol'], ['TLS inspection engine', 'If a TLS rule matches'], ['Xstream DPI engine', 'IPS, app control, web, AV in one pass', 'insp'], ['SNAT', 'MASQ or linked NAT'], ['Egress Port1', 'Trusted flows move to FastPath']],
    snw: [['Ingress X0', 'Interface and zone classification'], ['Connection cache', 'Existing connection?', 'look'], ['NAT policy lookup', 'Original to translated', 'slow'], ['Route lookup', 'Egress interface', 'slow'], ['Access rule', 'Zone pair, priority order', 'slow pol'], ['DPI-SSL', 'If enabled'], ['RFDPI', 'GAV, IPS, Anti-Spyware, App Control', 'insp'], ['CFS / Capture ATP', 'Web category and file sandbox'], ['Egress X1', 'Forwarded']]
  };
  FB.live.flow = {
    title: 'Packet flow walkthrough', desc: 'Follow a packet through each vendor\'s processing pipeline: new vs existing session, allowed vs denied, clean vs malicious.',
    run: function (el, vendor) {
      var v = pickV(vendor), busy = false, tok = 0;
      el.innerHTML = '<div class="lab">' + vswitch(v) +
        '<div class="panel"><div class="fields"><label>Session<select id="fS"><option value="new">New (first packet)</option><option value="old">Existing (later packet)</option></select></label>' +
        '<label>Policy<select id="fP"><option value="allow">Allowed</option><option value="deny">No rule allows it</option></select></label>' +
        '<label>Payload<select id="fM"><option value="clean">Clean</option><option value="bad">Malware / exploit</option></select></label></div>' +
        '<div class="row" style="margin-top:10px"><button class="btn p" id="fGo" type="button">' + icon('run') + 'Send packet</button></div></div>' +
        '<div class="two"><div class="panel"><div class="pipe" id="fPipe"></div></div><div id="fOut"></div></div></div>';
      function draw() { $('#fPipe', el).innerHTML = PIPE[v].map(function (s, i) { return '<div class="stage-i" data-i="' + i + '">' + esc(s[0]) + '<small>' + esc(s[1]) + '</small></div>'; }).join(''); }
      draw();
      bindV(el, function (nv) { v = nv; tok++; busy = false; draw(); $('#fOut', el).innerHTML = ''; });
      $('#fGo', el).addEventListener('click', async function () {
        if (busy) return; busy = true; var my = ++tok;
        draw();
        var ses = $('#fS', el).value, pol = $('#fP', el).value, mal = $('#fM', el).value === 'bad';
        var rows = FB.$$('.stage-i', el), stop = -1, reason = '';
        for (var i = 0; i < PIPE[v].length; i++) {
          if (my !== tok) return;
          var f = PIPE[v][i][2] || '';
          if (ses === 'old' && f.indexOf('slow') > -1) { rows[i].classList.add('skip'); continue; }
          rows[i].classList.add('on'); await sleep(430); if (my !== tok) return;
          rows[i].classList.remove('on');
          if (f.indexOf('pol') > -1 && pol === 'deny') { rows[i].classList.add('stop'); stop = i; reason = 'No rule allowed the new session, so it was dropped and logged as a policy deny.'; break; }
          if (f.indexOf('insp') > -1 && mal) { rows[i].classList.add('stop'); stop = i; reason = 'Inspection matched a malicious signature, so the packet was dropped (and the session reset or blocked).'; break; }
          rows[i].classList.add('pass');
        }
        var note = ses === 'old' ? 'Existing session: route, NAT and policy decisions are taken from the session table, so those stages are skipped.' + (pol === 'deny' ? ' (The policy choice does not matter here: the session was already allowed when it was created.)' : '') : 'First packet: every lookup runs and a session is created.';
        $('#fOut', el).innerHTML = '<div class="verdict ' + (stop < 0 ? 'allow' : 'deny') + '"><span class="stamp">' + (stop < 0 ? 'FORWARDED' : 'DROPPED') + '</span><span>' + esc(stop < 0 ? 'The packet left the firewall.' : reason) + '</span></div><div class="callout note" style="margin-top:10px">' + icon('bulb') + '<span>' + esc(note) + '</span></div>';
        busy = false;
      });
    }
  };

  /* ---------------- 4. IPsec negotiator ---------------- */
  var VOPT = { ike: ['IKEv2', 'IKEv1'], enc: ['AES-256', 'AES-128', 'AES-256-GCM'], hash: ['SHA-256', 'SHA-384', 'SHA-1'], dh: ['14', '19', '20', '2'], p2: ['AES-256', 'AES-128', 'AES-256-GCM'], life: ['28800', '86400'] };
  var VPRE = {
    'All matching': {},
    'DH mismatch': { b: { dh: '19' } },
    'Wrong PSK': { b: { psk: 'Branch-Key-2' } },
    'Subnet mismatch': { b: { rem: '10.0.0.0/24' } },
    'Phase 2 mismatch': { b: { p2: 'AES-128' } },
    'Lifetime differs': { b: { life: '86400' } }
  };
  var VWHERE = { fgt: 'diagnose debug application ike -1 + diagnose debug enable', pan: 'less mp-log ikemgr.log / Monitor > Logs > System', sfos: 'tail -f /log/strongswan.log / Log viewer > VPN', snw: 'MONITOR | Logs > System Logs (VPN)' };
  FB.live.vpn = {
    title: 'IPsec tunnel negotiator', desc: 'Configure both ends of an IKEv2 tunnel and watch IKE_SA_INIT, IKE_AUTH and the Child SA succeed or fail with the real error.',
    run: function (el, vendor) {
      var v = pickV(vendor), busy = false;
      function side(id, t, d) {
        function sel(k) { return '<label>' + ({ ike: 'IKE version', enc: 'P1 encryption', hash: 'P1 integrity', dh: 'DH group', p2: 'P2 encryption', life: 'P1 lifetime (s)' })[k] + '<select data-k="' + k + '">' + VOPT[k].map(function (o) { return '<option>' + o + '</option>'; }).join('') + '</select></label>'; }
        return '<div class="panel" id="' + id + '"><b>' + t + '</b><div class="fields" style="margin-top:8px">' + sel('ike') + sel('enc') + sel('hash') + sel('dh') + sel('p2') + sel('life') +
          '<label>Pre-shared key<input data-k="psk" value="Branch-Key-1"></label><label>Local subnet<input data-k="loc" value="' + d[0] + '"></label><label>Remote subnet<input data-k="rem" value="' + d[1] + '"></label></div></div>';
      }
      el.innerHTML = '<div class="lab">' + vswitch(v) + '<div class="presets">' + Object.keys(VPRE).map(function (k) { return '<button class="btn sm" data-pre="' + esc(k) + '" type="button">' + esc(k) + '</button>'; }).join('') + '</div>' +
        '<div class="two">' + side('vA', 'HQ 203.0.113.5', ['10.0.0.0/16', '10.50.0.0/24']) + side('vB', 'Branch 198.51.100.2', ['10.50.0.0/24', '10.0.0.0/16']) + '</div>' +
        '<div class="row"><button class="btn p" id="vGo" type="button">' + icon('run') + 'Bring tunnel up</button></div>' +
        '<div class="panel"><svg class="labsvg" viewBox="0 0 360 120" id="vSvg"></svg></div><div id="vOut"></div></div>';
      function get(id) { var o = {}; FB.$$('[data-k]', $('#' + id, el)).forEach(function (x) { o[x.getAttribute('data-k')] = x.value.trim(); }); return o; }
      function setPre(name) {
        var base = { ike: 'IKEv2', enc: 'AES-256', hash: 'SHA-256', dh: '14', p2: 'AES-256', life: '28800', psk: 'Branch-Key-1' };
        [['vA', {}, ['10.0.0.0/16', '10.50.0.0/24']], ['vB', VPRE[name].b || {}, ['10.50.0.0/24', '10.0.0.0/16']]].forEach(function (s) {
          var o = Object.assign({}, base, { loc: s[2][0], rem: s[2][1] }, s[1]);
          FB.$$('[data-k]', $('#' + s[0], el)).forEach(function (x) { x.value = o[x.getAttribute('data-k')]; });
        });
        FB.$$('[data-pre]', el).forEach(function (b) { b.classList.toggle('p', b.getAttribute('data-pre') === name); });
      }
      function svg(msgs) {
        $('#vSvg', el).innerHTML = '<rect x="6" y="40" width="84" height="40" rx="10" fill="var(--brand2)"/><text x="48" y="64" text-anchor="middle" style="fill:#e6f5c8">HQ</text>' +
          '<rect x="270" y="40" width="84" height="40" rx="10" fill="var(--brand2)"/><text x="312" y="64" text-anchor="middle" style="fill:#e6f5c8">Branch</text>' + (msgs || '');
      }
      svg('');
      async function arrow(dir, label, ok) {
        var y = 60, x1 = dir > 0 ? 96 : 264, x2 = dir > 0 ? 264 : 96, n = FB.reduced ? 1 : 16, col = ok === false ? 'var(--bad)' : ok === 'enc' ? 'var(--enc)' : 'var(--ok)';
        for (var i = 0; i <= n; i++) {
          var x = x1 + (x2 - x1) * i / n;
          svg('<line x1="96" y1="60" x2="264" y2="60" stroke="var(--line)" stroke-width="2" stroke-dasharray="4 5"/><text x="180" y="30" text-anchor="middle">' + esc(label) + '</text><circle cx="' + x + '" cy="' + y + '" r="7" class="pk" style="fill:' + col + ';color:' + col + '"/>');
          await sleep(30);
        }
      }
      function line(cls, t) { $('#vLog', el).insertAdjacentHTML('beforeend', '<span class="' + cls + '">' + esc(t) + '</span>\n'); }
      FB.$$('[data-pre]', el).forEach(function (b) { b.addEventListener('click', function () { if (!busy) { setPre(b.getAttribute('data-pre')); $('#vOut', el).innerHTML = ''; svg(''); } }); });
      bindV(el, function (nv) { v = nv; });
      $('#vGo', el).addEventListener('click', async function () {
        if (busy) return; busy = true;
        var A = get('vA'), B = get('vB'), res = null, step = '';
        $('#vOut', el).innerHTML = '<div class="log" id="vLog"></div>';
        line('dim', '# IKE negotiation HQ 203.0.113.5 <-> Branch 198.51.100.2');
        if (A.ike !== B.ike) {
          line('', '> ' + A.ike + ' initiation sent to 198.51.100.2:500'); await arrow(1, A.ike + ' request', true);
          await sleep(500); line('bad', '! no response: the branch only speaks ' + B.ike + ' (timeout, retransmitting)');
          res = ['deny', 'IKE version mismatch', 'One side uses ' + A.ike + ' and the other ' + B.ike + '. Both ends must use the same IKE version.'];
        } else {
          line('', '> IKE_SA_INIT request: SA [' + A.enc + '/' + A.hash + '/DH' + A.dh + '], KE, Ni');
          await arrow(1, 'IKE_SA_INIT', true);
          if (A.enc !== B.enc || A.hash !== B.hash || A.dh !== B.dh) {
            var what = A.dh !== B.dh ? 'DH group ' + A.dh + ' vs ' + B.dh : (A.enc !== B.enc ? 'encryption ' + A.enc + ' vs ' + B.enc : 'integrity ' + A.hash + ' vs ' + B.hash);
            line('bad', '< IKE_SA_INIT response: N(NO_PROPOSAL_CHOSEN)'); await arrow(-1, 'NO_PROPOSAL_CHOSEN', false);
            res = ['deny', 'NO_PROPOSAL_CHOSEN (phase 1)', 'The phase 1 proposals share nothing in common: ' + what + '. Align the IKE proposals on both sides.'];
          } else {
            line('ok', '< IKE_SA_INIT response: SA [' + B.enc + '/' + B.hash + '/DH' + B.dh + '], KE, Nr'); await arrow(-1, 'IKE_SA_INIT', true);
            line('dim', '  keys derived; next messages are encrypted');
            line('', '> IKE_AUTH request: IDi, AUTH(PSK), SA [' + A.p2 + '], TSi ' + A.loc + ', TSr ' + A.rem);
            await arrow(1, 'IKE_AUTH (encrypted)', 'enc');
            if (A.psk !== B.psk) {
              line('bad', '< IKE_AUTH response: N(AUTHENTICATION_FAILED)'); await arrow(-1, 'AUTHENTICATION_FAILED', false);
              res = ['deny', 'AUTHENTICATION_FAILED', 'The pre-shared keys (or IDs) do not match. Re-enter the PSK on both sides.'];
            } else if (A.p2 !== B.p2) {
              line('ok', '  IKE SA established');
              line('bad', '< IKE_AUTH response: N(NO_PROPOSAL_CHOSEN) for the Child SA'); await arrow(-1, 'Child SA: NO_PROPOSAL_CHOSEN', false);
              res = ['deny', 'NO_PROPOSAL_CHOSEN (phase 2)', 'The IKE SA is up, but the phase 2 (ESP) proposals differ: ' + A.p2 + ' vs ' + B.p2 + '.'];
            } else if (A.loc !== B.rem || A.rem !== B.loc) {
              line('ok', '  IKE SA established');
              line('bad', '< IKE_AUTH response: N(TS_UNACCEPTABLE)'); await arrow(-1, 'TS_UNACCEPTABLE', false);
              res = ['deny', 'TS_UNACCEPTABLE', 'Traffic selectors must mirror each other. HQ sends ' + A.loc + ' <> ' + A.rem + ' but the branch expects ' + B.rem + ' <> ' + B.loc + '.'];
            } else {
              line('ok', '< IKE_AUTH response: IDr, AUTH, SA [' + B.p2 + '], TSi, TSr'); await arrow(-1, 'IKE_AUTH OK', 'enc');
              line('ok', '  IKE SA and Child SA established: ' + A.loc + ' === ' + A.rem);
              if (A.life !== B.life) line('dim', '  note: lifetimes differ (' + A.life + ' / ' + B.life + '); each side rekeys on its own timer. This does not stop IKEv2.');
              await arrow(1, 'ESP traffic', 'enc');
              res = ['allow', 'Tunnel up', 'Phase 1 and phase 2 succeeded. Now add routes and policies for the remote subnet.'];
            }
          }
        }
        $('#vOut', el).insertAdjacentHTML('afterbegin', '<div class="verdict ' + res[0] + '" style="margin-bottom:10px"><span class="stamp">' + (res[0] === 'allow' ? 'UP' : 'DOWN') + '</span><span><b>' + esc(res[1]) + '</b><br>' + esc(res[2]) + '</span></div>');
        $('#vOut', el).insertAdjacentHTML('beforeend', '<div class="callout note" style="margin-top:10px">' + icon('term') + '<span>Where to look on ' + esc(V[v].name) + ': <code>' + esc(VWHERE[v]) + '</code></span></div>');
        busy = false;
      });
      setPre('All matching');
    }
  };

  /* ---------------- 5. HA failover ---------------- */
  var PRE_T = { fgt: 'override', pan: 'preemptive', sfos: 'preemption', snw: 'preempt mode' };
  FB.live.ha = {
    title: 'HA failover simulator', desc: 'Break links, power off the primary, cut the heartbeat and toggle preemption. Watch roles and traffic move.',
    run: function (el, vendor) {
      var v = pickV(vendor), S = { power: true, link: true, hb: true, pre: false, act: 'A' }, log = [];
      el.innerHTML = '<div class="lab">' + vswitch(v) + '<div class="panel"><svg class="labsvg" viewBox="0 0 360 220" id="hSvg"></svg></div>' +
        '<div class="presets"><button class="btn sm" data-h="link" type="button">Fail WAN link on A</button><button class="btn sm" data-h="power" type="button">Power off A</button><button class="btn sm" data-h="hb" type="button">Cut heartbeat links</button><button class="btn sm" data-h="restore" type="button">Restore everything</button></div>' +
        '<label class="row" style="font-weight:600"><input type="checkbox" id="hPre" style="width:22px;height:22px"> <span id="hPreL"></span></label>' +
        '<div id="hV"></div><div class="log" id="hLog"></div></div>';
      function t() { var d = new Date(2026, 10, 24, 21, 42, 10 + log.length * 3); return d.toTimeString().slice(0, 8); }
      function add(msg, cls) { log.push('<span class="' + (cls || '') + '">' + t() + '  ' + esc(msg) + '</span>'); }
      function roles() {
        if (!S.power) return { A: 'off', B: 'active' };
        if (!S.hb) return { A: 'active', B: 'active' };
        if (!S.link) return { A: 'standby', B: 'active' };
        if (S.act === 'B' && !S.pre) return { A: 'standby', B: 'active' };
        return { A: 'active', B: 'standby' };
      }
      function draw() {
        var r = roles();
        S.act = r.A === 'active' && r.B !== 'active' ? 'A' : (r.B === 'active' && r.A !== 'active' ? 'B' : S.act);
        function box(x, n, role) {
          var col = role === 'active' ? 'var(--ok)' : role === 'off' ? 'var(--bad)' : 'var(--line)';
          return '<rect x="' + (x - 52) + '" y="88" width="104" height="46" rx="11" fill="var(--brand2)" stroke="' + col + '" stroke-width="3"/><text x="' + x + '" y="107" text-anchor="middle" style="fill:#e6f5c8">FW-' + n + '</text><text x="' + x + '" y="123" text-anchor="middle" style="fill:' + (role === 'active' ? '#c9f07a' : role === 'off' ? '#ff8b78' : '#9cb3aa') + '">' + role.toUpperCase() + '</text>';
        }
        function ln(x1, y1, x2, y2, on, broken) {
          return '<line x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '" stroke="' + (broken ? 'var(--bad)' : 'var(--line)') + '" stroke-width="3"' + (broken ? ' stroke-dasharray="3 6"' : '') + '/>' +
            (on ? '<line class="flowing" x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '"/>' : '');
        }
        var aOn = r.A === 'active', bOn = r.B === 'active';
        $('#hSvg', el).innerHTML =
          '<rect x="130" y="10" width="100" height="34" rx="10" fill="var(--surface2)" stroke="var(--line)"/><text x="180" y="31" text-anchor="middle">LAN switch</text>' +
          '<rect x="130" y="176" width="100" height="34" rx="10" fill="var(--surface2)" stroke="var(--line)"/><text x="180" y="197" text-anchor="middle">ISP router</text>' +
          ln(160, 44, 90, 88, aOn, !S.power) + ln(200, 44, 270, 88, bOn, false) +
          ln(90, 134, 160, 176, aOn && S.link, !S.link || !S.power) + ln(270, 134, 200, 176, bOn, false) +
          '<line x1="142" y1="104" x2="218" y2="104" stroke="' + (S.hb && S.power ? 'var(--enc)' : 'var(--bad)') + '" stroke-width="2.5" stroke-dasharray="' + (S.hb && S.power ? '2 5' : '3 6') + '"' + (S.hb && S.power ? ' class="hbeat"' : '') + '/>' +
          '<line x1="142" y1="118" x2="218" y2="118" stroke="' + (S.hb && S.power ? 'var(--enc)' : 'var(--bad)') + '" stroke-width="2.5" stroke-dasharray="' + (S.hb && S.power ? '2 5' : '3 6') + '"' + (S.hb && S.power ? ' class="hbeat"' : '') + '/>' +
          '<text x="180" y="98" text-anchor="middle" class="m">heartbeat</text>' + box(90, 'A', r.A) + box(270, 'B', r.B);
        var split = r.A === 'active' && r.B === 'active';
        $('#hV', el).innerHTML = split ? '<div class="verdict deny"><span class="stamp">SPLIT</span><span>Split brain: both units think they are active and fight over the same IPs. Always use two heartbeat links on separate paths.</span></div>'
          : '<div class="verdict allow"><span class="stamp">FW-' + S.act + '</span><span>FW-' + S.act + ' is forwarding traffic' + (S.act === 'B' ? ' after a failover. Existing sessions continue if session sync is on.' : '.') + '</span></div>';
        $('#hLog', el).innerHTML = log.slice(-12).join('\n') || '<span class="dim">Events appear here.</span>';
        $('#hPreL', el).textContent = 'Preemption (' + V[v].name + ': ' + PRE_T[v] + ')';
        $('#hPre', el).checked = S.pre;
      }
      el.addEventListener('click', function (e) {
        var b = e.target.closest('[data-h]'); if (!b) return;
        var k = b.getAttribute('data-h'), before = roles();
        if (k === 'link') { S.link = false; add('FW-A monitored interface port1 (WAN) link down', 'bad'); }
        if (k === 'power') { S.power = false; add('FW-A heartbeat lost (power off)', 'bad'); }
        if (k === 'hb') { S.hb = false; add('All heartbeat links down, peer not seen', 'bad'); }
        if (k === 'restore') { S.power = true; S.link = true; S.hb = true; add('FW-A and all links restored', 'ok'); }
        var after = roles();
        if (after.B === 'active' && before.B !== 'active') add('FW-B: becoming ACTIVE, sending gratuitous ARP', 'enc');
        if (after.A === 'active' && after.B === 'active') add('WARNING: both units active (split brain)', 'bad');
        if (k === 'restore') add(S.pre ? 'Preemption on: FW-A takes the active role back' : 'Preemption off: FW-' + (before.B === 'active' ? 'B stays active, FW-A joins as standby' : 'A remains active'), 'dim');
        draw();
      });
      $('#hPre', el).addEventListener('change', function (e) { S.pre = e.target.checked; add('Preemption ' + (S.pre ? 'enabled' : 'disabled'), 'dim'); draw(); });
      bindV(el, function (nv) { v = nv; draw(); });
      add('FW-A active, FW-B standby, config in sync', 'ok');
      draw();
    }
  };

  /* ---------------- 6. SD-WAN steering ---------------- */
  var SLA = { voice: ['Voice', 150, 30, 1], video: ['Video', 250, 50, 2], web: ['Web', 400, 999, 5], backup: ['Backup', 9999, 999, 100] };
  FB.live.sdwan = {
    title: 'SD-WAN link steering', desc: 'Move the latency, jitter and loss sliders for three links and see which link each application uses.',
    run: function (el) {
      var L = [{ n: 'Fibre', lat: 12, jit: 2, loss: 0 }, { n: 'Broadband', lat: 28, jit: 6, loss: 0.2 }, { n: 'LTE', lat: 65, jit: 18, loss: 0.5 }], app = 'voice', strat = 'cost', anim = null;
      el.innerHTML = '<div class="lab"><div class="panel"><div class="fields"><label>Application<select id="sA"><option value="voice">Voice (lat 150, jit 30, loss 1%)</option><option value="video">Video (250 / 50 / 2%)</option><option value="web">Web (400 ms, 5%)</option><option value="backup">Backup (best effort)</option></select></label>' +
        '<label>Strategy<select id="sS"><option value="cost">Lowest cost (SLA): first link in order that meets SLA</option><option value="best">Best quality: lowest latency</option></select></label></div></div>' +
        '<div class="panel"><svg class="labsvg" viewBox="0 0 360 150" id="sSvg"></svg></div><div class="grid" id="sL"></div><div id="sV"></div></div>';
      function ok(l) { var s = SLA[app]; return l.lat <= s[1] && l.jit <= s[2] && l.loss <= s[3]; }
      function pick() {
        if (strat === 'best') return L.reduce(function (b, l, i) { return (b < 0 || l.lat + l.loss * 40 < L[b].lat + L[b].loss * 40) ? i : b; }, -1);
        for (var i = 0; i < L.length; i++) if (ok(L[i])) return i;
        return -1;
      }
      function rows() {
        $('#sL', el).innerHTML = L.map(function (l, i) {
          function sl(k, max, step, unit) { return '<label>' + ({ lat: 'Latency', jit: 'Jitter', loss: 'Loss' })[k] + ' <b data-o="' + i + k + '">' + l[k] + unit + '</b><input type="range" min="0" max="' + max + '" step="' + step + '" value="' + l[k] + '" data-i="' + i + '" data-k="' + k + '"></label>'; }
          return '<div class="panel" data-row="' + i + '"><div class="row" style="justify-content:space-between"><b>' + (i + 1) + '. ' + l.n + '</b><span class="pill" data-s="' + i + '"></span></div>' + sl('lat', 300, 1, ' ms') + sl('jit', 80, 1, ' ms') + sl('loss', 15, 0.1, '%') + '</div>';
        }).join('');
      }
      function upd() {
        var c = pick(), s = SLA[app];
        L.forEach(function (l, i) {
          var p = $('[data-s="' + i + '"]', el), g = ok(l);
          p.className = 'pill ' + (g ? 'allow' : 'deny'); p.textContent = g ? 'SLA met' : 'SLA failed';
          $('[data-row="' + i + '"]', el).style.outline = i === c ? '3px solid var(--ok)' : 'none';
        });
        var ys = [30, 75, 120];
        var base = '<rect x="8" y="55" width="80" height="40" rx="10" fill="var(--surface2)" stroke="var(--line)"/><text x="48" y="79" text-anchor="middle">LAN</text><rect x="120" y="55" width="80" height="40" rx="10" fill="var(--brand2)"/><text x="160" y="79" text-anchor="middle" style="fill:#e6f5c8">SD-WAN</text><line x1="88" y1="75" x2="120" y2="75" stroke="var(--line)" stroke-width="3"/>' +
          L.map(function (l, i) { var g = ok(l); return '<line x1="200" y1="75" x2="262" y2="' + ys[i] + '" stroke="' + (i === c ? 'var(--ok)' : g ? 'var(--line)' : 'var(--bad)') + '" stroke-width="3"' + (g ? '' : ' stroke-dasharray="4 5"') + '/><rect x="262" y="' + (ys[i] - 15) + '" width="92" height="30" rx="9" fill="var(--surface2)" stroke="' + (i === c ? 'var(--ok)' : 'var(--line)') + '" stroke-width="2"/><text x="308" y="' + (ys[i] + 4) + '" text-anchor="middle">' + l.n + '</text>'; }).join('');
        var t0 = performance.now();
        cancelAnimationFrame(anim);
        (function fr(ts) {
          if (!el.isConnected) return;
          var dots = '';
          if (c > -1 && !FB.reduced) for (var k = 0; k < 3; k++) {
            var p = (((ts - t0) / 1400) + k / 3) % 1, x, y;
            if (p < .5) { x = 88 + 112 * (p / .5); y = 75; } else { var q = (p - .5) / .5; x = 200 + 62 * q; y = 75 + (ys[c] - 75) * q; }
            dots += '<circle cx="' + x + '" cy="' + y + '" r="4.5" style="fill:var(--ok)"/>';
          }
          $('#sSvg', el).innerHTML = base + dots;
          if (!FB.reduced) anim = requestAnimationFrame(fr);
        })(t0);
        $('#sV', el).innerHTML = c < 0 ? '<div class="verdict deny"><span class="stamp">NO SLA</span><span>No link meets the ' + s[0].toLowerCase() + ' SLA. Most firewalls then fall back to the best available or the implicit rule.</span></div>'
          : '<div class="verdict allow"><span class="stamp">' + esc(L[c].n.toUpperCase()) + '</span><span>' + esc(s[0]) + ' traffic uses ' + esc(L[c].n) + (strat === 'cost' ? ': the first link in priority order that meets the SLA.' : ': the best measured quality.') + '</span></div>';
      }
      rows(); upd();
      el.addEventListener('input', function (e) {
        var r = e.target.closest('input[type=range]'); if (!r) return;
        var i = +r.getAttribute('data-i'), k = r.getAttribute('data-k');
        L[i][k] = +r.value; $('[data-o="' + i + k + '"]', el).textContent = r.value + (k === 'loss' ? '%' : ' ms'); upd();
      });
      $('#sA', el).addEventListener('change', function (e) { app = e.target.value; upd(); });
      $('#sS', el).addEventListener('change', function (e) { strat = e.target.value; upd(); });
    }
  };

  /* ---------------- 7. Subnet calculator ---------------- */
  FB.live.cidr = {
    title: 'Subnet & object calculator', desc: 'Type an address with a prefix to get the network, mask, wildcard and host range, as used in address objects and rules.',
    run: function (el) {
      el.innerHTML = '<div class="lab"><div class="panel"><div class="fields"><label>Address / prefix<input id="cI" value="10.0.10.25/24" autocapitalize="off"></label><label>Is this IP inside?<input id="cT" value="10.0.10.200"></label></div>' +
        '<div class="presets" style="margin-top:10px">' + ['/8', '/16', '/24', '/27', '/30', '/32'].map(function (p) { return '<button class="btn sm" data-c="' + p + '" type="button">' + p + '</button>'; }).join('') + '</div></div>' +
        '<div class="panel"><div class="bits" id="cB"></div><p class="small muted" style="margin:8px 0 0">Coloured bits are the network part (the prefix); grey bits are host bits.</p></div><div class="kv" id="cK"></div><div id="cV"></div></div>';
      var bitsEl = $('#cB', el); bitsEl.innerHTML = new Array(33).join('<i></i>');
      var tm = [];
      function calc() {
        var raw = $('#cI', el).value.trim(), p = raw.split('/'), ip = ip2n(p[0]), bits = p[1] == null ? 32 : +p[1];
        if (isNaN(ip) || !(bits >= 0 && bits <= 32)) { $('#cK', el).innerHTML = '<div><span>Error</span><b>Use a.b.c.d/nn</b></div>'; return; }
        var mask = bits === 0 ? 0 : (0xFFFFFFFF << (32 - bits)) >>> 0, net = (ip & mask) >>> 0, bc = (net | (~mask >>> 0)) >>> 0;
        var hosts = bits >= 31 ? (bits === 32 ? 1 : 2) : Math.pow(2, 32 - bits) - 2;
        var first = bits >= 31 ? net : net + 1, last = bits >= 31 ? bc : bc - 1;
        var priv = inNet(n2ip(ip), '10.0.0.0/8') || inNet(n2ip(ip), '172.16.0.0/12') || inNet(n2ip(ip), '192.168.0.0/16');
        var doc = inNet(n2ip(ip), '192.0.2.0/24') || inNet(n2ip(ip), '198.51.100.0/24') || inNet(n2ip(ip), '203.0.113.0/24');
        var kv = [['Network', n2ip(net) + '/' + bits], ['Subnet mask', n2ip(mask)], ['Wildcard', n2ip(~mask >>> 0)], ['Broadcast', bits >= 31 ? 'n/a' : n2ip(bc)], ['First host', n2ip(first)], ['Last host', n2ip(last)], ['Usable hosts', hosts.toLocaleString('en-US')], ['Type', priv ? 'Private (RFC 1918)' : doc ? 'Documentation range' : 'Public']];
        $('#cK', el).innerHTML = kv.map(function (x) { return '<div class="fade-in"><span>' + x[0] + '</span><b>' + esc(x[1]) + '</b></div>'; }).join('');
        tm.forEach(clearTimeout); tm = [];
        var is = bitsEl.children;
        for (var i = 0; i < 32; i++) is[i].classList.remove('n');
        for (var j = 0; j < bits; j++) (function (j) { tm.push(setTimeout(function () { is[j].classList.add('n'); }, FB.reduced ? 0 : j * 18)); })(j);
        var t = $('#cT', el).value.trim();
        if (t && !isNaN(ip2n(t))) {
          var inside = ((ip2n(t) & mask) >>> 0) === net;
          $('#cV', el).innerHTML = '<div class="verdict ' + (inside ? 'allow' : 'deny') + '"><span class="stamp">' + (inside ? 'INSIDE' : 'OUTSIDE') + '</span><span>' + esc(t) + (inside ? ' matches ' : ' does not match ') + esc(n2ip(net) + '/' + bits) + '. A rule using this object would ' + (inside ? '' : 'not ') + 'match it.</span></div>';
        } else $('#cV', el).innerHTML = '';
      }
      el.addEventListener('input', calc);
      el.addEventListener('click', function (e) { var b = e.target.closest('[data-c]'); if (!b) return; var i = $('#cI', el); i.value = i.value.split('/')[0] + b.getAttribute('data-c'); calc(); });
      calc();
    }
  };

  /* ---------------- 8. Quiz ---------------- */
  FB.live.quiz = {
    title: 'Firewall quiz', desc: 'Fifteen questions across concepts and all four vendors, with explanations.',
    run: function (el) {
      var qs = FB.quiz.slice().sort(function () { return Math.random() - .5; }), i = 0, score = 0;
      function show() {
        if (i >= qs.length) {
          var pct = Math.round(score / qs.length * 100);
          el.innerHTML = '<div class="lab"><div class="verdict ' + (pct >= 60 ? 'allow' : 'deny') + '"><span class="stamp">' + score + '/' + qs.length + '</span><span>' + (pct >= 80 ? 'Excellent: you read firewalls fluently.' : pct >= 60 ? 'Good: review the topics you missed.' : 'Keep going: the animations in each topic will help.') + '</span></div><button class="btn p" type="button" id="qR">' + icon('restart') + 'Try again</button></div>';
          $('#qR', el).addEventListener('click', function () { qs.sort(function () { return Math.random() - .5; }); i = 0; score = 0; show(); });
          return;
        }
        var q = qs[i];
        el.innerHTML = '<div class="lab"><div class="row" style="justify-content:space-between"><b>Question ' + (i + 1) + ' of ' + qs.length + '</b><span class="tag">Score ' + score + '</span></div><div class="meter"><i style="width:' + (i / qs.length * 100) + '%"></i></div>' +
          '<div class="panel"><p style="margin:0 0 10px;font-weight:600">' + esc(q[0]) + '</p><div class="opts">' + q[1].map(function (o, j) { return '<button class="opt" type="button" data-j="' + j + '">' + esc(o) + '</button>'; }).join('') + '</div><div id="qE"></div></div></div>';
        el.querySelector('.opts').addEventListener('click', function (e) {
          var b = e.target.closest('[data-j]'); if (!b || el.querySelector('.opt.right')) return;
          var j = +b.getAttribute('data-j'), right = j === q[2];
          if (right) score++;
          FB.$$('.opt', el).forEach(function (o, k) { if (k === q[2]) o.classList.add('right'); else if (k === j) o.classList.add('wrong'); o.disabled = true; });
          $('#qE', el).innerHTML = '<div class="callout ' + (right ? 'tip' : 'warn') + '" style="margin-top:10px">' + icon(right ? 'shield' : 'alert') + '<span><b>' + (right ? 'Correct.' : 'Not quite.') + '</b> ' + esc(q[3]) + '</span></div><div class="row" style="margin-top:10px"><button class="btn p" id="qN" type="button">Next ' + icon('right') + '</button></div>';
          $('#qN', el).addEventListener('click', function () { i++; show(); });
        });
      }
      show();
    }
  };

  FB.labOrder = ['policy', 'nat', 'flow', 'vpn', 'ha', 'sdwan', 'cidr', 'quiz'];
})();
