/* Tamamen uydurma örnek veriler. Hiçbiri gerçek bir kişiye ait değildir. */
(function () {
  let seed = 42;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const pick = a => a[Math.floor(rnd() * a.length)];
  const int = (a, b) => a + Math.floor(rnd() * (b - a + 1));

  const iso = d => d.toISOString().slice(0, 10);
  const today = new Date(); today.setHours(12, 0, 0, 0);
  const daysAgo = n => { const d = new Date(today); d.setDate(d.getDate() - n); return d; };

  const first = ['Ayşe','Mehmet','Fatma','Mustafa','Hatice','Ahmet','Zeynep','Hüseyin','Emine','Hasan','Meryem','İbrahim','Şerife','Osman','Hanife','Yusuf','Sultan','Ali','Elif','Ramazan','Gülsüm','Halil','Nuriye','Kemal','Saniye','Bekir','Zehra','Recep','Naciye','Süleyman'];
  const last = ['Yılmaz','Kaya','Demir','Şahin','Çelik','Aydın','Öztürk','Arslan','Doğan','Kılıç','Aslan','Çetin','Kara','Koç','Kurt','Özkan','Şimşek','Polat','Erdem','Tekin','Avcı','Güneş','Bulut','Yıldız'];

  const devices = [
    { id: 'p1', name: 'AuV9 M Kulak Arkası', brand: 'Audio Service', cat: 'Cihaz', price: 68000, stock: 6, img: 'images/AuV-M.jpg' },
    { id: 'p2', name: 'AuV9 R Şarjlı RIC', brand: 'Audio Service', cat: 'Cihaz', price: 82000, stock: 4, img: 'images/AuV-R_platinum.jpg' },
    { id: 'p3', name: 'AuB 312 Kanal İçi', brand: 'Audio Service', cat: 'Cihaz', price: 54000, stock: 3, img: 'images/AuB-312Platin.jpg' },
    { id: 'p4', name: 'AuA UP Güçlü Kulak Arkası', brand: 'Audio Service', cat: 'Cihaz', price: 47500, stock: 2, img: 'images/AuA-UP---platin.jpg' },
    { id: 'p5', name: 'ZeniPower 13 Pil (6\'lı)', brand: 'ZeniPower', cat: 'Pil', price: 180, stock: 142, img: 'images/zenipower13.jpg' },
    { id: 'p6', name: 'ZeniPower 312 Pil (6\'lı)', brand: 'ZeniPower', cat: 'Pil', price: 170, stock: 9, img: 'images/zenipower312.jpg' },
    { id: 'p7', name: 'Kurutma kutusu', brand: 'Genel', cat: 'Aksesuar', price: 650, stock: 18, img: '' },
    { id: 'p8', name: 'Kulak içi kubbe seti', brand: 'Genel', cat: 'Aksesuar', price: 240, stock: 0, img: '' }
  ];

  const used = new Set();
  const patients = [];
  for (let i = 0; i < 48; i++) {
    let name; do { name = pick(first) + ' ' + pick(last); } while (used.has(name)); used.add(name);
    const battery = rnd() < 0.3;
    const dev = battery ? null : devices[int(0, 3)];
    const total = battery ? int(2, 6) * 170 : dev.price - int(0, 6) * 1000;
    const paid = battery ? total : Math.min(total, Math.round((total * (0.35 + rnd() * 0.75)) / 500) * 500);
    const created = daysAgo(int(0, 300));
    const inst = !battery && paid < total ? (() => {
      const n = int(3, 10), each = Math.round((total - paid) / n), list = [];
      for (let k = 0; k < n; k++) { const d = new Date(created); d.setMonth(d.getMonth() + k + 1); list.push({ due: iso(d), amount: each, paid: d < today && rnd() < 0.7 }); }
      return list;
    })() : [];
    patients.push({
      id: 'h' + (1000 + i), name,
      tc: '•••••••' + String(int(1000, 9999)),
      phone: '05' + int(30, 59) + ' ••• •• ' + String(int(10, 99)),
      age: int(48, 88),
      type: battery ? 'battery' : 'device',
      device: dev ? dev.name : null, side: dev ? pick(['Sağ', 'Sol', 'Çift taraf']) : null,
      serial: dev ? 'DEMO-' + int(100000, 999999) : null,
      battery: battery ? pick(['13 numara', '312 numara']) : null,
      total, paid, created: iso(created), installments: inst,
      note: pick(['', '', 'Kontrol randevusu 3 ay sonra.', 'Kalıp yenilenecek.', 'Çocuğu ile geliyor.', 'Raporlu, SGK katkısı var.'])
    });
  }
  patients.sort((a, b) => b.created.localeCompare(a.created));

  // Günlük işlemler (son 60 gün)
  const tx = [];
  for (let d = 0; d < 60; d++) {
    const n = int(2, 7);
    for (let k = 0; k < n; k++) {
      const p = pick(patients), kind = pick(['Cihaz satışı', 'Taksit tahsilatı', 'Pil satışı', 'Pil satışı', 'Bakım / temizlik', 'Taksit tahsilatı']);
      const amount = kind === 'Cihaz satışı' ? int(40, 80) * 1000 : kind === 'Taksit tahsilatı' ? int(2, 9) * 1000 : kind === 'Pil satışı' ? int(1, 4) * 170 : int(3, 8) * 100;
      tx.push({ day: iso(daysAgo(d)), time: String(int(9, 18)).padStart(2, '0') + ':' + pick(['00', '15', '30', '45']), patient: p.name, kind, amount, method: pick(['Nakit', 'Kredi kartı', 'Kredi kartı', 'Havale']), discount: kind === 'Cihaz satışı' ? int(0, 4) * 1000 : 0 });
    }
  }
  tx.sort((a, b) => (b.day + b.time).localeCompare(a.day + a.time));

  const expenses = [
    { day: iso(today), title: 'Ofis kırtasiye', amount: 420, method: 'Nakit' },
    { day: iso(today), title: 'Kargo gönderimi (servis)', amount: 185, method: 'Nakit' },
    { day: iso(daysAgo(1)), title: 'Temizlik malzemesi', amount: 310, method: 'Kredi kartı' },
    { day: iso(daysAgo(2)), title: 'Elektrik faturası', amount: 1870, method: 'Havale' },
    { day: iso(daysAgo(4)), title: 'Çay / kahve', amount: 260, method: 'Nakit' }
  ];

  const reminders = [
    { day: iso(today), title: 'Batarya kontrolü', who: patients[3].name, auto: true },
    { day: iso(today), title: 'Taksit günü geldi', who: patients[7].name, auto: true },
    { day: iso(daysAgo(-1)), title: 'Kalıp teslimi için ara', who: patients[11].name, auto: false },
    { day: iso(daysAgo(-2)), title: '6 aylık cihaz kontrolü', who: patients[5].name, auto: true },
    { day: iso(daysAgo(-3)), title: 'Stok: 312 pil siparişi ver', who: '—', auto: false },
    { day: iso(daysAgo(-5)), title: 'Garanti süresi bitiyor', who: patients[14].name, auto: true },
    { day: iso(daysAgo(-8)), title: 'SGK rapor yenileme', who: patients[20].name, auto: false }
  ];

  // Aylık ciro (son 12 ay)
  const months = [];
  const ay = ['Oca','Şub','Mar','Nis','May','Haz','Tem','Ağu','Eyl','Eki','Kas','Ara'];
  for (let m = 11; m >= 0; m--) {
    const d = new Date(today); d.setDate(1); d.setMonth(d.getMonth() - m);
    months.push({ label: ay[d.getMonth()], revenue: int(240, 520) * 1000, devices: int(4, 11), batteries: int(40, 95) });
  }

  window.DEMO_DATA = { today: iso(today), iso, patients, devices, tx, expenses, reminders, months };
})();
