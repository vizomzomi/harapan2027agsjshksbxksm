(() => {
  const el = (id) => document.getElementById(id);
  let token = localStorage.getItem('token'),
    saya,
    buka,
    mode = 'daftar',
    fotoJadi,
    semua = [],
    selisih = 0;
  // tautan kiriman teman: /<kode> (tautan lama ?b= tetap bisa)
  const bagi =
    new URLSearchParams(location.search).get('b') ||
    (/^\/([\w-]{16})\/?$/.exec(location.pathname) || [])[1] ||
    '';
  let kiriman,
    kirimanDibuka = false;
  const kunciUntuk = (id) => (kiriman && id === kiriman.id ? bagi : '');
  async function bukaKiriman() {
    if (!bagi || kirimanDibuka || !buka) return;
    kirimanDibuka = true;
    try {
      kiriman = (await api('kiriman&k=' + encodeURIComponent(bagi))).o;
      // bersihkan kode dari alamat: kembali atau refresh langsung ke halaman utama
      history.replaceState(null, '', '/');
      location.hash = 'h-' + kiriman.id;
    } catch (e) {
      if (e.status === 404) history.replaceState(null, '', '/');
      el('pesan').textContent = e.message;
    }
  }
  async function bagikan(teks) {
    const url = location.origin + '/' + saya.bagi;
    try {
      if (navigator.share)
        return await navigator.share({ title: 'Harapan 2027', text: 'Baca dan balas harapanku', url });
      await navigator.clipboard.writeText(url);
      teks.textContent = 'Tautan disalin';
    } catch (e) {
      if (e.name !== 'AbortError') prompt('Salin tautan ini:', url);
    }
  }
  function tombolBagi() {
    const t = buat('button', 'bagi', 'Bagikan');
    t.type = 'button';
    t.onclick = (e) => {
      e.stopPropagation();
      bagikan(t);
    };
    return t;
  }

  async function api(a, body) {
    const r = await fetch('/api?a=' + a, {
      method: body ? 'POST' : 'GET',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer ' + token,
        'X-Zona': -new Date().getTimezoneOffset(),
      },
      body: body && JSON.stringify(body),
    });
    // selisih jam HP dengan jam server, supaya kapsul tidak pecah terlalu cepat/lambat
    const jamServer = Date.parse(r.headers.get('date'));
    if (jamServer) selisih = jamServer - Date.now();
    const d = await r.json().catch(() => ({ pesan: 'Server tidak merespons' }));
    if (!r.ok) throw Object.assign(new Error(d.pesan), { status: r.status });
    return d;
  }
  function getar() {
    navigator.vibrate?.([80, 40, 80]);
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    el('kapsul').animate(
      [
        { transform: 'none' },
        { transform: 'scale(1.06,.93)' },
        { transform: 'scale(.96,1.05) rotate(-6deg)' },
        { transform: 'rotate(5deg)' },
        { transform: 'rotate(-3deg)' },
        { transform: 'rotate(1.5deg)' },
        { transform: 'none' },
      ],
      { duration: 900, easing: 'ease-out' },
    );
    el('kapsul')
      .querySelector('.atas')
      .animate([{ translate: '0 0' }, { translate: '0 -22px' }, { translate: '0 0' }], {
        duration: 700,
        easing: 'ease-in-out',
      });
    el('kapsul').animate([{ filter: 'brightness(1.7)' }, { filter: 'brightness(1)' }], 600);
    el('kapsul')
      .querySelectorAll('.bola')
      .forEach((b, i) => {
        const arah = i % 2 ? 1 : -1;
        b.animate(
          [
            [0, 0, 0],
            [34, -150, 180],
            [0, 0, 360],
            [-22, -70, 300],
            [0, 0, 360],
            [8, -22, 370],
            [0, 0, 360],
          ].map(([x, y, r]) => ({
            translate: x * arah + 'px ' + y + 'px',
            rotate: r * arah + 'deg',
          })),
          // 'add': pantulan ditambahkan ke posisi melayang, bukan menimpanya
          { duration: 1500, delay: i * 45, easing: 'ease-in-out', composite: 'add' },
        );
      });
  }
  for (let i = 0; i < 9; i++) {
    const d = document.createElement('i');
    d.className = 'debu';
    d.style.left = 16 + Math.random() * 130 + 'px';
    d.style.animationDelay = -i * 0.47 + 's';
    el('kapsul').append(d);
  }

  const TEMPAT = [];
  for (let baris = 0; baris < 6; baris++) {
    const urut = baris % 2 ? [1, 2, 0, 3] : [2, 1, 3, 0, 4];
    urut.forEach((k) => TEMPAT.push([5 + (baris % 2 ? 17 : 0) + k * 34, 30 + baris * 30]));
  }
  function bola(foto, i, punyaku) {
    const b = document.createElement('b');
    b.className = punyaku ? 'bola ku' : 'bola';
    b.style.backgroundImage = 'url("' + foto + '")';
    b.style.setProperty('--w', 'hsl(' + ((190 + i * 47) % 360) + ' 90% 75%)');
    b.style.left = TEMPAT[i][0] + 'px';
    b.style.bottom = TEMPAT[i][1] + 'px';
    b.style.animationDelay = i * 0.05 + 's, ' + (1.2 + i * 0.05) + 's';

    b.style.setProperty('--d', 2.6 + ((i * 7) % 10) / 5 + 's');
    b.style.setProperty('--x', (i % 2 ? -1 : 1) * (2 + (i % 3)) + 'px');
    el('kapsul').append(b);
  }
  // status publikasi yang sedang dikirim, dan penanda agar data lama tidak menimpa yang baru
  let proses = false,
    versi = 0,
    galatPublik = '';
  async function ambilSemua() {
    const v = versi;
    const { list } = await api('daftarharapan');
    if (v === versi && !proses) semua = list;
  }
  const jeda = (ms) => new Promise((r) => setTimeout(r, ms));
  let terbuka = false,
    memecah = false;
  async function tampilHasil() {
    el('wadah').hidden = el('jadwal').hidden = true;
    el('hasil').hidden = false;
    el('info').textContent = 'Halo, ' + saya.nama + '!';
    await Sertifikat.tampil({
      nama: saya.nama,
      foto: saya.foto,
      harapan: saya.harapan,
      balasan: saya.balasan,
    });
  }

  async function pecah(tunda = 1800) {
    const w = el('wadah'),
      k = el('kapsul');
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    el('info').textContent = 'Kapsulmu sedang dibuka…';
    await jeda(tunda);
    w.scrollIntoView({ behavior: 'smooth', block: 'center' });
    k.style.pointerEvents = 'none';
    const goyang = [];
    for (let i = 0; i <= 24; i++)
      goyang.push({
        translate: ((i % 2 ? 1 : -1) * i) / 3 + 'px 0',
        rotate: ((i % 2 ? 1 : -1) * i) / 8 + 'deg',
        filter: 'brightness(' + (1 + i / 30) + ')',
      });
    navigator.vibrate?.([40, 120, 60, 100, 90, 80, 140, 60, 250]);
    const getaran = k.animate(goyang, { duration: 1400, easing: 'ease-in', fill: 'forwards' });
    k.insertAdjacentHTML(
      'beforeend',
      '<svg id="retak" viewBox="0 0 184 340" preserveAspectRatio="none"><path pathLength="1" d="M0 168L26 156 44 176 70 160 92 182 116 158 138 178 160 162 184 172"/><path pathLength="1" d="M92 182L84 214 98 236 88 262"/><path pathLength="1" d="M70 160L62 132 74 108"/><path pathLength="1" d="M138 178L150 206 140 224"/><path pathLength="1" d="M44 176L30 200 36 232"/><path pathLength="1" d="M116 158L128 130 120 96 134 70"/></svg>',
    );
    el('retak')
      .querySelectorAll('path')
      .forEach((p, i) => {
        p.style.strokeDasharray = 1;
        p.animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], {
          duration: 450,
          delay: 300 + i * 160,
          fill: 'both',
        });
      });
    await getaran.finished;

    const tepi = '100% 51%,87% 48%,75% 52%,63% 46%,50% 54%,38% 47%,24% 52%,14% 46%,0 50%';
    const belah = [
      ['polygon(-20% -20%,120% -20%,' + tepi + ')', -1],
      ['polygon(' + tepi + ',-20% 120%,120% 120%)', 1],
    ].map(([potong, arah]) => {
      const c = k.cloneNode(true);
      c.querySelectorAll('.debu, #retak, .bola').forEach((x) => x.remove());
      c.style.cssText = 'position:absolute;left:0;top:0;z-index:5;clip-path:' + potong;
      w.append(c);
      c.animate(
        [
          { transform: 'none', opacity: 1 },
          {
            transform: `translate(${arah * 70}px,${arah * 170}px) rotate(${arah * 28}deg)`,
            opacity: 0,
          },
        ],
        { duration: 1000, easing: 'cubic-bezier(.2,.6,.4,1)', fill: 'forwards' },
      );
      return c;
    });
    const asal = w.getBoundingClientRect();
    // urutan dikocok + putaran awal acak: acak tiap dibuka, tapi tetap tersebar merata
    const putaranAwal = Math.random() * 6.283;
    const acak = [...k.querySelectorAll('.bola')]
      .map((b) => [Math.random(), b])
      .sort((x, y) => x[0] - y[0])
      .map((x) => x[1]);
    const lontar = acak.map((b, i) => {
      const r = b.getBoundingClientRect(),
        gaya = getComputedStyle(b),
        o = document.createElement('i'),
        sudut = putaranAwal + ((i + Math.random() * 0.6 - 0.3) / acak.length) * 6.283,
        jauh = 100 + Math.random() * 80,
        dx = Math.cos(sudut) * jauh,
        dy = Math.sin(sudut) * jauh * 1.2,
        putar = (Math.random() - 0.5) * 540;
      o.style.cssText = `position:absolute;z-index:7;pointer-events:none;left:${r.left - asal.left}px;top:${r.top - asal.top}px;width:${r.width}px;height:${r.height}px;border-radius:50%;background:${gaya.backgroundImage} center/cover;box-shadow:${gaya.boxShadow}`;
      w.append(o);
      o.animate(
        [
          { transform: 'none', opacity: 1 },
          { transform: `translate(${dx}px,${dy}px) scale(${1.3 + Math.random() * 0.3}) rotate(${putar / 2}deg)`, opacity: 1, offset: 0.6 },
          { transform: `translate(${dx * 1.3}px,${dy + 120}px) scale(1) rotate(${putar}deg)`, opacity: 0 },
        ],
        {
          duration: 950 + Math.random() * 150,
          delay: Math.random() * 150,
          easing: 'cubic-bezier(.2,.7,.4,1)',
          fill: 'forwards',
        },
      );
      return o;
    });
    k.style.visibility = 'hidden';
    const sisa = [...belah, ...lontar];
    for (let i = 0; i < 34; i++) {
      const s = document.createElement('i'),
        sudut = Math.random() * 6.283,
        jauh = 90 + Math.random() * 150;
      s.className = 'serpih';
      s.style.width = 6 + Math.random() * 14 + 'px';
      s.style.height = 8 + Math.random() * 18 + 'px';
      s.style.clipPath = 'polygon(50% 0,100% 70%,15% 100%)';
      w.append(s);
      sisa.push(s);
      s.animate(
        [
          { transform: 'none', opacity: 1 },
          {
            transform: `translate(${Math.cos(sudut) * jauh}px,${Math.sin(sudut) * jauh + 90}px) rotate(${Math.random() * 720}deg)`,
            opacity: 0,
          },
        ],
        {
          duration: 800 + Math.random() * 500,
          easing: 'cubic-bezier(.15,.7,.5,1)',
          fill: 'forwards',
        },
      );
    }
    const kilat = document.createElement('div');
    kilat.id = 'kilat';
    document.body.append(kilat);
    sisa.push(kilat);
    kilat.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 700, fill: 'forwards' });
    el('dudukan').animate([{ opacity: 1 }, { opacity: 0 }], {
      duration: 600,
      delay: 600,
      fill: 'forwards',
    });
    await jeda(1250);
    sisa.forEach((x) => x.remove());
  }
  // minta balasan ke server, diulang terus sampai jaringan berhasil
  async function ambilBalasan() {
    for (;;) {
      try {
        const d = await Promise.race([
          api('saya'),
          jeda(10000).then(() => Promise.reject(new Error('Jaringan lambat'))),
        ]);
        if (d.buka) return d;
      } catch (e) {
        if (e.status === 401) location.reload();
        console.error(e);
      }
      await jeda(2000);
    }
  }
  // data: janji balasan dari server; kalau ada, kapsul pecah dulu tanpa menunggunya
  async function bukaKapsul(data) {
    if (terbuka) return tampilHasil();
    if (memecah) return;
    memecah = true;
    await pecah(data ? 0 : 1800).catch((e) => console.error(e));
    if (data) {
      el('info').textContent = 'Kapsul terbuka! Mengambil balasanmu…';
      ({ saya, buka } = await data);
      ambilSemua().catch(() => {});
    }
    terbuka = true;
    await tampilHasil();
    el('hasil').animate(
      [
        { opacity: 0, transform: 'translateY(40px) scale(.92)' },
        { opacity: 1, transform: 'none' },
      ],
      { duration: 700, easing: 'cubic-bezier(.2,1.2,.4,1)' },
    );
    scrollTo({ top: 0, behavior: 'smooth' });
  }
  let pengingat,
    cobaLagi = 0;
  let bukaPada;
  const gerak = !matchMedia('(prefers-reduced-motion: reduce)').matches;
  function detak() {
    el('jam').textContent = new Date().toLocaleTimeString('en-GB');
    if (!bukaPada) return;
    const s = Math.max(0, Math.ceil((bukaPada - Date.now() - selisih) / 1000));
    const angka = [s / 86400, (s / 3600) % 24, (s / 60) % 60, s % 60].map((n, i) =>
      String(Math.floor(n)).padStart(i ? 2 : 1, '0'),
    );
    el('hitung').hidden = !s;
    el('hitung')
      .querySelectorAll('b')
      .forEach((b, i) => {
        if (b.textContent === angka[i]) return;
        b.textContent = angka[i];
        if (gerak)
          b.animate(
            [
              { transform: 'translateY(-100%)', opacity: 0 },
              { transform: 'none', opacity: 1 },
            ],
            { duration: 350, easing: 'ease-out' },
          );
      });
  }
  detak();
  setInterval(detak, 1000);
  function aturJadwal(waktu) {
    clearInterval(pengingat);
    const target = new Date(waktu);
    const jam = target.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
    const tanggal = target.toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
    bukaPada = target;
    detak();
    el('kapan').replaceChildren(
      'Terbuka jam ',
      buat('b', '', jam),
      buat('br'),
      'tanggal ',
      buat('b', '', tanggal),
    );
    pengingat = buka
      ? null
      : setInterval(() => {
          const kini = Date.now() + selisih;
          if (kini < target || Date.now() < cobaLagi) return;
          if (saya.harapan) {
            clearInterval(pengingat);
            bukaKapsul(ambilBalasan());
            return;
          }
          cobaLagi = Date.now() + 5000;
          muat();
        }, 250);
  }
  async function render(d) {
    ({ saya, buka } = d);
    el('popup').hidden = true;
    el('pesan').textContent = '';
    el('keluar').hidden = false;
    el('tulis').hidden = !!saya.harapan;
    if (!(buka && saya.harapan)) el('hasil').hidden = true;
    el('info').textContent =
      saya.harapan && !buka ? 'Harapanmu sudah tersimpan di kapsul.' : 'Halo, ' + saya.nama + '!';
    el('kapsul')
      .querySelectorAll('.bola')
      .forEach((b) => b.remove());
    if (saya.harapan) bola(saya.foto, 0, true);
    if (buka) ambilSemua().catch(() => {}); // tidak ditunggu, biar kapsul tidak tertahan
    bukaKiriman();
    (d.bola || []).slice(0, TEMPAT.length - 1).forEach((foto, i) => bola(foto, i + 1));
    if (buka && saya.harapan) await bukaKapsul();
    aturJadwal(d.waktu);
  }
  async function muat() {
    if (!token) return void (el('popup').hidden = false);
    try {
      el('pesan').textContent = '';
      await render(await api('saya'));
    } catch (e) {
      if (e.status === 401) {
        localStorage.removeItem('token');
        token = null;
        el('popup').hidden = false;
      } else {
        el('pesan').textContent = e.message;
        if (!pengingat) setTimeout(muat, 15000);
      }
    }
  }
  document.querySelectorAll('[data-mode]').forEach(
    (t) =>
      (t.onclick = () => {
        mode = t.dataset.mode;
        const d = mode === 'daftar';
        document
          .querySelectorAll('[data-mode]')
          .forEach((x) => x.setAttribute('aria-pressed', x === t));
        el('judul').textContent = d ? 'Buat akun' : 'Selamat datang lagi';
        el('ok').textContent = d ? 'Daftar' : 'Masuk';
        el('labelFoto').hidden = !d;
        el('pin').autocomplete = d ? 'new-password' : 'current-password';
        el('galat').textContent = '';
        cekKuat();
      }),
  );
  el('foto').onchange = async () => {
    const f = el('foto').files[0];
    el('foto').value = '';
    if (!f) return;
    try {
      const hasil = await krop(f);
      if (!hasil) return;
      fotoJadi = el('pratinjau').src = hasil;
      el('pratinjau').hidden = false;
      el('plus').hidden = true;
      el('teksFoto').textContent = 'Ganti foto';
      el('galat').textContent = '';
    } catch (e) {
      el('galat').textContent = e.message;
    }
  };
  function cekKuat() {
    const p = el('pin').value;
    let n = [
      p.length >= 10,
      /[a-z]/.test(p) && /[A-Z]/.test(p),
      /\d/.test(p),
      /[^A-Za-z0-9]/.test(p),
    ].filter(Boolean).length;
    n = p.length < 6 ? 1 : Math.max(1, n);
    el('kuat').hidden = !p || mode !== 'daftar';
    el('kuat').dataset.n = n;
    el('kuat')
      .querySelectorAll('i')
      .forEach((b, i) => b.classList.toggle('isi', i < n));
    el('kuat').querySelector('small').textContent =
      p.length < 6 ? 'Terlalu pendek' : ['Lemah', 'Sedang', 'Kuat', 'Sangat kuat'][n - 1];
  }
  el('pin').oninput = cekKuat;
  document.querySelector('form').onsubmit = async (e) => {
    e.preventDefault();
    el('ok').disabled = true;
    el('galat').textContent = '';
    try {
      if (mode === 'daftar' && !fotoJadi) throw new Error('Pilih foto profil dulu');
      const d = await api(mode, {
        nama: el('nama').value,
        pin: el('pin').value,
        foto: mode === 'daftar' ? fotoJadi : undefined,
      });
      token = d.token;
      localStorage.setItem('token', token);

      if (window.PasswordCredential)
        await navigator.credentials
          .store(new PasswordCredential({ id: el('nama').value.trim(), password: el('pin').value }))
          .catch(() => {});
      await muat();
    } catch (x) {
      el('galat').textContent = x.message;
    }
    el('ok').disabled = false;
  };
  el('kapsul').onclick = getar;
  // tinggi kolom mengikuti panjang teks
  el('harapan').oninput = (e) => {
    const t = e.target;
    t.style.height = 'auto';
    t.style.height = t.scrollHeight + t.offsetHeight - t.clientHeight + 'px';
  };
  el('kirim').onclick = async () => {
    el('kirim').disabled = true;
    el('kirim').textContent = 'Mengirim…';
    el('pesan').textContent = '';
    try {
      const d = await api('kirim', { harapan: el('harapan').value });
      el('kapsul').scrollIntoView({ behavior: 'smooth', block: 'center' });
      if (!d.buka) setTimeout(getar, 1200);
      await render(d);
    } catch (e) {
      el('pesan').textContent = e.message;
    }
    el('kirim').disabled = false;
    el('kirim').textContent = 'Kirim ke kapsul';
  };
  el('keluar').onclick = () => {
    localStorage.removeItem('token');
    location.reload();
  };

  function unduh(blob, nama) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = nama;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 10000);
  }
  function kunci(ya) {
    el('gambar').disabled = el('video').disabled = ya;
  }
  el('gambar').onclick = () => {
    kunci(true);
    Sertifikat.putar();
    setTimeout(
      () =>
        el('c').toBlob((b) => {
          unduh(b, 'harapan-2027.png');
          kunci(false);
        }),
      4500,
    );
  };

  const DETIK = 9;

  async function videoHalus() {
    if (!window.VideoEncoder || !window.Mp4Muxer) return null;
    const c = el('c'),
      dasar = { width: 1080, height: 1920, bitrate: 1e7 };
    let cfg;
    for (const framerate of [60, 30]) {
      for (const codec of ['avc1.64002a', 'avc1.4d002a', 'avc1.42002a']) {
        const coba = { ...dasar, codec, framerate };
        if ((await VideoEncoder.isConfigSupported(coba)).supported) {
          cfg = coba;
          break;
        }
      }
      if (cfg) break;
    }
    if (!cfg) return null;
    const muxer = new Mp4Muxer.Muxer({
      target: new Mp4Muxer.ArrayBufferTarget(),
      video: { codec: 'avc', width: 1080, height: 1920, frameRate: cfg.framerate },
      fastStart: 'in-memory',
    });
    let galat;
    const enc = new VideoEncoder({
      output: (potong, meta) => muxer.addVideoChunk(potong, meta),
      error: (e) => {
        galat = e;
      },
    });
    const fps = cfg.framerate,
      total = DETIK * fps;
    try {
      enc.configure(cfg);
      Sertifikat.mulaiRekam();
      for (let i = 0; i < total; i++) {
        if (galat) throw galat;
        Sertifikat.bingkai((i * 1000) / fps);
        const f = new VideoFrame(c, {
          timestamp: Math.round((i * 1e6) / fps),
          duration: Math.round(1e6 / fps),
        });
        enc.encode(f, { keyFrame: i % (fps * 2) === 0 });
        f.close();
        if (i % 6 === 0 || enc.encodeQueueSize > 4) {
          el('tVideo').textContent = 'Membuat ' + Math.round((i / total) * 100) + '%';
          do await new Promise((r) => setTimeout(r));
          while (enc.encodeQueueSize > 4 && !galat);
        }
      }
      await enc.flush();
      if (galat) throw galat;
      muxer.finalize();
      return new Blob([muxer.target.buffer], { type: 'video/mp4' });
    } finally {
      if (enc.state !== 'closed') enc.close();
      Sertifikat.selesaiRekam();
    }
  }

  function videoBiasa() {
    return new Promise((selesai, gagal) => {
      if (!window.MediaRecorder || !el('c').captureStream)
        return gagal(new Error('Browser ini belum bisa rekam video, coba Chrome.'));
      const tipe = ['video/mp4', 'video/webm'].find((t) => MediaRecorder.isTypeSupported(t));
      const r = new MediaRecorder(el('c').captureStream(60), {
          mimeType: tipe,
          videoBitsPerSecond: 1e7,
        }),
        data = [];
      r.ondataavailable = (e) => data.push(e.data);
      r.onstop = () => selesai(new Blob(data, { type: tipe }));
      el('tVideo').textContent = 'Merekam…';
      Sertifikat.putar();
      r.start();
      setTimeout(() => r.stop(), DETIK * 1000);
    });
  }
  el('video').onclick = async () => {
    kunci(true);
    el('pesan').textContent = '';
    el('tVideo').textContent = 'Menyiapkan…';
    try {
      const blob =
        (await videoHalus().catch((e) => (console.error(e), null))) || (await videoBiasa());
      unduh(blob, 'harapan-2027.' + blob.type.split('/')[1]);
    } catch (e) {
      el('pesan').textContent = e.message;
    }
    kunci(false);
    el('tVideo').textContent = 'Video';
  };

  function buat(tag, kelas, teks) {
    const e = document.createElement(tag);
    if (kelas) e.className = kelas;
    if (teks) e.textContent = teks;
    return e;
  }
  function gbr(src) {
    const i = new Image();
    i.src = src;
    i.alt = '';
    i.loading = 'lazy';
    return i;
  }
  let tergambar;
  async function ubahPublik(id) {
    // ambil data terbaru dari daftar, bukan objek lama yang menempel di tombol
    const item = () => semua.find((x) => x.id === id);
    if (proses || !item()) return;
    const lama = item().tampil;
    proses = true;
    versi++;
    galatPublik = '';
    item().tampil = !lama;
    tampilDaftar(); // langsung berubah, tanpa menunggu server
    try {
      const { tampil } = await api('publikasi', { tampil: !lama });
      if (item()) item().tampil = tampil;
    } catch (e) {
      if (item()) item().tampil = lama;
      galatPublik = e.message || 'Gagal, coba lagi';
    }
    proses = false;
    versi++;
    tampilDaftar();
  }
  function tombolPublik(o) {
    const t = buat(
      'button',
      o.tampil ? 'terbit aktif' : 'terbit',
      proses ? 'Menyimpan…' : o.tampil ? 'Sembunyikan' : 'Publikasikan',
    );
    t.type = 'button';
    t.disabled = proses;
    t.onclick = (e) => {
      e.stopPropagation(); // jangan ikut membuka detail
      ubahPublik(o.id);
    };
    return t;
  }
  function tampilDaftar() {
    const q = el('cari').value.toLowerCase();

    const tanda = JSON.stringify([
      q,
      proses,
      galatPublik,
      semua.map((o) => [o.id, o.n, o.harapan, o.tampil]),
    ]);
    if (tanda === tergambar) return;
    const pertama = tergambar === undefined;
    tergambar = tanda;
    const punya = (o) => o.id === saya.id;
    const hasil = semua
      .filter((o) => o.nama.toLowerCase().includes(q))
      .sort((x, y) => punya(y) - punya(x))
      .map((o) => {
        // kartu sendiri pakai div karena tombol tidak boleh berada di dalam tombol
        const b = buat(punya(o) ? 'div' : 'button', pertama ? 'kartu baru' : 'kartu'),
          atas = buat('div', 'orang');
        atas.append(gbr(o.foto), buat('b', '', o.nama));
        if (punya(o)) {
          b.classList.add('saya');
          atas.append(buat('span', 'tanda', o.tampil ? 'Publik' : 'Privat'));
        }
        const kaki = buat('div', 'kaki');
        kaki.append(buat('small', '', (o.n || 0) + ' komentar'));
        b.append(atas, buat('span', 'cuplik', o.harapan), kaki);
        b.onclick = () => {
          location.hash = 'h-' + o.id;
        };
        if (punya(o)) {
          const aksi = buat('div', 'aksi-kartu');
          aksi.append(tombolBagi(), tombolPublik(o));
          kaki.append(aksi);
          if (galatPublik) b.append(buat('p', 'galat-publik', galatPublik));
        }
        return b;
      });
    el('isi').replaceChildren(...hasil);
    if (!hasil.length)
      el('isi').replaceChildren(buat('p', '', q ? 'Nama tidak ditemukan.' : 'Belum ada harapan.'));
  }
  let aktif,
    balasKe = null;
  function batalBalas() {
    balasKe = null;
    el('membalas').hidden = true;
  }
  function tampilKomen(list) {
    const baris = (c, anak) => {
      const r = buat('div', anak ? 'komen anak' : 'komen'),
        isi = buat('div'),
        g = buat('div', 'gelembung');
      g.append(buat('b', '', c.nama), buat('p', 'teks', c.teks));
      const balas = buat('button', '', 'Balas');
      balas.type = 'button';
      balas.onclick = () => {
        balasKe = c.id;
        el('membalas').hidden = false;
        el('membalas').firstChild.textContent = 'Membalas ' + c.nama;
        el('teksKomen').focus();
      };
      isi.append(
        g,
        buat(
          'small',
          '',
          new Date(c.waktu).toLocaleString('id-ID', {
            day: 'numeric',
            month: 'short',
            hour: '2-digit',
            minute: '2-digit',
          }),
        ),
        balas,
      );
      if (c.bisaHapus) {
        const h = buat('button', '', 'Hapus');
        h.type = 'button';
        h.onclick = async () => {
          if (h.textContent === 'Hapus') return void (h.textContent = 'Yakin hapus?');
          const w = aktif;
          try {
            const d = await api('hapus', { id: w, cid: c.id, k: kunciUntuk(w) });
            if (w === aktif) tampilKomen(d.list);
          } catch (e) {
            h.textContent = e.message;
          }
        };
        isi.append(h);
      }
      r.append(gbr(c.foto), isi);
      return r;
    };
    const urut = list
      .filter((c) => !c.balasKe)
      .flatMap((c) => [
        baris(c),
        ...list.filter((a) => a.balasKe === c.id).map((a) => baris(a, true)),
      ]);
    el('jumlah').textContent = 'Komentar (' + list.length + ')';
    el('komen').replaceChildren(...urut);
    if (!urut.length) el('komen').append(buat('p', '', 'Belum ada komentar. Jadi yang pertama!'));
  }
  el('batalBalas').onclick = batalBalas;
  el('fKomen').onsubmit = async (e) => {
    e.preventDefault();
    const w = aktif;
    el('kirimKomen').disabled = true;
    el('kirimKomen').textContent = '…';
    try {
      const teks = el('teksKomen').value;
      const d = await api('komentar', { id: w, teks, balasKe, k: kunciUntuk(w) });
      if (w === aktif) {
        el('teksKomen').value = '';
        batalBalas();
        tampilKomen(d.list);
      }
    } catch (x) {
      el('membalas').hidden = false;
      el('membalas').firstChild.textContent = x.message;
    }
    el('kirimKomen').disabled = false;
    el('kirimKomen').textContent = 'Kirim';
  };
  async function rute() {
    const h = location.hash.slice(1);
    el('daftar').hidden = el('detail').hidden = true;
    document.body.style.overflow = h && buka ? 'hidden' : '';
    if (!h || !buka) return;
    if (h === 'semua') {
      el('daftar').hidden = false;
      if (semua.length) tampilDaftar();
      else {
        tergambar = undefined; // supaya "Memuat…" pasti diganti walau daftarnya kosong
        el('isi').replaceChildren(buat('p', '', 'Memuat…'));
      }
      try {
        await ambilSemua();
        tampilDaftar();
      } catch (e) {
        if (!semua.length) el('isi').replaceChildren(buat('p', '', e.message));
      }
    } else {
      const o =
        semua.find((x) => 'h-' + x.id === h) ||
        (kiriman && 'h-' + kiriman.id === h ? kiriman : null) ||
        (h === 'h-' + saya.id && saya.harapan ? saya : null);
      if (!o) return void (location.hash = 'semua');
      aktif = o.id;
      batalBalas();
      el('teksKomen').value = '';
      el('detail').hidden = false;
      el('detail').scrollTop = 0;
      el('dFoto').src = o.foto;
      el('dNama').textContent = o.nama;
      el('dHarapan').textContent = o.harapan;
      el('dBalasan').textContent = o.balasan;
      el('dBagi').hidden = o.id !== saya.id;
      el('dBagi').textContent = 'Bagikan tautan';
      el('komen').replaceChildren(buat('p', '', 'Memuat komentar…'));
      try {
        const d = await api(
          'komentar&id=' + o.id + '&k=' + encodeURIComponent(kunciUntuk(o.id)),
        );
        if (aktif === o.id) tampilKomen(d.list);
      } catch (e) {
        el('komen').replaceChildren(buat('p', '', e.message));
      }
    }
  }
  el('lihat').onclick = () => {
    location.hash = 'semua';
  };
  el('cari').oninput = tampilDaftar;
  el('dBagi').onclick = () => bagikan(el('dBagi'));
  if (bagi) el('judul').nextElementSibling.textContent = 'Daftar atau masuk untuk membaca harapan temanmu';
  // daftar diperbarui sendiri selama halamannya terbuka
  let memuatDaftar = false;
  setInterval(async () => {
    if (el('daftar').hidden || document.hidden || memuatDaftar || proses) return;
    memuatDaftar = true;
    try {
      await ambilSemua();
      tampilDaftar();
    } catch (e) {
      console.error(e);
    }
    memuatDaftar = false;
  }, 8000);
  document.querySelectorAll('[data-kembali]').forEach((b) => (b.onclick = () => history.back()));
  onhashchange = rute;
  history.replaceState(null, '', location.pathname + location.search);
  muat();
})();
