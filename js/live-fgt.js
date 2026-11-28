/* FortiGate live labs: GUI-style forms that compute results and show the matching CLI */
(function () {
  'use strict';
  var esc = FB.esc, icon = FB.icon, $ = FB.$;

  function ip2n(ip) {
    var p = String(ip).trim().split('.');
    if (p.length !== 4) return NaN;
    var n = 0;
    for (var i = 0; i < 4; i++) { var x = +p[i]; if (!/^\d+$/.test(p[i]) || x > 255) return NaN; n = n * 256 + x; }
    return n;
  }
  function parseNet(s) {
    var p = String(s).trim().split('/'), ip = ip2n(p[0]), bits = p[1] == null ? 32 : +p[1];
    if (isNaN(ip) || !(bits >= 0 && bits <= 32)) return null;
    var mask = bits === 0 ? 0 : (0xFFFFFFFF << (32 - bits)) >>> 0;
    return { ip: ip, bits: bits, mask: mask, net: (ip & mask) >>> 0 };
  }
  function inNet(ip, net) { var n = parseNet(net), a = ip2n(ip); return !!n && !isNaN(a) && ((a & n.mask) >>> 0) === n.net; }
  function n2ip(n) { return [n >>> 24, (n >>> 16) & 255, (n >>> 8) & 255, n & 255].join('.'); }
  function maskStr(bits) { return n2ip(bits === 0 ? 0 : (0xFFFFFFFF << (32 - bits)) >>> 0); }
  function verdict(ok, stamp, msg) { return '<div class="verdict ' + (ok ? 'allow' : 'deny') + '"><span class="stamp">' + esc(stamp) + '</span><span>' + msg + '</span></div>'; }
  function cli(txt) { return '<div class="log" style="margin-top:10px"><span class="dim">Equivalent CLI</span>\n' + esc(txt) + '</div>'; }
  function bar(t) { return '<div class="row" style="justify-content:space-between;margin-bottom:8px"><b>' + esc(t) + '</b><span class="tag">FortiOS GUI</span></div>'; }
  function sel(id, label, opts, val) {
    return '<label>' + label + '<select id="' + id + '">' + opts.map(function (o) { var v = Array.isArray(o) ? o[0] : o, t = Array.isArray(o) ? o[1] : o; return '<option value="' + esc(v) + '"' + (String(v) === String(val) ? ' selected' : '') + '>' + esc(t) + '</option>'; }).join('') + '</select></label>';
  }
  function inp(id, label, val) { return '<label>' + label + '<input id="' + id + '" value="' + esc(val) + '" autocapitalize="off" autocomplete="off"></label>'; }
  function val(el, id) { return $('#' + id, el).value.trim(); }

  /* 1. Interface, VLAN, DHCP */
  FB.live.fgt_intf = {
    title: 'FortiGate interface & DHCP builder', desc: 'Fill in the Network > Interfaces form, see validation and the CLI it creates, and test whether a client gets a lease.',
    run: function (el) {
      el.innerHTML = '<div class="lab"><div class="panel">' + bar('Network > Interfaces > Create New') + '<div class="fields">' +
        inp('iName', 'Name', 'vlan20') + inp('iVid', 'VLAN ID', '20') + sel('iPar', 'Interface', ['port2', 'port3', 'lag1'], 'port2') +
        inp('iIp', 'IP / netmask (CIDR)', '10.20.0.1/24') + sel('iRole', 'Role', ['lan', 'wan', 'dmz'], 'lan') +
        inp('iS', 'DHCP start', '10.20.0.100') + inp('iE', 'DHCP end', '10.20.0.200') + inp('iC', 'Client test IP', '10.20.0.150') + '</div>' +
        '<div class="presets" style="margin-top:10px">' + ['ping', 'https', 'ssh', 'http', 'telnet'].map(function (a) { return '<button type="button" class="btn sm" data-a="' + a + '" aria-pressed="' + (a === 'ping') + '">' + a + '</button>'; }).join('') + '</div>' +
        '<p class="small muted" style="margin:6px 0 0">Administrative access: tap services to toggle.</p></div><div id="iOut"></div></div>';
      var acc = { ping: true };
      function upd() {
        var n = parseNet(val(el, 'iIp')), s = ip2n(val(el, 'iS')), e = ip2n(val(el, 'iE')), c = val(el, 'iC'), vid = +val(el, 'iVid'), role = val(el, 'iRole'), msgs = [], good = true;
        if (!n) { $('#iOut', el).innerHTML = verdict(false, 'ERROR', 'Enter the address as a.b.c.d/nn, for example 10.20.0.1/24.'); return; }
        if (!(vid >= 1 && vid <= 4094)) { msgs.push('VLAN ID must be 1-4094.'); good = false; }
        if (isNaN(s) || isNaN(e) || s > e) { msgs.push('DHCP range is invalid.'); good = false; }
        else if (!inNet(n2ip(s), val(el, 'iIp')) || !inNet(n2ip(e), val(el, 'iIp'))) { msgs.push('DHCP range is outside ' + n2ip(n.net) + '/' + n.bits + '.'); good = false; }
        else if (ip2n(c) >= s && ip2n(c) <= e) msgs.push('Client ' + esc(c) + ' is inside the pool, so it can lease an address.');
        else msgs.push('Client ' + esc(c) + ' is outside the pool; it would need a static address or reservation.');
        if (role === 'wan' && (acc.http || acc.telnet || acc.ssh)) msgs.push('Warning: insecure management services on a WAN interface.');
        if (acc.telnet || acc.http) msgs.push('Warning: http and telnet are clear text; prefer https and ssh.');
        var a = Object.keys(acc).filter(function (k) { return acc[k]; }).join(' ');
        var txt = 'config system interface\n    edit "' + val(el, 'iName') + '"\n        set vdom "root"\n        set interface "' + val(el, 'iPar') + '"\n        set vlanid ' + vid + '\n        set ip ' + n2ip(n.ip) + ' ' + maskStr(n.bits) + '\n        set allowaccess ' + a + '\n        set role ' + role + '\n    next\nend';
        $('#iOut', el).innerHTML = verdict(good, good ? 'VALID' : 'FIX', msgs.join(' ')) + cli(txt);
      }
      el.addEventListener('input', upd);
      el.addEventListener('click', function (e) { var b = e.target.closest('[data-a]'); if (!b) return; var k = b.getAttribute('data-a'); acc[k] = !acc[k]; b.setAttribute('aria-pressed', !!acc[k]); upd(); });
      upd();
    }
  };

  /* 2. Routing table lookup */
  FB.live.fgt_routing = {
    title: 'FortiGate route lookup', desc: 'Edit the routing table, then look up a destination: longest prefix wins, then administrative distance, then priority.',
    run: function (el) {
      var R = [
        { p: '0.0.0.0/0', gw: '203.0.113.1', dev: 'port1', ad: 10, pr: 1, t: 'static' },
        { p: '10.0.0.0/16', gw: 'direct', dev: 'port2', ad: 0, pr: 0, t: 'connected' },
        { p: '10.50.0.0/24', gw: 'tunnel', dev: 'to-branch', ad: 10, pr: 1, t: 'static' },
        { p: '10.50.0.0/24', gw: '10.0.0.2', dev: 'port2', ad: 110, pr: 0, t: 'ospf' },
        { p: '10.50.0.0/16', gw: '192.0.2.9', dev: 'port3', ad: 20, pr: 0, t: 'bgp' }
      ];
      el.innerHTML = '<div class="lab"><div class="panel">' + bar('Dashboard > Network > Routing') + '<div class="fields">' + inp('rD', 'Destination IP', '10.50.0.25') + '</div>' +
        '<div class="presets" style="margin-top:8px">' + [['Branch host', '10.50.0.25'], ['Other branch /16', '10.50.9.9'], ['HQ LAN', '10.0.4.4'], ['Internet', '198.51.100.20']].map(function (x) { return '<button type="button" class="btn sm" data-d="' + x[1] + '">' + x[0] + '</button>'; }).join('') + '</div></div>' +
        '<div class="panel"><b>Routing table</b><div class="rules" id="rT" style="margin-top:8px"></div><div class="row" style="margin-top:8px"><button class="btn sm" type="button" id="rX">Remove the OSPF route</button><button class="btn sm" type="button" id="rY">Reset</button></div></div><div id="rO"></div></div>';
      function draw() {
        $('#rT', el).innerHTML = R.map(function (r, i) { return '<div class="rule" data-r="' + i + '"><div class="id">' + r.t[0].toUpperCase() + '</div><div><b>' + r.p + '</b><span>via ' + r.gw + ' · ' + r.dev + ' · AD ' + r.ad + ' · prio ' + r.pr + '</span></div></div>'; }).join('');
      }
      function look() {
        var d = val(el, 'rD'); draw();
        if (isNaN(ip2n(d))) { $('#rO', el).innerHTML = verdict(false, 'ERROR', 'Enter a valid IPv4 address.'); return; }
        var m = R.map(function (r, i) { return { r: r, i: i }; }).filter(function (x) { return inNet(d, x.r.p); });
        if (!m.length) { $('#rO', el).innerHTML = verdict(false, 'NO ROUTE', 'Nothing matches, so the packet is dropped (debug flow: "no route").'); return; }
        m.sort(function (a, b) { return parseNet(b.r.p).bits - parseNet(a.r.p).bits || a.r.ad - b.r.ad || a.r.pr - b.r.pr; });
        var w = m[0];
        FB.$$('.rule', el).forEach(function (x) { x.classList.remove('hit', 'allow'); });
        var row = $('[data-r="' + w.i + '"]', el); if (row) row.classList.add('hit', 'allow');
        var why = m.length === 1 ? 'Only one route matches.' : (parseNet(m[1].r.p).bits < parseNet(w.r.p).bits ? 'It has the longest prefix (/' + parseNet(w.r.p).bits + ').' : 'Equal prefix length, so the lowest distance (' + w.r.ad + ') won.');
        $('#rO', el).innerHTML = verdict(true, w.r.dev.toUpperCase(), esc(d) + ' leaves via ' + esc(w.r.dev) + (w.r.gw !== 'direct' && w.r.gw !== 'tunnel' ? ' to gateway ' + esc(w.r.gw) : '') + '. ' + why) +
          cli('get router info routing-table details ' + d + '\n\nRouting entry for ' + w.r.p + '\n  Known via "' + w.r.t + '", distance ' + w.r.ad + ', metric 0\n  via ' + w.r.gw + ', ' + w.r.dev);
      }
      el.addEventListener('input', look);
      el.addEventListener('click', function (e) {
        var b = e.target.closest('[data-d]'); if (b) { $('#rD', el).value = b.getAttribute('data-d'); look(); }
        if (e.target.closest('#rX')) { R = R.filter(function (r) { return r.t !== 'ospf'; }); look(); }
        if (e.target.closest('#rY')) { R = [{ p: '0.0.0.0/0', gw: '203.0.113.1', dev: 'port1', ad: 10, pr: 1, t: 'static' }, { p: '10.0.0.0/16', gw: 'direct', dev: 'port2', ad: 0, pr: 0, t: 'connected' }, { p: '10.50.0.0/24', gw: 'tunnel', dev: 'to-branch', ad: 10, pr: 1, t: 'static' }, { p: '10.50.0.0/24', gw: '10.0.0.2', dev: 'port2', ad: 110, pr: 0, t: 'ospf' }, { p: '10.50.0.0/16', gw: '192.0.2.9', dev: 'port3', ad: 20, pr: 0, t: 'bgp' }]; look(); }
      });
      look();
    }
  };

  /* 3. User auth in policy */
  FB.live.fgt_auth = {
    title: 'FortiGate identity policy', desc: 'Log a user in through a directory source and see which identity-based policy they match.',
    run: function (el) {
      var USERS = { alice: { pw: 'pass1', src: 'AD', groups: ['Staff', 'VPN-Users'] }, bob: { pw: 'pass2', src: 'AD', groups: ['Staff'] }, carol: { pw: 'pass3', src: 'RADIUS', groups: ['Admins'] } };
      var POL = [['1', 'Admin-to-Mgmt', 'Admins', 'ssh/10.0.99.0/24', 'accept'], ['2', 'VPN-to-Apps', 'VPN-Users', 'https/10.0.20.0/24', 'accept'], ['3', 'Staff-Web', 'Staff', 'https/any', 'accept']];
      el.innerHTML = '<div class="lab"><div class="panel">' + bar('User & Authentication > Test') + '<div class="fields">' + inp('uU', 'Username', 'alice') + inp('uP', 'Password', 'pass1') +
        sel('uS', 'Wants to reach', [['https/10.0.20.0/24', 'https to apps 10.0.20.0/24'], ['ssh/10.0.99.0/24', 'ssh to management 10.0.99.0/24'], ['https/any', 'https to internet']], 'https/10.0.20.0/24') + '</div>' +
        '<div class="row" style="margin-top:10px"><button class="btn p" id="uGo" type="button">' + icon('send') + 'Authenticate</button></div><p class="small muted" style="margin:6px 0 0">Try alice/pass1, bob/pass2, carol/pass3. Wrong passwords fail.</p></div>' +
        '<div class="panel"><b>Identity policies</b><div class="rules" style="margin-top:8px">' + POL.map(function (p) { return '<div class="rule" data-p="' + p[0] + '"><div class="id">' + p[0] + '</div><div><b>' + p[1] + '</b><span>group ' + p[2] + ' · ' + p[3] + '</span></div></div>'; }).join('') + '</div></div><div id="uO"></div></div>';
      $('#uGo', el).addEventListener('click', function () {
        var u = USERS[val(el, 'uU').toLowerCase()], svc = val(el, 'uS'); FB.$$('.rule', el).forEach(function (x) { x.classList.remove('hit', 'allow', 'miss'); });
        if (!u || u.pw !== val(el, 'uP')) { $('#uO', el).innerHTML = verdict(false, 'AUTH FAIL', 'The directory rejected the credentials, so no identity is attached to the session.') + cli('diagnose test authserver ldap AD ' + val(el, 'uU') + ' <password>\nauthenticate \'' + val(el, 'uU') + '\' against \'AD\' failed!'); return; }
        var hit = null;
        POL.forEach(function (p) { if (!hit && u.groups.indexOf(p[2]) > -1 && (p[3] === svc || (p[3] === 'https/any' && svc.indexOf('https/') === 0))) hit = p; });
        POL.forEach(function (p) { var r = $('[data-p="' + p[0] + '"]', el); if (hit && p[0] === hit[0]) r.classList.add('hit', 'allow'); else r.classList.add('miss'); });
        $('#uO', el).innerHTML = (hit ? verdict(true, 'POLICY ' + hit[0], esc(val(el, 'uU')) + ' (' + u.src + ', groups ' + u.groups.join(', ') + ') matched "' + hit[1] + '".') : verdict(false, 'DENY', esc(val(el, 'uU')) + ' authenticated but is in groups ' + esc(u.groups.join(', ')) + ', which no policy allows for this service.')) +
          cli('diagnose firewall auth list\n' + val(el, 'uU') + ', 10.0.10.25\n    type: fw-auth, id: 0, duration: 12, idled: 3\n    server: ' + u.src + '\n    packets: in 0 out 0, bytes: in 0 out 0\n    group_id: ' + u.groups.join(', '));
      });
    }
  };

  /* 4. Remote access + ZTNA */
  FB.live.fgt_remote = {
    title: 'FortiGate remote access & ZTNA check', desc: 'Connect a remote user and see which checks pass: credentials, MFA, device posture tag and application rule.',
    run: function (el) {
      el.innerHTML = '<div class="lab"><div class="panel">' + bar('VPN > IPsec Tunnels / Policy & Objects > ZTNA') + '<div class="fields">' +
        sel('zG', 'User group', ['VPN-Users', 'Contractors', 'none'], 'VPN-Users') + sel('zM', 'MFA token', [['yes', 'FortiToken entered'], ['no', 'No token']], 'yes') +
        sel('zP', 'Device posture (EMS tag)', ['Managed-Compliant', 'Unmanaged', 'AV-Outdated'], 'Managed-Compliant') + sel('zA', 'Application', [['crm', 'CRM (needs Managed-Compliant)'], ['wiki', 'Wiki (any tag)'], ['db', 'Database (VPN-Users + Managed-Compliant)']], 'crm') + '</div>' +
        '<div class="row" style="margin-top:10px"><button class="btn p" id="zGo" type="button">' + icon('send') + 'Connect</button></div></div><div id="zO"></div></div>';
      $('#zGo', el).addEventListener('click', function () {
        var g = val(el, 'zG'), m = val(el, 'zM') === 'yes', p = val(el, 'zP'), a = val(el, 'zA'), steps = [];
        steps.push([g !== 'none', 'Group membership', g !== 'none' ? 'member of ' + g : 'no matching user group']);
        steps.push([m, 'MFA', m ? 'token accepted' : 'token missing']);
        var needP = a === 'crm' || a === 'db', pOk = !needP || p === 'Managed-Compliant';
        steps.push([pOk, 'Posture tag', needP ? (pOk ? 'tag ' + p + ' accepted' : 'tag ' + p + ' not allowed for this app') : 'not required']);
        var gOk = a !== 'db' || g === 'VPN-Users';
        steps.push([gOk, 'Application rule', gOk ? 'rule allows ' + a : 'rule requires VPN-Users']);
        var ok = steps.every(function (s) { return s[0]; });
        $('#zO', el).innerHTML = '<div class="panel"><div class="rules">' + steps.map(function (s, i) { return '<div class="rule ' + (s[0] ? 'hit allow' : 'hit deny') + '"><div class="id">' + (i + 1) + '</div><div><b>' + s[1] + '</b><span>' + esc(s[2]) + '</span></div><div class="act"><span class="pill ' + (s[0] ? 'allow' : 'deny') + '">' + (s[0] ? 'PASS' : 'FAIL') + '</span></div></div>'; }).join('') + '</div></div>' +
          verdict(ok, ok ? 'ACCESS' : 'BLOCKED', ok ? 'Access to ' + esc(a) + ' is granted.' : 'The first failed check stops the connection.');
      });
    }
  };

  /* 5. Shaping & DoS */
  FB.live.fgt_shaping = {
    title: 'FortiGate shaping & DoS threshold', desc: 'Set a shaper and a SYN-flood threshold, then change the traffic and see what is allowed, shaped or blocked.',
    run: function (el) {
      el.innerHTML = '<div class="lab"><div class="panel">' + bar('Policy & Objects > Traffic Shapers / DoS Policy') + '<div class="fields">' +
        '<label>Guaranteed/max bandwidth <b id="bV">20 Mbps</b><input id="bC" type="range" min="1" max="100" value="20"></label>' +
        '<label>Demand from 4 users <b id="dV">60 Mbps</b><input id="bD" type="range" min="0" max="200" value="60"></label>' +
        sel('bT', 'Shaper type', [['shared', 'Shared (all users together)'], ['perip', 'Per-IP (each user capped)']], 'shared') +
        '<label>SYN rate <b id="sV">500 /s</b><input id="sR" type="range" min="0" max="10000" step="100" value="500"></label>' +
        '<label>DoS threshold <b id="tV">2000 /s</b><input id="sT" type="range" min="100" max="10000" step="100" value="2000"></label>' + sel('sA', 'DoS action', ['monitor', 'block'], 'block') + '</div></div><div id="bO"></div></div>';
      function upd() {
        var cap = +val(el, 'bC'), dem = +val(el, 'bD'), t = val(el, 'bT'), syn = +val(el, 'sR'), th = +val(el, 'sT'), act = val(el, 'sA');
        $('#bV', el).textContent = cap + ' Mbps'; $('#dV', el).textContent = dem + ' Mbps'; $('#sV', el).textContent = syn + ' /s'; $('#tV', el).textContent = th + ' /s';
        var each = dem / 4, got = t === 'shared' ? Math.min(dem, cap) : 4 * Math.min(each, cap);
        var over = syn > th, blocked = over && act === 'block';
        $('#bO', el).innerHTML = verdict(got >= dem, got >= dem ? 'FULL' : 'SHAPED', 'Users asked for ' + dem + ' Mbps and get ' + Math.round(got * 10) / 10 + ' Mbps (' + (t === 'shared' ? 'one shared cap of ' + cap : 'cap of ' + cap + ' each') + ').') +
          '<div style="height:10px"></div>' + verdict(!blocked, over ? (blocked ? 'BLOCKED' : 'LOGGED') : 'NORMAL', over ? 'SYN rate ' + syn + '/s exceeds ' + th + '/s; action is ' + act + (blocked ? ', so new SYNs are dropped.' : ', so it is only logged.') : 'SYN rate is under the threshold, so no anomaly fires.') +
          cli('config firewall DoS-policy\n    edit 1\n        config anomaly\n            edit "tcp_syn_flood"\n                set status enable\n                set action ' + act + '\n                set threshold ' + th + '\n            next\n        end\n    next\nend');
      }
      el.addEventListener('input', upd); upd();
    }
  };

  /* 6. Logging */
  FB.live.fgt_log = {
    title: 'FortiGate log viewer', desc: 'Pick a logging mode per policy, generate traffic and filter Forward Traffic like the GUI does.',
    run: function (el) {
      var POL = { 1: 'LAN-Web', 2: 'LAN-DNS', 0: 'implicit deny' }, rows = [];
      el.innerHTML = '<div class="lab"><div class="panel">' + bar('Log & Report > Forward Traffic') + '<div class="fields">' + sel('lM', 'Policy 1 logging', [['utm', 'Security events only'], ['all', 'All sessions'], ['disable', 'Disabled']], 'all') +
        sel('lF', 'Filter by policy ID', [['', 'All'], ['1', '1 LAN-Web'], ['2', '2 LAN-DNS'], ['0', '0 implicit deny']], '') + '</div><div class="presets" style="margin-top:8px"><button class="btn sm" type="button" data-t="web">Browse web</button><button class="btn sm" type="button" data-t="dns">DNS query</button><button class="btn sm" type="button" data-t="ssh">Blocked SSH</button><button class="btn sm" type="button" data-t="clr">Clear</button></div></div><div id="lO"></div></div>';
      function draw() {
        var f = val(el, 'lF'), r = rows.filter(function (x) { return f === '' || String(x.id) === f; });
        $('#lO', el).innerHTML = '<div class="log">' + (r.length ? r.map(function (x) { return '<span class="' + (x.act === 'accept' ? 'ok' : 'bad') + '">' + esc(x.txt) + '</span>'; }).join('\n') : '<span class="dim">No log entries. Generate traffic above, then check the logging mode if nothing appears.</span>') + '</div>';
      }
      el.addEventListener('change', draw);
      el.addEventListener('click', function (e) {
        var b = e.target.closest('[data-t]'); if (!b) return; var t = b.getAttribute('data-t');
        if (t === 'clr') { rows = []; draw(); return; }
        var m = val(el, 'lM'), n = rows.length + 1, id = t === 'web' ? 1 : t === 'dns' ? 2 : 0, act = id === 0 ? 'deny' : 'accept', dst = t === 'web' ? '198.51.100.20 dstport=443' : t === 'dns' ? '192.0.2.53 dstport=53' : '10.0.20.10 dstport=22';
        if (id === 1 && m === 'disable') { draw(); return; }
        if (id === 1 && m === 'utm') { draw(); $('#lO', el).insertAdjacentHTML('beforeend', '<div class="callout tip" style="margin-top:8px">' + icon('bulb') + '<span>Policy 1 is set to "Security events only": a clean web session creates no traffic log. Switch to All sessions.</span></div>'); return; }
        rows.push({ id: id, act: act, txt: 'date=2026-11-24 time=21:4' + (n % 10) + ':0' + (n % 10) + ' type="traffic" subtype="forward" srcip=10.0.10.25 dstip=' + dst + ' policyid=' + id + ' policyname="' + POL[id] + '" action="' + act + '" duration=' + (act === 'accept' ? 12 : 0) + ' sentbyte=' + (act === 'accept' ? 4210 : 0) });
        draw();
      });
      draw();
    }
  };

  /* 7. Fabric / FortiGuard licences */
  FB.live.fgt_fabric = {
    title: 'FortiGuard licence & feature check', desc: 'Toggle which subscriptions are active and see which security features keep working.',
    run: function (el) {
      var L = { fortiguard: true, ips: true, av: true, web: true, app: true, sandbox: false };
      var NAMES = { fortiguard: 'FortiCare support', ips: 'IPS', av: 'Antivirus', web: 'Web filter', app: 'Application control', sandbox: 'FortiSandbox cloud' };
      el.innerHTML = '<div class="lab"><div class="panel">' + bar('System > FortiGuard') + '<div class="presets" style="flex-wrap:wrap">' + Object.keys(NAMES).map(function (k) { return '<button type="button" class="btn sm" data-k="' + k + '" aria-pressed="' + L[k] + '">' + NAMES[k] + '</button>'; }).join('') + '</div></div><div id="fO"></div></div>';
      function upd() {
        var F = [['IPS signature updates', L.ips], ['Antivirus updates', L.av], ['Web filter ratings', L.web], ['Application Control signatures', L.app], ['Cloud sandbox submission', L.sandbox && L.av], ['Firmware downloads & support', L.fortiguard]];
        var okc = F.filter(function (f) { return f[1]; }).length;
        $('#fO', el).innerHTML = '<div class="panel"><div class="rules">' + F.map(function (f) { return '<div class="rule hit ' + (f[1] ? 'allow' : 'deny') + '"><div class="id">' + (f[1] ? '✓' : '✗') + '</div><div><b>' + f[0] + '</b><span>' + (f[1] ? 'active' : 'unlicensed or unavailable') + '</span></div></div>'; }).join('') + '</div></div>' +
          verdict(okc === F.length, okc + '/' + F.length, okc === F.length ? 'All features are licensed and updating.' : 'Without a licence, signatures stop updating and web filter lookups fail. Policies using them may block or pass traffic depending on the profile\'s failure setting.') +
          cli('diagnose autoupdate versions\nexecute update-now');
      }
      el.addEventListener('click', function (e) { var b = e.target.closest('[data-k]'); if (!b) return; var k = b.getAttribute('data-k'); L[k] = !L[k]; b.setAttribute('aria-pressed', L[k]); upd(); });
      upd();
    }
  };

  /* 8. Hardening score */
  FB.live.fgt_admin = {
    title: 'FortiGate hardening checklist', desc: 'Tick the settings you have applied and get a score with the CLI for what is missing.',
    run: function (el) {
      var C = [
        ['mfa', 'MFA on every admin account', 3, 'config system admin\n    edit "<name>"\n        set two-factor fortitoken\n    next\nend'],
        ['trust', 'Trusted hosts on admin accounts', 3, 'config system admin\n    edit "<name>"\n        set trusthost1 10.0.0.0 255.255.255.0\n    next\nend'],
        ['wan', 'No management services on WAN', 3, 'config system interface\n    edit "port1"\n        set allowaccess ping\n    next\nend'],
        ['cleartext', 'http and telnet disabled', 2, 'config system interface\n    edit "port2"\n        set allowaccess https ssh ping\n    next\nend'],
        ['timeout', 'Short admin timeout', 1, 'config system global\n    set admintimeout 15\nend'],
        ['backup', 'Backup taken before changes', 2, 'execute backup config tftp backup.conf 10.0.0.5'],
        ['fw', 'Firmware on a supported, patched release', 3, 'execute restore image tftp <file> <server>'],
        ['log', 'Logging to FortiAnalyzer or syslog', 2, 'config log syslogd setting\n    set status enable\n    set server 10.0.0.60\nend']
      ], on = {};
      el.innerHTML = '<div class="lab"><div class="panel">' + bar('System > Administrators / Settings') + '<div class="presets" style="flex-wrap:wrap">' + C.map(function (c) { return '<button type="button" class="btn sm" data-c="' + c[0] + '" aria-pressed="false">' + c[1] + '</button>'; }).join('') + '</div></div><div id="aO"></div></div>';
      function upd() {
        var tot = C.reduce(function (a, c) { return a + c[2]; }, 0), got = C.reduce(function (a, c) { return a + (on[c[0]] ? c[2] : 0); }, 0), pct = Math.round(got / tot * 100);
        var miss = C.filter(function (c) { return !on[c[0]]; });
        $('#aO', el).innerHTML = '<div class="meter"><i style="width:' + pct + '%"></i></div>' + verdict(pct >= 80, pct + '%', pct >= 80 ? 'Good baseline. Review the remaining items.' : 'Missing items are highest priority first by weight.') +
          (miss.length ? cli(miss.sort(function (a, b) { return b[2] - a[2]; }).map(function (c) { return '# ' + c[1] + '\n' + c[3]; }).join('\n\n')) : '');
      }
      el.addEventListener('click', function (e) { var b = e.target.closest('[data-c]'); if (!b) return; var k = b.getAttribute('data-c'); on[k] = !on[k]; b.setAttribute('aria-pressed', !!on[k]); upd(); });
      upd();
    }
  };

  FB.labOrder.push('fgt_intf', 'fgt_routing', 'fgt_auth', 'fgt_remote', 'fgt_shaping', 'fgt_log', 'fgt_fabric', 'fgt_admin');
})();
