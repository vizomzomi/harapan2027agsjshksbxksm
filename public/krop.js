window.krop = (file) =>
  new Promise((selesai, gagal) => {
    const el = (id) => document.getElementById(id);
    const kc = el('kc'),
      c = kc.getContext('2d'),
      img = new Image(),
      jari = new Map();
    const W = kc.width,
      H = kc.height,
      S = 540,
      url = URL.createObjectURL(file);
    let z = 1,
      x = 0,
      y = 0,
      sudut = 0,
      anim = 0,
      kecil = 1;
    const skala = () => (S / Math.min(img.width, img.height)) * z;
    function foto(ctx, cx, cy, k) {
      ctx.save();
      ctx.translate(cx + x * k, cy + y * k);
      ctx.rotate((sudut * Math.PI) / 2 + anim);
      ctx.scale(skala() * k * kecil, skala() * k * kecil);
      ctx.drawImage(img, -img.width / 2, -img.height / 2);
      ctx.restore();
    }
    function gambar() {
      const miring = sudut % 2;
      const mx = ((miring ? img.height : img.width) * skala() - S) / 2;
      const my = ((miring ? img.width : img.height) * skala() - S) / 2;
      x = Math.max(-mx, Math.min(mx, x));
      y = Math.max(-my, Math.min(my, y));
      c.clearRect(0, 0, W, H);
      foto(c, W / 2, H / 2, 1);
      const l = (W - S) / 2,
        t = (H - S) / 2;
      c.beginPath();
      c.rect(0, 0, W, H);
      c.rect(l, t, S, S);
      c.fillStyle = '#000a';
      c.fill('evenodd');
      c.strokeStyle = '#fff';
      c.lineWidth = 3;
      c.strokeRect(l, t, S, S);
      c.lineWidth = 1;
      c.strokeStyle = '#fff7';
      c.beginPath();
      for (const n of [1, 2]) {
        const p = (S * n) / 3;
        c.moveTo(l + p, t);
        c.lineTo(l + p, t + S);
        c.moveTo(l, t + p);
        c.lineTo(l + S, t + p);
      }
      c.stroke();
      c.strokeStyle = '#fff';
      c.lineWidth = 8;
      for (const [px, py, a, b] of [
        [l, t, 1, 1],
        [l + S, t, -1, 1],
        [l, t + S, 1, -1],
        [l + S, t + S, -1, -1],
      ]) {
        c.beginPath();
        c.moveTo(px + a * 36, py);
        c.lineTo(px, py);
        c.lineTo(px, py + b * 36);
        c.stroke();
      }
    }
    function zoom(baru) {
      const n = Math.max(1, Math.min(5, baru));
      x *= n / z;
      y *= n / z;
      z = n;
      el('zoom').value = z;
      gambar();
    }
    kc.onpointerdown = (e) => {
      kc.setPointerCapture(e.pointerId);
      jari.set(e.pointerId, [e.clientX, e.clientY]);
    };
    kc.onpointermove = (e) => {
      const lama = jari.get(e.pointerId);
      if (!lama) return;
      const lain = [...jari].find(([id]) => id !== e.pointerId)?.[1];
      jari.set(e.pointerId, [e.clientX, e.clientY]);
      const r = W / kc.getBoundingClientRect().width,
        bagi = lain ? 2 : 1;
      x += ((e.clientX - lama[0]) * r) / bagi;
      y += ((e.clientY - lama[1]) * r) / bagi;
      if (!lain) return gambar();
      const dulu = Math.hypot(lama[0] - lain[0], lama[1] - lain[1]);
      zoom(dulu ? (z * Math.hypot(e.clientX - lain[0], e.clientY - lain[1])) / dulu : z);
    };
    kc.onpointerup = kc.onpointercancel = (e) => jari.delete(e.pointerId);
    el('zoom').oninput = () => zoom(+el('zoom').value);
    el('putar').onclick = () => {
      if (anim) return;
      sudut = (sudut + 1) % 4;
      [x, y] = [-y, x];
      const awal = performance.now(),
        lama = matchMedia('(prefers-reduced-motion: reduce)').matches ? 1 : 350;
      (function langkah(t) {
        const p = Math.min(1, Math.max(0, (t - awal) / lama)),
          halus = 1 - Math.pow(1 - p, 3);
        anim = (-Math.PI / 2) * (1 - halus);
        kecil = 1 - 0.12 * Math.sin(Math.PI * p);
        gambar();
        if (p < 1) requestAnimationFrame(langkah);
      })(awal);
    };
    const tutup = (hasil) => {
      el('krop').hidden = true;
      URL.revokeObjectURL(url);
      selesai(hasil);
    };
    el('batal').onclick = () => tutup(null);
    el('pakai').onclick = () => {
      anim = 0;
      kecil = 1;
      const h = document.createElement('canvas');
      h.width = h.height = 160;
      const g = h.getContext('2d');
      g.fillStyle = '#fff';
      g.fillRect(0, 0, 160, 160);
      foto(g, 80, 80, 160 / S);
      tutup(h.toDataURL('image/jpeg', 0.8));
    };
    img.onload = () => {
      el('zoom').value = 1;
      el('krop').hidden = false;
      gambar();
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      gagal(new Error('Foto tidak bisa dibaca, pakai JPG atau PNG'));
    };
    img.src = url;
  });
