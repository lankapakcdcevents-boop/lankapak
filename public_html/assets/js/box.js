/* The carton on the home page: drag to spin, scroll to unfold. */
(function () {
  var stage = document.querySelector('.stage'); if (!stage) return;
  var sec = document.querySelector('.unpack'), rig = stage.querySelector('.rig'), grab = stage.querySelector('.grab'),
      pitch = stage.querySelector('.pitch'), h1 = pitch.querySelector('h1'), hint = stage.querySelector('.hint'),
      cap = stage.querySelector('.flatcap'), shadow = stage.querySelector('.shadow'), area = stage.querySelector('.boxarea');
  var still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var el = {}; rig.querySelectorAll('[data-face]').forEach(function (n) { el[n.dataset.face] = n; });
  var W = 1.15, H = 1, D = .62, T = .16;             // carton proportions
  var u, tall, vw, vh;
  var p = 0, pt = 0, ry = -70, rx = -20, vy = 0, drag = null, hover = null, lift = {}, running = false, homeRy = -32, homeRx = -20, settle = true;

  function clamp(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }
  function seg(a, b) { var t = clamp((p - a) / (b - a)); return t * t * (3 - 2 * t); }
  function mix(a, b, t) { return a + (b - a) * t; }

  function place(name, w, h, left, top, origin) {
    var s = el[name].style; s.width = w * u + 'px'; s.height = h * u + 'px'; s.left = left * u + 'px'; s.top = top * u + 'px'; s.transformOrigin = origin;
  }
  function crease(name, side) {
    var c = el[name].querySelector(':scope > .crease'); if (!c) return;
    c.style.cssText = side === 'l' ? 'left:-1px;top:0;bottom:0;border-left-width:2px' : side === 'r' ? 'right:-1px;top:0;bottom:0;border-left-width:2px' :
      side === 't' ? 'top:-1px;left:0;right:0;border-top-width:2px' : 'bottom:-1px;left:0;right:0;border-top-width:2px';
  }
  function layout() {
    vw = document.documentElement.clientWidth; vh = still ? innerHeight : stage.clientHeight; tall = vw / (vh + 72) < 1;
    var fw = tall ? W + 2 * D : 2 * W + 2 * D + .12, fh = tall ? 2 * H + 2 * D + T : H + 2 * D + T;
    u = Math.min(vw * (tall ? .93 : .92) / fw, (vh - (tall ? 90 : 84)) / fh);
    stage.style.setProperty('--u', u + 'px'); rig.style.setProperty('--u', u + 'px');
    place('front', W, H, -W / 2, -H / 2, '50% 50%');
    place('left', D, H, -D, 0, '100% 50%'); crease('left', 'r');
    place('right', D, H, W, 0, '0 50%'); crease('right', 'l');
    place('top', W, D, 0, -D, '50% 100%'); crease('top', 'b');
    place('bottom', W, D, 0, H, '50% 0'); crease('bottom', 't');
    place('tuck', W, T, 0, -T, '50% 100%'); crease('tuck', 'b');
    place('dl', D, .3, 0, -.3, '50% 100%'); crease('dl', 'b');
    place('dr', D, .3, 0, -.3, '50% 100%'); crease('dr', 'b');
    if (tall) { el.bottom.appendChild(el.back); place('back', W, H, 0, D, '50% 0'); crease('back', 't'); el.glue.style.display = 'none'; }
    else { el.right.appendChild(el.back); place('back', W, H, D, 0, '0 50%'); crease('back', 'l'); el.glue.style.display = ''; place('glue', .12, H, W, 0, '0 50%'); crease('glue', 'l'); }
    draw();
  }
  var R = Math.PI / 180;
  function rotX(n, a) { var c = Math.cos(a * R), s = Math.sin(a * R); return [n[0], n[1] * c - n[2] * s, n[1] * s + n[2] * c]; }
  function rotY(n, a) { var c = Math.cos(a * R), s = Math.sin(a * R); return [n[0] * c + n[2] * s, n[1], -n[0] * s + n[2] * c]; }
  function shade(name, chain, flat) {
    var n = [0, 0, 1]; chain.forEach(function (r) { n = r[0] === 'x' ? rotX(n, r[1]) : rotY(n, r[1]); });
    var d = n[0] * -.42 + n[1] * -.6 + n[2] * .68;
    el[name].style.setProperty('--sh', (Math.max(0, .72 - d) * .34 * (1 - flat)).toFixed(3));
  }
  function draw() {
    var lid = 1 - seg(.05, .3), tuck = 1 - seg(.02, .2), sides = 1 - seg(.3, .62), back = 1 - seg(.44, .8), bot = 1 - seg(.34, .66),
        dust = 1 - seg(.24, .46), cam = seg(.12, .72), flat = seg(.8, .9);
    if (tall) { bot = 1 - seg(.34, .66); back = 1 - seg(.5, .82); }
    var L = function (n) { return (lift[n] || 0); };
    var near = Math.round(ry / 360) * 360, y = mix(ry, near, cam), x = mix(rx, 0, cam);
    var closed = tall ? Math.min(1.42, vh * .4 / (u * (H + .5))) : 1.18, s = mix(closed, 1, cam);
    if (still) s = 1;
    var cx = tall ? 0 : mix(vw * .235, 0, cam), cy = tall ? mix(vh * .2, -4, cam) : mix(vh * .03, 0, cam);
    cy += (1 - lid) * bot * u * s * (tall ? .12 : .27);
    var ox = tall ? 0 : -(W + .12) / 2 * u * (1 - back) * 1, oy = tall ? -(H - T) / 2 * u * (1 - back) : T / 2 * u * cam;
    rig.style.transform = 'translate3d(' + (cx + ox) + 'px,' + (cy + oy) + 'px,0) scale3d(' + s + ',' + s + ',' + s + ') rotateX(' + x + 'deg) rotateY(' + y + 'deg)';
    el.front.style.transform = 'translateZ(' + D / 2 * u * sides + 'px)';
    var a = {
      left: -90 * sides - L('left'), right: 90 * sides + L('right'), top: 90 * lid + L('top'), bottom: -90 * bot - L('bottom'),
      tuck: 88 * tuck, dl: 93 * dust, dr: 93 * dust, back: tall ? -90 * back - L('back') : 90 * back + L('back'), glue: 98 * back
    };
    ['left', 'right'].forEach(function (k) { el[k].style.transform = 'rotateY(' + a[k] + 'deg)'; });
    ['top', 'bottom', 'tuck', 'dl', 'dr'].forEach(function (k) { el[k].style.transform = 'rotateX(' + a[k] + 'deg)'; });
    el.back.style.transform = (tall ? 'rotateX(' : 'rotateY(') + a.back + 'deg)';
    el.glue.style.transform = 'rotateY(' + a.glue + 'deg)';
    // on phones the back panel hangs off the base, so its print is turned while the box is shut
    el.back.querySelector('.c').style.transform = tall && back > .5 ? 'rotate(180deg)' : '';
    var V = [['y', y], ['x', x]];
    shade('front', V, flat); shade('left', [['y', a.left]].concat(V), flat); shade('right', [['y', a.right]].concat(V), flat);
    shade('top', [['x', a.top]].concat(V), flat); shade('bottom', [['x', a.bottom]].concat(V), flat);
    shade('back', (tall ? [['x', a.back], ['x', a.bottom]] : [['y', a.back], ['y', a.right]]).concat(V), flat);
    shade('tuck', [['x', a.tuck], ['x', a.top]].concat(V), flat); shade('dl', [['x', a.dl], ['y', a.left]].concat(V), flat); shade('dr', [['x', a.dr], ['y', a.right]].concat(V), flat);
    if (still) { stage.style.setProperty('--flat', 1); return; }
    stage.style.setProperty('--flat', flat.toFixed(2));
    var out = seg(.01, .16);
    h1.style.setProperty('--w', mix(tall ? 100 : 118, 50, out) + '%');
    pitch.style.opacity = 1 - seg(.05, .15); pitch.style.visibility = p > .16 ? 'hidden' : '';
    hint.style.opacity = 1 - seg(.02, .12); cap.style.opacity = flat;
    var sw = 1.9 * u * s; shadow.style.width = sw + 'px'; shadow.style.height = sw * .3 + 'px'; shadow.style.opacity = 1 - seg(.12, .4);
    shadow.style.transform = 'translate(' + (cx - sw / 2) + 'px,' + (cy + H / 2 * u * s * 1.12 - sw * .06) + 'px)';
    var f = p > .84;
    if (f !== stage.classList.contains('is-flat')) {
      stage.classList.toggle('is-flat', f);
      rig.querySelectorAll('a').forEach(function (n) { n.tabIndex = f ? 0 : -1; });
    }
  }
  function tick() {
    var busy = false;
    if (Math.abs(pt - p) > .0004) { p += (pt - p) * .14; busy = true; } else p = pt;
    if (!drag) {
      if (settle) { ry += (homeRy - ry) * .05; if (Math.abs(homeRy - ry) < .1) settle = false; busy = true; }
      else if (Math.abs(vy) > .02) { ry += vy; vy *= .95; busy = true; }
    }
    ['left', 'right', 'top', 'bottom', 'back'].forEach(function (k) {
      var t = hover === k && p > .84 ? 26 : 0, c = lift[k] || 0; if (Math.abs(t - c) > .1) { lift[k] = c + (t - c) * .18; busy = true; } else lift[k] = t;
    });
    draw(); if (busy || drag) requestAnimationFrame(tick); else running = false;
  }
  function wake() { if (!running) { running = true; requestAnimationFrame(tick); } }
  function onScroll() { var r = sec.getBoundingClientRect(), n = sec.offsetHeight - innerHeight; pt = clamp((72 - r.top) / n * 1.12); wake(); }

  if (still) { p = pt = 1; ry = rx = 0; settle = false; stage.classList.add('is-flat'); layout(); addEventListener('resize', layout); return; }
  rig.querySelectorAll('a').forEach(function (n) { n.tabIndex = -1; });

  grab.addEventListener('pointerdown', function (e) { drag = { x: e.clientX, y: e.clientY, ry: ry, rx: rx, m: 0 }; settle = false; vy = 0; grab.classList.add('drag'); grab.setPointerCapture(e.pointerId); wake(); });
  grab.addEventListener('pointermove', function (e) {
    if (!drag) return; var dx = e.clientX - drag.x, dy = e.clientY - drag.y, n = drag.ry + dx * .45;
    vy = (n - ry) * .6; ry = n; if (e.pointerType === 'mouse') rx = Math.max(-62, Math.min(30, drag.rx - dy * .3)); drag.m = Math.max(drag.m, Math.abs(dx) + Math.abs(dy));
  });
  function up(e) {
    if (!drag) return; var tap = drag.m < 6 && e.type === 'pointerup'; drag = null; grab.classList.remove('drag'); wake();
    if (tap && p < .5) open();
  }
  grab.addEventListener('pointerup', up); grab.addEventListener('pointercancel', up);
  function open() { scrollTo({ top: sec.offsetTop + (sec.offsetHeight - innerHeight) * .93, behavior: 'smooth' }); }
  document.querySelectorAll('[data-unpack]').forEach(function (b) { b.addEventListener('click', open); });
  rig.addEventListener('pointerover', function (e) { var f = e.target.closest('[data-face]'); hover = f && e.pointerType === 'mouse' ? f.dataset.face : null; wake(); });
  rig.addEventListener('pointerleave', function () { hover = null; wake(); });
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', function () { layout(); onScroll(); });
  layout(); onScroll(); p = pt; wake();
})();
