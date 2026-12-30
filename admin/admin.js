/* Lankapak admin */
(function () {
  var B = window.LKP.boot, C = B.content, app = document.getElementById('app'), toast = document.querySelector('.toast');
  var STAT = [['', 'Available', '#fff'], ['prominent', 'Prominent', '#8fd46f'], ['tentative', 'Tentative', '#ffe14d'], ['confirmed', 'Confirmed', '#5bc3ee'], ['sponsor', 'Sponsor', '#f7a14a'], ['hidden', 'Not in use', '#d9d9d9']];
  var PAGES = [
    ['Home', [['home-congress', 'Congress section']]],
    ['What’s on show (Home and Exhibit)', [['mat-paper', 'Paper'], ['mat-plastic', 'Plastic'], ['mat-printing', 'Printing'], ['mat-processing', 'Processing'], ['mat-packaging', 'Packaging']]],
    ['Visit', [['visit-head', 'Top of page'], ['visit-body', 'Wide photo']]],
    ['Exhibit', [['exhibit-head', 'Top of page'], ['exhibit-body', 'Beside the text']]],
    ['Other pages', [['congress-head', 'Congress, top'], ['gallery-head', 'Gallery, top'], ['sponsors-head', 'Sponsors, top'], ['contact-head', 'Contact, top']]]
  ];
  function h(t, a) {            // small element builder
    var e = document.createElement(t); a = a || {};
    for (var k in a) { if (k === 'text') e.textContent = a[k]; else if (k.slice(0, 2) === 'on') e.addEventListener(k.slice(2), a[k]); else if (a[k] === true) e.setAttribute(k, ''); else if (a[k] !== false && a[k] != null) e.setAttribute(k, a[k]); }
    for (var i = 2; i < arguments.length; i++) [].concat(arguments[i]).forEach(function (c) { if (c != null && c !== false) e.append(c); }); return e;
  }
  var tt; function say(t, bad, undo) {
    clearTimeout(tt); toast.replaceChildren(t); toast.className = 'toast on' + (bad ? ' bad' : '');
    if (undo) toast.append(h('button', { type: 'button', text: 'Undo', onclick: function () { toast.className = 'toast'; undo(); } }));
    tt = setTimeout(function () { toast.className = 'toast'; }, bad || undo ? 9000 : 3500);
  }
  function call(what, body) {
    return window.LKP.call(what, body);
  }
  function fail(e) { say(e.message, true); }
  function src(u) { return window.LKP.src(u); }
  function pic(u, focus) { return u ? h('img', { src: src(u), alt: '', loading: 'lazy', 'class': 'f-' + (focus || 'center') + '-p' }) : h('span', { 'class': 'none', text: 'No photo' }); }

  function upload(file, logo) { return window.LKP.upload(file, logo); }
  function chooser(multi, fn) { var i = h('input', { type: 'file', accept: 'image/jpeg,image/png,image/webp', multiple: multi, 'class': 'sr' }); i.onchange = function () { fn([].slice.call(i.files)); i.remove(); }; document.body.append(i); i.click(); }
  function focusSeg(v, fn) {
    var s = h('div', { 'class': 'seg small', role: 'group', 'aria-label': 'Which part of the photo to keep in view' });
    [['top', 'Top'], ['center', 'Middle'], ['bottom', 'Bottom']].forEach(function (o) { s.append(h('button', { type: 'button', text: o[1], 'aria-pressed': String(v === o[0]), onclick: function () { [].forEach.call(s.children, function (b) { b.setAttribute('aria-pressed', 'false'); }); this.setAttribute('aria-pressed', 'true'); fn(o[0]); } })); });
    return s;
  }
  function field(label, input, hint) { return h('label', { 'class': 'fld' }, h('span', { text: label }), input, hint ? h('small', { text: hint }) : null); }

  /* ---------------- floor plan ---------------- */
  function floor() {
    window.STALLS_2027 = JSON.parse(JSON.stringify(C.stalls));
    app.innerHTML = '<div class="ahead"><h1>Floor plan</h1><p>Click one or more stalls, choose a status and save. Press Publish when you’re done.</p></div><div class="counts"></div><div class="fp"><div class="fp-bar"><div class="seg" role="group" aria-label="Area"><button type="button" data-view="all" aria-pressed="true">Both halls</button><button type="button" data-view="a" aria-pressed="false">Hall A</button><button type="button" data-view="b" aria-pressed="false">Hall B</button></div><label class="find">Find a stall <input type="text" placeholder="e.g. A68" autocomplete="off" spellcheck="false"></label><p class="findmsg err" role="status" style="margin:0;max-width:none"></p></div><div class="fp-main"><div class="fp-map"><svg id="plan-admin" role="group" aria-label="Stalls. Use the arrow keys to move and Enter to select."></svg><div class="zoom"><button type="button" data-zoom="1.4" aria-label="Zoom in">+</button><button type="button" data-zoom="0.714" aria-label="Zoom out">−</button></div></div><div class="fp-side"></div></div><div class="legend"></div></div><section class="books"></section>';
    var side = app.querySelector('.fp-side'), chosen = [], dirty = false, form = null, hook = { change: function (ids) { chosen = ids; panel(); } };
    window.LankapakPlan(app.querySelector('#plan-admin'), { flat: true, admin: hook });
    function get(id) { return C.stalls[id] || { status: '', name: '', note: '' }; }
    function same() { var a = chosen.map(function (i) { var g = get(i); return [g.status, g.name, g.note].join('\n'); }); return a.every(function (x) { return x === a[0]; }); }
    function panel() {
      if (!chosen.length) { dirty = false; form = null; side.replaceChildren(h('h3', { text: 'Pick a stall' }), h('p', { style: 'margin-top:12px', text: 'Click a stall to change it. If one company takes several stalls, click them all, then save once.' })); return; }
      var v = dirty && form ? read() : same() ? get(chosen[0]) : { status: null, name: '', note: '' };
      var mixed = !dirty && !same();
      form = h('form', { 'class': 'sform', onsubmit: save },
        h('h2', { text: chosen.length === 1 ? chosen[0] : chosen.length + ' stalls' }),
        chosen.length > 1 ? h('p', { 'class': 'ids', text: chosen.join(', ') }) : null,
        mixed ? h('p', { 'class': 'note', text: 'These stalls have different details. Saving gives them all the same.' }) : null,
        h('fieldset', {}, h('legend', { text: 'Status' }), STAT.map(function (s) { return h('label', { 'class': 'opt-row' }, h('input', { type: 'radio', name: 'status', value: s[0], checked: v.status === s[0] }), h('i', { style: 'background:' + s[2] }), s[1]); })),
        field('Company', h('input', { name: 'name', maxlength: 120, value: v.name }), 'Anyone can see this. It is kept only for Confirmed and Sponsor.'),
        h('button', { 'class': 'btn', text: chosen.length === 1 ? 'Save stall' : 'Save ' + chosen.length + ' stalls' }), h('button', { type: 'button', 'class': 'btn alt', text: 'Clear selection', onclick: function () { dirty = false; hook.clear(); chosen = []; panel(); } }));
      form.addEventListener('input', function () { dirty = true; }); side.replaceChildren(form);
    }
    function read() { var f = new FormData(form); return { status: f.get('status'), name: f.get('name'), note: '' }; }
    function send(ids, v, done) { return call('stalls', { ids: ids, status: v.status, name: v.name, note: v.note }).then(function (r) { C.stalls = r.stalls; ids.forEach(function (i) { hook.set(i, C.stalls[i]); }); lists(); done && done(); }); }
    function save(e) {
      e.preventDefault(); var v = read(), ids = chosen.slice(); if (v.status === null) { say('Choose a status first.', true); return; }
      var b = form.querySelector('.btn'); b.disabled = true;
      send(ids, v, function () { dirty = false; hook.clear(); chosen = []; panel(); say((ids.length === 1 ? 'Stall ' + ids[0] : ids.length + ' stalls') + ' updated.'); }).catch(function (e) { b.disabled = false; fail(e); });
    }
    var filter = '';
    function lists() {
      var all = window.STALL_SHAPES.map(function (s) { return s[0]; }), n = {}; all.forEach(function (i) { var s = get(i).status; n[s] = (n[s] || 0) + 1; });
      app.querySelector('.counts').replaceChildren.apply(app.querySelector('.counts'), STAT.filter(function (s) { return s[0] !== 'hidden' || n.hidden; }).map(function (s) { return h('span', {}, h('i', { style: 'background:' + s[2] }), h('b', { text: String(n[s[0]] || 0) }), ' ' + s[1].toLowerCase()); }));
      var rows = all.filter(function (i) { return C.stalls[i]; }), box = app.querySelector('.books');
      if (!rows.length) { box.replaceChildren(h('h2', { text: 'Bookings' }), h('p', { text: 'No stalls are booked yet. Every stall shows as open to enquiries.' })); return; }
      var body = h('tbody'); function fill() { body.replaceChildren.apply(body, rows.filter(function (i) { var g = get(i); return !filter || (i + ' ' + g.name + ' ' + g.note + ' ' + g.status).toLowerCase().indexOf(filter) > -1; }).map(function (i) { var g = get(i), s = STAT.filter(function (x) { return x[0] === g.status; })[0]; return h('tr', {}, h('th', { scope: 'row', text: i }), h('td', {}, h('i', { style: 'background:' + s[2] }), s[1]), h('td', { text: g.name }), h('td', {}, h('button', { type: 'button', 'class': 'link', text: 'Edit', 'aria-label': 'Edit stall ' + i, onclick: function () { dirty = false; hook.pick([i]); app.querySelector('.fp').scrollIntoView({ behavior: 'smooth' }); } }))); })); }
      fill();
      box.replaceChildren(h('div', { 'class': 'rowhead' }, h('h2', { text: 'Bookings' }), h('input', { type: 'search', placeholder: 'Search company or stall', 'aria-label': 'Search bookings', value: filter, oninput: function () { filter = this.value.trim().toLowerCase(); fill(); } }), h('button', { type: 'button', 'class': 'btn alt small', text: 'Download list', onclick: csv })),
        h('div', { 'class': 'scroll' }, h('table', {}, h('thead', {}, h('tr', {}, ['Stall', 'Status', 'Company', ''].map(function (t) { return h('th', { scope: 'col', text: t }); }))), body)));
      function csv() {
        var q = function (v) { v = String(v); if (/^[=+\-@\t]/.test(v)) v = "'" + v; return '"' + v.replace(/"/g, '""') + '"'; };
        var t = '\ufeffStall,Status,Company\r\n' + rows.map(function (i) { var g = get(i); return [i, STAT.filter(function (x) { return x[0] === g.status; })[0][1], g.name].map(q).join(','); }).join('\r\n');
        var a = h('a', { href: URL.createObjectURL(new Blob([t], { type: 'text/csv' })), download: 'lankapak-stalls.csv' }); a.click();
      }
    }
    panel(); lists();
  }

  /* ---------------- page photos ---------------- */
  function pickFromGallery(fn) {
    var d = h('dialog', { 'class': 'pick', 'aria-label': 'Choose a gallery photo' }, h('div', { 'class': 'rowhead' }, h('h2', { text: 'Choose a photo' }), h('button', { type: 'button', 'class': 'btn alt small', text: 'Close', onclick: function () { d.close(); } })), h('div', { 'class': 'pickgrid' }, C.gallery.map(function (g) { return h('button', { type: 'button', 'aria-label': g.caption || 'Photo', onclick: function () { d.close(); fn(g); } }, pic(g.thumb || g.src, g.focus)); })));
    d.addEventListener('close', function () { d.remove(); }); document.body.append(d); d.showModal();
  }
  function photos() {
    app.replaceChildren(h('div', { 'class': 'ahead' }, h('h1', { text: 'Page photos' }), h('p', { text: 'These are the photos built into each page. Press Publish when you’re done.' })), oldBanner());
    PAGES.forEach(function (pg) {
      app.append(h('section', { 'class': 'group' }, h('h2', { text: pg[0] }), h('div', { 'class': 'cards' }, pg[1].map(function (s) { return card(s[0], s[1]); }))));
    });
    function card(slot, label) {
      var p = C.photos[slot] || { src: '', focus: 'center', alt: '' }, box = h('article', { 'class': 'card' });
      function save(n, m) { var old = Object.assign({}, p); return call('photo', Object.assign({ slot: slot }, p, n)).then(function (r) { p = C.photos[slot] = r.photo; draw(); say(m || 'Changed.', false, m === 'Photo removed.' ? function () { save(old, 'Photo put back.'); } : null); }).catch(fail); }
      function draw() {
        box.replaceChildren(h('div', { 'class': 'prev' }, pic(p.src, p.focus)), h('h3', { text: label }),
          h('div', { 'class': 'acts' }, h('button', { type: 'button', 'class': 'btn small', text: p.src ? 'Replace' : 'Add photo', 'aria-label': (p.src ? 'Replace ' : 'Add ') + label + ' photo', onclick: function () { chooser(false, function (f) { if (!f[0]) return; box.classList.add('busy'); upload(f[0]).then(function (r) { return save({ src: r.src, focus: 'center', alt: '' }, 'Photo changed.'); }).catch(fail).then(function () { box.classList.remove('busy'); }); }); } }),
            C.gallery.length ? h('button', { type: 'button', 'class': 'btn alt small', text: 'From gallery', onclick: function () { pickFromGallery(function (g) { save({ src: g.src, focus: g.focus, alt: g.caption }, 'Photo changed.'); }); } }) : null,
            p.src ? h('button', { type: 'button', 'class': 'link', text: 'Remove', onclick: function () { save({ src: '' }, 'Photo removed.'); } }) : null),
          p.src ? h('div', { 'class': 'fld' }, h('span', { text: 'Keep in view' }), focusSeg(p.focus, function (v) { save({ focus: v }); }), h('small', { text: 'Top also hides a date strip along the bottom.' })) : null,
          p.src ? field('Description', h('input', { value: p.alt, maxlength: 160, onchange: function () { save({ alt: this.value }); } }), 'Read aloud to visitors who can’t see the photo.') : null);
      }
      draw(); return box;
    }
  }

  /* ---------------- gallery ---------------- */
  var chain = Promise.resolve();
  function saveGallery(msg, undo) { var g = JSON.parse(JSON.stringify(C.gallery)); chain = chain.then(function () { return call('gallery', { gallery: g }); }).then(function () { say(msg || 'Changed.', false, undo); }).catch(fail); return chain; }
  function gallery() {
    var last = (C.gallery[0] || {}).album || '', album = h('input', { value: last, maxlength: 60, placeholder: 'e.g. Lankapak 2027', list: 'albums' }), grid = h('div', { 'class': 'cards' });
    var drop = h('div', { 'class': 'drop' }, field('Album for new photos', album), h('button', { type: 'button', 'class': 'btn', text: 'Add photos', onclick: function () { chooser(true, add); } }), h('p', { text: 'or drop them here. You can add many at once.' }), h('p', { 'class': 'prog', role: 'status' }));
    ['dragover', 'dragleave', 'drop'].forEach(function (t) { drop.addEventListener(t, function (e) { if (!e.dataTransfer || [].indexOf.call(e.dataTransfer.types, 'Files') < 0) return; e.preventDefault(); drop.classList.toggle('over', t === 'dragover'); if (t === 'drop') add([].slice.call(e.dataTransfer.files)); }); });
    app.replaceChildren(h('div', { 'class': 'ahead' }, h('h1', { text: 'Gallery' }), h('p', { text: 'The first five photos also appear on the home page. Press Publish when you’re done.' })), oldBanner(), drop, h('datalist', { id: 'albums' }), grid);
    function add(files) {
      if (!files.length) return; var prog = drop.querySelector('.prog'), done = 0, bad = [], fresh = [], a = album.value.trim();
      files.reduce(function (p, f) { return p.then(function () { prog.textContent = 'Uploading ' + (done + 1) + ' of ' + files.length; return upload(f).then(function (r) { fresh.push({ src: r.src, thumb: r.thumb, caption: '', album: a, focus: 'center' }); }).catch(function (e) { bad.push(f.name + ': ' + e.message); }).then(function () { done++; }); }); }, Promise.resolve()).then(function () {
        prog.textContent = bad.length ? 'Not added. ' + bad.join(' ') : ''; if (!fresh.length) return; C.gallery = fresh.concat(C.gallery); draw(); saveGallery(fresh.length === 1 ? 'Photo added.' : fresh.length + ' photos added.');
      });
    }
    function move(i, to) { if (to < 0 || to >= C.gallery.length) return; var g = C.gallery.splice(i, 1)[0]; C.gallery.splice(to, 0, g); draw(); saveGallery('Order updated.'); }
    var from = null;
    function draw() {
      var names = []; C.gallery.forEach(function (g) { if (g.album && names.indexOf(g.album) < 0) names.push(g.album); });
      var dl = app.querySelector('#albums'); dl.replaceChildren.apply(dl, names.map(function (n) { return h('option', { value: n }); }));
      grid.replaceChildren.apply(grid, C.gallery.map(function (g, i) {
        var c = h('article', { 'class': 'card' }, h('div', { 'class': 'prev', draggable: 'true', title: 'Drag to reorder' }, pic(g.thumb || g.src, g.focus)),
          h('div', { 'class': 'acts' }, h('button', { type: 'button', 'class': 'btn alt small', text: 'Earlier', disabled: i === 0, 'aria-label': 'Move photo ' + (i + 1) + ' earlier', onclick: function () { move(i, i - 1); } }), h('button', { type: 'button', 'class': 'btn alt small', text: 'Later', disabled: i === C.gallery.length - 1, 'aria-label': 'Move photo ' + (i + 1) + ' later', onclick: function () { move(i, i + 1); } }),
            h('button', { type: 'button', 'class': 'link', text: 'Delete', 'aria-label': 'Delete photo ' + (i + 1), onclick: function () { C.gallery.splice(i, 1); draw(); saveGallery('Photo deleted.', function () { C.gallery.splice(i, 0, g); draw(); saveGallery('Photo put back.'); }); } })),
          field('Caption', h('input', { value: g.caption, maxlength: 160, onchange: function () { g.caption = this.value; saveGallery(); } })), field('Album', h('input', { value: g.album, maxlength: 60, list: 'albums', onchange: function () { g.album = this.value; saveGallery(); } })),
          h('div', { 'class': 'fld' }, h('span', { text: 'Keep in view' }), focusSeg(g.focus, function (v) { g.focus = v; c.querySelector('img').className = 'f-' + v + '-p'; saveGallery(); })));
        var pv = c.querySelector('.prev'); pv.addEventListener('dragstart', function (e) { from = i; e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', ''); });
        c.addEventListener('dragover', function (e) { if (from !== null) { e.preventDefault(); c.classList.add('over'); } }); c.addEventListener('dragleave', function () { c.classList.remove('over'); });
        c.addEventListener('drop', function (e) { c.classList.remove('over'); if (from === null) return; e.preventDefault(); var f = from; from = null; if (f !== i) move(f, i); }); pv.addEventListener('dragend', function () { from = null; }); return c;
      }));
    }
    draw();
  }

  /* ---------------- sponsors ---------------- */
  function sponsors() {
    var S = JSON.parse(JSON.stringify(C.sponsors)), dirty = false; leave = function () { return dirty; };
    var btn = h('button', { 'class': 'btn', type: 'button', text: 'Apply changes', onclick: save }), wrap = h('div');
    app.replaceChildren(h('div', { 'class': 'ahead' }, h('h1', { text: 'Sponsors' }), h('p', { text: 'Edit the list, press Apply changes, then Publish. Remove last year’s sponsors here when you’re ready to list new ones.' })), oldBanner(), wrap, h('div', { 'class': 'savebar' }, btn));
    app.oninput = function () { dirty = true; };
    function save() { btn.disabled = true; call('sponsors', S).then(function (r) { C.sponsors = r.sponsors; dirty = false; say('Sponsors updated.'); }).catch(fail).then(function () { btn.disabled = false; }); }
    function draw() {
      wrap.replaceChildren.apply(wrap, [['show', 'Exhibition', 'heading'], ['congress', 'Packaging Congress', 'congressHeading']].map(function (g) {
        return h('section', { 'class': 'group' }, h('h2', { text: g[1] }), field('Heading on the website', h('input', { value: S[g[2]], maxlength: 80, oninput: function () { S[g[2]] = this.value; } })),
          h('div', { 'class': 'cards' }, S.items.filter(function (s) { return s.group === g[0]; }).map(card)),
          h('button', { type: 'button', 'class': 'btn alt', text: 'Add a sponsor', onclick: function () { S.items.push({ group: g[0], tier: B.tiers[g[0]][0], name: '', logo: '', url: '' }); dirty = true; draw(); var c = wrap.querySelectorAll('.group')[g[0] === 'show' ? 0 : 1].querySelectorAll('.card'); c[c.length - 1].querySelector('input').focus(); } }));
      }));
    }
    function card(s) {
      return h('article', { 'class': 'card' }, h('div', { 'class': 'prev logo' }, s.logo ? h('img', { src: src(s.logo), alt: '' }) : h('span', { 'class': 'none', text: 'No logo' })),
        h('div', { 'class': 'acts' }, h('button', { type: 'button', 'class': 'btn small', text: s.logo ? 'Replace logo' : 'Add logo', onclick: function (e) { var c = e.target.closest('.card'); chooser(false, function (f) { if (!f[0]) return; c.classList.add('busy'); upload(f[0], true).then(function (r) { s.logo = r.src; dirty = true; draw(); say('Logo added. Press Apply changes to use it.'); }).catch(function (x) { c.classList.remove('busy'); fail(x); }); }); } }),
          h('button', { type: 'button', 'class': 'link', text: 'Remove', 'aria-label': 'Remove ' + (s.name || 'sponsor'), onclick: function () { S.items.splice(S.items.indexOf(s), 1); dirty = true; draw(); say('Removed. Press Apply changes to keep that.'); } })),
        field('Name', h('input', { value: s.name, maxlength: 120, oninput: function () { s.name = this.value; } })),
        field('Level', (function () { var x = h('select', { onchange: function () { s.tier = this.value; dirty = true; } }, B.tiers[s.group].map(function (t) { return h('option', { text: t, value: t }); })); x.value = s.tier; return x; })()),
        field('Website', h('input', { value: s.url, type: 'url', placeholder: 'https://', oninput: function () { s.url = this.value; } }), 'Optional.'));
    }
    draw();
  }

  /* ---------------- event and login ---------------- */
  function event() {
    var e = C.event, f = h('form', { 'class': 'plain', onsubmit: function (x) { x.preventDefault(); var d = new FormData(f), b = f.querySelector('.btn'); b.disabled = true; call('event', { dates: d.get('dates'), venue: d.get('venue'), email: d.get('email').trim(), x: 0 }).then(function (r) { C.event = r.event; dirty = false; say('Event details updated.'); }).catch(fail).then(function () { b.disabled = false; }); } },
      field('Dates', h('input', { name: 'dates', value: e.dates, maxlength: 80, placeholder: 'e.g. 22 to 24 October 2027' }), 'Leave empty to show “To be announced”. Once set, “Get the 2027 dates” buttons change to “Register for 2027”.'), field('Venue', h('input', { name: 'venue', value: e.venue, maxlength: 120, placeholder: 'e.g. BMICH, Colombo' })),
      field('Contact email shown to visitors', h('input', { name: 'email', type: 'email', required: true, value: e.email }), 'Forms can’t send from GitHub, so visitors are asked to use this address.'),
      h('button', { 'class': 'btn', text: 'Apply changes' }));
    var dirty = false; f.addEventListener('input', function () { dirty = true; }); leave = function () { return dirty; };
    app.replaceChildren(h('div', { 'class': 'ahead' }, h('h1', { text: 'Event details' })), f);
  }

  /* ---------------- old WordPress photos ---------------- */
  function oldOnes() {
    var m = {}; function a(u, l) { if (u && u.indexOf(B.old) === 0) m[u] = l; }
    Object.keys(C.photos).forEach(function (k) { a(C.photos[k].src, false); }); C.gallery.forEach(function (g) { a(g.src, false); }); C.sponsors.items.forEach(function (s) { a(s.logo, true); }); return m;
  }
  function oldBanner() { return h('span', { hidden: true }); }

  /* ---------------- tabs ---------------- */
  window.LKP.unsaved = function () { return !!(leave && leave()); };
  var TABS = [['floor', 'Floor plan', floor], ['photos', 'Page photos', photos], ['gallery', 'Gallery', gallery], ['sponsors', 'Sponsors', sponsors], ['event', 'Event details', event]], nav = document.querySelector('.tabs'), leave = null;
  nav.append.apply(nav, TABS.map(function (t) { return h('button', { type: 'button', role: 'tab', 'data-tab': t[0], text: t[1], onclick: function () { location.hash = t[0]; } }); }));
  var now = null;
  function go() {
    var k = location.hash.slice(1), t = TABS.filter(function (x) { return x[0] === k; })[0] || TABS[0]; if (t[0] === now) return;
    if (leave && leave() && !confirm('You have changes that are not saved. Leave without saving?')) { history.replaceState(null, '', '#' + now); return; }
    leave = null; app.oninput = null; now = t[0]; nav.querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-selected', String(b.dataset.tab === t[0])); }); scrollTo(0, 0); t[2]();
  }
  addEventListener('hashchange', go); addEventListener('beforeunload', function (e) { if (leave && leave()) e.preventDefault(); }); go();
})();
