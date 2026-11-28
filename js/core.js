/* Firewall Bible core: version, registry, storage, helpers, icons */
window.FB = (function () {
  'use strict';
  var VERSION = '1.0.0';
  var sections = [], cards = {}, tools = {}, mem = {};

  var vendors = {
    gen:  { id: 'gen',  name: 'Concepts',  short: 'NET', os: 'Vendor-neutral', color: '#2fae8c', desc: 'How every firewall thinks: sessions, zones, NAT, NGFW, TLS, VPN, HA and SD-WAN.' },
    fgt:  { id: 'fgt',  name: 'FortiGate', short: 'FG',  os: 'FortiOS 7.x', color: '#e9533f', prompt: 'FGT-HQ # ', host: 'FGT-HQ', desc: 'Fortinet FortiGate: ASIC offload, policies with built-in NAT, Security Fabric, SD-WAN.' },
    pan:  { id: 'pan',  name: 'Palo Alto', short: 'PA',  os: 'PAN-OS 11.x', color: '#f08a24', prompt: 'admin@PA-HQ> ', host: 'PA-HQ', desc: 'Palo Alto Networks: single-pass App-ID, Content-ID, User-ID, candidate config and commit.' },
    sfos: { id: 'sfos', name: 'Sophos',    short: 'SF',  os: 'Sophos Firewall (SFOS)', color: '#3b82e8', prompt: 'console> ', host: 'SFOS-HQ', desc: 'Sophos Firewall on XGS: Xstream DPI engine, FastPath, separate NAT rules, Synchronized Security.' },
    snw:  { id: 'snw',  name: 'SonicWall', short: 'SW',  os: 'SonicOS 7.x', color: '#c79a1c', prompt: 'admin@NSa-HQ> ', host: 'NSa-HQ', desc: 'SonicWall: RFDPI single-pass inspection, zones and access rules, NAT policies, Capture ATP.' }
  };
  var vendorOrder = ['gen', 'fgt', 'pan', 'sfos', 'snw'];

  function sec(s) {
    s.cards = s.cards || [];
    sections.push(s);
    s.cards.forEach(function (c) { reg(s, c); });
  }
  function reg(s, c) { c.sec = s.id; c.vendor = c.vendor || s.vendor; cards[c.id] = c; }
  function add(id, list) {
    var s = sections.filter(function (x) { return x.id === id; })[0];
    if (!s) return;
    list.forEach(function (c) { s.cards.push(c); reg(s, c); });
  }
  function tool(v, o) { tools[v] = tools[v] || {}; for (var k in o) tools[v][k] = o[k]; }

  var store = {
    get: function (k, d) {
      try { var v = localStorage.getItem('fb-' + k); return v == null ? (k in mem ? mem[k] : d) : JSON.parse(v); }
      catch (e) { return k in mem ? mem[k] : d; }
    },
    set: function (k, v) { mem[k] = v; try { localStorage.setItem('fb-' + k, JSON.stringify(v)); } catch (e) {} }
  };

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function h(html) { var t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstChild; }
  var reduced = false;
  try { reduced = matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}

  var P = {
    help: '<circle cx="12" cy="12" r="9.5"/><path d="M9.3 9.2a2.8 2.8 0 0 1 5.4 1c0 1.9-2.7 2.4-2.7 4"/><path d="M12 17.6h.01"/>',
    music: '<path d="M9 18V5l11-2v13"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="17.5" cy="16" r="2.5"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    moon: '<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>',
    info: '<circle cx="12" cy="12" r="9.5"/><path d="M12 11v6M12 7.5h.01"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.6-3.6"/>',
    home: '<path d="M3 11.5 12 4l9 7.5"/><path d="M5.5 10v10h13V10"/><path d="M10 20v-5h4v5"/>',
    book: '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5z"/><path d="M4 20.5A2.5 2.5 0 0 0 6.5 23H20v-5"/><path d="M8 7h8M8 11h6"/>',
    flask: '<path d="M9 3h6M10 3v6.5L4.6 19a1.5 1.5 0 0 0 1.3 2.2h12.2a1.5 1.5 0 0 0 1.3-2.2L14 9.5V3"/><path d="M7.5 15h9"/>',
    term: '<rect x="2.5" y="4" width="19" height="16" rx="2.5"/><path d="m7 9 3 3-3 3M12.5 15H17"/>',
    cols: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4v16M15 4v16"/>',
    play: '<path d="M7 4.5v15l12.5-7.5z" fill="currentColor"/>',
    pause: '<path d="M7 4.5h3.5v15H7zM13.5 4.5H17v15h-3.5z" fill="currentColor"/>',
    next: '<path d="M5 5v14l10-7z" fill="currentColor"/><path d="M18.5 5v14"/>',
    prev: '<path d="M19 5v14L9 12z" fill="currentColor"/><path d="M5.5 5v14"/>',
    restart: '<path d="M3.5 12a8.5 8.5 0 1 0 2.6-6.1"/><path d="M3 3.5v5h5"/>',
    close: '<path d="M6 6l12 12M18 6 6 18"/>',
    copy: '<rect x="8.5" y="8.5" width="12" height="12" rx="2.5"/><path d="M15.5 8.5V6a2.5 2.5 0 0 0-2.5-2.5H6A2.5 2.5 0 0 0 3.5 6v7A2.5 2.5 0 0 0 6 15.5h2.5"/>',
    up: '<path d="m6 15 6-6 6 6"/>',
    down: '<path d="m6 9 6 6 6-6"/>',
    right: '<path d="m9 6 6 6-6 6"/>',
    vol: '<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M16 9a4 4 0 0 1 0 6M18.5 6.5a7.5 7.5 0 0 1 0 11"/>',
    min: '<path d="M5 12h14"/>',
    shield: '<path d="M12 2.8 4.5 5.8v5.7c0 4.6 3.2 8.3 7.5 9.7 4.3-1.4 7.5-5.1 7.5-9.7V5.8z"/><path d="m8.8 12 2.2 2.2 4.4-4.6"/>',
    bulb: '<path d="M9 18h6M10 21.5h4"/><path d="M12 2.5a6.5 6.5 0 0 0-3.8 11.8c.6.5.8 1.1.8 1.7h6c0-.6.2-1.2.8-1.7A6.5 6.5 0 0 0 12 2.5z"/>',
    alert: '<path d="M12 3.5 2.5 20h19z"/><path d="M12 10v4.5M12 17.5h.01"/>',
    note: '<path d="M5 3.5h10l4 4v13H5z"/><path d="M14.5 3.5v4.5H19M8.5 12.5h7M8.5 16h5"/>',
    run: '<path d="M6 4.5v15l12-7.5z"/>',
    send: '<path d="M4 12h15M13 6l6 6-6 6"/>',
    install: '<path d="M12 3.5v12M7 11l5 5 5-5"/><path d="M4.5 20.5h15"/>',
    anim: '<circle cx="5" cy="12" r="2.5"/><circle cx="19" cy="12" r="2.5"/><path d="M7.5 12h9"/><circle cx="12" cy="12" r="1.6" fill="currentColor"/>',
    mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3.5 6.5 8.5 6.5 8.5-6.5"/>'
  };
  function icon(n, cls) { return '<svg class="i ' + (cls || '') + '" viewBox="0 0 24 24" aria-hidden="true">' + (P[n] || '') + '</svg>'; }

  function toast(msg) {
    var t = h('<div class="toast" role="status">' + esc(msg) + '</div>');
    document.body.appendChild(t);
    setTimeout(function () { t.remove(); }, 1800);
  }
  function copy(text) {
    var done = function () { toast('Copied'); };
    try {
      navigator.clipboard.writeText(text).then(done, function () { fallback(); });
    } catch (e) { fallback(); }
    function fallback() {
      var ta = document.createElement('textarea'); ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); done(); } catch (e) { toast('Copy not allowed here'); }
      ta.remove();
    }
  }
  function emit(type, detail) { try { document.dispatchEvent(new CustomEvent('fb:' + type, { detail: detail })); } catch (e) {} }

  return {
    VERSION: VERSION, sections: sections, cards: cards, tools: tools, vendors: vendors, vendorOrder: vendorOrder,
    sec: sec, add: add, tool: tool, store: store, esc: esc, $: $, $$: $$, h: h, icon: icon, toast: toast, copy: copy, emit: emit,
    reduced: reduced, state: { vendor: 'all' }, live: {}
  };
})();
