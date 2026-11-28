/* Simulated multi-vendor CLI */
FB.term = (function () {
  'use strict';
  var esc = FB.esc, icon = FB.icon, $ = FB.$, V = FB.vendors;
  var VEND = ['fgt', 'pan', 'sfos', 'snw'];
  var idx = null;
  var SF_MENU = 'Main Menu\n\n    1.  Network Configuration\n    2.  System Configuration\n    3.  Route Configuration\n    4.  Device Console\n    5.  Device Management\n    6.  VPN Management\n    7.  Shutdown/Reboot Device\n    0.  Exit\n';
  var SF_DM = 'Device Management\n\n    3.  Advanced Shell\n    0.  Exit\n\n    (other options are not simulated)\n';

  function norm(s) { return String(s).trim().replace(/\s+/g, ' ').toLowerCase(); }
  function build() {
    if (idx) return idx;
    idx = {};
    VEND.forEach(function (v) { idx[v] = []; });
    Object.keys(FB.cards).forEach(function (id) {
      var c = FB.cards[id];
      if (!idx[c.vendor] || !c.cmds) return;
      c.cmds.forEach(function (r) {
        if (idx[c.vendor].some(function (x) { return norm(x.cmd) === norm(r[0]); })) return;
        idx[c.vendor].push({ cmd: r[0], desc: r[1], out: r[2] || '', mode: r[3] || '', card: c.id });
      });
    });
    return idx;
  }
  function find(v, cmd) { var n = norm(cmd); return build()[v].filter(function (x) { return norm(x.cmd) === n; })[0]; }

  function mount(el) {
    build();
    var S = { v: VEND.indexOf(FB.state.vendor) > -1 ? FB.state.vendor : 'fgt', hist: FB.store.get('hist', []), hp: -1, fgtStack: [], pan: 'op', sf: 'menu', snw: 'cli' };
    el.innerHTML = '<div class="term-wrap"><div class="tty" id="tty"><div class="tb"><i></i><i></i><i></i><span id="tTitle" style="margin-left:6px"></span></div>' +
      '<div class="out" id="tOut" aria-live="polite"></div>' +
      '<div class="keys" style="padding:6px 8px;background:#0a1915;border-top:1px solid #1d3a33"><button type="button" data-k="tab">Tab</button><button type="button" data-k="up">↑</button><button type="button" data-k="down">↓</button><button type="button" data-k="help">help</button><button type="button" data-k="commands">commands</button><button type="button" data-k="clear">clear</button></div>' +
      '<form id="tForm" autocomplete="off"><span class="pr" id="tPr"></span><input id="tIn" aria-label="Command" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="send"><button class="send" type="button" id="tSend" aria-label="Run">' + icon('send') + '</button></form></div>' +
      '<div class="browser card"><div class="row" style="justify-content:space-between"><b>Command browser</b><span class="small muted" id="tCount"></span></div>' +
      '<div class="chips" id="tV" role="group" aria-label="Terminal vendor"></div>' +
      '<div class="search" style="height:42px"><svg class="i" viewBox="0 0 24 24">' + '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.6-3.6"/></svg><input id="tF" placeholder="Filter, or type a command and press Enter" aria-label="Filter commands"><button class="btn sm p" type="button" id="tRunF">' + icon('run') + 'Run</button></div>' +
      '<div class="list" id="tList"></div></div></div>';
    var out = $('#tOut', el), inp = $('#tIn', el);

    function prompt() {
      var v = S.v, h = V[v].host;
      if (v === 'fgt') return S.fgtStack.length ? h + ' (' + S.fgtStack[S.fgtStack.length - 1] + ') # ' : h + ' # ';
      if (v === 'pan') return 'admin@' + h + (S.pan === 'cfg' ? '# ' : '> ');
      if (v === 'sfos') return S.sf === 'menu' || S.sf === 'dm' ? 'Select Menu Number: ' : S.sf === 'shell' ? h + ':/ # ' : 'console> ';
      return S.snw === 'config' ? 'config(' + h + ')# ' : 'admin@' + h + '> ';
    }
    function setPrompt() { $('#tPr', el).textContent = prompt(); $('#tTitle', el).textContent = V[S.v].name + ' · ' + V[S.v].os + ' (simulated)'; }
    var queue = Promise.resolve();
    function print(text, cls) {
      var lines = String(text).split('\n');
      queue = queue.then(function () {
        return new Promise(function (res) {
          var i = 0, chunk = FB.reduced || lines.length > 40 ? 40 : 3;
          (function step() {
            var part = lines.slice(i, i + chunk).join('\n');
            out.insertAdjacentHTML('beforeend', '<span class="' + (cls || '') + '">' + esc(part) + '\n</span>');
            out.scrollTop = out.scrollHeight;
            i += chunk;
            if (i < lines.length) setTimeout(step, 16); else res();
          })();
        });
      });
      while (out.childNodes.length > 600) out.removeChild(out.firstChild);
    }
    function banner() {
      out.innerHTML = '';
      print('Firewall Bible terminal: ' + V[S.v].name + ' (' + V[S.v].os + '). Output is simulated sample data.\nType help, commands, or tap a command in the browser. Switch vendor with: vendor fgt | pan | sfos | snw', 'd');
      if (S.v === 'sfos' && S.sf === 'menu') print(SF_MENU);
      setPrompt();
    }
    function other(cmd) {
      var n = norm(cmd);
      for (var i = 0; i < VEND.length; i++) if (VEND[i] !== S.v && build()[VEND[i]].some(function (x) { return norm(x.cmd) === n; })) return VEND[i];
      return null;
    }
    function closest(cmd) {
      var t = norm(cmd).split(' '), best = null, bs = 0;
      build()[S.v].forEach(function (x) {
        var u = norm(x.cmd).split(' '), common = t.filter(function (w) { return u.indexOf(w) > -1; }).length;
        var s = common / Math.max(t.length, u.length);
        if (u[0] === t[0] && s > bs) { bs = s; best = x; }
      });
      return bs >= 0.5 ? best : null;
    }
    function unknown(cmd) {
      var w = cmd.split(' ')[0], o = other(cmd);
      if (S.v === 'fgt') print('Unknown action 0\nCommand fail. Return code -1', 'e');
      else if (S.v === 'pan') print('Unknown command: ' + w + '\nInvalid syntax.', 'e');
      else if (S.v === 'sfos' && S.sf === 'shell') print('sh: ' + w + ': command not found', 'e');
      else print('Unknown or unsupported command: ' + cmd + ' (simulated)', 'e');
      if (o) print('Hint: that is a ' + V[o].name + ' command. Switch with: vendor ' + o, 'h');
      else print('Type commands to list what this simulator knows for ' + V[S.v].name + '.', 'd');
    }
    function show(hit, note) {
      if (note) print(note, 'h');
      if (hit.out) print(hit.out);
      FB.emit('visit', { type: 'cmd', cmd: hit.cmd, vendor: S.v });
    }

    function exec(raw) {
      var cmd = raw.trim();
      print(prompt() + cmd, 'p');
      if (!cmd) return;
      S.hist.push(cmd); if (S.hist.length > 80) S.hist.shift(); S.hp = -1; FB.store.set('hist', S.hist);
      var n = norm(cmd), w = n.split(' ');

      /* built-ins */
      if (n === 'help' || n === '?') { print('Built-ins:\n  help             this help\n  commands         list documented commands for ' + V[S.v].name + '\n  vendor <id>      switch: fgt, pan, sfos, snw\n  history          previous commands\n  clear            clear the screen\nAll documented commands in this app answer with sample output.\nTab completes, arrow keys browse history.' + (S.v === 'sfos' ? '\nSophos: start at the menu; 4 = Device Console, 5 then 3 = Advanced Shell, exit = back.' : '') + (S.v === 'pan' ? '\nPAN-OS: configure enters config mode; commit applies; exit leaves.' : ''), 'h'); return; }
      if (n === 'clear' || n === 'cls') { out.innerHTML = ''; return; }
      if (n === 'history') { print(S.hist.map(function (h, i) { return String(i + 1).padStart(4) + '  ' + h; }).join('\n')); return; }
      if (n === 'commands') {
        var list = build()[S.v].filter(function (x) { return S.v !== 'sfos' || !x.mode || x.mode === 'menu' || x.mode === (S.sf === 'shell' ? 'shell' : 'console'); });
        print(list.map(function (x) { return x.cmd + (x.mode && x.mode !== 'menu' ? '   [' + x.mode + ']' : ''); }).join('\n')); return;
      }
      if (w[0] === 'vendor') {
        var nv = w[1] || '';
        nv = { fortigate: 'fgt', fortinet: 'fgt', palo: 'pan', paloalto: 'pan', sophos: 'sfos', sonicwall: 'snw' }[nv] || nv;
        if (VEND.indexOf(nv) < 0) { print('Usage: vendor fgt | pan | sfos | snw', 'e'); return; }
        setVendor(nv); return;
      }

      /* pipes: | match / | grep */
      var pm = cmd.match(/^(.*?)\s*\|\s*(?:match|grep)\s+(?:-i\s+)?"?([^"]+)"?\s*$/i);
      if (pm && !find(S.v, cmd)) {
        var base = find(S.v, pm[1]) || closest(pm[1]);
        if (base) { var key = pm[2].toLowerCase(); print(base.out.split('\n').filter(function (l) { return l.toLowerCase().indexOf(key) > -1; }).join('\n') || ''); return; }
      }

      /* vendor modes */
      if (S.v === 'sfos') {
        if (n === 'menu') { S.sf = 'menu'; print(SF_MENU); setPrompt(); return; }
        if (S.sf === 'menu') {
          if (n === '4') { S.sf = 'console'; print('\nSophos Firewall CLI console (Device Console)', 'h'); setPrompt(); return; }
          if (n === '5') { S.sf = 'dm'; print(SF_DM); setPrompt(); return; }
          if (n === '0') { print('Session closed (simulated). Showing the menu again.', 'd'); print(SF_MENU); return; }
          if (/^[1-7]$/.test(n)) { print('This menu is not simulated here. Try 4 (Device Console) or 5 (Device Management).', 'h'); return; }
          var hm = find('sfos', cmd);
          print('Pick a menu number first: 4 for Device Console, 5 then 3 for Advanced Shell.' + (hm && hm.mode ? ' "' + cmd + '" runs in the ' + (hm.mode === 'shell' ? 'Advanced Shell.' : 'Device Console.') : ''), 'h'); return;
        }
        if (S.sf === 'dm') {
          if (n === '3') { S.sf = 'shell'; print('\nAdvanced Shell (Linux). Use with care; type exit to return.', 'h'); setPrompt(); return; }
          if (n === '0') { S.sf = 'menu'; print(SF_MENU); setPrompt(); return; }
          print('Option not simulated. Use 3 for Advanced Shell or 0 to go back.', 'h'); return;
        }
        if (n === 'exit') { S.sf = 'menu'; print(SF_MENU); setPrompt(); return; }
        if (S.sf === 'shell' && n === 'cish') { S.sf = 'console'; setPrompt(); return; }
        var hs = find('sfos', cmd);
        if (hs && hs.mode && hs.mode !== 'menu' && hs.mode !== (S.sf === 'shell' ? 'shell' : 'console')) {
          print((S.sf === 'shell' ? 'sh: ' + w[0] + ': not available here. ' : 'Unknown command. ') + 'This command runs in the ' + (hs.mode === 'shell' ? 'Advanced Shell (exit, then 5, then 3).' : 'Device Console (exit, then 4).'), 'e'); return;
        }
        if (hs) return show(hs);
      }
      if (S.v === 'pan') {
        if (n === 'configure') { if (S.pan === 'cfg') return; S.pan = 'cfg'; print('Entering configuration mode\n[edit]', 'h'); setPrompt(); return; }
        if (S.pan === 'cfg') {
          if (n === 'exit' || n === 'quit') { S.pan = 'op'; print('Exiting configuration mode', 'h'); setPrompt(); return; }
          if (n === 'commit') return show(find('pan', 'commit'));
          if (w[0] === 'set' || w[0] === 'delete' || w[0] === 'edit' || w[0] === 'top' || w[0] === 'up') { print('[edit]', 'd'); return; }
          if (w[0] === 'run') { var rr = cmd.replace(/^\s*run\s+/i, ''); var hr = find('pan', rr) || closest(rr); if (hr) return show(hr); unknown(rr); return; }
          if (n === 'show') { print('deviceconfig {\n  system {\n    hostname PA-HQ;\n  }\n}\nnetwork { ... }\nrulebase {\n  security { ... }\n  nat { ... }\n}', ''); return; }
          if (find('pan', cmd)) { print('Unknown command: ' + w[0] + '\nThis is an operational command. Use: run ' + cmd, 'e'); return; }
        } else if (n === 'commit' || w[0] === 'set' && w[1] === 'rulebase') { print('Unknown command: ' + w[0] + '\nThis needs configuration mode. Type configure first.', 'e'); return; }
      }
      if (S.v === 'snw') {
        if (n === 'configure') { S.snw = 'config'; setPrompt(); return; }
        if (S.snw === 'config' && (n === 'exit' || n === 'end')) { S.snw = 'cli'; setPrompt(); return; }
        if (n === 'commit' && S.snw !== 'config') { print('Enter configuration mode first: configure', 'e'); return; }
      }
      if (S.v === 'fgt') {
        if (w[0] === 'config' && !find('fgt', cmd)) { S.fgtStack.push(w[w.length - 1]); setPrompt(); return; }
        if (w[0] === 'config') { S.fgtStack.push(w[w.length - 1]); setPrompt(); return; }
        if (S.fgtStack.length) {
          if (w[0] === 'edit') { S.fgtStack.push(w[1] === '0' ? String(10 + Math.floor(Math.random() * 5)) : cmd.split(' ').slice(1).join(' ').replace(/"/g, '')); setPrompt(); return; }
          if (w[0] === 'next') { if (S.fgtStack.length > 1) S.fgtStack.pop(); setPrompt(); return; }
          if (w[0] === 'end') { S.fgtStack = []; setPrompt(); return; }
          if (w[0] === 'abort') { S.fgtStack = []; setPrompt(); return; }
          if (['set', 'unset', 'append', 'select', 'unselect', 'move', 'delete', 'clone', 'rename'].indexOf(w[0]) > -1) return;
          if (w[0] === 'show') { print('(simulated) shows the current table in CLI form', 'd'); return; }
        }
        if (w[0] === 'end' || w[0] === 'next') { print('Command fail. Return code -1\n(you are not inside a config table)', 'e'); return; }
      }

      var hit = find(S.v, cmd);
      if (hit) return show(hit);
      var starts = build()[S.v].filter(function (x) { return norm(x.cmd).indexOf(n + ' ') === 0; });
      if (starts.length && w.length >= 1) {
        if (S.v === 'fgt') print('command parse error before \'' + w[w.length - 1] + '\'\nCommand fail. Return code -61', 'e');
        else print('Incomplete command. Did you mean:', 'e');
        print(starts.slice(0, 6).map(function (x) { return '  ' + x.cmd; }).join('\n'), 'h'); return;
      }
      var c = closest(cmd);
      if (c) return show(c, '(not documented exactly; closest documented command: ' + c.cmd + ')');
      unknown(cmd);
    }

    function run(cmd) { exec(cmd); setPrompt(); }
    function setVendor(v) {
      S.v = v; S.pan = 'op'; S.fgtStack = []; S.sf = 'menu'; S.snw = 'cli'; FB.state.vendor = v; FB.emit('vendor', v);
      renderChips(); list(); banner();
    }
    function renderChips() {
      $('#tV', el).innerHTML = VEND.map(function (v) { return '<button type="button" class="chip" data-tv="' + v + '" style="--c:' + V[v].color + '" aria-pressed="' + (v === S.v) + '"><i></i>' + V[v].name + '</button>'; }).join('');
    }
    function list() {
      var f = norm($('#tF', el).value), all = build()[S.v];
      var l = all.filter(function (x) { return !f || norm(x.cmd).indexOf(f) > -1 || norm(x.desc).indexOf(f) > -1; });
      $('#tCount', el).textContent = l.length + ' of ' + all.length + ' commands';
      $('#tList', el).innerHTML = l.map(function (x) {
        return '<button class="cmd" type="button" data-run="' + esc(x.cmd) + '" style="--v:' + V[S.v].color + '">' + (x.mode && x.mode !== 'menu' ? '<span class="mode">' + (x.mode === 'shell' ? 'Advanced Shell' : x.mode === 'console' ? 'Device Console' : x.mode === 'config' ? 'config mode' : 'CLI') + '</span>' : '') + '<code>' + esc(x.cmd) + '</code><span>' + esc(x.desc) + '</span></button>';
      }).join('') || '<p class="muted small">No match. Press Enter to run what you typed.</p>';
    }
    function complete() {
      var val = inp.value, n = norm(val);
      if (!n) return;
      var m = build()[S.v].map(function (x) { return x.cmd; }).filter(function (c) { return norm(c).indexOf(n) === 0; });
      ['help', 'commands', 'history', 'clear', 'vendor fgt', 'vendor pan', 'vendor sfos', 'vendor snw'].forEach(function (b) { if (b.indexOf(n) === 0) m.push(b); });
      if (!m.length) return;
      if (m.length === 1) { inp.value = m[0]; return; }
      var p = m[0];
      m.forEach(function (c) { while (c.toLowerCase().indexOf(p.toLowerCase()) !== 0) p = p.slice(0, -1); });
      if (p.length > val.length) inp.value = p;
      else { print(prompt() + val, 'p'); print(m.slice(0, 12).join('\n'), 'h'); }
    }
    function hist(d) {
      if (!S.hist.length) return;
      S.hp = S.hp < 0 ? S.hist.length : S.hp;
      S.hp = Math.max(0, Math.min(S.hist.length, S.hp + d));
      inp.value = S.hist[S.hp] || '';
    }

    inp.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') { e.preventDefault(); var c = inp.value; inp.value = ''; run(c); }
      else if (e.key === 'Tab') { e.preventDefault(); complete(); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); hist(-1); }
      else if (e.key === 'ArrowDown') { e.preventDefault(); hist(1); }
    });
    $('#tForm', el).addEventListener('submit', function (e) { e.preventDefault(); });
    $('#tSend', el).addEventListener('click', function () { var c = inp.value; inp.value = ''; run(c); inp.focus(); });
    el.querySelector('.keys').addEventListener('click', function (e) {
      var b = e.target.closest('[data-k]'); if (!b) return;
      var k = b.getAttribute('data-k');
      if (k === 'tab') complete(); else if (k === 'up') hist(-1); else if (k === 'down') hist(1); else run(k);
    });
    $('#tV', el).addEventListener('click', function (e) { var b = e.target.closest('[data-tv]'); if (b) setVendor(b.getAttribute('data-tv')); });
    $('#tF', el).addEventListener('input', list);
    $('#tF', el).addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); var c = $('#tF', el).value; if (c.trim()) run(c); } });
    $('#tRunF', el).addEventListener('click', function () { var c = $('#tF', el).value; if (c.trim()) run(c); });
    $('#tList', el).addEventListener('click', function (e) { var b = e.target.closest('[data-run]'); if (b) prepRun(b.getAttribute('data-run')); });

    function prepRun(cmd) {
      var hit = find(S.v, cmd);
      if (S.v === 'sfos' && hit && hit.mode && hit.mode !== 'menu') {
        var need = hit.mode === 'shell' ? 'shell' : 'console';
        if (S.sf !== need) {
          if (S.sf !== 'menu') run('exit');
          if (need === 'console') run('4'); else { run('5'); run('3'); }
        }
      }
      if (S.v === 'pan' && norm(cmd) === 'commit' && S.pan !== 'cfg') run('configure');
      if (S.v === 'pan' && norm(cmd) !== 'commit' && S.pan === 'cfg' && hit) run('exit');
      if (S.v === 'snw' && hit && hit.mode === 'cli' && S.snw === 'config' && norm(cmd) !== 'exit') run('exit');
      if (S.v === 'snw' && hit && hit.mode === 'config' && S.snw !== 'config') run('configure');
      run(cmd);
    }

    renderChips(); list(); banner();
    return { run: prepRun, setVendor: function (v) { if (v !== S.v && VEND.indexOf(v) > -1) setVendor(v); }, vendor: function () { return S.v; } };
  }

  return { mount: mount, index: build, find: find };
})();
