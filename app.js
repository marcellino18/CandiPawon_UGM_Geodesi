(function () {
  'use strict';
  var S = window.SITE || {};
  function $(id) { return document.getElementById(id); }
  function exists(url) {
    return fetch(url, { method: 'HEAD', cache: 'no-store' })
      .then(function (r) { return r.ok; })
      .catch(function () { return false; });
  }
  function onNear(el, fn) {
    if (!('IntersectionObserver' in window)) { fn(); return; }
    var done = false;
    var io = new IntersectionObserver(function (es) {
      if (!done && es.some(function (e) { return e.isIntersecting; })) { done = true; io.disconnect(); fn(); }
    }, { rootMargin: '600px 0px' });
    io.observe(el);
  }
  function fmtLen(m) {
    if (m < 1) return (m * 100).toLocaleString('id-ID', { maximumFractionDigits: 1 }) + ' cm';
    return m.toLocaleString('id-ID', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' m';
  }

  /* ========== model-viewer: dekoder meshopt lokal ========== */
  var viewerReady = customElements.whenDefined('model-viewer').then(function () {
    var El = customElements.get('model-viewer');
    El.meshoptDecoderLocation = new URL('vendor/meshopt_decoder.js', location.href).href;
    return El;
  });

  /* ========== MODEL UTAMA ========== */
  var viewer = $('viewer');
  var statusEl = $('status'), errorEl = $('error');
  var btnRotate = $('btn-rotate'), btnReset = $('btn-reset');
  var btnDetail = $('q-detail'), btnRingan = $('q-ringan'), btnMeasure = $('btn-measure');
  var startOrbit = viewer.getAttribute('camera-orbit');
  var MODELS = { detail: 'model/candi-detail.glb', ringan: 'model/candi-ringan.glb' };
  var current = null;

  function pickDefault() {
    var small = window.matchMedia('(max-width: 820px)').matches ||
      window.matchMedia('(pointer: coarse)').matches ||
      (navigator.deviceMemory && navigator.deviceMemory <= 4);
    return small ? 'ringan' : 'detail';
  }
  function setQuality(q) {
    if (q === current) return;
    current = q;
    btnDetail.setAttribute('aria-pressed', String(q === 'detail'));
    btnRingan.setAttribute('aria-pressed', String(q === 'ringan'));
    errorEl.hidden = true;
    statusEl.hidden = false;
    statusEl.textContent = 'Memuat model…';
    viewer.src = MODELS[q];
  }
  viewerReady.then(function () {
    var saved = null;
    try { saved = localStorage.getItem('kualitas'); } catch (e) {}
    setQuality(MODELS[saved] ? saved : pickDefault());
  });
  viewer.addEventListener('progress', function (ev) {
    var p = ev.detail && ev.detail.totalProgress;
    if (typeof p === 'number' && p < 1) statusEl.textContent = 'Memuat model… ' + Math.round(p * 100) + '%';
  });
  viewer.addEventListener('load', function () { statusEl.hidden = true; });
  viewer.addEventListener('error', function () { statusEl.hidden = true; errorEl.hidden = false; });
  function choose(q) {
    try { localStorage.setItem('kualitas', q); } catch (e) {}
    setQuality(q);
  }
  btnDetail.addEventListener('click', function () { choose('detail'); });
  btnRingan.addEventListener('click', function () { choose('ringan'); });

  function setRotate(on) {
    btnRotate.setAttribute('aria-pressed', String(on));
    if (on) viewer.setAttribute('auto-rotate', ''); else viewer.removeAttribute('auto-rotate');
  }
  btnRotate.addEventListener('click', function () { setRotate(btnRotate.getAttribute('aria-pressed') !== 'true'); });
  btnReset.addEventListener('click', function () {
    viewer.cameraOrbit = startOrbit;
    viewer.fieldOfView = 'auto';
    viewer.jumpCameraToGoal();
  });

  /* ========== ALAT UKUR ========== */
  var card = $('card-main'), svg = $('measure-svg'), panel = $('measure-panel');
  var listEl = $('measure-list'), hintEl = $('measure-hint'), badge = $('measure-badge');
  var SVGNS = 'http://www.w3.org/2000/svg';
  var scale = Number(S.skalaUkur) || 1;
  var measuring = false, pending = null, items = [], uid = 0, raf = 0, down = null, ptrs = 0;

  function makePin(hit, isPending) {
    var n = ++uid;
    var el = document.createElement('button');
    el.className = 'pin' + (isPending ? ' pending' : '');
    el.slot = 'hotspot-pin' + n;
    el.setAttribute('data-position', hit.position.toString());
    el.setAttribute('data-normal', hit.normal.toString());
    el.setAttribute('data-visibility-attribute', 'visible');
    el.tabIndex = -1;
    el.setAttribute('aria-hidden', 'true');
    viewer.appendChild(el);
    var pin = { el: el, name: 'hotspot-pin' + n, p: [hit.position.x, hit.position.y, hit.position.z], item: null };
    enableDrag(pin);
    return pin;
  }
  function recalc(it) {
    var a = it.a.p, b = it.b.p;
    var dx = (b[0] - a[0]) * scale, dy = (b[1] - a[1]) * scale, dz = (b[2] - a[2]) * scale;
    it.dist = Math.sqrt(dx * dx + dy * dy + dz * dz);
    it.dh = Math.sqrt(dx * dx + dz * dz); it.dv = Math.abs(dy);
    it.text.textContent = fmtLen(it.dist);
  }
  /* titik ukur bisa dipegang lalu digeser ke posisi lain di permukaan model */
  function enableDrag(pin) {
    var el = pin.el, active = false;
    el.addEventListener('pointerdown', function (e) {
      if (!measuring) return;
      e.stopPropagation(); e.preventDefault();
      active = true; try { el.setPointerCapture(e.pointerId); } catch (x) {}
      el.classList.add('dragging');
    });
    el.addEventListener('pointermove', function (e) {
      if (!active) return;
      e.stopPropagation();
      var hit = viewer.positionAndNormalFromPoint(e.clientX, e.clientY);
      if (!hit) return;
      pin.p = [hit.position.x, hit.position.y, hit.position.z];
      el.setAttribute('data-position', hit.position.toString());
      el.setAttribute('data-normal', hit.normal.toString());
      viewer.updateHotspot({ name: pin.name, position: hit.position.toString(), normal: hit.normal.toString() });
      if (pin.item) { recalc(pin.item); renderList(); }
      draw();
    });
    function end(e) {
      if (!active) return;
      active = false; e.stopPropagation();
      try { el.releasePointerCapture(e.pointerId); } catch (x) {}
      el.classList.remove('dragging');
    }
    el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
  }
  function removePin(p) { if (p && p.el.parentNode) p.el.parentNode.removeChild(p.el); }

  function renderList() {
    listEl.innerHTML = '';
    items.forEach(function (it, i) {
      var li = document.createElement('li');
      var d = document.createElement('div');
      var v = document.createElement('span'); v.className = 'val'; v.textContent = i + 1 + '. ' + fmtLen(it.dist);
      var s = document.createElement('span'); s.className = 'sub';
      s.textContent = 'Δ horizontal ' + fmtLen(it.dh) + ' · Δ vertikal ' + fmtLen(it.dv);
      d.appendChild(v); d.appendChild(s);
      var b = document.createElement('button'); b.type = 'button'; b.setAttribute('aria-label', 'Hapus ukuran ' + (i + 1)); b.textContent = '×';
      b.addEventListener('click', function () { removeItem(it); });
      li.appendChild(d); li.appendChild(b); listEl.appendChild(li);
    });
  }
  function removeItem(it) {
    removePin(it.a); removePin(it.b);
    if (it.line.parentNode) svg.removeChild(it.line);
    if (it.text.parentNode) svg.removeChild(it.text);
    items.splice(items.indexOf(it), 1);
    renderList(); syncLoop();
  }
  function clearAll() {
    items.slice().forEach(removeItem);
    if (pending) { removePin(pending); pending = null; }
    updateHint(); syncLoop();
  }
  function updateHint() {
    hintEl.textContent = pending
      ? 'Titik pertama sudah dipilih. Pilih titik kedua.'
      : 'Ketuk atau klik dua titik pada permukaan model untuk mengukur jarak lurus (skala meter asli). Tahan lalu geser titik untuk memindahkannya. Model dikunci, zoom tetap bisa. Matikan Ukur untuk memutar atau menggeser.';
  }
  function finish(a, b) {
    var dx = (b.p[0] - a.p[0]) * scale, dy = (b.p[1] - a.p[1]) * scale, dz = (b.p[2] - a.p[2]) * scale;
    var line = document.createElementNS(SVGNS, 'line');
    var text = document.createElementNS(SVGNS, 'text');
    svg.appendChild(line); svg.appendChild(text);
    var it = {
      a: a, b: b, line: line, text: text,
      dist: Math.sqrt(dx * dx + dy * dy + dz * dz),
      dh: Math.sqrt(dx * dx + dz * dz), dv: Math.abs(dy)
    };
    text.textContent = fmtLen(it.dist);
    a.el.classList.remove('pending');
    a.item = it; b.item = it;
    items.push(it); renderList();
  }
  function pick(clientX, clientY) {
    /* positionAndNormalFromPoint memakai koordinat layar (client), jadi dikirim apa adanya.
       Kalau titik persis tidak kena, cari yang terdekat dalam radius kecil. */
    var hit = viewer.positionAndNormalFromPoint(clientX, clientY);
    if (!hit) {
      var R = [5, 10, 14], K = 8;
      outer: for (var i = 0; i < R.length; i++) {
        for (var k = 0; k < K; k++) {
          var a = (k / K) * Math.PI * 2;
          hit = viewer.positionAndNormalFromPoint(clientX + Math.cos(a) * R[i], clientY + Math.sin(a) * R[i]);
          if (hit) break outer;
        }
      }
    }
    if (!hit) { hintEl.textContent = 'Titik tidak mengenai model. Coba ketuk tepat di permukaan candi.'; return; }
    if (!pending) { pending = makePin(hit, true); }
    else { var b = makePin(hit, false); finish(pending, b); pending = null; }
    updateHint(); syncLoop();
  }
  function draw() {
    items.forEach(function (it) {
      var qa = viewer.queryHotspot(it.a.name), qb = viewer.queryHotspot(it.b.name);
      var ok = qa && qb && qa.canvasPosition && qb.canvasPosition;
      it.line.style.display = it.text.style.display = ok ? '' : 'none';
      if (!ok) return;
      var ax = qa.canvasPosition.x, ay = qa.canvasPosition.y, bx = qb.canvasPosition.x, by = qb.canvasPosition.y;
      it.line.setAttribute('x1', ax); it.line.setAttribute('y1', ay);
      it.line.setAttribute('x2', bx); it.line.setAttribute('y2', by);
      it.text.setAttribute('x', (ax + bx) / 2); it.text.setAttribute('y', (ay + by) / 2 - 8);
      var vis = qa.facingCamera || qb.facingCamera;
      it.line.style.opacity = vis ? 1 : 0.35; it.text.style.opacity = vis ? 1 : 0.5;
    });
  }
  function loop() { draw(); raf = (items.length || pending) ? requestAnimationFrame(loop) : 0; }
  function syncLoop() { if (!raf && (items.length || pending)) raf = requestAnimationFrame(loop); }

  function setMeasure(on) {
    measuring = on;
    btnMeasure.setAttribute('aria-pressed', String(on));
    card.classList.toggle('measuring', on);
    badge.hidden = !on;
    panel.hidden = !(on || items.length);
    viewer.interactionPrompt = on ? 'none' : 'auto';
    /* mode ukur: putar & geser dikunci, zoom tetap aktif */
    viewer.orbitSensitivity = on ? 0 : 1;
    if (on) viewer.setAttribute('disable-pan', ''); else viewer.removeAttribute('disable-pan');
    if (on) { setRotate(false); updateHint(); }
  }
  btnMeasure.addEventListener('click', function () { setMeasure(!measuring); });
  $('measure-clear').addEventListener('click', clearAll);

  viewer.addEventListener('pointerdown', function (e) {
    ptrs++;
    down = (ptrs === 1) ? { x: e.clientX, y: e.clientY, t: Date.now(), ok: true } : (down && (down.ok = false), down);
  });
  viewer.addEventListener('pointercancel', function () { ptrs = Math.max(0, ptrs - 1); });
  viewer.addEventListener('pointerup', function (e) {
    var d = down; ptrs = Math.max(0, ptrs - 1);
    if (!measuring || !d || !d.ok) return;
    if (ptrs === 0) down = null;
    var moved = Math.hypot(e.clientX - d.x, e.clientY - d.y);
    if (moved > 12 || Date.now() - d.t > 700) return;
    pick(e.clientX, e.clientY);
  });

  /* ========== INTERIOR (kamera di dalam bilik) ========== */
  var iv = $('viewer-interior'), iEmpty = $('interior-empty'), iStat = $('interior-status'), iCtl = $('interior-controls');
  var iTarget = null, iOrbit = '90deg 90deg 0.02m';
  function interiorCamera() {
    var k = S.interiorKamera || {};
    var d = iv.getDimensions(), c = iv.getBoundingBoxCenter();
    var y = typeof k.y === 'number' ? k.y : c.y;
    var cx = typeof k.x === 'number' ? k.x : c.x, cz = typeof k.z === 'number' ? k.z : c.z;
    var r = Math.max(0.02, Math.max(d.x, d.y, d.z) * 0.002);
    iTarget = cx + 'm ' + y + 'm ' + cz + 'm';
    iOrbit = '90deg 90deg ' + r + 'm';
    iv.setAttribute('min-camera-orbit', '-Infinity 35deg ' + r + 'm');
    iv.setAttribute('max-camera-orbit', 'Infinity 140deg ' + r + 'm');
    iv.setAttribute('max-field-of-view', '130deg');
    iv.setAttribute('disable-zoom', '');
    iv.setAttribute('disable-pan', '');
    iv.cameraTarget = iTarget;
    iv.cameraOrbit = iOrbit;
    iv.fieldOfView = k.fov || '100deg';
    iv.jumpCameraToGoal();
  }
  onNear($('interior'), function () {
    exists(S.interior).then(function (ok) {
      if (!ok) return;
      viewerReady.then(function () {
        iEmpty.hidden = true; iCtl.hidden = false; iStat.hidden = false;
        iv.addEventListener('load', function () { iStat.hidden = true; interiorCamera(); });
        iv.addEventListener('error', function () {
          iStat.hidden = false; iStat.textContent = 'Interior gagal dimuat.'; iCtl.hidden = true;
        });
        iv.addEventListener('progress', function (ev) {
          var p = ev.detail && ev.detail.totalProgress;
          if (typeof p === 'number' && p < 1) iStat.textContent = 'Memuat interior… ' + Math.round(p * 100) + '%';
        });
        iv.src = S.interior;
      });
    });
  });
  $('int-rotate').addEventListener('click', function () {
    var on = this.getAttribute('aria-pressed') !== 'true';
    this.setAttribute('aria-pressed', String(on));
    if (on) iv.setAttribute('auto-rotate', ''); else iv.removeAttribute('auto-rotate');
  });
  $('int-reset').addEventListener('click', function () {
    if (iTarget) { iv.cameraTarget = iTarget; iv.cameraOrbit = iOrbit; iv.fieldOfView = (S.interiorKamera || {}).fov || '100deg'; iv.jumpCameraToGoal(); }
  });

  /* ========== BAGIAN CANDI (satu tampil, pilih lewat tab) ========== */
  (function () {
    var data = S.bagian || {};
    function dash(v) { return (v === '' || v == null) ? '—' : v; }
    var tabs = [].slice.call(document.querySelectorAll('.bagian-tab'));
    var panels = [].slice.call(document.querySelectorAll('.bagian-panel'));
    var loaded = {};
    function panelFor(key) {
      for (var i = 0; i < panels.length; i++) if (panels[i].getAttribute('data-bagian') === key) return panels[i];
      return null;
    }
    function fill(panel) {
      var key = panel.getAttribute('data-bagian'), d = data[key] || {};
      function set(f, v) { var el = panel.querySelector('[data-f="' + f + '"]'); if (el) el.textContent = dash(v); }
      set('fisik', d.fisik); set('tinggi', d.tinggi); set('dimensi', d.dimensi);
      set('mk', (d.material || d.kondisi) ? dash(d.material) + ' · ' + dash(d.kondisi) : '');
      set('makna', d.makna); set('ornamen', d.ornamen);
      set('fisik-lead', d.fisik ? 'Model 3D bagian ' + d.fisik.toLowerCase() + ' Candi Pawon.' : '');
      if (d.foto && d.foto.length) {
        var box = panel.querySelector('.bg-galeri');
        d.foto.forEach(function (f, i) {
          var fig = document.createElement('figure'), im = document.createElement('img');
          im.loading = 'lazy'; im.alt = (d.nama || '') + ' ' + (i + 1); im.src = f;
          fig.appendChild(im); box.appendChild(fig);
        });
        panel.querySelector('.bg-foto').hidden = false;
      }
    }
    function loadModel(panel) {
      var key = panel.getAttribute('data-bagian');
      if (loaded[key]) return;
      loaded[key] = true;
      var d = data[key] || {};
      if (!d.model) return;
      var mv = panel.querySelector('.bg-viewer'), empty = panel.querySelector('.bg-empty');
      var st = panel.querySelector('.bg-status'), ctl = panel.querySelector('.bg-controls');
      var rot = panel.querySelector('.bg-rotate'), rst = panel.querySelector('.bg-reset');
      var orbit = null;
      exists(d.model).then(function (ok) {
        if (!ok) return;
        viewerReady.then(function () {
          empty.hidden = true; ctl.hidden = false; st.hidden = false;
          mv.addEventListener('load', function () { st.hidden = true; orbit = mv.getCameraOrbit().toString(); });
          mv.addEventListener('error', function () { st.hidden = false; st.textContent = 'Model gagal dimuat.'; ctl.hidden = true; });
          mv.addEventListener('progress', function (ev) {
            var p = ev.detail && ev.detail.totalProgress;
            if (typeof p === 'number' && p < 1) st.textContent = 'Memuat model… ' + Math.round(p * 100) + '%';
          });
          mv.src = d.model;
        });
      });
      rot.addEventListener('click', function () {
        var on = rot.getAttribute('aria-pressed') !== 'true';
        rot.setAttribute('aria-pressed', String(on));
        if (on) mv.setAttribute('auto-rotate', ''); else mv.removeAttribute('auto-rotate');
      });
      rst.addEventListener('click', function () {
        mv.cameraTarget = 'auto auto auto'; if (orbit) mv.cameraOrbit = orbit; mv.fieldOfView = 'auto'; mv.jumpCameraToGoal();
      });
    }
    function show(key) {
      tabs.forEach(function (t) {
        var on = t.getAttribute('data-tab') === key;
        t.setAttribute('aria-selected', String(on));
        t.classList.toggle('aktif', on);
        t.tabIndex = on ? 0 : -1;
      });
      panels.forEach(function (p) { p.hidden = p.getAttribute('data-bagian') !== key; });
      var panel = panelFor(key);
      if (panel) {
        var slot = panel.querySelector('.bagian-tabs-slot'), bar = document.querySelector('.bagian-tabs');
        if (slot && bar && bar.parentNode !== slot) slot.appendChild(bar);
        loadModel(panel);
      }
    }
    tabs.forEach(function (t) { t.addEventListener('click', function () { show(t.getAttribute('data-tab')); }); });
    panels.forEach(fill);
    var refs = S.referensiBagian || [];
    if (refs.length) {
      var ul = $('ref-list');
      refs.forEach(function (r) { var li = document.createElement('li'); li.textContent = r; ul.appendChild(li); });
      $('referensi-bagian').hidden = false;
    }
    show('arupadatu');
  })();

  /* ========== POINT CLOUD ========== */
  var pcBox = $('pc-view'), pcEmpty = $('pc-empty'), pcStat = $('pc-status'), pcInfo = $('pc-info');
  var pcMode = $('pc-mode'), pcSize = $('pc-size'), pcReset = $('pc-reset');
  var pc = null, pcHeight = 0;
  /* color bar: muncul hanya di mode ketinggian */
  var pcLeg = $('pc-legend'), pcTicks = $('pcl-ticks');
  function pcLegend() {
    var on = pcMode.value === 'tinggi' && pcHeight > 0;
    pcLeg.hidden = !on;
    if (!on) return;
    pcTicks.innerHTML = '';
    for (var i = 0; i <= 4; i++) {
      var s = document.createElement('span');
      s.style.bottom = (i * 25) + '%';
      s.textContent = (pcHeight * i / 4).toLocaleString('id-ID', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
      pcTicks.appendChild(s);
    }
  }
  function pcViewer() {
    if (!pc && window.PointCloudKit) {
      var mobile = window.matchMedia('(pointer: coarse)').matches;
      pc = window.PointCloudKit.createViewer(pcBox, { maxPoints: mobile ? 1500000 : 3000000, pointSize: Number(pcSize.value) });
    }
    return pc;
  }
  function pcLoad(blob) {
    var v = pcViewer();
    if (!v) { pcStat.hidden = false; pcStat.textContent = 'Viewer point cloud gagal dimuat.'; return Promise.resolve(); }
    pcEmpty.hidden = true; pcStat.hidden = false; pcStat.textContent = 'Membaca point cloud…';
    return v.load(blob, function (p) { pcStat.textContent = 'Membaca point cloud… ' + Math.round(p * 100) + '%'; })
      .then(function (info) {
        pcStat.hidden = true;
        [pcMode, pcSize, pcReset].forEach(function (x) { x.disabled = false; });
        pcMode.querySelector('option[value="rgb"]').disabled = !info.hasRgb;
        var oi = pcMode.querySelector('option[value="intensitas"]');
        oi.disabled = !info.hasInten; oi.hidden = !info.hasInten;
        pcMode.value = info.mode;
        pcHeight = info.heightMax || 0;
        pcLegend();
        var s = info.size.map(function (n) { return n.toLocaleString('id-ID', { maximumFractionDigits: 1 }); });
        pcInfo.hidden = false;
        pcInfo.textContent = info.total.toLocaleString('id-ID') + ' titik' +
          (info.count < info.total ? ' (ditampilkan ' + info.count.toLocaleString('id-ID') + ' titik agar tetap lancar)' : '') +
          ' · luas ' + s[0] + ' × ' + s[1] + ' m, tinggi ' + s[2] + ' m';
      })
      .catch(function (err) {
        pcStat.hidden = false; pcStat.textContent = err.message || 'File tidak bisa dibaca.';
        if (!pc || pcInfo.hidden) pcEmpty.hidden = false;
      });
  }
  onNear($('pointcloud'), function () {
    exists(S.pointCloud).then(function (ok) {
      if (!ok) return;
      pcStat.hidden = false; pcStat.textContent = 'Mengunduh point cloud…';
      fetch(S.pointCloud).then(function (r) { return r.blob(); }).then(pcLoad)
        .catch(function () { pcStat.textContent = 'Point cloud gagal diunduh.'; });
    });
  });
  pcMode.addEventListener('change', function () { if (pc) pcMode.value = pc.setMode(pcMode.value); pcLegend(); });
  pcSize.addEventListener('input', function () { if (pc) pc.setSize(Number(pcSize.value)); });
  pcReset.addEventListener('click', function () { if (pc) pc.reset(); });

  /* ========== AKURASI ========== */
  (function () {
    var a = S.akurasi || {};
    function val(v, unit) { return (v === '' || v == null) ? '—' : String(v).replace('.', ',') + ' ' + unit; }
    var ts = a.totalStation || {}, pt = a.pita || {};
    $('acc-ts').textContent = val(ts.rmse3D, ts.satuan || 'mm');
    $('acc-h').textContent = val(pt.horizontal, pt.satuan || 'mm');
    $('acc-v').textContent = val(pt.vertikal, pt.satuan || 'mm');
  })();

  /* ========== LOKASI ========== */
  (function () {
    var m = S.maps || {};
    if (m.link) $('maps-link').href = m.link;
    $('peta').src = 'https://maps.google.com/maps?q=' + encodeURIComponent(m.pencarian || 'Candi Pawon, Magelang') + '&hl=id&z=17&output=embed';
  })();

  /* ========== PEMBUAT ========== */
  (function () {
    var p = S.pembuat || {};
    if (p.nama) {
      $('maker-name').textContent = p.nama;
      $('avatar-initials').textContent = p.nama.split(/\s+/).slice(0, 2).map(function (w) { return w[0]; }).join('').toUpperCase();
    }
    if (p.foto) {
      var img = $('avatar-img');
      img.onload = function () { img.hidden = false; };
      img.src = p.foto;
    }
  })();

  /* ========== PEMBANTU + UCAPAN TERIMA KASIH ========== */
  (function () {
    var list = S.pembantu || [], ul = $('helpers-list');
    if (!list.length && !S.terimaKasih) return;
    list.forEach(function (p) {
      var li = document.createElement('li'), av = document.createElement('div'), ini = document.createElement('span'), nm = document.createElement('div');
      av.className = 'avatar'; av.setAttribute('aria-hidden', 'true');
      ini.textContent = p.nama.split(/\s+/).slice(0, 2).map(function (w) { return w[0]; }).join('').toUpperCase();
      av.appendChild(ini);
      if (p.foto) {
        var im = document.createElement('img'); im.alt = ''; im.hidden = true;
        im.onload = function () { im.hidden = false; };
        im.src = p.foto; av.appendChild(im);
      }
      nm.className = 'helper-name'; nm.textContent = p.nama;
      li.appendChild(av); li.appendChild(nm); ul.appendChild(li);
    });
    if (S.terimaKasih) { var t = $('thanks'); t.textContent = S.terimaKasih; t.hidden = false; }
    $('helpers').hidden = false;
  })();

  /* ========== FOTO LAPANGAN (kartu geser samping) ========== */
  (function () {
    var box = $('galeri');
    var lb = $('lightbox'), lbImg = $('lb-img'), lbCap = $('lb-cap');
    var prev = $('car-prev'), next = $('car-next'), dots = $('car-dots');
    function cards() { return [].slice.call(box.querySelectorAll('.car-card:not([hidden])')); }
    function step() { var c = cards()[0]; return c ? c.getBoundingClientRect().width + 20 : box.clientWidth; }
    function current() { return Math.max(0, Math.min(cards().length - 1, Math.round(box.scrollLeft / step()))); }
    function sync() {
      var n = cards().length, i = current();
      if (dots.children.length !== n) {
        dots.innerHTML = '';
        for (var k = 0; k < n; k++) (function (k) {
          var d = document.createElement('button');
          d.type = 'button'; d.className = 'car-dot'; d.setAttribute('aria-label', 'Foto ' + (k + 1));
          d.addEventListener('click', function () { box.scrollTo({ left: k * step(), behavior: 'smooth' }); });
          dots.appendChild(d);
        })(k);
      }
      [].forEach.call(dots.children, function (d, k) { d.classList.toggle('on', k === i); });
      prev.disabled = i <= 0; next.disabled = i >= n - 1;
    }
    var tick = 0;
    box.addEventListener('scroll', function () { if (!tick) tick = requestAnimationFrame(function () { tick = 0; sync(); }); });
    prev.addEventListener('click', function () { box.scrollBy({ left: -step(), behavior: 'smooth' }); });
    next.addEventListener('click', function () { box.scrollBy({ left: step(), behavior: 'smooth' }); });
    box.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') { e.preventDefault(); next.click(); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); prev.click(); }
    });
    window.addEventListener('resize', sync);
    function add(src, cap) {
      var f = document.createElement('figure'); f.className = 'car-card';
      var t = document.createElement('figcaption'); t.className = 'car-text'; t.textContent = cap;
      var m = document.createElement('div'); m.className = 'car-media';
      var im = document.createElement('img');
      im.loading = 'lazy'; im.decoding = 'async'; im.alt = cap; im.src = src;
      m.appendChild(im); f.appendChild(t); f.appendChild(m);
      m.addEventListener('click', function () {
        lbImg.src = src; lbImg.alt = cap; lbCap.textContent = cap;
        if (lb.showModal) lb.showModal(); else lb.setAttribute('open', '');
      });
      box.appendChild(f);
      [].forEach.call(box.querySelectorAll('.car-empty'), function (e) { e.hidden = true; });
      sync();
    }
    var list = S.fotoLapangan || [];
    if (list.length) {
      list.forEach(function (x, i) {
        if (typeof x === 'string') x = { file: x };
        add(x.file, x.ket || 'Foto lapangan ' + (i + 1));
      });
    } else {
      var EXT = ['jpg', 'jpeg', 'png', 'webp'];
      (function probe(n) {
        if (n > 60) return;
        (function tryExt(k) {
          if (k >= EXT.length) return;
          var url = 'foto-lapangan/' + n + '.' + EXT[k];
          var t = new Image();
          t.onload = function () { add(url, 'Foto lapangan ' + n); probe(n + 1); };
          t.onerror = function () { tryExt(k + 1); };
          t.src = url;
        })(0);
      })(1);
    }
    sync();
    lb.addEventListener('click', function (e) { if (e.target === lb) lb.close(); });
    $('lb-close').addEventListener('click', function () { lb.close(); });
  })();

  /* ========== ANIMASI SCROLL (muncul sekali saja) ========== */
  (function () {
    var els = [].slice.call(document.querySelectorAll('.band .wrap > *'));
    if (!('IntersectionObserver' in window)) return;
    var idx = 0;
    els.forEach(function (el) {
      el.classList.add('reveal');
      el.style.setProperty('--d', ((idx++ % 3) * 90) + 'ms');
    });
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
      });
    }, { threshold: 0, rootMargin: '0px 0px -12% 0px' });
    els.forEach(function (el) { io.observe(el); });
  })();

  /* ========== MENU ATAS MENGECIL SAAT SCROLL ========== */
  (function () {
    var nav = document.querySelector('.nav');
    if (!nav) return;
    function f() { nav.classList.toggle('scrolled', window.scrollY > 24); }
    window.addEventListener('scroll', f, { passive: true }); f();
  })();
})();

/* ---------- tema terang / gelap ---------- */
(function () {
  var root = document.documentElement;
  var btn = document.getElementById('theme-toggle');
  var meta = document.querySelector('meta[name="theme-color"]');
  if (!btn) return;
  function apply(t) {
    root.setAttribute('data-theme', t);
    btn.setAttribute('aria-label', t === 'dark' ? 'Ganti ke mode terang' : 'Ganti ke mode gelap');
    if (meta) meta.setAttribute('content', t === 'dark' ? '#0B1512' : '#F5F7F4');
  }
  apply(root.getAttribute('data-theme') === 'dark' ? 'dark' : 'light');
  btn.addEventListener('click', function () {
    var t = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    apply(t);
    try { localStorage.setItem('tema', t); } catch (e) {}
  });
})();

/* ---------- menu hamburger ---------- */
(function () {
  var menu = document.getElementById('menu'), btn = document.getElementById('menu-btn'), close = document.getElementById('menu-close');
  if (!menu || !btn) return;
  var links = [].slice.call(menu.querySelectorAll('.menu-links a'));
  var ids = links.map(function (a) { return a.getAttribute('href').slice(1); });
  function markActive() {
    var cur = ids[0], y = window.scrollY + window.innerHeight * 0.35;
    ids.forEach(function (id) { var s = document.getElementById(id); if (s && s.offsetTop <= y) cur = id; });
    links.forEach(function (a) { a.classList.toggle('aktif', a.getAttribute('href') === '#' + cur); });
  }
  function open() {
    markActive(); menu.hidden = false; document.body.classList.add('menu-open');
    btn.setAttribute('aria-expanded', 'true'); close.focus();
  }
  function shut() {
    menu.hidden = true; document.body.classList.remove('menu-open');
    btn.setAttribute('aria-expanded', 'false'); btn.focus();
  }
  btn.addEventListener('click', open);
  close.addEventListener('click', shut);
  links.forEach(function (a) { a.addEventListener('click', function () { menu.hidden = true; document.body.classList.remove('menu-open'); btn.setAttribute('aria-expanded', 'false'); }); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !menu.hidden) shut(); });
  window.addEventListener('resize', function () { if (window.innerWidth > 1024 && !menu.hidden) shut(); });
})();
