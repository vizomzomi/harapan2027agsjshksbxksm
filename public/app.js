(()=>{
const el = id => document.getElementById(id);
let token = localStorage.getItem('token'), saya, buka, mode = 'daftar', fotoJadi, semua = [];

async function api(a, body) {
  const r = await fetch('/api?a=' + a, { method: body ? 'POST' : 'GET', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token }, body: body && JSON.stringify(body) });
  const d = await r.json().catch(() => ({ pesan: 'Server tidak merespons' }));
  if (!r.ok) throw Object.assign(new Error(d.pesan), { status: r.status });
  return d;
}
function getar() {
  navigator.vibrate?.([80, 40, 80]);
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  // badan kapsul: membal lalu goyang makin pelan
  el('wadah').animate([
    { transform: 'none' }, { transform: 'scale(1.06,.93)' }, { transform: 'scale(.96,1.05) rotate(-6deg)' },
    { transform: 'rotate(5deg)' }, { transform: 'rotate(-3deg)' }, { transform: 'rotate(1.5deg)' }, { transform: 'none' }
  ], { duration: 900, easing: 'ease-out' });
  el('kapsul').animate([{ filter: 'brightness(1.7)' }, { filter: 'brightness(1)' }], 600);
  el('kapsul').querySelectorAll('.bola').forEach((b, i) => {
    const arah = i % 2 ? 1 : -1;
    b.animate([[0, 0, 0], [34, -150, 180], [0, 0, 360], [-22, -70, 300], [0, 0, 360], [8, -22, 370], [0, 0, 360]]
      .map(([x, y, r]) => ({ translate: x * arah + 'px ' + y + 'px', rotate: r * arah + 'deg' })),
      { duration: 1500, delay: i * 45, easing: 'ease-in-out' });
  });
}
for (let i = 0; i < 9; i++) {
  const d = document.createElement('i');
  d.className = 'debu'; d.style.left = 8 + Math.random() * 82 + '%'; d.style.animationDelay = -i * .47 + 's';
  el('kapsul').append(d);
}
function bola(foto, i) {
  const b = new Image();
  b.src = foto; b.alt = ''; b.className = 'bola';
  b.style.left = [36, 6, 66][i % 3] + '%';
  b.style.bottom = 14 + Math.floor(i / 3) * 42 + 'px';
  b.style.animationDelay = i * .08 + 's, 1.5s';
  el('kapsul').append(b);
}
async function ambilSemua() {
  semua = (await api('daftarharapan')).list;
}
async function render(d) {
  ({ saya, buka } = d);
  el('popup').hidden = true; el('keluar').hidden = false;
  el('tulis').hidden = !!saya.harapan;
  el('hasil').hidden = !(buka && saya.harapan);
  el('info').textContent = saya.harapan && !buka ? 'Harapanmu tersimpan. Dibuka 1 Januari 2027 pukul 00.00 WIB.' : 'Halo, ' + saya.nama + '!';
  el('kapsul').querySelectorAll('.bola').forEach(b => b.remove());
  if (saya.harapan) bola(saya.foto, 0);
  if (buka) {
    await ambilSemua().catch(() => {});
  }
  if (buka) semua.filter(o => o.id !== saya.id).slice(0, 11).forEach((o, i) => bola(o.foto, i + 1));
  if (!el('hasil').hidden) await Sertifikat.tampil({ nama: saya.nama, foto: saya.foto, harapan: saya.harapan, balasan: saya.balasan });
  if (saya.harapan && !buka) setTimeout(muat, Math.min(Math.max(Date.parse('2027-01-01T00:00:00+07:00') - Date.now(), 5000), 36e5));
}
async function muat() {
  if (!token) return void (el('popup').hidden = false);
  try { await render(await api('saya')); }
  catch (e) {
    if (e.status === 401) { localStorage.removeItem('token'); token = null; el('popup').hidden = false; }
    else el('pesan').textContent = e.message;
  }
}
document.querySelectorAll('[data-mode]').forEach(t => t.onclick = () => {
  mode = t.dataset.mode;
  const d = mode === 'daftar';
  document.querySelectorAll('[data-mode]').forEach(x => x.setAttribute('aria-pressed', x === t));
  el('judul').textContent = d ? 'Buat akun' : 'Selamat datang lagi';
  el('ok').textContent = d ? 'Daftar' : 'Masuk';
  el('labelFoto').hidden = !d; el('pin').autocomplete = d ? 'new-password' : 'current-password'; el('galat').textContent = ''; cekKuat();
});
el('foto').onchange = async () => {
  const f = el('foto').files[0];
  el('foto').value = '';
  if (!f) return;
  try {
    const hasil = await krop(f);
    if (!hasil) return;
    fotoJadi = el('pratinjau').src = hasil;
    el('pratinjau').hidden = false; el('plus').hidden = true; el('teksFoto').textContent = 'Ganti foto';
    el('galat').textContent = '';
  } catch (e) { el('galat').textContent = e.message; }
};
function cekKuat() {
  const p = el('pin').value;
  let n = [p.length >= 10, /[a-z]/.test(p) && /[A-Z]/.test(p), /\d/.test(p), /[^A-Za-z0-9]/.test(p)].filter(Boolean).length;
  n = p.length < 6 ? 1 : Math.max(1, n);
  el('kuat').hidden = !p || mode !== 'daftar';
  el('kuat').dataset.n = n;
  el('kuat').querySelectorAll('i').forEach((b, i) => b.classList.toggle('isi', i < n));
  el('kuat').querySelector('small').textContent = p.length < 6 ? 'Terlalu pendek' : ['Lemah', 'Sedang', 'Kuat', 'Sangat kuat'][n - 1];
}
el('pin').oninput = cekKuat;
document.querySelector('form').onsubmit = async e => {
  e.preventDefault(); el('ok').disabled = true; el('galat').textContent = '';
  try {
    if (mode === 'daftar' && !fotoJadi) throw new Error('Pilih foto profil dulu');
    const d = await api(mode, { nama: el('nama').value, pin: el('pin').value, foto: mode === 'daftar' ? fotoJadi : undefined });
    token = d.token; localStorage.setItem('token', token);
    // tawarkan simpan ke password manager browser
    if (window.PasswordCredential) await navigator.credentials.store(new PasswordCredential({ id: el('nama').value.trim(), password: el('pin').value })).catch(() => {});
    await muat();
  } catch (x) { el('galat').textContent = x.message; }
  el('ok').disabled = false;
};
el('kapsul').onclick = getar;
el('kirim').onclick = async () => {
  el('kirim').disabled = true; el('kirim').textContent = 'Mengirim…'; el('pesan').textContent = '';
  try {
    const d = await api('kirim', { harapan: el('harapan').value });
    el('kapsul').scrollIntoView({ behavior: 'smooth', block: 'center' });
    await render(d); setTimeout(getar, 1200);
  } catch (e) { el('pesan').textContent = e.message; }
  el('kirim').disabled = false; el('kirim').textContent = 'Kirim ke kapsul';
};
el('keluar').onclick = () => { localStorage.removeItem('token'); location.reload(); };

function unduh(blob, nama) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = nama; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 10000);
}
el('gambar').onclick = () => {
  el('gambar').disabled = true; Sertifikat.putar();
  setTimeout(() => el('c').toBlob(b => { unduh(b, 'harapan-2027.png'); el('gambar').disabled = false; }), 4500);
};
async function rekamHalus() {
  const fps = 30, total = fps * 9;
  let cfg;
  for (const codec of ['avc1.640028', 'avc1.4d0028', 'avc1.42002a']) {
    const c = { codec, width: 1080, height: 1920, bitrate: 8e6, framerate: fps };
    if ((await VideoEncoder.isConfigSupported(c)).supported) { cfg = c; break; }
  }
  if (!cfg) return false;
  const muxer = new Mp4Muxer.Muxer({ target: new Mp4Muxer.ArrayBufferTarget(), video: { codec: 'avc', width: 1080, height: 1920 }, fastStart: 'in-memory' });
  let salah;
  const enc = new VideoEncoder({ output: (c, m) => muxer.addVideoChunk(c, m), error: e => { salah = e; } });
  enc.configure(cfg);
  await Sertifikat.rekam(fps, total, async i => {
    const frame = new VideoFrame(el('c'), { timestamp: Math.round(i * 1e6 / fps), duration: Math.round(1e6 / fps) });
    enc.encode(frame, { keyFrame: i % 60 === 0 }); frame.close();
    if (salah) throw salah;
    if (i % 3 === 0) { el('tVideo').textContent = Math.round(i / total * 100) + '%'; await new Promise(r => setTimeout(r)); }
    while (enc.encodeQueueSize > 4) await new Promise(r => setTimeout(r, 10));
  });
  await enc.flush(); enc.close(); muxer.finalize();
  unduh(new Blob([muxer.target.buffer], { type: 'video/mp4' }), 'harapan-2027.mp4');
  return true;
}
el('video').onclick = async () => {
  if (window.VideoEncoder && window.Mp4Muxer) {
    el('video').disabled = el('gambar').disabled = true;
    const beres = await rekamHalus().catch(e => { console.error(e); return false; });
    el('video').disabled = el('gambar').disabled = false; el('tVideo').textContent = 'Video';
    if (beres) return;
  }
  if (!window.MediaRecorder || !el('c').captureStream) return void (el('pesan').textContent = 'Browser ini belum bisa rekam video, coba Chrome.');
  const tipe = ['video/mp4', 'video/webm'].find(t => MediaRecorder.isTypeSupported(t));
  const r = new MediaRecorder(el('c').captureStream(30), { mimeType: tipe, videoBitsPerSecond: 8e6 }), data = [];
  r.ondataavailable = e => data.push(e.data);
  r.onstop = () => { unduh(new Blob(data, { type: tipe }), 'harapan-2027.' + tipe.split('/')[1]); el('video').disabled = false; el('tVideo').textContent = 'Video'; };
  el('video').disabled = true; el('tVideo').textContent = 'Merekam…';
  Sertifikat.putar(); r.start(); setTimeout(() => r.stop(), 9000);
};

function buat(tag, kelas, teks) {
  const e = document.createElement(tag);
  if (kelas) e.className = kelas;
  if (teks) e.textContent = teks;
  return e;
}
function gbr(src) { const i = new Image(); i.src = src; i.alt = ''; i.loading = 'lazy'; return i; }
let tanda;
function tampilDaftar() {
  const q = el('cari').value.toLowerCase();
  const cocok = semua.filter(o => o.nama.toLowerCase().includes(q));
  const baru = JSON.stringify([q, cocok.map(o => [o.id, o.n])]);
  if (baru === tanda && el('isi').querySelector('.kartu')) return;
  tanda = baru;
  const hasil = cocok.map(o => {
    const b = buat('button', 'kartu'), atas = buat('div', 'orang');
    atas.append(gbr(o.foto), buat('b', '', o.nama));
    b.append(atas, buat('span', 'cuplik', o.harapan), buat('small', '', (o.n || 0) + ' komentar · Lihat selengkapnya'));
    b.onclick = () => { location.hash = 'h-' + o.id; };
    return b;
  });
  el('isi').replaceChildren(...hasil);
  if (!hasil.length) el('isi').replaceChildren(buat('p', '', q ? 'Nama tidak ditemukan.' : 'Belum ada harapan.'));
}
let aktif, balasKe = null;
function batalBalas() { balasKe = null; el('membalas').hidden = true; }
function tampilKomen(list) {
  const baris = (c, anak) => {
    const r = buat('div', anak ? 'komen anak' : 'komen'), isi = buat('div'), g = buat('div', 'gelembung');
    g.append(buat('b', '', c.nama), buat('p', 'teks', c.teks));
    const balas = buat('button', '', 'Balas');
    balas.type = 'button';
    balas.onclick = () => {
      balasKe = c.id; el('membalas').hidden = false;
      el('membalas').firstChild.textContent = 'Membalas ' + c.nama;
      el('teksKomen').focus();
    };
    isi.append(g, buat('small', '', new Date(c.waktu).toLocaleString('id-ID', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })), balas);
    if (c.bisaHapus) {
      const h = buat('button', '', 'Hapus'); h.type = 'button';
      h.onclick = async () => {
        if (h.textContent === 'Hapus') return void (h.textContent = 'Yakin hapus?');
        const w = aktif;
        try { const d = await api('hapus', { id: w, cid: c.id }); if (w === aktif) tampilKomen(d.list); }
        catch (e) { h.textContent = e.message; }
      };
      isi.append(h);
    }
    r.append(gbr(c.foto), isi);
    return r;
  };
  const urut = list.filter(c => !c.balasKe).flatMap(c => [baris(c), ...list.filter(a => a.balasKe === c.id).map(a => baris(a, true))]);
  el('jumlah').textContent = 'Komentar (' + list.length + ')';
  el('komen').replaceChildren(...urut);
  if (!urut.length) el('komen').append(buat('p', '', 'Belum ada komentar. Jadi yang pertama!'));
}
el('batalBalas').onclick = batalBalas;
el('fKomen').onsubmit = async e => {
  e.preventDefault();
  const w = aktif; el('kirimKomen').disabled = true; el('kirimKomen').textContent = '…';
  try {
    const d = await api('komentar', { id: w, teks: el('teksKomen').value, balasKe });
    if (w === aktif) { el('teksKomen').value = ''; batalBalas(); tampilKomen(d.list); }
  } catch (x) { el('membalas').hidden = false; el('membalas').firstChild.textContent = x.message; }
  el('kirimKomen').disabled = false; el('kirimKomen').textContent = 'Kirim';
};
async function rute() {
  const h = location.hash.slice(1);
  el('daftar').hidden = el('detail').hidden = true;
  document.body.style.overflow = h && buka ? 'hidden' : '';
  if (!h || !buka) return;
  if (h === 'semua') {
    el('daftar').hidden = false;
    if (semua.length) tampilDaftar(); else el('isi').replaceChildren(buat('p', '', 'Memuat…'));
    try { await ambilSemua(); tampilDaftar(); } catch (e) { el('isi').replaceChildren(buat('p', '', e.message)); }
  } else {
    const o = semua.find(x => 'h-' + x.id === h);
    if (!o) return void (location.hash = 'semua');
    aktif = o.id; batalBalas(); el('teksKomen').value = '';
    el('detail').hidden = false; el('detail').scrollTop = 0; el('dFoto').src = o.foto;
    el('dNama').textContent = o.nama; el('dHarapan').textContent = o.harapan; el('dBalasan').textContent = o.balasan;
    el('komen').replaceChildren(buat('p', '', 'Memuat komentar…'));
    try { const d = await api('komentar&id=' + o.id); if (aktif === o.id) tampilKomen(d.list); }
    catch (e) { el('komen').replaceChildren(buat('p', '', e.message)); }
  }
}
el('lihat').onclick = () => { location.hash = 'semua'; };
el('cari').oninput = tampilDaftar;
document.querySelectorAll('[data-kembali]').forEach(b => b.onclick = () => history.back());
onhashchange = rute;
history.replaceState(null, '', location.pathname);
muat();
})();
