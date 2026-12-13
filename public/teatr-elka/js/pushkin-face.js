/* Пушкинская карта — card face painter (one source for the DOM card and the 3D texture).
   Browser: window.TEPushkinFace = { W, H, colors, bust, ready: Promise, draw(ctx, w, h, opts), svg() }
     await TEPushkinFace.ready;            // Unbounded 900 loaded + bust image loaded and keyed
     TEPushkinFace.draw(ctx2d, w, h);      // paints the full face into any 2D context at any size (ISO ratio 856×540)
   Node:    module.exports = same minus `ready` (used to export img/pushkin-card-face.svg). */
(function (root) {
  'use strict';
  var W = 856, H = 540, R = 44;
  var C = {
    body0: '#25262B', body1: '#1D1E22', body2: '#1C1D21', // never darker than the bust photo background (#1C1D21)
    green: '#7CFF3A',
  };
  var FONT = '"Unbounded", "Arial Black", system-ui, sans-serif';
  var BG = [28, 29, 33]; // background colour of pushkin-bust-magenta.png

  /* lettering: three stacked rows bleeding off the edges; target widths keep canvas and svg identical */
  var ROWS = [
    { t: 'ПУШКИН', x: -16, y: 168, w: 890, size: 168 },
    { t: 'СКАЯ', x: -22, y: 300, w: 506, size: 168 },
    { t: 'КАРТА', x: 286, y: 432, w: 606, size: 168 },
  ];
  var CHIP = { x: 64, y: 322, w: 112, h: 86 };
  /* the official magenta bust (365×338): bottom edge on the card's bottom edge, lower-right over the lettering */
  var BUST = { src: 'pushkin-bust-magenta.png', w: 365, h: 338, x: 432, s: 1.1 };
  BUST.y = H - BUST.h * BUST.s;

  var bustKeyed = null; // canvas: the photo with its dark background keyed to transparent

  function key(img) {
    var c = document.createElement('canvas');
    c.width = img.naturalWidth; c.height = img.naturalHeight;
    var g = c.getContext('2d');
    g.drawImage(img, 0, 0);
    try {
      var d = g.getImageData(0, 0, c.width, c.height), p = d.data;
      for (var i = 0; i < p.length; i += 4) {
        var dist = Math.max(Math.abs(p[i] - BG[0]), Math.abs(p[i + 1] - BG[1]), Math.abs(p[i + 2] - BG[2]));
        var a = Math.min(1, Math.max(0, (dist - 10) / 46));
        if (a <= 0) { p[i + 3] = 0; continue; }
        // un-mix the background so edges carry pure colour (no dark fringe)
        p[i] = Math.min(255, Math.max(0, (p[i] - BG[0] * (1 - a)) / a));
        p[i + 1] = Math.min(255, Math.max(0, (p[i + 1] - BG[1] * (1 - a)) / a));
        p[i + 2] = Math.min(255, Math.max(0, (p[i + 2] - BG[2] * (1 - a)) / a));
        p[i + 3] = Math.round(a * 255);
      }
      g.putImageData(d, 0, 0);
    } catch (e) { c.raw = true; } // tainted canvas (file://): keep the raw photo, draw() falls back to 'lighten'
    return c;
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }
  function chip(ctx) {
    var x = CHIP.x, y = CHIP.y, w = CHIP.w, h = CHIP.h;
    var g = ctx.createLinearGradient(x, y, x + w, y + h);
    g.addColorStop(0, '#F2F5F8'); g.addColorStop(0.45, '#B8C0C9'); g.addColorStop(0.7, '#E4E8ED'); g.addColorStop(1, '#8D96A1');
    roundRect(ctx, x, y, w, h, 14); ctx.fillStyle = g; ctx.fill();
    ctx.strokeStyle = 'rgba(40,46,56,.55)'; ctx.lineWidth = 2.2; ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x, y + h * 0.34); ctx.lineTo(x + w * 0.34, y + h * 0.34);
    ctx.moveTo(x, y + h * 0.66); ctx.lineTo(x + w * 0.34, y + h * 0.66);
    ctx.moveTo(x + w, y + h * 0.34); ctx.lineTo(x + w * 0.66, y + h * 0.34);
    ctx.moveTo(x + w, y + h * 0.66); ctx.lineTo(x + w * 0.66, y + h * 0.66);
    ctx.moveTo(x + w * 0.5, y); ctx.lineTo(x + w * 0.5, y + h * 0.22);
    ctx.moveTo(x + w * 0.5, y + h); ctx.lineTo(x + w * 0.5, y + h * 0.78);
    ctx.stroke();
    roundRect(ctx, x + w * 0.34, y + h * 0.22, w * 0.32, h * 0.56, 8); ctx.stroke();
  }

  function draw(ctx, w, h, opts) {
    opts = opts || {};
    w = w || W; h = h || H;
    var r = opts.radius == null ? R : opts.radius;
    ctx.save();
    ctx.scale(w / W, h / H);
    roundRect(ctx, 0, 0, W, H, r);
    ctx.save();
    ctx.clip();
    var g = ctx.createLinearGradient(0, 0, W * 0.7, H);
    g.addColorStop(0, C.body0); g.addColorStop(0.5, C.body1); g.addColorStop(1, C.body2);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = C.green;
    ctx.textBaseline = 'alphabetic';
    ROWS.forEach(function (row) {
      ctx.font = '900 ' + row.size + 'px ' + FONT;
      var m = ctx.measureText(row.t).width || 1;
      ctx.save(); ctx.translate(row.x, row.y); ctx.scale(row.w / m, 1); ctx.fillText(row.t, 0, 0); ctx.restore();
    });
    chip(ctx);
    if (bustKeyed) {
      ctx.save();
      if (bustKeyed.raw) ctx.globalCompositeOperation = 'lighten';
      ctx.drawImage(bustKeyed, BUST.x, BUST.y, BUST.w * BUST.s, BUST.h * BUST.s);
      ctx.restore();
    }
    if (opts.sheen !== false) { // varnish: a soft diagonal sheen over the print
      var s = ctx.createLinearGradient(0, 0, W, H);
      s.addColorStop(0, 'rgba(255,255,255,0.09)'); s.addColorStop(0.28, 'rgba(255,255,255,0.025)');
      s.addColorStop(0.42, 'rgba(255,255,255,0)'); s.addColorStop(0.6, 'rgba(255,255,255,0.045)');
      s.addColorStop(0.68, 'rgba(255,255,255,0)');
      ctx.fillStyle = s; ctx.fillRect(0, 0, W, H);
    }
    ctx.restore();
    roundRect(ctx, 1.5, 1.5, W - 3, H - 3, r - 1.5);
    ctx.strokeStyle = 'rgba(255,255,255,0.14)'; ctx.lineWidth = 3; ctx.stroke();
    ctx.restore();
  }

  /* the same face as a standalone SVG; the bust photo is keyed by a filter (alpha from its red channel) */
  function svg() {
    var o = [], x = CHIP.x, y = CHIP.y, w = CHIP.w, h = CHIP.h;
    o.push('<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" height="' + H + '" role="img" aria-label="Пушкинская карта">');
    o.push('<defs><clipPath id="card"><rect width="' + W + '" height="' + H + '" rx="' + R + '"/></clipPath>');
    o.push('<linearGradient id="body" x1="0" y1="0" x2="' + (W * 0.7) + '" y2="' + H + '" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="' + C.body0 + '"/><stop offset=".5" stop-color="' + C.body1 + '"/><stop offset="1" stop-color="' + C.body2 + '"/></linearGradient>');
    o.push('<linearGradient id="sheen" x1="0" y1="0" x2="' + W + '" y2="' + H + '" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#fff" stop-opacity=".09"/><stop offset=".28" stop-color="#fff" stop-opacity=".025"/><stop offset=".42" stop-color="#fff" stop-opacity="0"/><stop offset=".6" stop-color="#fff" stop-opacity=".045"/><stop offset=".68" stop-color="#fff" stop-opacity="0"/></linearGradient>');
    o.push('<linearGradient id="chip" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#F2F5F8"/><stop offset=".45" stop-color="#B8C0C9"/><stop offset=".7" stop-color="#E4E8ED"/><stop offset="1" stop-color="#8D96A1"/></linearGradient>');
    o.push('<filter id="key" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB"><feColorMatrix values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  5.5 0 0 0 -0.62"/></filter>');
    o.push('<style>@import url("https://fonts.googleapis.com/css2?family=Unbounded:wght@900&amp;display=block");.l{font-family:Unbounded,"Arial Black",sans-serif;font-weight:900;fill:' + C.green + '}</style></defs>');
    o.push('<g clip-path="url(#card)"><rect width="' + W + '" height="' + H + '" fill="url(#body)"/>');
    ROWS.forEach(function (row) {
      o.push('<text class="l" x="' + row.x + '" y="' + row.y + '" font-size="' + row.size + '" textLength="' + row.w + '" lengthAdjust="spacingAndGlyphs">' + row.t + '</text>');
    });
    o.push('<g stroke="#282E38" stroke-opacity=".55" stroke-width="2.2" fill="none"><rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="14" fill="url(#chip)"/>' +
      '<path d="M' + x + ' ' + (y + h * 0.34) + 'h' + (w * 0.34) + 'M' + x + ' ' + (y + h * 0.66) + 'h' + (w * 0.34) +
      'M' + (x + w) + ' ' + (y + h * 0.34) + 'h-' + (w * 0.34) + 'M' + (x + w) + ' ' + (y + h * 0.66) + 'h-' + (w * 0.34) +
      'M' + (x + w / 2) + ' ' + y + 'v' + (h * 0.22) + 'M' + (x + w / 2) + ' ' + (y + h) + 'v-' + (h * 0.22) + '"/>' +
      '<rect x="' + (x + w * 0.34) + '" y="' + (y + h * 0.22) + '" width="' + (w * 0.32) + '" height="' + (h * 0.56) + '" rx="8"/></g>');
    o.push('<image href="' + BUST.src + '" xlink:href="' + BUST.src + '" x="' + BUST.x + '" y="' + BUST.y.toFixed(1) + '" width="' + (BUST.w * BUST.s).toFixed(1) + '" height="' + (BUST.h * BUST.s).toFixed(1) + '" filter="url(#key)"/>');
    o.push('<rect width="' + W + '" height="' + H + '" fill="url(#sheen)"/></g>');
    o.push('<rect x="1.5" y="1.5" width="' + (W - 3) + '" height="' + (H - 3) + '" rx="' + (R - 1.5) + '" fill="none" stroke="#fff" stroke-opacity=".14" stroke-width="3"/></svg>');
    return o.join('\n');
  }

  var api = { W: W, H: H, colors: C, bust: BUST, draw: draw, svg: svg };

  if (typeof document !== 'undefined') {
    var base = (document.currentScript && document.currentScript.src) || location.href;
    var imgUrl = new URL('../img/' + BUST.src, base).href;
    var fontP = document.fonts && document.fonts.load
      ? document.fonts.load('900 100px "Unbounded"', 'ПУШКИНСКАЯКАРТА').catch(function () {})
      : Promise.resolve();
    var imgP = new Promise(function (res) {
      var img = new Image();
      img.decoding = 'async';
      img.onload = function () { bustKeyed = key(img); res(); };
      img.onerror = function () { res(); };
      img.src = imgUrl;
    });
    api.ready = Promise.race([
      Promise.all([fontP, imgP]),
      new Promise(function (res) { setTimeout(res, 4000); }),
    ]).then(function () { return api; });
  }

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.TEPushkinFace = api;
})(typeof self !== 'undefined' ? self : this);
