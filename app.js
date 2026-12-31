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
  const k = el('kapsul');
  k.classList.remove('getar'); void k.offsetWidth; k.classList.add('getar');
  navigator.vibrate?.([80, 40, 80]);
}
function bola(foto, i) {
  const b = new Image();
  b.src = foto; b.alt = ''; b.className = 'bola';
  b.style.left = 24 + (i % 3) * 47 + (i / 3 & 1) * 8 + 'px';
  b.style.bottom = 18 + Math.floor(i / 3) * 44 + 'px';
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
el('video').onclick = () => {
  if (!window.MediaRecorder || !el('c').captureStream) return void (el('pesan').textContent = 'Browser ini belum bisa rekam video, coba Chrome.');
  const tipe = ['video/mp4', 'video/webm'].find(t => MediaRecorder.isTypeSupported(t));
  const r = new MediaRecorder(el('c').captureStream(30), { mimeType: tipe, videoBitsPerSecond: 8e6 }), data = [];
  r.ondataavailable = e => data.push(e.data);
  r.onstop = () => { unduh(new Blob(data, { type: tipe }), 'harapan-2027.' + tipe.split('/')[1]); el('video').disabled = false; el('video').textContent = 'Download video'; };
  el('video').disabled = true; el('video').textContent = 'Merekam 9 detik…';
  Sertifikat.putar(); r.start(); setTimeout(() => r.stop(), 9000);
};

function tampilDaftar() {
  const q = el('cari').value.toLowerCase();
  const hasil = semua.filter(o => o.nama.toLowerCase().includes(q)).map(o => {
    const b = document.createElement('button'), i = new Image(), s = document.createElement('span');
    b.className = 'tipis baris'; i.src = o.foto; i.alt = ''; i.loading = 'lazy'; s.textContent = o.nama;
    b.append(i, s); b.onclick = () => { location.hash = 'h-' + o.id; };
    return b;
  });
  el('isi').replaceChildren(...hasil);
  if (!hasil.length) el('isi').textContent = 'Tidak ada yang cocok.';
}
async function rute() {
  const h = location.hash.slice(1);
  el('daftar').hidden = el('detail').hidden = true;
  if (!h || !buka) return;
  if (h === 'semua') {
    el('daftar').hidden = false; el('isi').textContent = 'Memuat…';
    try { await ambilSemua(); tampilDaftar(); } catch (e) { el('isi').textContent = e.message; }
  } else {
    const o = semua.find(x => 'h-' + x.id === h);
    if (!o) return void (location.hash = 'semua');
    el('detail').hidden = false; el('dFoto').src = o.foto;
    el('dNama').textContent = o.nama; el('dHarapan').textContent = o.harapan; el('dBalasan').textContent = o.balasan;
  }
}
el('lihat').onclick = () => { location.hash = 'semua'; };
el('cari').oninput = tampilDaftar;
document.querySelectorAll('[data-kembali]').forEach(b => b.onclick = () => history.back());
onhashchange = rute;
history.replaceState(null, '', location.pathname);
muat();
})();
