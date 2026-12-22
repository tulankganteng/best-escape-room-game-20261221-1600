// Kamar 13 — Lantai yang Dihapus. Original point-and-click escape room.
// One room, one chained puzzle line, two endings. No libraries, no network.
(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const A = window.KamarAudio;

  const ITEMS = {
    drawerKey: { icon: '🗝️', name: 'Kunci laci', desc: 'Kunci laci — dari brankas. Klik item ini, lalu klik lacinya.' },
    flashlight: { icon: '🔦', name: 'Senter mati', desc: 'Senter mati — tidak ada baterainya. Klik senter, lalu klik baterai untuk menggabungkan.' },
    battery: { icon: '🔋', name: 'Baterai', desc: 'Baterai dari remote TV. Klik baterai, lalu klik senter mati.' },
    uv: { icon: '🟣', name: 'Senter UV', desc: 'Senter UV menyala ungu. Klik item ini, lalu klik cermin kamar mandi.' },
    smallKey: { icon: '🔑', name: 'Kunci kecil', desc: 'Kunci kecil dari saluran air. Klik item ini, lalu klik lemari.' },
    raincoat: { icon: '🧥', name: 'Jas hujan', desc: 'Jas hujan kuning. Klik item ini, lalu klik panel listrik di balkon untuk memakainya.' },
    card: { icon: '💳', name: 'Kartu lantai 13', desc: 'Kartu lantai 13. Klik item ini, lalu klik panel listrik untuk memasukkannya ke slot.' },
    photo: { icon: '🖼️', name: 'Foto lama', desc: 'Foto lama: dua orang tersenyum di kamar ini, 1987. Di baliknya tertulis — "kalau lift datang, jangan naik sendirian."' },
  };

  const S = {
    started: false, finished: false, startAt: 0, elapsed: 0, timerId: null,
    inventory: [], selected: null,
    clockSeen: false, safeOpen: false, drawerOpen: false, remoteOpened: false,
    uvSeen: false, pipeSeq: [], waterOn: false, drainKeyTaken: false,
    wardrobeOpen: false, paintingOpen: false, secretFound: false,
    coatWorn: false, cardInserted: false, radioOn: false, tvOn: false,
    hintsUsed: 0, hintStage: -1, hintLevel: 0, safeEntry: '',
    stormCharge: 0, stormTimer: null, captionTimer: null, toastTimer: null,
  };
  const PIPE_ORDER = [0, 0, 2, 1]; // kiri, kiri, kanan? no: kiri kiri tengah kanan -> indices below
  PIPE_ORDER.splice(0, PIPE_ORDER.length, 0, 0, 1, 2);

  const OBJECTIVES = [
    'Sesuatu di kamar ini berhenti tepat pukul 02.13…',
    'Kunci laci di tangan. Laci meja menunggu.',
    'Senter mati butuh tenaga. Benda kecil apa yang menyimpan tenaga?',
    'Cahaya ungu membaca yang tidak terlihat mata.',
    'Tulisan di cermin menyebut pipa. Ketuk sesuai urutan.',
    'Air mengalir lagi. Sesuatu ikut terbawa ke saluran.',
    'Lemari terbuka. Balkon basah, panel bertegangan, lift mati.',
    'Pakai jas hujan, masukkan kartu, lalu sakelar tepat saat petir menyambar.',
  ];
  const HINTS = [
    ['Jam dindingnya tidak bergerak. Periksa jam itu baik-baik.',
     'Jam berhenti pukul 02.13. Brankas mini di bawah meja memakai empat angka.',
     'Kode brankasnya 0213. Klik brankas, lalu masukkan 0-2-1-3.'],
    ['Kunci dari brankas membuka sesuatu di meja yang sama.',
     'Klik kunci laci di tasmu, lalu klik laci meja.',
     'Pilih 🗝️ Kunci laci, klik LACI. Di dalamnya ada senter.'],
    ['Senternya mati karena kosong. Remote TV biasanya menyimpan baterai.',
     'Klik remote di atas kasur untuk mengambil baterainya, lalu gabungkan dengan senter.',
     'Ambil 🔋 dari remote, klik 🔦 Senter mati, lalu klik 🔋 Baterai.'],
    ['Tulisan di cermin tidak terbaca cahaya biasa.',
     'Pilih senter UV, lalu klik cermin kamar mandi.',
     'Klik 🟣 Senter UV, lalu klik cermin. Baca urutan ketuk pipanya.'],
    ['Ada tiga pipa: kiri, tengah, kanan. Cermin sudah memberi urutannya.',
     'Urutannya empat ketukan, dimulai dua kali di pipa yang sama.',
     'Ketuk: KIRI, KIRI, TENGAH, KANAN.'],
    ['Air yang mengalir membawa sesuatu ke titik terendah.',
     'Periksa saluran air di lantai dekat wastafel.',
     'Klik saluran air di lantai, ambil kunci kecilnya.'],
    ['Kunci kecil itu untuk perabot yang terkunci rapat.',
     'Pilih kunci kecil, lalu klik lemari di kanan.',
     'Klik 🔑 Kunci kecil, lalu klik LEMARI. Ambil jas hujan dan kartu 13.'],
    ['Panel balkon butuh perlindungan dan kartu, lalu tenaga dari langit.',
     'Klik panel: pakai jas hujan dulu, masukkan kartu, tunggu meter badai penuh.',
     'Di panel: pilih 🧥 klik panel, pilih 💳 klik panel, lalu tekan SAKELAR saat meter badai menyala PETIR!'],
  ];

  function stage() {
    if (S.cardInserted || S.coatWorn) return 7;
    if (S.wardrobeOpen) return 7;
    if (S.drainKeyTaken) return 6;
    if (S.waterOn) return 5;
    if (S.uvSeen) return 4;
    if (has('uv')) return 3;
    if (has('flashlight') || has('battery')) return 2;
    if (has('drawerKey')) return 1;
    return 0;
  }
  function has(id) { return S.inventory.includes(id); }
  function give(id, silent) {
    if (!has(id)) S.inventory.push(id);
    renderInventory();
    if (!silent) A.pickup();
  }
  function remove(id) {
    S.inventory = S.inventory.filter((x) => x !== id);
    if (S.selected === id) S.selected = null;
    renderInventory();
  }

  function toast(msg, ms) {
    const t = $('toast'); t.textContent = msg; t.classList.add('show');
    clearTimeout(S.toastTimer);
    S.toastTimer = setTimeout(() => t.classList.remove('show'), ms || 3400);
  }
  function caption(msg, ms) {
    const c = $('caption'); c.textContent = msg; c.classList.add('show');
    clearTimeout(S.captionTimer);
    S.captionTimer = setTimeout(() => c.classList.remove('show'), ms || 4600);
  }
  function objective() { $('objective').textContent = OBJECTIVES[stage()]; }

  function renderInventory() {
    const box = $('inventory'); box.innerHTML = '';
    if (!S.inventory.length) {
      const d = document.createElement('div'); d.className = 'invEmpty';
      d.textContent = 'Tas kosong. Periksa kamar ini.'; box.appendChild(d);
    }
    for (const id of S.inventory) {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'invItem' + (S.selected === id ? ' selected' : '');
      b.dataset.item = id; b.title = ITEMS[id].name;
      b.innerHTML = '<span class="ico">' + ITEMS[id].icon + '</span><span class="nm">' + ITEMS[id].name + '</span>';
      b.addEventListener('click', () => clickItem(id));
      box.appendChild(b);
    }
    $('selectedInfo').textContent = S.selected
      ? ITEMS[S.selected].desc
      : 'Klik benda di kamar untuk memeriksa. Klik item di tas untuk memilihnya.';
    if (!S.finished) objective();
  }

  function clickItem(id) {
    A.unlock();
    if (S.selected && S.selected !== id) {
      const pair = [S.selected, id].sort().join('+');
      if (pair === 'battery+flashlight') { combineFlashlight(); return; }
      // Not combinable: switch selection to the clicked item instead of
      // trapping the player with the previously selected one.
      S.selected = id; A.click(); renderInventory();
      toast(ITEMS[id].icon + ' ' + ITEMS[id].name + ' terpilih.');
      return;
    }
    S.selected = S.selected === id ? null : id;
    A.click(); renderInventory();
  }

  function combineFlashlight() {
    remove('flashlight'); remove('battery');
    give('uv', true); S.selected = 'uv'; renderInventory();
    A.combine();
    toast('Klik! Senter menyala ungu — ini senter UV.');
    caption('Cahaya ungu menyapu dinding. Debu beterbangan seperti bintang kecil.');
  }

  // Forgiving item use: if the needed item is in the bag but not selected,
  // select it and ask for one more click instead of dead-ending the player.
  function needItem(id, targetName) {
    if (S.selected === id) return true;
    if (has(id)) {
      S.selected = id; renderInventory(); A.click();
      toast(ITEMS[id].icon + ' ' + ITEMS[id].name + ' terpilih — klik ' + targetName + ' sekali lagi untuk memakai.');
      return false;
    }
    return false;
  }
  function wrongItem() {
    if (S.selected) { toast(ITEMS[S.selected].name + ' tidak berguna di sini.'); A.denied(); return true; }
    return false;
  }

  const HOTSPOTS = [
    // id, label, left%, top%, width%, height%
    ['bed', 'Kasur', 18.4, 48.9, 25.6, 31.7],
    ['balconyDoor', 'Pintu balkon', 2.8, 11.7, 7.0, 63.9],
    ['panel', 'Panel listrik balkon', 10.6, 33.3, 6.6, 16.0],
    ['remote', 'Remote TV', 34.4, 65.8, 6.2, 6.0],
    ['radio', 'Radio tua', 44.7, 55.3, 5.8, 7.5],
    ['teh', 'Teh botol', 50.0, 56.0, 3.4, 7.5],
    ['mirror', 'Cermin kamar mandi', 52.5, 12.5, 9.4, 30.0],
    ['sink', 'Wastafel', 49.7, 48.0, 12.8, 21.0],
    ['drain', 'Saluran air', 53.5, 81.0, 8.6, 8.0],
    ['pipe0', 'Pipa kiri', 61.7, 11.0, 3.2, 61.0],
    ['pipe1', 'Pipa tengah', 64.5, 11.0, 3.2, 61.0],
    ['pipe2', 'Pipa kanan', 67.3, 11.0, 3.2, 61.0],
    ['clock', 'Jam dinding', 70.2, 12.0, 9.8, 18.0],
    ['calendar', 'Kalender sobek', 72.0, 31.0, 6.2, 12.5],
    ['tv', 'TV tabung', 73.2, 43.5, 10.8, 14.0],
    ['safe', 'Brankas mini', 74.1, 63.8, 8.0, 14.0],
    ['drawer', 'Laci meja', 82.7, 61.8, 7.8, 12.8],
    ['painting', 'Lukisan', 80.6, 12.4, 11.0, 21.2],
    ['wardrobe', 'Lemari', 91.9, 16.0, 7.6, 63.5],
  ];

  function buildHotspots() {
    const box = $('hotspots');
    for (const [id, label, l, t, w, h] of HOTSPOTS) {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'hotspot'; b.dataset.hotspot = id;
      b.setAttribute('aria-label', label);
      b.style.left = l + '%'; b.style.top = t + '%'; b.style.width = w + '%'; b.style.height = h + '%';
      b.innerHTML = '<span class="tag">' + label + '</span>';
      b.addEventListener('click', () => clickHotspot(id));
      box.appendChild(b);
    }
  }

  function openZoom(id) { $(id).hidden = false; A.click(); }
  function closeZooms() {
    for (const id of ['zoomSafe', 'zoomMirror', 'zoomPanel']) $(id).hidden = true;
    stopStorm();
  }

  function clickHotspot(id) {
    if (!S.started || S.finished) return;
    A.unlock();
    const sel = S.selected;
    switch (id) {
      case 'clock':
        S.clockSeen = true; A.click();
        caption('Jam dinding berhenti tepat pukul 02.13. Jarum detiknya bergetar, tapi tidak pernah maju.');
        toast('🕑 02.13 — empat angka yang tidak mau bergerak.');
        break;
      case 'calendar':
        A.click();
        caption('Kalender Desember, sobek sampai tanggal 13. Tanggal-tanggal setelahnya hilang, seperti lantainya.');
        break;
      case 'bed':
        A.click();
        caption('Kasur masih hangat, seolah baru saja ditinggalkan. Atau baru saja ditempati.');
        break;
      case 'balconyDoor':
        A.click();
        caption('Pintu balkon terkunci, tapi panel listrik di luar terlihat jelas. Hujan memukul kaca seperti minta masuk.');
        break;
      case 'teh':
        A.click();
        caption('Teh botol, masih dingin. Labelnya: "minum sebelum jam bergerak." Kamu putuskan tidak minum.');
        break;
      case 'radio': {
        S.radioOn = A.radio(!S.radioOn);
        $('radioLight').setAttribute('fill', S.radioOn ? '#ffb347' : '#5a2d22');
        caption(S.radioOn
          ? 'Radio kresek-kresek, lalu dangdut sayup dari stasiun yang tidak ada di daftar frekuensi.'
          : 'Radio mati. Hujan mengambil alih lagi.');
        break;
      }
      case 'tv': {
        S.tvOn = !S.tvOn; A.click();
        $('tvScreen').setAttribute('fill', S.tvOn ? '#7d9993' : '#26343a');
        caption(S.tvOn
          ? 'TV menyala: siaran semut, dan di tengahnya samar-samar denah hotel. Lantai 12, lalu langsung 14.'
          : 'TV mati. Bayanganmu tertinggal sesaat di layarnya.');
        break;
      }
      case 'remote':
        if (S.remoteOpened) { caption('Remote kosong. Baterainya sudah kamu ambil.'); A.click(); break; }
        S.remoteOpened = true; give('battery');
        toast('🔋 Baterai diambil dari remote TV.');
        caption('Tutup remote terbuka mudah. Satu baterai, masih penuh.');
        break;
      case 'safe':
        if (S.safeOpen) { caption('Brankas terbuka, kosong. Kunci lacinya sudah di tasmu.'); A.click(); break; }
        openZoom('zoomSafe'); renderSafeDisplay();
        break;
      case 'drawer': {
        if (S.drawerOpen) { caption('Laci kosong sekarang. Senternya sudah di tasmu.'); A.click(); break; }
        if (!has('drawerKey')) {
          if (!wrongItem()) toast('🔒 Laci terkunci. Butuh kunci yang pas.');
          A.denied(); break;
        }
        if (!needItem('drawerKey', 'laci')) break;
        S.drawerOpen = true; remove('drawerKey');
        $('drawerOpenSvg').setAttribute('opacity', '1');
        give('flashlight', true); A.unlockSound();
        toast('🔦 Di dalam laci: senter mati. Masuk tas.');
        caption('Senter tua, lensa ungu gelap. Tidak ada baterai di dalamnya.');
        break;
      }
      case 'mirror': {
        openZoom('zoomMirror');
        if (has('uv') && (sel === 'uv' || !sel)) {
          if (!sel) { S.selected = 'uv'; renderInventory(); }
          showUV();
        } else if (sel && sel !== 'uv') {
          wrongItem();
        }
        break;
      }
      case 'sink':
        A.click();
        caption(S.waterOn
          ? 'Air mengalir jernih sekarang. Pipa-pipa berdengung pelan, puas.'
          : 'Keran dibuka: cuma bunyi angin dan satu tetes karat. Airnya tertahan di suatu tempat.');
        break;
      case 'pipe0': case 'pipe1': case 'pipe2':
        knockPipe(Number(id.slice(4)));
        break;
      case 'drain': {
        if (S.drainKeyTaken) { caption('Saluran air bersih sekarang. Tidak ada apa-apa lagi.'); A.click(); break; }
        if (!S.waterOn) {
          caption('Saluran air kering dan gelap. Sesuatu berkilau jauh di dalam, tidak terjangkau jari.');
          A.click(); break;
        }
        S.drainKeyTaken = true;
        $('drainKeySvg').setAttribute('opacity', '0');
        $('drainSparkle').classList.remove('pulse'); $('drainSparkle').setAttribute('opacity', '0');
        give('smallKey');
        toast('🔑 Kunci kecil terambil dari saluran air!');
        caption('Kunci kecil, masih basah. Ukirannya: sebuah lemari.');
        break;
      }
      case 'wardrobe': {
        if (S.wardrobeOpen) { caption('Lemari terbuka: bau kapur barus dan hujan. Jas hujan dan kartu sudah kamu ambil.'); A.click(); break; }
        if (!has('smallKey')) {
          if (!wrongItem()) toast('🔒 Lemari terkunci rapat. Lubang kuncinya kecil sekali.');
          A.denied(); break;
        }
        if (!needItem('smallKey', 'lemari')) break;
        S.wardrobeOpen = true; remove('smallKey');
        $('wardrobeContents').setAttribute('opacity', '1');
        $('wardrobeDoorL').classList.add('open'); $('wardrobeDoorR').classList.add('open');
        give('raincoat', true); give('card', true); A.unlockSound();
        toast('🧥 Jas hujan kuning + 💳 kartu lantai 13!');
        caption('Di dalam lemari: jas hujan dan kartu bertuliskan 13. Penghuni sebelumnya meninggalkan jalan keluarnya.');
        break;
      }
      case 'painting': {
        if (!S.paintingOpen) {
          S.paintingOpen = true;
          $('paintingSvg').classList.add('open'); A.click();
          caption('Lukisan bergeser seperti pintu kecil. Di baliknya… ada foto lama. Klik lagi untuk mengambilnya.');
          toast('🖼️ Ada sesuatu di balik lukisan!');
          break;
        }
        if (!S.secretFound) {
          S.secretFound = true; give('photo');
          toast('🖼️ Foto lama masuk tas. Ending rahasia terbuka…');
          caption('"Kamar 13, 1987." Dua orang tersenyum. Wajah salah satunya mirip sekali denganmu.');
          break;
        }
        caption('Dinding di balik lukisan kosong sekarang. Foto itu terasa hangat di tasmu.');
        A.click();
        break;
      }
      case 'panel': {
        openZoom('zoomPanel'); startStorm(); updatePanelHint();
        if (sel === 'raincoat') wearCoat();
        else if (sel === 'card') insertCard();
        break;
      }
      default: A.click();
    }
    objective();
  }

  function showUV() {
    const first = !S.uvSeen;
    S.uvSeen = true;
    $('mirrorFog').hidden = true; $('mirrorUV').hidden = false;
    $('mirrorGlass').classList.add('uv');
    $('mirrorHint').textContent = 'Tulisan UV di embun cermin. Urutan ketuk pipa: KIRI · KIRI · TENGAH · KANAN.';
    $('mirrorWritingSvg').setAttribute('opacity', '.9');
    $('mirrorWritingSvg2').setAttribute('opacity', '.9');
    if (first) { A.pickup(); toast('🟣 Tulisan UV terbaca: KETUK PIPA — KIRI·KIRI·TENGAH·KANAN'); }
    objective();
  }

  function knockPipe(i) {
    const names = ['kiri', 'tengah', 'kanan'];
    A.knock(i);
    const v = $('valve' + i);
    v.classList.add('knocked'); setTimeout(() => v.classList.remove('knocked'), 220);
    if (S.waterOn) { caption('Pipa ' + names[i] + ' berdengung. Air sudah mengalir, tidak perlu diketuk lagi.'); return; }
    S.pipeSeq.push(i);
    const expect = PIPE_ORDER[S.pipeSeq.length - 1];
    if (i !== expect) {
      S.pipeSeq = [];
      caption(S.uvSeen
        ? 'Dengungnya sumbang. Urutan terputus — mulai lagi dari awal: kiri, kiri, tengah, kanan.'
        : 'Pipa ' + names[i] + ' berdentang kosong. Mengketuk asal-asalan rasanya salah; ada urutan yang benar di suatu tempat.');
      A.denied(); return;
    }
    if (S.pipeSeq.length < PIPE_ORDER.length) {
      caption('Ketuk… pipa ' + names[i] + ' menjawab dengan dengung yang pas. (' + S.pipeSeq.length + '/4)');
      return;
    }
    S.pipeSeq = []; S.waterOn = true;
    $('waterStream').setAttribute('opacity', '.9');
    $('drainKeySvg').setAttribute('opacity', '1');
    $('drainSparkle').setAttribute('opacity', '1'); $('drainSparkle').classList.add('pulse');
    A.water();
    toast('💧 Air mengalir! Sesuatu berkilau di saluran air lantai.');
    caption('Empat ketukan, lalu gemuruh kecil: air menemukan jalannya. Di saluran lantai, sesuatu ikut terbawa keluar.');
    objective();
  }

  // ---- safe keypad ----
  function renderSafeDisplay() {
    const d = $('safeDisplay');
    const s = (S.safeEntry + '____').slice(0, 4).split('').join(' ');
    d.textContent = s;
  }
  function buildKeypad() {
    const pad = $('keypad');
    for (const k of ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'C', '0', '⌫']) {
      const b = document.createElement('button');
      b.type = 'button'; b.textContent = k; b.dataset.key = k;
      b.addEventListener('click', () => pressKey(k));
      pad.appendChild(b);
    }
  }
  function pressKey(k) {
    A.unlock();
    if (S.safeOpen) return;
    if (k === 'C') { S.safeEntry = ''; A.click(); }
    else if (k === '⌫') { S.safeEntry = S.safeEntry.slice(0, -1); A.click(); }
    else if (S.safeEntry.length < 4) { S.safeEntry += k; A.keypad(); }
    renderSafeDisplay();
    if (S.safeEntry.length === 4) {
      if (S.safeEntry === '0213') {
        S.safeOpen = true;
        $('safeLamp').setAttribute('fill', '#8fe388');
        $('keypad').hidden = true; $('safeInside').hidden = false;
        give('drawerKey', true); A.unlockSound();
        toast('🗝️ Brankas terbuka! Kunci laci masuk tas.');
        caption('Klik. Di dalam brankas cuma ada kunci laci, dan selembar kertas: "02.13 bukan waktu. Itu alamat."');
        objective();
        setTimeout(closeZooms, 1900);
      } else {
        const d = $('safeDisplay');
        d.classList.add('error'); A.denied();
        toast('Kode salah. Brankas berdengung menolak.');
        setTimeout(() => { S.safeEntry = ''; d.classList.remove('error'); renderSafeDisplay(); }, 650);
      }
    }
  }

  // ---- balcony panel / storm ----
  function updatePanelHint() {
    const bits = [];
    bits.push(S.coatWorn ? '🧥 jas hujan terpakai' : 'belum pakai jas hujan');
    bits.push(S.cardInserted ? '💳 kartu masuk slot' : 'slot kartu kosong');
    $('panelHint').textContent = bits.join(' · ') +
      (S.coatWorn && S.cardInserted ? ' — tunggu meter badai menyala PETIR!, lalu tekan sakelar.' : '.');
    $('cardSlot').classList.toggle('filled', S.cardInserted);
    $('cardSlotText').textContent = S.cardInserted ? 'KARTU LANTAI 13 — TERBACA' : 'SLOT KARTU — kosong';
  }
  function wearCoat() {
    if (S.coatWorn || !has('raincoat')) return;
    S.coatWorn = true; remove('raincoat'); A.combine();
    toast('🧥 Jas hujan terpakai. Hujan tidak lagi menyentuh kulitmu.');
    updatePanelHint(); objective();
  }
  function insertCard() {
    if (S.cardInserted || !has('card')) return;
    S.cardInserted = true; remove('card'); A.unlockSound();
    toast('💳 Kartu lantai 13 terbaca. Panel menunggu tenaga.');
    updatePanelHint(); objective();
  }
  function startStorm() {
    stopStorm(); S.stormCharge = 0;
    S.stormTimer = setInterval(() => {
      S.stormCharge += 1.45; // ~6.9s per cycle, ready window from 72 (~1.9s)
      if (S.stormCharge >= 100) {
        S.stormCharge = 0; lightning(false);
      }
      const ready = S.stormCharge >= 72;
      $('stormFill').style.width = S.stormCharge + '%';
      $('stormText').textContent = ready ? '⚡ PETIR! SEKARANG!' : 'muatan badai…';
      $('breakerBtn').classList.toggle('ready', ready);
    }, 100);
  }
  function stopStorm() { if (S.stormTimer) { clearInterval(S.stormTimer); S.stormTimer = null; } }
  function pressBreaker() {
    A.unlock();
    // Items can also be applied from inside the zoom by selecting them first.
    if (S.selected === 'raincoat') wearCoat();
    if (S.selected === 'card') insertCard();
    const ready = S.stormCharge >= 72;
    if (!S.coatWorn) {
      A.shock(); flash(0.35);
      toast('⚡ BZZT! Panel basah menyengat. Pakai jas hujan dulu — pilih 🧥 di tas, lalu klik panel.');
      return;
    }
    if (!S.cardInserted) {
      A.denied();
      toast('Slot kartu kosong. Pilih 💳 kartu lantai 13, lalu klik panel.');
      return;
    }
    if (!ready) {
      A.shock(); flash(0.22);
      toast('Sakelar memercik tapi lift tetap mati. Tenaganya kurang — tekan tepat saat PETIR!');
      return;
    }
    finish();
  }

  function flash(strength) {
    const f = $('flashRect'), sky = $('lightningSky');
    f.setAttribute('opacity', String(strength));
    sky.setAttribute('opacity', String(Math.min(0.85, strength + 0.25)));
    setTimeout(() => { f.setAttribute('opacity', String(strength * 0.4)); }, 90);
    setTimeout(() => { f.setAttribute('opacity', '0'); sky.setAttribute('opacity', '0'); }, 260);
  }
  function lightning(big) {
    flash(big ? 0.55 : 0.32);
    if (S.started && !S.finished) A.thunder(big);
  }
  function ambientLoop() {
    setTimeout(() => {
      if (!S.finished) {
        lightning(Math.random() < 0.3);
        if (Math.random() < 0.4) {
          const sh = $('doorShadow');
          sh.classList.remove('pass'); void sh.getBoundingClientRect(); sh.classList.add('pass');
        }
      }
      ambientLoop();
    }, 8000 + Math.random() * 8000);
  }

  function buildRain() {
    const layer = $('rainLayer');
    const drops = [];
    for (let i = 0; i < 64; i++) {
      const ln = document.createElementNS('http://www.w3.org/2000/svg', 'line');
      const d = { x: 54 + Math.random() * 144, y: 100 + Math.random() * 424, v: 260 + Math.random() * 320, len: 11 + Math.random() * 15 };
      ln.setAttribute('x1', d.x); ln.setAttribute('x2', d.x - 3);
      layer.appendChild(ln); drops.push({ ln, d });
    }
    let last = performance.now();
    (function tick(now) {
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      for (const { ln, d } of drops) {
        d.y += d.v * dt; d.x -= 26 * dt;
        if (d.y > 524) { d.y = 98; d.x = 54 + Math.random() * 150; }
        ln.setAttribute('y1', d.y); ln.setAttribute('y2', d.y + d.len);
        ln.setAttribute('x1', d.x); ln.setAttribute('x2', d.x - 3);
      }
      requestAnimationFrame(tick);
    })(last);
  }

  function fmt(sec) {
    const m = Math.floor(sec / 60), s = Math.floor(sec % 60);
    return String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0');
  }
  function startTimer() {
    S.startAt = Date.now() - S.elapsed * 1000;
    clearInterval(S.timerId);
    S.timerId = setInterval(() => {
      if (!S.finished) S.elapsed = (Date.now() - S.startAt) / 1000;
      $('timer').textContent = fmt(S.elapsed);
    }, 250);
  }

  function useHint() {
    if (!S.started || S.finished) return;
    A.unlock();
    const st = stage();
    if (S.hintStage !== st) { S.hintStage = st; S.hintLevel = 0; }
    const level = Math.min(2, S.hintLevel);
    S.hintLevel += 1; S.hintsUsed += 1;
    $('hintCount').textContent = S.hintsUsed;
    A.click();
    toast('💡 Hint ' + (level + 1) + '/3: ' + HINTS[st][level], 6200);
  }

  function stars() {
    if (S.elapsed <= 360 && S.hintsUsed <= 2) return 3;
    if (S.elapsed <= 600 && S.hintsUsed <= 6) return 2;
    return 1;
  }

  function finish() {
    if (S.finished) return;
    S.finished = true;
    closeZooms(); clearInterval(S.timerId);
    $('panelLamp').classList.add('on');
    $('panelLampOut').setAttribute('fill', '#8fe388');
    lightning(true); A.lift();
    const st = stars();
    $('endTitle').textContent = S.secretFound ? 'Lift terbuka. Kamu tidak sendirian.' : 'Lift terbuka.';
    $('endText').textContent = S.secretFound
      ? 'ENDING RAHASIA — Petir menyambar, sakelar menyala, dan lift berhenti di lantai 13. Di dalam lift, seseorang yang wajahnya mirip fotomu tersenyum: "Lama sekali. Sejak 1987 aku menunggu pengganti… atau teman pulang." Kamu naik, membawa foto itu. Jam di lobi menunjukkan 02.14 — akhirnya bergerak.'
      : 'Petir menyambar tepat saat sakelar kamu tekan. Seluruh hotel bergetar, lalu lift berhenti di lantai yang tidak ada di denah. Pintunya terbuka ke cahaya hangat. Saat kamu melangkah masuk, jam dinding di belakangmu berdetak sekali — 02.14. Kamu bebas… tapi ada yang terasa tertinggal di kamar itu.';
    $('endStars').innerHTML = '★'.repeat(st) + '<span class="dim">' + '★'.repeat(3 - st) + '</span>';
    $('endStats').textContent = 'Waktu ' + fmt(S.elapsed) + ' · Hint dipakai ' + S.hintsUsed +
      (S.secretFound ? ' · Foto lama ditemukan 🖼️' : ' · Ada rahasia yang belum ditemukan di kamar itu…');
    $('objective').textContent = 'Kamu keluar dari Kamar 13.';
    const end = $('endScreen'); end.hidden = false;
    requestAnimationFrame(() => setTimeout(() => end.classList.add('open'), 60));
  }

  function start() {
    if (S.started) return;
    S.started = true;
    A.unlock();
    $('titleScreen').style.display = 'none';
    startTimer();
    caption('02.13. Hujan, bau kapur barus, dan pintu yang terkunci dari luar. Periksa kamar ini — mulai dari yang berhenti.', 6500);
    objective();
  }

  // Screenshot presets (?shot=room|safe|mirror|lift) — deterministic states
  // for the entry screenshots; they do not affect normal play.
  function applyShot(name) {
    S.started = true; S.elapsed = 187;
    $('titleScreen').style.display = 'none';
    $('timer').textContent = fmt(S.elapsed);
    if (name === 'room') {
      caption('02.13. Hujan, bau kapur barus, dan pintu yang terkunci dari luar.');
    } else if (name === 'safe') {
      S.clockSeen = true; S.safeEntry = '02';
      openZoom('zoomSafe'); renderSafeDisplay();
      $('objective').textContent = OBJECTIVES[0];
    } else if (name === 'mirror') {
      S.safeOpen = true; S.drawerOpen = true; S.remoteOpened = true;
      give('uv', true); S.selected = 'uv'; renderInventory();
      openZoom('zoomMirror'); showUV();
      $('toast').classList.remove('show');
    } else if (name === 'lift') {
      S.secretFound = true; S.hintsUsed = 1; $('hintCount').textContent = '1';
      give('photo', true); renderInventory();
      finish();
      $('endScreen').classList.add('open');
    }
    renderInventory();
    if (name === 'safe') $('objective').textContent = OBJECTIVES[0];
  }

  function init() {
    buildHotspots(); buildKeypad(); buildRain(); renderInventory(); ambientLoop();
    $('startBtn').addEventListener('click', start);
    $('hintBtn').addEventListener('click', useHint);
    $('restartBtn').addEventListener('click', () => { location.href = location.pathname; });
    $('againBtn').addEventListener('click', () => { location.href = location.pathname; });
    $('soundBtn').addEventListener('click', (e) => {
      A.unlock();
      e.currentTarget.textContent = A.toggleMute() ? '🔇' : '🔊';
    });
    $('breakerBtn').addEventListener('click', pressBreaker);
    document.querySelectorAll('[data-close]').forEach((b) =>
      b.addEventListener('click', () => { closeZooms(); A.click(); }));
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') closeZooms();
      if (!$('zoomSafe').hidden && /^[0-9]$/.test(e.key)) pressKey(e.key);
      if (!$('zoomSafe').hidden && e.key === 'Backspace') pressKey('⌫');
    });
    const shot = new URLSearchParams(location.search).get('shot');
    if (shot) applyShot(shot);
  }

  // Exposed for local playtesting (scripted state checks).
  window.__kamar = { state: S, clickHotspot, clickItem, pressKey, pressBreaker, start, stage, stars, finish };
  document.addEventListener('DOMContentLoaded', init);
})();
