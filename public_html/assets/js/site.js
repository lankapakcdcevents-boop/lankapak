/* Menu, 2027 details, materials and forms. */
(function () {
  var C = window.LANKAPAK || {};
  document.querySelectorAll('[data-cfg]').forEach(function (n) { if (C[n.dataset.cfg]) n.textContent = C[n.dataset.cfg]; });
  // wording that changes once the dates are set in the admin area
  if (C.dates) document.querySelectorAll('[data-dated]').forEach(function (n) { n.textContent = n.dataset.dated; });
  if (C.dates) document.querySelectorAll('form[data-done-dated]').forEach(function (n) { n.dataset.done = n.dataset.doneDated; });

  /* photos */
  function el(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x) e.textContent = x; return e; }
  function img(src, alt, focus, lazy) { var i = new Image(); if (lazy) i.loading = 'lazy'; i.decoding = 'async'; i.alt = alt || ''; i.className = 'f-' + (focus || 'center') + '-p'; i.src = src; return i; }
  document.querySelectorAll('[data-photo]').forEach(function (f) {
    var p = (C.photos || {})[f.dataset.photo]; if (!p || !p.src) { f.hidden = true; return; }
    f.hidden = false; var i = img(p.src, p.alt, p.focus, !f.closest('.pagehead')); i.onerror = function () { f.hidden = true; }; f.append(i);
  });

  /* gallery */
  var G = (C.gallery || []).slice(), viewer, at = 0, set = G;
  function show(n) { at = (n + set.length) % set.length; var g = set[at]; viewer.querySelector('.pic').replaceChildren(img(g.src, g.caption)); viewer.querySelector('p').textContent = g.caption || ''; viewer.querySelector('.n').textContent = (at + 1) + ' of ' + set.length; }
  function view(list, n) {
    set = list;
    if (!viewer) {
      viewer = el('dialog', 'viewer'); viewer.setAttribute('aria-label', 'Photo viewer');
      viewer.innerHTML = '<div class="bar"><span class="n"></span><button type="button" class="x">Close</button></div><div class="pic" style="min-height:0"></div><div class="cap"><button type="button" class="b">Previous</button><p aria-live="polite"></p><button type="button" class="f">Next</button></div>';
      document.body.append(viewer);
      viewer.querySelector('.x').onclick = function () { viewer.close(); }; viewer.querySelector('.b').onclick = function () { show(at - 1); }; viewer.querySelector('.f').onclick = function () { show(at + 1); };
      viewer.addEventListener('keydown', function (e) { if (e.key === 'ArrowLeft') show(at - 1); if (e.key === 'ArrowRight') show(at + 1); });
      var x0 = null; viewer.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; }, { passive: true });
      viewer.addEventListener('touchend', function (e) { var d = e.changedTouches[0].clientX - x0; if (Math.abs(d) > 50) show(at + (d < 0 ? 1 : -1)); });
    }
    show(n); viewer.showModal();
  }
  function shot(g, list) {
    var b = el('button', 'shot'); b.type = 'button'; b.setAttribute('aria-label', 'Open photo: ' + (g.caption || 'untitled')); var i = img(g.thumb || g.src, '', g.focus, true);
    i.onerror = function () { (b.closest('figure') || b).remove(); }; b.append(i); b.onclick = function () { view(list, list.indexOf(g)); }; return b;
  }
  document.querySelectorAll('[data-gallery=latest]').forEach(function (n) { var five = G.slice(0, 5); if (five.length < 3) { n.closest('section').hidden = true; return; } five.forEach(function (g) { n.append(shot(g, G)); }); });
  var full = document.querySelector('[data-gallery=all]');
  if (full) {
    var bar = document.querySelector('.albums'), names = []; G.forEach(function (g) { if (g.album && names.indexOf(g.album) < 0) names.push(g.album); });
    var draw = function (a) {
      var list = a ? G.filter(function (g) { return g.album === a; }) : G; full.replaceChildren();
      list.forEach(function (g, i) { var f = el('figure', i % 5 < 2 ? 'big' : ''); f.append(shot(g, list)); if (g.caption) f.append(el('figcaption', '', g.caption)); full.append(f); });
      bar.querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.a === a); });
    };
    if (names.length > 1) [''].concat(names).forEach(function (a) { var b = el('button', '', a || 'All photos'); b.type = 'button'; b.dataset.a = a; b.onclick = function () { draw(a); }; bar.append(b); });
    draw(''); if (!G.length) full.append(el('p', 'lead', 'Photos will be added here soon.'));
  }

  /* sponsors */
  var SP = C.sponsors || { items: [] }, ORDER = { show: ['Principal', 'Platinum', 'Gold', 'Silver', 'Bronze', 'Partner'], congress: ['Diamond', 'Platinum', 'Gold', 'Silver', 'Partner'] };
  document.querySelectorAll('[data-sponsors]').forEach(function (n) {
    var g = n.dataset.sponsors, items = SP.items.filter(function (s) { return s.group === g; }); if (!items.length) { n.hidden = true; return; }
    if (n.dataset.heading !== 'keep') { var h = el('h2', '', g === 'congress' ? SP.congressHeading : SP.heading); h.style.marginBottom = '32px'; n.append(h); }
    var dl = el('dl', 'tiers'), k = 0;
    ORDER[g].forEach(function (t) {
      var of = items.filter(function (s) { return s.tier === t; }); if (!of.length) return;
      var row = el('div', 'tier t' + (g === 'show' ? k : k + 1)), dd = el('dd', 'logos'); k++; row.append(el('dt', '', t), dd);
      of.forEach(function (s) {
        var p = el(s.url ? 'a' : 'div', 'plate'); if (s.url) { p.href = s.url; p.target = '_blank'; p.rel = 'noopener'; }
        if (s.logo) { var i = img(s.logo, '', '', true); i.onerror = function () { i.remove(); }; p.append(i); } p.append(el('span', '', s.name)); dd.append(p);
      });
      dl.append(row);
    });
    n.append(dl);
  });

  var m = document.querySelector('.menu'), nav = document.querySelector('.nav');
  function menu(o) { nav.classList.toggle('open', o); m.setAttribute('aria-expanded', o); m.textContent = o ? 'Close' : 'Menu'; }
  m.addEventListener('click', function () { menu(!nav.classList.contains('open')); });
  nav.addEventListener('click', function (e) { if (e.target.closest('a')) menu(false); });
  addEventListener('keydown', function (e) { if (e.key === 'Escape' && nav.classList.contains('open')) { menu(false); m.focus(); } });

  var strips = document.querySelectorAll('.strip');
  strips.forEach(function (s) {
    var b = s.querySelector('button');
    function open() { strips.forEach(function (o) { o.classList.toggle('open', o === s); o.querySelector('button').setAttribute('aria-expanded', o === s); }); }
    b.addEventListener('click', open);
  });

  /* forms */
  var q = new URLSearchParams(location.search), stalls = (q.get('stalls') || '').toUpperCase().split(',').filter(function (s) { return /^[ABF]\d{1,3}$/.test(s); });
  var sf = document.querySelector('[name=stalls]'); if (sf && stalls.length) sf.value = stalls.join(', ');
  var topic = document.querySelector('[name=interest]'); if (topic && q.get('about')) [].forEach.call(topic.options, function (o) { if (o.value.toLowerCase() === q.get('about').toLowerCase()) topic.value = o.value; });

  document.querySelectorAll('form[data-form]').forEach(function (f) {
    f.noValidate = true; if (C.formHandler) f.action = C.formHandler;
    var st = f.querySelector('.status'), btn = f.querySelector('button[type=submit]'), label = btn.textContent;
    function err(i, t) {
      var id = i.id + '-e', e = document.getElementById(id); if (!t) { i.removeAttribute('aria-invalid'); i.removeAttribute('aria-describedby'); if (e) e.remove(); return; }
      if (!e) { e = document.createElement('p'); e.id = id; e.className = 'err'; i.after(e); } e.textContent = t; i.setAttribute('aria-invalid', 'true'); i.setAttribute('aria-describedby', id);
    }
    function check(i) {
      var v = i.value.trim(), n = i.dataset.name || 'this';
      if (i.required && !v) return 'Enter ' + n + '.';
      if (v && i.type === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) return 'Enter an email address like name@company.com.';
      if (v && i.type === 'tel' && v.replace(/\D/g, '').length < 7) return 'Enter the full number, including the country code.';
      return '';
    }
    f.addEventListener('input', function (e) { if (e.target.getAttribute('aria-invalid') && !check(e.target)) err(e.target, ''); });
    f.addEventListener('focusout', function (e) { if (e.target.matches('input,select,textarea') && e.target.value && e.target.name !== 'website' && check(e.target)) err(e.target, check(e.target)); });
    f.addEventListener('submit', function (e) {
      e.preventDefault(); var first = null; st.textContent = ''; st.className = 'status full';
      f.querySelectorAll('input,select,textarea').forEach(function (i) { if (i.name === 'website' || i.type === 'hidden') return; var t = check(i); err(i, t); if (t && !first) first = i; });
      if (first) { first.focus(); return; }
      btn.disabled = true; btn.textContent = 'Sending';
      function fail(t) {
        st.className = 'status full bad'; st.textContent = (t || 'Your form was not sent.') + ' You can email us instead: ';
        var a = document.createElement('a'), body = []; new FormData(f).forEach(function (v, k) { if (v && k !== 'website' && k !== 'form') body.push(k + ': ' + v); });
        a.href = 'mailto:' + C.email + '?subject=' + encodeURIComponent('Lankapak 2027 enquiry') + '&body=' + encodeURIComponent(body.join('\n')); a.textContent = C.email; st.append(a);
      }
      fetch(f.action, { method: 'POST', body: new FormData(f), headers: { Accept: 'application/json' } }).then(function (r) { return r.json(); }).then(function (r) {
        if (!r.ok) return fail(r.message); st.className = 'status full ok'; st.textContent = f.dataset.done; f.reset();
      }).catch(function () { fail(); }).then(function () { btn.disabled = false; btn.textContent = label; });
    });
  });
})();
