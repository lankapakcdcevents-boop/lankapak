/* Lets the Lankapak admin run on GitHub Pages: changes are saved to the repository. */
(function () {
  var API = 'https://api.github.com', FILE = 'assets/js/content.js', OLD = 'https://lankapak.com/wp-content/uploads/';
  var TIERS = { show: ['Principal', 'Platinum', 'Gold', 'Silver', 'Bronze', 'Partner'], congress: ['Diamond', 'Platinum', 'Gold', 'Silver', 'Partner'] };
  var STAT = ['prominent', 'tentative', 'confirmed', 'sponsor', 'hidden'], KEY = 'lankapak-admin-key';
  var owner = location.hostname.split('.')[0], repo = location.pathname.split('/').filter(Boolean)[0];
  if (repo === 'admin') repo = location.hostname;      // a username.github.io site
  var key = '', branch = 'main', root = '', content = null, ops = [], pics = {}, door = document.querySelector('.door'), bar = document.querySelector('.pub');
  function $(s) { return document.querySelector(s); }
  function box(st) { return { get: function () { try { return st().getItem(KEY) || ''; } catch (e) { return ''; } }, set: function (v) { try { v ? st().setItem(KEY, v) : st().removeItem(KEY); } catch (e) {} } }; }
  var tab = box(function () { return sessionStorage; }), keep = box(function () { return localStorage; });

  /* ---- reading and writing the content file ---- */
  function parse(t) {
    var a = /window\.LANKAPAK=(\{.*\});/.exec(t), b = /window\.STALLS_2027=(\{.*\});/.exec(t); if (!a || !b) throw new Error('The content file in the repository could not be read. Upload assets/js/content.js again.');
    var s = JSON.parse(a[1]), st = JSON.parse(b[1]), stalls = {};
    Object.keys(st).forEach(function (k) { stalls[k] = { status: st[k].status || '', name: st[k].name || '', note: '' }; });
    return { event: { dates: s.dates || '', venue: s.venue || '', email: s.email || '' }, photos: s.photos || {}, gallery: s.gallery || [], sponsors: s.sponsors || { heading: '', congressHeading: '', items: [] }, stalls: stalls };
  }
  function write(c) {
    var st = {}; Object.keys(c.stalls).forEach(function (k) { var s = c.stalls[k]; if (!s.status) return; st[k] = { status: s.status }; if (s.name) st[k].name = s.name; });
    var j = function (o) { return JSON.stringify(o).replace(/</g, '\\u003C'); };
    return '/* Written by the admin area. Change it there, not here. */\nwindow.LANKAPAK=' + j({ dates: c.event.dates, venue: c.event.venue, email: c.event.email, formHandler: 'send.php', photos: c.photos, gallery: c.gallery, sponsors: c.sponsors }) + ';\nwindow.STALLS_2027=' + j(st) + ';\n';
  }
  function b64text(t) { var b = new TextEncoder().encode(t), s = ''; for (var i = 0; i < b.length; i += 8192) s += String.fromCharCode.apply(null, b.subarray(i, i + 8192)); return btoa(s); }
  function text64(t) { return new TextDecoder().decode(Uint8Array.from(atob(t.replace(/\s/g, '')), function (c) { return c.charCodeAt(0); })); }
  function blob64(b) { return new Promise(function (ok, no) { var r = new FileReader(); r.onload = function () { ok(r.result.split(',')[1]); }; r.onerror = function () { no(new Error('A photo could not be read. Add it again.')); }; r.readAsDataURL(b); }); }

  /* ---- GitHub ---- */
  function gh(path, method, body) {
    var h = { Accept: 'application/vnd.github+json', Authorization: 'Bearer ' + key }; if (body) h['Content-Type'] = 'application/json';
    return fetch(API + '/repos/' + owner + '/' + repo + path, { method: method || 'GET', headers: h, body: body ? JSON.stringify(body) : undefined, cache: 'no-store' }).then(function (r) {
      if (r.ok) return r.json();
      var m = { 401: 'GitHub did not accept that key. It may be mistyped or expired. Make a new one.', 403: 'This key can’t change the repository. Make a new one with “Contents” set to “Read and write”.', 404: 'This key can’t reach the repository “' + repo + '”. When you make the key, select that repository.' }[r.status];
      if (r.status === 403 && r.headers.get('x-ratelimit-remaining') === '0') m = 'GitHub is limiting requests. Wait a few minutes, then try again.';
      var e = new Error(m || 'GitHub could not do that just now (' + r.status + '). Try again.'); e.status = r.status; throw e;
    }, function () { throw new Error('No connection to GitHub. Check your internet and try again.'); });
  }
  function latest() {
    return gh('/git/ref/heads/' + encodeURIComponent(branch)).then(function (r) { var sha = r.object.sha; return gh('/git/commits/' + sha).then(function (c) { return gh('/git/trees/' + c.tree.sha + '?recursive=1').then(function (t) {
      var hit = t.tree.filter(function (f) { return f.path === FILE || f.path === 'docs/' + FILE; })[0]; if (!hit) throw new Error('The website files were not found in the repository. Upload them first.');
      root = hit.path.slice(0, -FILE.length); return gh('/git/blobs/' + hit.sha).then(function (b) { return { commit: sha, tree: c.tree.sha, content: parse(text64(b.content)) }; });
    }); }); });
  }
  function connect(k) {
    key = k; return gh('').then(function (r) { branch = r.default_branch; return gh('/git/blobs', 'POST', { content: 'check', encoding: 'utf-8' }); }).then(latest);   // the test blob proves the key can write
  }

  /* ---- changes wait here until Publish is pressed ---- */
  function label(what, b) { return what === 'stalls' ? 'Stalls ' + b.ids.join(', ') : what === 'photo' ? 'Page photo' : { gallery: 'Gallery', sponsors: 'Sponsors', event: 'Event details' }[what]; }
  function clean(v, n) { return String(v || '').replace(/[\x00-\x1F\x7F]+/g, ' ').trim().slice(0, n); }
  function okPic(u) { if (u && !/^uploads\/[a-z0-9-]+\.(webp|jpg|png)$/.test(u) && u.indexOf(OLD) !== 0) throw new Error('That picture address is not allowed.'); return u || ''; }
  function make(what, b) {      // returns a function that applies one change to any copy of the content
    if (what === 'stalls') {
      if (b.status && STAT.indexOf(b.status) < 0) throw new Error('Choose a status.');
      var nm = b.status === 'confirmed' || b.status === 'sponsor' ? clean(b.name, 120) : '';
      return function (c) { b.ids.forEach(function (i) { if (b.status) c.stalls[i] = { status: b.status, name: nm, note: '' }; else delete c.stalls[i]; }); };
    }
    if (what === 'photo') { var p = { src: okPic(b.src), focus: b.focus, alt: clean(b.alt, 160) }; return function (c) { c.photos[b.slot] = p; }; }
    if (what === 'gallery') { var g = b.gallery.map(function (x) { return { src: okPic(x.src), thumb: okPic(x.thumb) || x.src, caption: clean(x.caption, 160), album: clean(x.album, 60), focus: x.focus }; }); return function (c) { c.gallery = JSON.parse(JSON.stringify(g)); }; }
    if (what === 'sponsors') {
      var s = { heading: clean(b.heading, 80), congressHeading: clean(b.congressHeading, 80), items: b.items.map(function (x) {
        var n = clean(x.name, 120), u = clean(x.url, 300); if (!n) throw new Error('Every sponsor needs a name.');
        if (u && !/^https?:\/\/[^\s"'<>]+$/i.test(u)) throw new Error('The web address for ' + n + ' should start with https://');
        return { group: x.group, tier: x.tier, name: n, logo: okPic(x.logo), url: u };
      }) }; return function (c) { c.sponsors = JSON.parse(JSON.stringify(s)); };
    }
    if (what === 'event') { if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(b.email)) throw new Error('The contact email is not valid.'); var e = { dates: clean(b.dates, 80), venue: clean(b.venue, 120), email: b.email }; return function (c) { c.event = e; }; }
    throw new Error('Unknown request.');
  }
  function call(what, b) {
    return Promise.resolve().then(function () {
      var id = what === 'photo' ? 'photo:' + b.slot : what === 'stalls' ? 'stalls:' + b.ids.join() : what, fn = make(what, b); fn(content);
      ops = ops.filter(function (o) { return o.id !== id; }); ops.push({ id: id, text: label(what, b), fn: fn }); show();
      var c = JSON.parse(JSON.stringify(content)); return { ok: true, stalls: c.stalls, photo: c.photos[b.slot], gallery: c.gallery, sponsors: c.sponsors, event: c.event };
    });
  }

  /* ---- photos are shrunk here in the browser, which also removes location data ---- */
  function draw(bmp, max, logo) {
    var k = Math.min(1, max / Math.max(bmp.width, bmp.height)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(bmp.width * k)); c.height = Math.max(1, Math.round(bmp.height * k)); c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
    var to = function (t, q) { return new Promise(function (ok) { c.toBlob(ok, t, q); }); };
    return to('image/webp', logo ? .92 : .82).then(function (b) { return b && b.type === 'image/webp' ? b : to(logo ? 'image/png' : 'image/jpeg', .84); });
  }
  function upload(file, logo) {
    return createImageBitmap(file, { imageOrientation: 'from-image' }).catch(function () { throw new Error(/hei[cf]/i.test(file.type + file.name) ? file.name + ' is an iPhone HEIC photo. Save it as a JPG first.' : 'Use a JPG, PNG or WebP picture.'); }).then(function (bmp) {
      var r = crypto.getRandomValues(new Uint8Array(6)), name = new Date().toISOString().slice(0, 10).replace(/-/g, '') + '-' + [].map.call(r, function (x) { return ('0' + x.toString(16)).slice(-2); }).join('');
      var put = function (b, end) { var p = 'uploads/' + name + end + '.' + { 'image/webp': 'webp', 'image/png': 'png', 'image/jpeg': 'jpg' }[b.type]; pics[p] = { blob: b, url: URL.createObjectURL(b), sent: false }; return p; };
      if (logo) return draw(bmp, 900, true).then(function (b) { var p = put(b, ''); return { src: p, thumb: p }; });
      return draw(bmp, 2000).then(function (b) { var p = put(b, ''); return draw(bmp, 800).then(function (s) { return { src: p, thumb: put(s, '-s') }; }); });
    });
  }
  function src(u) { return pics[u] ? pics[u].url : /^uploads\//.test(u) ? '../' + u : u; }

  /* ---- publish everything as one commit ---- */
  var busy = false;
  function show(t, state) {
    bar.hidden = !ops.length && !t; bar.className = 'pub' + (state ? ' ' + state : ''); $('.pub p').textContent = t || (ops.length === 1 ? '1 change is' : ops.length + ' changes are') + ' not on the website yet.';
    $('.pub button').hidden = !ops.length || busy; $('.pub button').textContent = key ? 'Publish' : 'Sign in to publish';
  }
  function publish() {
    if (busy) return; if (!key) { door.hidden = false; $('#look').textContent = 'Back to editing'; scrollTo(0, 0); $('#key').focus(); return; }
    if (window.LKP.unsaved && window.LKP.unsaved()) { show('Press “Apply changes” on this page first, then publish.', 'bad'); return; }
    busy = true; var sent = ops.slice(), text;
    function attempt(n) {
      return latest().then(function (L) {
        sent.forEach(function (o) { o.fn(L.content); }); text = write(L.content);
        var need = Object.keys(pics).filter(function (p) { return !pics[p].sent && text.indexOf(p) > -1; }), tree = [], i = 0;
        return need.reduce(function (q, p) { return q.then(function () { show('Sending photo ' + (++i) + ' of ' + need.length + '. Keep this page open.'); return pics[p].sha ? pics[p].sha : blob64(pics[p].blob).then(function (d) { return gh('/git/blobs', 'POST', { content: d, encoding: 'base64' }); }).then(function (r) { return pics[p].sha = r.sha; }); }).then(function (sha) { tree.push({ path: root + p, mode: '100644', type: 'blob', sha: sha }); }); }, Promise.resolve()).then(function () {
          show('Publishing. Keep this page open.'); return gh('/git/blobs', 'POST', { content: b64text(text), encoding: 'base64' });
        }).then(function (r) { tree.push({ path: root + FILE, mode: '100644', type: 'blob', sha: r.sha }); return gh('/git/trees', 'POST', { base_tree: L.tree, tree: tree }); })
          .then(function (t) { return gh('/git/commits', 'POST', { message: 'Admin: ' + sent.map(function (o) { return o.text; }).join('; ').slice(0, 200), tree: t.sha, parents: [L.commit] }); })
          .then(function (c) { return gh('/git/refs/heads/' + encodeURIComponent(branch), 'PATCH', { sha: c.sha, force: false }); })
          .then(function () { need.forEach(function (p) { pics[p].sent = true; }); });
      }).catch(function (e) { if ((e.status === 422 || e.status === 409) && n < 3) return attempt(n + 1); throw e; });      // someone else published a moment ago
    }
    show('Publishing. Keep this page open.');
    attempt(1).then(function () { busy = false; ops = ops.filter(function (o) { return sent.indexOf(o) < 0; }); if (ops.length) return show(); live(text, 0); }).catch(function (e) { busy = false; show(e.message + ' Your changes are still here.', 'bad'); });
  }
  function live(text, n) {
    if (ops.length || busy) return; if (n > 40) return show('Published. GitHub is taking longer than usual to update the website. Check it again in a few minutes.', 'good');
    show('Published. GitHub is updating the website, which usually takes a minute or two.', 'good');
    setTimeout(function () { fetch('../' + FILE + '?' + Date.now(), { cache: 'no-store' }).then(function (r) { return r.text(); }).catch(function () { return ''; }).then(function (t) { if (ops.length || busy) return; if (t === text) show('Your changes are live on the website.', 'good'); else live(text, n + 1); }); }, 6000);
  }

  /* ---- sign in ---- */
  var started = false;
  function start(c) {
    door.hidden = true; $('.abar').hidden = false; $('.tabs').hidden = false; $('#out').textContent = key ? 'Sign out' : 'Sign in';
    if (started) return show(); started = true; content = c;
    window.LKP = { boot: { content: JSON.parse(JSON.stringify(c)), tiers: TIERS, old: OLD, user: '' }, call: call, upload: upload, src: src };
    var s = document.createElement('script'); s.src = 'admin.js'; document.body.append(s); show();
  }
  function local() { return { get ok() { return window.LANKAPAK; }, c: function () { return parse('window.LANKAPAK=' + JSON.stringify(window.LANKAPAK) + ';\nwindow.STALLS_2027=' + JSON.stringify(window.STALLS_2027 || {}) + ';'); } }; }
  function signin(k, remember) {
    var b = $('.door .btn'), er = $('.door .err'); b.disabled = true; b.textContent = 'Checking'; er.hidden = true;
    return connect(k).then(function (L) { tab.set(k); keep.set(remember ? k : ''); $('#key').value = ''; if (started) ops.forEach(function (o) { o.fn(L.content); }); if (started) Object.assign(content, L.content); start(L.content); $('#out').textContent = 'Sign out'; })
      .catch(function (e) { key = ''; if (e.status === 401) { tab.set(''); keep.set(''); } er.textContent = e.message; er.hidden = false; }).then(function () { b.disabled = false; b.textContent = 'Sign in'; });
  }
  $('.door form').addEventListener('submit', function (e) { e.preventDefault(); var k = $('#key').value.trim(); if (k) signin(k, $('#keep').checked); });
  $('#look').addEventListener('click', function () { start(local().c()); });
  $('#out').addEventListener('click', function () { if (!key) { door.hidden = false; scrollTo(0, 0); $('#key').focus(); return; } if (ops.length && !confirm('You have changes that are not published. Sign out and lose them?')) return; ops = []; tab.set(''); keep.set(''); location.href = location.pathname; });
  $('.pub button').addEventListener('click', publish);
  addEventListener('beforeunload', function (e) { if (ops.length || busy) e.preventDefault(); });
  $('#make').href = 'https://github.com/settings/personal-access-tokens/new?name=Lankapak+admin&description=Lets+the+Lankapak+admin+page+save+changes&target_name=' + encodeURIComponent(owner) + '&expires_in=90&contents=write';
  $('#repo').textContent = repo;
  var saved = tab.get() || keep.get(); if (saved) signin(saved, !!keep.get());
})();
