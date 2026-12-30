/* Floor plan. Draws the stalls as cartons you can pick. */
(function () {
  var NS = 'http://www.w3.org/2000/svg';
  var HALL_A = [[211.4,112.6],[348.2,112.6],[447.7,206.8],[447.7,343],[347.6,441.8],[211.4,441.8],[118.5,343],[118.5,206.8]];
  var HALL_B = [[612,164.9],[718,164.9],[795.9,238.3],[795.9,343],[718,418.3],[612,418.3],[540.7,343],[540.7,238.3]];
  var LOBBY = [[383,409],[425,451],[425,546],[562,546],[562,451],[601,412],[560,372],[508,346],[477,346],[432,368]];
  var LINK = [[447.7,250],[540.7,250],[540.7,345],[447.7,345]];
  // sponsor positions as marked on the 2026 plan: text, x, y, angle
  var SPON = [['Silver sponsor',399,205,45],['Gold sponsor',396,272,-45],['Principal sponsor',393,340,-45],['Platinum sponsor',348,386,-45],['Gold sponsor',273,397,-45],['Gold sponsor',610,352,45],['Silver sponsor',671,363,45],['SLIP stall',596,293,45]];
  // visible area: [cartons view, flat view]
  var VIEWS = { all: [[104, 78, 706, 362], [104, 72, 706, 492]], a: [[104, 72, 360, 300], [104, 76, 360, 384]], b: [[440, 110, 372, 244], [440, 130, 372, 308]] };
  var NAMES = { prominent: 'Prominent stall', tentative: 'Tentative', confirmed: 'Confirmed', sponsor: 'Sponsor', hidden: 'Not in use' };
  var COLOURS = { prominent: '#8fd46f', tentative: '#ffe14d', confirmed: '#5bc3ee', sponsor: '#f7a14a', hidden: '#d9d9d9' };
  function canAsk(s) { return !s.info.status || s.info.status === 'prominent'; }
  function mk(t, a, p) { var e = document.createElementNS(NS, t); for (var k in a) e.setAttribute(k, a[k]); if (p) p.appendChild(e); return e; }

  window.LankapakPlan = function (svg, opt) {
    opt = opt || {}; var info = window.STALLS_2027 || {}, tilt = opt.flat ? 0 : 1, list = [], byId = {}, area = 'all', base = VIEWS.all[1 - tilt], view = base.slice();
    function P(x, y, z) { return [x, y * (1 - .3 * tilt) + 38 * tilt - (z || 0) * tilt]; }
    function pts(a, z) { return a.map(function (q) { return P(q[0], q[1], z).map(function (n) { return n.toFixed(1); }).join(','); }).join(' '); }
    var g = mk('g', {}, svg), floors = [LOBBY, LINK, HALL_A, HALL_B].map(function (f) { return { f: f, s: mk('polygon', { 'class': 'slab' }, g), t: mk('polygon', { 'class': 'floor' }, g) }; });
    var texts = [];
    function ground(t, x, y, a, c, z) { var e = mk('text', { 'class': 'gnd ' + (c || '') }, g); e.textContent = t; texts.push([e, x, y, a || 0, z || 0, c]); }
    var vip = [[465,151.1],[504.4,137.7],[525,194.3],[485.6,207.7]], vipE = mk('polygon', { 'class': 'zone' }, g);
    var reg = [[443,477.5],[544.5,477.5],[544.5,507.5],[443,507.5]], regE = mk('polygon', { 'class': 'zone' }, g);
    if (!opt.teaser) {
      ground('Lobby', 493, 460, 0, 'h'); ground('Registration', 493.5, 496); ground('Congress and', 494, 221); ground('VIP lounge', 494, 233);
      SPON.forEach(function (s) { ground(s[0], s[1], s[2], s[3], 'sp'); });
    }
    ground('Hall A', 280, 103, 0, 'h', 16); ground('Hall B', 665, 156, 0, 'h', 16);

    window.STALL_SHAPES.forEach(function (r) {
      if (!opt.admin && (info[r[0]] || {}).status === 'hidden') return;
      var c = r[2], q = [[c[0], c[1]], [c[2], c[3]], [c[4], c[5]], [c[6], c[7]]], area = 0;
      for (var i = 0; i < 4; i++) { var n = q[(i + 1) % 4]; area += q[i][0] * n[1] - n[0] * q[i][1]; }
      if (area < 0) q.reverse();
      var mx = (q[0][0] + q[1][0] + q[2][0] + q[3][0]) / 4, my = (q[0][1] + q[1][1] + q[2][1] + q[3][1]) / 4;
      q = q.map(function (v) { return [mx + (v[0] - mx) * .95, my + (v[1] - my) * .95]; });
      list.push({ id: r[0], open: r[1], q: q, x: mx, y: my, z: 10, zt: 10, info: info[r[0]] || {} });
    });
    list.sort(function (a, b) { return a.y - b.y || a.x - b.x; });
    list.forEach(function (s) {
      byId[s.id] = s; s.g = mk('g', { 'class': 'st ' + (s.info.status || '') }, svg);
      if (!opt.teaser) { s.g.setAttribute('role', 'button'); s.g.setAttribute('tabindex', '-1'); s.g.setAttribute('aria-label', 'Stall ' + s.id + (s.info.status ? ', ' + NAMES[s.info.status] : '')); s.g.dataset.id = s.id; }
      s.sides = []; for (var i = 0; i < 4; i++) { var a = s.q[i], b = s.q[(i + 1) % 4]; if (b[0] < a[0] - .5) s.sides.push([mk('polygon', { 'class': 'sd' }, s.g), a, b]); }
      s.t = mk('polygon', { 'class': 'tp' }, s.g); s.l = mk('text', {}, s.g); s.l.textContent = s.id;
    });
    function drawStall(s) {
      var j = function (v) { return v.map(function (n) { return n.toFixed(1); }).join(','); };
      s.sides.forEach(function (d) { d[0].setAttribute('points', [P(d[1][0], d[1][1], s.z), P(d[2][0], d[2][1], s.z), P(d[2][0], d[2][1], 0), P(d[1][0], d[1][1], 0)].map(j).join(' ')); });
      s.t.setAttribute('points', pts(s.q, s.z)); var c = P(s.x, s.y, s.z); s.l.setAttribute('x', c[0].toFixed(1)); s.l.setAttribute('y', (c[1] + 3).toFixed(1));
    }
    function drawAll() {
      floors.forEach(function (f) { f.t.setAttribute('points', pts(f.f)); f.s.setAttribute('points', f.f.map(function (q) { var c = P(q[0], q[1]); return c[0].toFixed(1) + ',' + (c[1] + 8 * tilt).toFixed(1); }).join(' ')); });
      vipE.setAttribute('points', pts(vip)); regE.setAttribute('points', pts(reg));
      texts.forEach(function (t) { var c = P(t[1], t[2], t[4]); if (t[5] === 'sp') t[0].style.opacity = 1 - tilt; t[0].setAttribute('transform', 'translate(' + c[0] + ' ' + c[1] + ') scale(1 ' + (1 - .2 * tilt) + ') rotate(' + t[3] + ')'); });
      list.forEach(drawStall);
    }
    function vb() { svg.setAttribute('viewBox', view.map(function (n) { return n.toFixed(1); }).join(' ')); }
    var still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    function anim(ms, fn, done) { if (still) { fn(1); done && done(); return; } var t0 = performance.now(); (function f(t) { var k = Math.min(1, Math.max(0, (t - t0) / ms)); fn(1 - Math.pow(1 - k, 3)); k < 1 ? requestAnimationFrame(f) : done && done(); })(t0); }
    var viewRun = 0, tiltRun = 0, tiltTo = tilt;
    function toView(v, ms) { var a = view.slice(), run = ++viewRun; anim(ms === undefined ? 450 : ms, function (k) { if (run !== viewRun) return; view = a.map(function (n, i) { return n + (v[i] - n) * k; }); vb(); }); }
    drawAll(); vb();
    if (opt.teaser) { return; }

    /* full version */
    if (opt.admin) { opt.admin.set = function (id, i) { var s = byId[id]; s.info = i || {}; paint(); }; opt.admin.clear = function () { picked = []; paint(); }; opt.admin.pick = function (ids) { picked = ids.slice(); paint(); opt.admin.change(picked.slice()); }; }
    var root = svg.closest('.fp'), side = root.querySelector('.fp-side'), map = svg.parentNode, picked = [], sel = null, focusId = null;
    function lower(s) { return picked.indexOf(s.id) > -1 && !opt.admin ? 17 : 10; }
    function setZ(s, z) { var a = s.z, run = s.run = (s.run || 0) + 1; anim(260, function (k) { if (run !== s.run) return; s.z = a + (z - a) * k; drawStall(s); }); }
    function paint() { list.forEach(function (s) {
      s.g.setAttribute('class', 'st ' + (s.info.status || '')); s.g.setAttribute('aria-label', 'Stall ' + s.id + (s.info.status ? ', ' + NAMES[s.info.status] : '') + (s.info.name ? ', ' + s.info.name : ''));
      if (opt.admin) { var on = picked.indexOf(s.id) > -1; s.g.classList.toggle('sel', on); s.g.setAttribute('aria-pressed', on); return; }
      s.g.classList.toggle('sel', s === sel); s.g.classList.toggle('added', picked.indexOf(s.id) > -1 && s !== sel); s.g.setAttribute('aria-pressed', s === sel); }); }
    function hall(s) { return s.id[0] === 'A' ? 'Hall A' : s.id[0] === 'B' ? 'Hall B' : 'Walkway between the halls'; }
    function mkEl(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; return e; }
    function panel() {
      side.replaceChildren();
      if (!sel) { side.append(mkEl('h3', '', 'Pick a stall'), mkEl('p', '', 'Choose a carton on the plan to see its position. You can add several to one enquiry.')); side.querySelector('p').style.marginTop = '12px'; }
      else {
        side.append(mkEl('h2', '', sel.id)); var ul = mkEl('ul', 'facts');
        ul.append(mkEl('li', '', hall(sel)), mkEl('li', '', sel.open === 1 ? 'One open side' : sel.open === 2 ? 'Two open sides' : 'Three open sides'),
          mkEl('li', '', sel.info.status === 'prominent' ? 'Prominent stall, open to enquiries for 2027' : sel.info.status ? NAMES[sel.info.status] + (sel.info.name ? ': ' + sel.info.name : '') : 'Open to enquiries for 2027')); side.append(ul);
        var b = mkEl('button', 'btn alt', picked.indexOf(sel.id) > -1 ? 'Remove from enquiry' : 'Add to enquiry'); b.type = 'button'; b.disabled = !canAsk(sel);
        b.onclick = function () { toggle(sel.id); side.querySelector('.btn').focus(); }; side.append(b);
      }
      if (picked.length) {
        var d = mkEl('div', 'bottom'); d.append(mkEl('strong', '', 'Your enquiry')); var w = mkEl('div', 'picked');
        picked.forEach(function (id) { var x = mkEl('button', '', id + ' ×'); x.type = 'button'; x.setAttribute('aria-label', 'Remove stall ' + id); x.onclick = function () { toggle(id); }; w.append(x); });
        var a = mkEl('a', 'btn', picked.length === 1 ? 'Enquire about 1 stall' : 'Enquire about ' + picked.length + ' stalls'); a.href = 'exhibit.html?stalls=' + picked.join(',') + '#enquire'; d.append(w, a); side.append(d);
      }
    }
    function toggle(id) { var i = picked.indexOf(id), s = byId[id]; if (i > -1) picked.splice(i, 1); else picked.push(id); if (s !== sel) setZ(s, lower(s)); paint(); panel(); }
    function select(s, focus) {
      if (opt.admin) { var at = picked.indexOf(s.id); if (at > -1) picked.splice(at, 1); else picked.push(s.id); paint(); rove(s, focus); opt.admin.change(picked.slice()); return; }
      if (sel && sel !== s) { var o = sel; sel = null; setZ(o, lower(o)); }
      sel = s; setZ(s, 24); paint(); panel(); rove(s, focus);
    }
    function rove(s, focus) { if (focusId) byId[focusId].g.setAttribute('tabindex', '-1'); focusId = s.id; s.g.setAttribute('tabindex', '0'); if (focus) s.g.focus({ preventScroll: true }); }
    rove(byId.A1);
    svg.addEventListener('keydown', function (e) {
      var s = byId[focusId], d = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[e.key];
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); select(s, true); return; }
      if (!d) return; e.preventDefault(); var best, bs = 1e9;
      list.forEach(function (o) { var x = o.x - s.x, y = o.y - s.y, al = x * d[0] + y * d[1], off = Math.abs(x * d[1]) + Math.abs(y * d[0]); if (o === s || al < 4) return; var sc = al + off * 2.2; if (sc < bs) { bs = sc; best = o; } });
      if (best) rove(best, true);
    });
    // drag, pinch and tap
    var ptr = {}, moved = 0, start = null;
    function scale() { return Math.max(view[2] / svg.clientWidth, view[3] / svg.clientHeight); }
    function zoomed() { map.classList.toggle('zoomed', view[2] < base[2] * .97); }
    function keep() { view[0] = Math.max(60, Math.min(850 - view[2], view[0])); view[1] = Math.max(60, Math.min(600 - view[3], view[1])); }
    svg.addEventListener('pointerdown', function (e) { ptr[e.pointerId] = [e.clientX, e.clientY]; moved = 0; start = e.target.closest('.st'); });
    addEventListener('pointermove', function (e) {
      if (!ptr[e.pointerId]) return; var o = ptr[e.pointerId], n = [e.clientX, e.clientY], ids = Object.keys(ptr); moved += Math.abs(n[0] - o[0]) + Math.abs(n[1] - o[1]);
      if (ids.length === 2) { var k = ids[0] == e.pointerId ? ids[1] : ids[0], q = ptr[k], a = Math.hypot(o[0] - q[0], o[1] - q[1]), b = Math.hypot(n[0] - q[0], n[1] - q[1]); if (a && b) zoomBy(b / a); }
      else if (map.classList.contains('zoomed') && moved > 5) { var s = scale(); view[0] -= (n[0] - o[0]) * s; view[1] -= (n[1] - o[1]) * s; keep(); vb(); }
      ptr[e.pointerId] = n;
    });
    ['pointerup', 'pointercancel'].forEach(function (t) { addEventListener(t, function (e) { if (!ptr[e.pointerId]) return; delete ptr[e.pointerId]; if (t === 'pointerup' && moved < 8 && start) select(byId[start.dataset.id]); start = null; }); });
    function zoomBy(f) { viewRun++; var w = Math.max(110, Math.min(base[2], view[2] / f)), r = w / view[2], h = view[3] * r; view = [view[0] + (view[2] - w) / 2, view[1] + (view[3] - h) / 2, w, h]; keep(); if (w === base[2]) view = base.slice(); vb(); zoomed(); }
    svg.addEventListener('wheel', function (e) { if (!e.ctrlKey) return; e.preventDefault(); zoomBy(e.deltaY < 0 ? 1.12 : .89); }, { passive: false });
    root.querySelectorAll('[data-zoom]').forEach(function (b) { b.onclick = function () { zoomBy(+b.dataset.zoom); }; });
    function press(group, b) { root.querySelectorAll('[' + group + ']').forEach(function (x) { x.setAttribute('aria-pressed', x === b); }); }
    function setView(k) { area = k; base = VIEWS[k][1 - tiltTo]; map.classList.remove('zoomed'); toView(base); press('data-view', root.querySelector('[data-view=' + k + ']')); }
    root.querySelectorAll('[data-view]').forEach(function (b) { b.onclick = function () { setView(b.dataset.view); }; });
    root.querySelectorAll('[data-tilt]').forEach(function (b) { b.onclick = function () { var a = tilt, z = +b.dataset.tilt, run = ++tiltRun; tiltTo = z; press('data-tilt', b); base = VIEWS[area][1 - z]; map.classList.remove('zoomed'); toView(base, 500); anim(500, function (k) { if (run !== tiltRun) return; tilt = a + (z - a) * k; drawAll(); }); }; });
    var find = root.querySelector('.find input'), msg = root.querySelector('.findmsg');
    find.addEventListener('input', function () {
      var v = find.value.toUpperCase().replace(/[^A-Z0-9]/g, ''), s = byId[v]; msg.textContent = '';
      if (s) { if (!opt.admin || picked.indexOf(s.id) < 0) select(s); if (s.id[0] === 'A' && area !== 'a') setView('a'); else if (s.id[0] === 'B' && area !== 'b') setView('b'); else if (s.id[0] === 'F') setView('all'); }
      else if (/^[ABF]\d{2,}$/.test(v) && !list.some(function (o) { return o.id.indexOf(v) === 0; })) msg.textContent = 'There is no stall ' + v + '. Numbers run A1 to A104, B1 to B56 and F1 to F7.';
    });
    var used = {}; list.forEach(function (s) { if (s.info.status) used[s.info.status] = 1; });
    var lg = root.querySelector('.legend'), col = COLOURS;
    (opt.admin ? [['Available', '#fff'], ['Selected', '#d1006c']] : [['Open to enquiries', '#fff'], ['Selected', '#d1006c'], ['In your enquiry', '#0a3a2a']]).concat((opt.admin ? Object.keys(NAMES) : Object.keys(NAMES).filter(function (k) { return used[k]; })).map(function (k) { return [NAMES[k], col[k]]; })).forEach(function (r) { var s = mkEl('span'), i = mkEl('i'); i.style.background = r[1]; s.append(i, r[0]); lg.append(s); });
    var qs = new URLSearchParams(location.search), want = qs.get('stall');
    if (opt.admin) panel = function () {}; panel(); paint(); if (innerWidth < 700) { setView('a'); }
    if (qs.get('view') === 'flat') root.querySelector('[data-tilt="0"]').click();
    if (want && byId[want.toUpperCase()]) { find.value = want.toUpperCase(); find.dispatchEvent(new Event('input')); }
    return { select: select, byId: byId };
  };
  var full = document.querySelector('#plan'), tease = document.querySelector('#plan-teaser');
  if (full) window.LankapakPlan(full); if (tease) window.LankapakPlan(tease, { teaser: true });
})();
