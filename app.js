(function () {
  const A = window.DEMO_AYAR, D = window.DEMO_DATA, root = document.getElementById('root');
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  /* ---------- Süre kontrolü ---------- */
  const end = new Date(A.bitisTarihi + 'T23:59:59');
  if (isNaN(end) || new Date() > end) {
    document.body.classList.add('expired');
    root.innerHTML = `<div class="kr-login"><div class="kr-login-card expired-card">
      <img class="kr-brand-logo" src="images/logo.png" alt="">
      <div class="kr-eyebrow">KAPADOKYA İŞİTME MERKEZİ · YÖNETİM PANELİ</div>
      <h1>Demo süresi doldu.</h1>
      <p>İncelediğiniz için teşekkürler. Panelin tam sürümü ve kurulum için iletişime geçebilirsiniz.</p>
      <div class="contact"><b>${esc(A.iletisimAdi)}</b><span>${esc(A.iletisimTelefon)}</span><span>${esc(A.iletisimEposta)}</span></div>
    </div></div>`;
    return;
  }

  /* ---------- Yardımcılar ---------- */
  const tl = n => new Intl.NumberFormat('tr-TR', { style: 'currency', currency: 'TRY', maximumFractionDigits: 0 }).format(n);
  const fmtDay = s => new Date(s + 'T12:00:00').toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' });
  const initials = n => n.split(' ').map(x => x[0]).join('').slice(0, 2);
  const debt = p => p.total - p.paid;
  const toastEl = document.getElementById('toast');
  let toastT;
  const demoWarn = () => {
    toastEl.innerHTML = '<b>Bu bir demo sürümüdür.</b> Kaydetme, silme ve düzenleme işlemleri kapalıdır.';
    toastEl.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => toastEl.classList.remove('show'), 3200);
  };

  const NAV = [['daily', '◫', 'Günlük işlemler'], ['patients', '▤', 'Hastalar'], ['inventory', '▦', 'Ürünler ve stok'], ['reminders', '◷', 'Hatırlatmalar'], ['cash', '₺', 'Kasa, ciro ve masraflar']];
  const PARENT = { installments: 'patients', products: 'inventory', revenue: 'cash' };
  const TITLE = { daily: 'Günlük işlemler', patients: 'Hastalar', installments: 'Ödeme planları', inventory: 'Ürünler ve stok', products: 'Web sitesi ürünleri', reminders: 'Hatırlatmalar', cash: 'Kasa ve masraflar', revenue: 'Ciro raporu' };
  const SUB = { daily: 'Seçilen günün tüm işlemleri tek tabloda.', patients: 'Hasta bulun, yeni kayıt açın ve ödemelerini takip edin.', installments: 'Ödemeler en eski taksitten başlayarak otomatik karşılanır.', inventory: 'Cihaz, pil ve diğer ürünlerin fiyatı, barkodu, seri numarası ve stoğu.', products: 'Müşterilerin web sitesinde gördüğü ürün kataloğu.', reminders: 'Otomatik ve elle eklenen hatırlatmalar.', cash: 'Seçilen günün kasası, tahsilatları ve masrafları.', revenue: 'Aylık ciro; satılan cihaz ve pil adetleri.' };
  const SUBTABS = { patients: [['patients', 'Hasta rehberi'], ['installments', 'Ödeme planları']], inventory: [['inventory', 'Stok ve fiyatlar'], ['products', 'Web sitesi ürünleri']], cash: [['cash', 'Kasa ve masraflar'], ['revenue', 'Ciro raporu']] };

  const S = { auth: sessionStorage.getItem('demo-auth') === '1', tab: 'daily', day: D.today, search: '', filter: 'all', page: 1, modal: null, form: null };
  const set = patch => { Object.assign(S, patch); render(); };

  /* ---------- Sayfalar ---------- */
  const stats = items => `<div class="kr-stats">${items.map(([v, l, n], i) => `<article class="kr-stat ${i === 0 ? 'accent' : ''}"><span>${l}</span><strong>${v}</strong><small>${n}</small></article>`).join('')}</div>`;
  const empty = t => `<div class="kr-empty"><span>◌</span><b>${t}</b></div>`;
  const dayPicker = () => `<div class="kr-day-picker"><button data-shift="-1" aria-label="Önceki gün">‹</button><input type="date" id="dayInput" value="${S.day}"><button data-shift="1" aria-label="Sonraki gün">›</button>${S.day !== D.today ? '<button class="kr-today" data-today>Bugün</button>' : ''}</div>`;
  const dayTx = () => D.tx.filter(t => t.day === S.day);

  function pageDaily() {
    const t = dayTx(), total = t.reduce((s, x) => s + x.amount, 0), rem = D.reminders.filter(r => r.day >= D.today).slice(0, 4);
    return stats([[tl(total), 'Günün tahsilatı', `${t.length} işlem`], [t.filter(x => x.kind === 'Cihaz satışı').length, 'Cihaz satışı', 'Seçilen gün'], [t.filter(x => x.kind === 'Pil satışı').length, 'Pil satışı', 'Reçeteli ve reçetesiz']]) +
      `<div class="kr-columns"><section class="kr-card"><div class="kr-card-head"><div><h2>Günlük işlem tablosu <span class="kr-badge">${t.length}</span></h2><p>${fmtDay(S.day)}</p></div><button class="kr-button" data-demo>＋ İşlem ekle</button></div>
      ${t.length ? `<div class="kr-table-wrap"><table><thead><tr><th>Saat</th><th>Hasta</th><th>İşlem</th><th>Ödeme</th><th>Tutar</th></tr></thead><tbody>${t.map(x => `<tr><td>${x.time}</td><td><b>${esc(x.patient)}</b></td><td>${x.kind}</td><td>${x.method}</td><td>${tl(x.amount)}</td></tr>`).join('')}</tbody></table></div>` : empty('Bu gün için işlem yok.')}</section>
      <section class="kr-card"><div class="kr-card-head"><div><h2>Yaklaşan hatırlatmalar</h2><p>Otomatik ve elle eklenenler</p></div><button class="kr-link" data-go="reminders">Tümü →</button></div>
      ${rem.map(r => `<div class="kr-record"><span class="kr-avatar">◷</span><span><b>${r.title}</b><small>${esc(r.who)} · ${fmtDay(r.day)}</small></span>${r.auto ? '<span class="kr-pill ok">Otomatik</span>' : '<span class="kr-pill warn">Elle</span>'}</div>`).join('')}</section></div>`;
  }

  function pagePatients() {
    const q = S.search.toLocaleLowerCase('tr');
    let rows = D.patients.filter(p => (!q || (p.name + p.phone + p.tc).toLocaleLowerCase('tr').includes(q)) &&
      (S.filter === 'all' || (S.filter === 'device' && p.type === 'device') || (S.filter === 'battery' && p.type === 'battery') || (S.filter === 'debt' && debt(p) > 0)));
    const per = 10, pages = Math.max(1, Math.ceil(rows.length / per)); if (S.page > pages) S.page = pages;
    const items = rows.slice((S.page - 1) * per, S.page * per);
    return `<div class="kr-actions"><button class="kr-button" data-new="device">＋ İşitme cihazı kaydı</button><button class="kr-button navy" data-new="battery">＋ Pil reçete kaydı</button></div>
    <section class="kr-card"><div class="kr-card-head"><div><h2>Hasta rehberi <span class="kr-badge">${D.patients.length}</span></h2><p>İsim, TC kimlik numarası veya telefonla arayın.</p></div>
    <select id="filter"><option value="all">Tüm hastalar</option><option value="device">İşitme cihazı kayıtları</option><option value="battery">Pil reçete kayıtları</option><option value="debt">Borcu olanlar</option></select></div>
    <div class="kr-search"><span>⌕</span><input id="search" placeholder="İsim, TC kimlik numarası veya telefon…" value="${esc(S.search)}"></div>
    ${items.length ? `<div class="kr-table-wrap"><table><thead><tr><th>Hasta</th><th>TC kimlik no</th><th>Telefon</th><th>Cihaz / pil</th><th>Alınan ücret</th><th>Kalan borç</th><th></th><th></th></tr></thead><tbody>
    ${items.map(p => `<tr><td><button class="kr-name" data-open="${p.id}">${esc(p.name)}</button>${p.type === 'battery' ? '<span class="kr-tag">Pil</span>' : ''}</td><td>${p.tc}</td><td>${p.phone}</td><td>${p.device || p.battery + ' pil reçetesi'}</td><td>${tl(p.paid)}</td><td><span class="kr-pill ${debt(p) > 0 ? 'warn' : 'ok'}">${tl(debt(p))}</span></td><td><button class="kr-link kr-open-file" data-open="${p.id}">Dosyayı aç →</button></td><td><button class="kr-delete-patient" data-demo>Hasta kaydını sil</button></td></tr>`).join('')}
    </tbody></table></div>` : empty('Aramanıza uygun hasta bulunamadı.')}
    <div class="kr-pagination"><span>${rows.length} kayıt · Sayfa ${S.page}/${pages}</span><div><button data-page="${S.page - 1}" ${S.page <= 1 ? 'disabled' : ''}>‹ Önceki</button><button data-page="${S.page + 1}" ${S.page >= pages ? 'disabled' : ''}>Sonraki ›</button></div></div></section>`;
  }

  function pageInstallments() {
    const list = D.patients.filter(p => p.installments.length);
    return `<section class="kr-card"><div class="kr-card-head"><div><h2>Tüm ödeme planları <span class="kr-badge">${list.length}</span></h2><p>Ödemeler, en eski taksitten başlayarak otomatik karşılanır.</p></div></div>
    <div class="kr-table-wrap"><table><thead><tr><th>Hasta</th><th>Cihaz</th><th>Toplam</th><th>Kalan</th><th>Taksit</th><th>Sıradaki vade</th><th>Durum</th></tr></thead><tbody>
    ${list.map(p => { const open = p.installments.filter(i => !i.paid), next = open[0], late = next && next.due < D.today;
      return `<tr><td><button class="kr-name" data-open="${p.id}">${esc(p.name)}</button></td><td>${p.device}</td><td>${tl(p.total)}</td><td>${tl(debt(p))}</td><td>${p.installments.length - open.length}/${p.installments.length}</td><td>${next ? fmtDay(next.due) : '—'}</td><td><span class="kr-pill ${late ? 'warn' : 'ok'}">${late ? 'Gecikmiş' : 'Zamanında'}</span></td></tr>`; }).join('')}
    </tbody></table></div></section>`;
  }

  function pageInventory() {
    return `<section class="kr-card"><div class="kr-card-head"><div><h2>Stok ve liste fiyatları <span class="kr-badge">${D.devices.length}</span></h2><p>Barkod okutarak veya elle stok girişi yapın.</p></div><button class="kr-button" data-demo>＋ Ürün ekle</button></div>
    <div class="kr-table-wrap"><table><thead><tr><th>Ürün</th><th>Marka</th><th>Kategori</th><th>Liste fiyatı</th><th>Stok</th><th></th></tr></thead><tbody>
    ${D.devices.map(d => `<tr><td><b>${esc(d.name)}</b></td><td>${d.brand}</td><td>${d.cat}</td><td>${tl(d.price)}</td><td><span class="kr-pill ${d.stock < 5 ? 'warn' : 'ok'}">${d.stock === 0 ? 'Tükendi' : d.stock + ' adet'}</span></td><td><button class="kr-link" data-demo>Düzenle</button></td></tr>`).join('')}
    </tbody></table></div></section>`;
  }

  function pageProducts() {
    return `<div class="kr-product-grid">${D.devices.filter(d => d.img).map(d => `<article class="kr-card kr-product"><div class="img"><img src="${d.img}" alt=""></div><div class="body"><small>${d.brand} · ${d.cat}</small><h3>${esc(d.name)}</h3><div class="row"><span class="kr-pill ok">Sitede yayında</span><button class="kr-link" data-demo>Düzenle</button></div></div></article>`).join('')}
    <button class="kr-card kr-product add" data-demo><span>＋</span>Yeni ürün ekle</button></div>`;
  }

  function pageReminders() {
    return `<section class="kr-card"><div class="kr-card-head"><div><h2>Hatırlatmalar <span class="kr-badge">${D.reminders.length}</span></h2><p>Taksit, kontrol ve garanti hatırlatmaları otomatik oluşur.</p></div><button class="kr-button" data-demo>＋ Hatırlatma ekle</button></div>
    ${D.reminders.map(r => `<div class="kr-record"><span class="kr-avatar">${r.auto ? '⟳' : '✎'}</span><span><b>${r.title}</b><small>${esc(r.who)} · ${fmtDay(r.day)}</small></span><span class="kr-rec-actions">${r.auto ? '<span class="kr-pill ok">Otomatik</span>' : '<span class="kr-pill warn">Elle</span>'}<button class="kr-link" data-demo>Tamamlandı ✓</button></span></div>`).join('')}</section>`;
  }

  function pageCash() {
    const t = dayTx(), col = t.reduce((s, x) => s + x.amount, 0), disc = t.reduce((s, x) => s + x.discount, 0);
    const ex = D.expenses.filter(e => e.day === S.day), exT = ex.reduce((s, x) => s + x.amount, 0);
    const totalDebt = D.patients.reduce((s, p) => s + debt(p), 0);
    return stats([[tl(col + disc), 'Günün cirosu', 'Satışlar ve günlük işlemler'], [tl(col), 'Günlük tahsilat', 'Seçilen gün alınan ödemeler'], [tl(exT), 'Günlük masraf', `${ex.length} masraf kaydı`], [tl(col - exT), 'Günlük net kasa', 'Tahsilat − masraflar'], [tl(totalDebt), 'Toplam kalan borç', 'Tüm hasta kayıtları'], [tl(disc), 'İskonto', 'Liste fiyatından indirim']]) +
      `<section class="kr-card"><div class="kr-card-head"><div><h2>Masraflar <span class="kr-badge">${ex.length}</span></h2><p>${fmtDay(S.day)}</p></div><button class="kr-button" data-demo>＋ Masraf ekle</button></div>
      ${ex.length ? `<div class="kr-table-wrap"><table><thead><tr><th>Açıklama</th><th>Ödeme</th><th>Tutar</th><th></th></tr></thead><tbody>${ex.map(e => `<tr><td><b>${e.title}</b></td><td>${e.method}</td><td>${tl(e.amount)}</td><td><button class="kr-delete-patient" data-demo>Sil</button></td></tr>`).join('')}</tbody></table></div>` : empty('Bu gün için masraf girilmemiş.')}</section>`;
  }

  function barChart(data, key, fmt, color) {
    const W = 640, H = 220, pad = 28, max = Math.max(...data.map(d => d[key])) * 1.1, bw = (W - pad * 2) / data.length;
    return `<svg viewBox="0 0 ${W} ${H + 30}" class="kr-chart" role="img">
      ${[0.25, 0.5, 0.75, 1].map(f => `<line x1="${pad}" x2="${W - pad}" y1="${H - (H - 20) * f}" y2="${H - (H - 20) * f}" class="grid"/>`).join('')}
      ${data.map((d, i) => { const h = (H - 20) * d[key] / max, x = pad + i * bw + bw * 0.18; return `<g><rect x="${x}" y="${H - h}" width="${bw * 0.64}" height="${h}" rx="5" fill="${i === data.length - 1 ? '#C00000' : color}"><title>${d.label}: ${fmt(d[key])}</title></rect><text x="${x + bw * 0.32}" y="${H + 18}" text-anchor="middle">${d.label}</text></g>`; }).join('')}
      <line x1="${pad}" x2="${W - pad}" y1="${H}" y2="${H}" class="axis"/></svg>`;
  }

  function pageRevenue() {
    const m = D.months, last = m[m.length - 1], year = m.reduce((s, x) => s + x.revenue, 0);
    return stats([[tl(last.revenue), 'Bu ayın cirosu', 'Ay başından bugüne'], [tl(year), 'Son 12 ay', 'Toplam ciro'], [m.reduce((s, x) => s + x.devices, 0) + ' cihaz', 'Satılan cihaz', m.reduce((s, x) => s + x.batteries, 0) + ' kutu pil']]) +
      `<div class="kr-columns"><section class="kr-card"><div class="kr-card-head"><div><h2>Aylık ciro</h2><p>Son 12 ay · üzerine gelerek tutarı görün</p></div></div><div class="kr-chart-wrap">${barChart(m, 'revenue', tl, '#1D3557')}</div></section>
      <section class="kr-card"><div class="kr-card-head"><div><h2>Satılan cihaz adedi</h2><p>Aylara göre</p></div></div><div class="kr-chart-wrap">${barChart(m, 'devices', n => n + ' adet', '#7394bc')}</div></section></div>`;
  }

  /* ---------- Modallar ---------- */
  function patientModal(p) {
    return `<div class="kr-overlay" data-close><div class="kr-modal" role="dialog"><div class="kr-modal-head"><div><div class="kr-eyebrow">HASTA DOSYASI · ${p.id.toUpperCase()}</div><h2>${esc(p.name)}</h2></div><button class="kr-close" data-close>×</button></div>
    <div class="kr-modal-body"><div class="kr-actions"><button class="kr-button" data-demo>＋ Ödeme al</button><button class="kr-button secondary" data-demo>✎ Kaydı düzenle</button><button class="kr-button secondary" data-demo>⎙ Yazdır</button></div>
    <div class="kr-mini-stats"><div>Toplam ücret<b>${tl(p.total)}</b></div><div>Alınan<b>${tl(p.paid)}</b></div><div>Kalan borç<b>${tl(debt(p))}</b></div></div>
    <h3>Kişisel bilgiler</h3><div class="kr-details"><div><small>TC kimlik no</small><span>${p.tc}</span></div><div><small>Telefon</small><span>${p.phone}</span></div><div><small>Yaş</small><span>${p.age}</span></div><div><small>Kayıt tarihi</small><span>${fmtDay(p.created)}</span></div></div>
    <h3>${p.type === 'device' ? 'İşitme cihazı' : 'Pil reçetesi'}</h3><div class="kr-details">${p.type === 'device' ? `<div><small>Cihaz</small><span>${p.device}</span></div><div><small>Taraf</small><span>${p.side}</span></div><div><small>Seri no</small><span>${p.serial}</span></div><div><small>Garanti</small><span>2 yıl</span></div>` : `<div><small>Pil tipi</small><span>${p.battery}</span></div><div><small>Teslim</small><span>Aylık reçete</span></div>`}</div>
    ${p.note ? `<h3>Not</h3><p class="kr-note">${p.note}</p>` : ''}
    ${p.installments.length ? `<h3>Taksitler</h3><div class="kr-table-wrap"><table><thead><tr><th>#</th><th>Vade</th><th>Tutar</th><th>Durum</th></tr></thead><tbody>${p.installments.map((i, k) => `<tr><td>${k + 1}</td><td>${fmtDay(i.due)}</td><td>${tl(i.amount)}</td><td><span class="kr-pill ${i.paid ? 'ok' : i.due < D.today ? 'warn' : ''}">${i.paid ? 'Ödendi' : i.due < D.today ? 'Gecikmiş' : 'Bekliyor'}</span></td></tr>`).join('')}</tbody></table></div>` : ''}
    </div></div></div>`;
  }

  function formPage(kind) {
    const td = D.today;
    const f = (l, o = {}) => `<label class="kr-field ${o.cls || ''}"><span>${l}${o.req ? ' <i>*</i>' : ''}</span>${o.sel ? `<select>${o.sel.map(x => `<option>${x}</option>`).join('')}</select>` : o.area ? '<textarea rows="4"></textarea>' : `<input type="${o.type || 'text'}" placeholder="${o.ph || ''}" ${o.val ? `value="${o.val}"` : ''}>`}${o.hint ? `<small>${o.hint}</small>` : ''}</label>`;
    const row = (...x) => `<div class="hf-row">${x.join('')}</div>`;
    const head = (n, t, act = '') => `<div class="hf-head"><h2><b>${n}</b>${t}</h2>${act}</div>`;
    const models = ['Cihaz seçin', ...D.devices.filter(d => d.cat === 'Cihaz').map(d => d.name)];
    const device = (i, side) => `<div class="hf-box"><div class="hf-box-head"><b>${i}. cihaz</b><button class="kr-link" data-demo>Temizle</button></div>
      <div class="hf-row hf-dev">${f('Kulak', { sel: side === 'Sağ' ? ['Sağ', 'Sol'] : ['Sol', 'Sağ'] })}${f('Cihaz modeli', { sel: models })}${f('Teslim tarihi', { type: 'date' })}</div>
      <div class="hf-row hf-ser">${f('Seri no / barkod', { ph: 'Seri numarası', hint: 'Barkodu okutursanız model ve seri kendiliğinden seçilir' })}${f('Reçete no', { ph: 'Cihaz reçete no' })}</div></div>`;
    const battery = `<div class="hf-box"><div class="hf-box-head"><b>1. reçeteli pil teslimi</b><button class="kr-link" data-demo>Kaldır</button></div>
      <div class="hf-row hf-3">${f('Teslim tarihi', { type: 'date', val: td, req: 1 })}${f('Hangi kulak?', { sel: ['Seçin', 'Sağ', 'Sol', 'Çift taraf'], req: 1 })}${f('Pil numarası', { sel: ['Seçin', '10', '13', '312', '675'], req: 1 })}</div>
      <div class="hf-row hf-3">${f('Reçete no', { req: 1 })}${f('Verilen pil sayısı', { req: 1, hint: 'Kulak seçince otomatik dolar' })}<span></span></div>
      ${kind === 'battery' ? `<hr>${row(f('Stoktan düşülecek pil (isteğe bağlı)', { sel: ['Stoktan düşme', ...D.devices.filter(d => d.cat === 'Pil').map(d => d.name)] }), '<span></span>')}${f('Not (isteğe bağlı)')}` : ''}</div>`;
    const patient = `<section class="hf-card">${head(1, 'Hasta bilgileri')}${f('İsim soyisim', { req: 1 })}${row(f('Telefon'), f('TC kimlik no'))}${f('Adres')}${row(f('Yakınının adı'), f('Yakınlık', { ph: 'Oğlu, eşi…' }))}${f('Yakınının telefonu')}
      ${kind === 'device' ? f('Şikâyetleri') + row(f('Mesleği'), f('Kulak ameliyatı', { ph: 'Yok / açıklama' })) + f('İşitme cihazı geçmişi') : ''}</section>`;
    const mid = kind === 'device'
      ? `<section class="hf-card">${head(2, 'Cihazlar', '<button class="kr-link" data-demo>＋ Cihaz satırı</button>')}${device(1, 'Sağ')}${device(2, 'Sol')}<div class="hf-sep"></div>${head(3, 'Pil (reçeteli)', '<button class="kr-link" data-demo>＋ Pil teslimi</button>')}${battery}</section>`
      : `<section class="hf-card">${head(2, 'Mevcut cihazı')}${f('Kullandığı cihaz (isteğe bağlı)', { ph: 'Marka, model, kulak…' })}<div class="hf-sep"></div>${head(3, 'Pil (reçeteli)', '<button class="kr-link" data-demo>＋ Pil teslimi</button>')}${battery}</section>`;
    const right = kind === 'device'
      ? `<section class="hf-card">${head(4, 'Satış ve ödeme')}${row(f('Anlaşılan ücret (₺)', { hint: 'Liste fiyatından otomatik' }), f('Satış tarihi', { type: 'date', val: td }))}${f('Şimdi alınan ödeme (₺)')}
         <div class="hf-row hf-inst">${f('Taksit', { ph: 'Sayı' })}${f('İlk taksit', { type: 'date', val: td })}<button class="kr-button hf-red" data-demo>Oluştur</button></div><div class="hf-sep"></div>
         ${head(5, 'Notlar')}${f('Ek notlar', { area: 1 })}${row(f('Fatura no'), f('Yanında verilenler'))}${row(f('Teslim eden'), f('Teslim alan'))}</section>`
      : `<section class="hf-card"><div class="hf-info">Pil reçete kaydında ücret alanı yoktur. Reçetesiz pil satışını Günlük işlemler tablosundan hastayı seçerek girebilirsiniz.</div><div class="hf-sep"></div>${head(4, 'Notlar')}${f('Ek notlar', { area: 1 })}</section>`;
    return `<div class="hf"><div class="hf-top"><div class="hf-title"><div class="kr-eyebrow">HASTA KAYDI</div><h1>Yeni hasta kaydı</h1></div>
      <div class="hf-kind"><button data-kind="device" class="${kind === 'device' ? 'active' : ''}"><b>İşitme cihazı kaydı</b><small>Cihaz + pil bilgileri</small></button><button data-kind="battery" class="${kind === 'battery' ? 'active' : ''}"><b>Pil reçete kaydı</b><small>Yalnızca pil bilgileri</small></button></div>
      <div class="hf-actions"><button class="kr-button secondary" data-cancel>Vazgeç</button><button class="kr-button hf-red" data-demo>✓ Kaydet</button></div></div>
      <div class="hf-grid">${patient}${mid}${right}</div></div>`;
  }

  /* ---------- Çizim ---------- */
  const PAGES = { daily: pageDaily, patients: pagePatients, installments: pageInstallments, inventory: pageInventory, products: pageProducts, reminders: pageReminders, cash: pageCash, revenue: pageRevenue };

  function render() {
    if (!S.auth) {
      root.innerHTML = `<div class="kr-login"><form class="kr-login-card" id="login"><img class="kr-brand-logo" src="images/logo.png" alt="Kapadokya İşitme Merkezi"><div class="kr-eyebrow">KAPADOKYA İŞİTME MERKEZİ</div><h1>Çalışma alanınıza<br>hoş geldiniz.</h1><p>Hasta kayıtları ve günlük işleriniz tek bir yerde.</p>
      <label class="kr-field"><span>Kullanıcı adı</span><input value="demo"></label><label class="kr-field"><span>Panel şifresi</span><input type="password" value="demo1234"></label>
      <button class="kr-button">Demo panele giriş yap →</button><small>Demo sürümü: herhangi bir bilgiyle giriş yapabilirsiniz.</small></form></div>`;
      return;
    }
    const section = PARENT[S.tab] || S.tab, showDay = ['daily', 'cash'].includes(S.tab), sub = SUBTABS[section];
    const daysLeft = Math.ceil((end - new Date()) / 864e5);
    root.innerHTML = `<div class="kr-app"><aside class="kr-sidebar"><div class="kr-brand"><img class="kr-brand-logo" src="images/logo.png" alt=""><div>Kapadokya<small>İŞİTME MERKEZİ</small></div></div>
    <div class="kr-side-label">ÇALIŞMA ALANI</div><nav>${NAV.map(([id, ic, l]) => `<button data-go="${id}" class="${section === id && !S.form ? 'active' : ''}"><span>${ic}</span>${l}${id === 'reminders' ? `<em class="kr-nav-count">${D.reminders.filter(r => r.day <= D.today).length}</em>` : ''}</button>`).join('')}</nav>
    <div class="kr-side-bottom"><span class="kr-avatar">OD</span><div>Odyolog<small>Yetkili yönetici</small></div><button data-logout title="Çıkış">↪</button></div></aside>
    <div class="kr-workspace"><header class="kr-topbar"><button class="kr-menu" data-menu>☰</button><span>Yönetim paneli <span class="kr-muted">/ ${S.form ? 'Yeni hasta kaydı' : TITLE[S.tab]}</span></span><span class="kr-topbar-actions"><span class="kr-demo-note">Demo · ${daysLeft} gün kaldı</span><button class="kr-button kr-logout" data-logout>Çıkış</button></span></header>
    <main class="kr-main ${S.form ? 'kr-wide' : ''}">${S.form ? formPage(S.form) : `<div class="kr-page-heading"><div><div class="kr-eyebrow">${fmtDay(D.today).toUpperCase()}</div><h1>${TITLE[S.tab]}</h1><p>${SUB[S.tab]}</p></div>${showDay ? dayPicker() : ''}</div>
    ${sub ? `<div class="kr-section-tabs">${sub.map(([id, l]) => `<button data-go="${id}" class="${S.tab === id ? 'active' : ''}">${l}</button>`).join('')}</div>` : ''}
    ${PAGES[S.tab]()}`}</main><footer class="kr-footer">Kapadokya İşitme Merkezi · Yönetim paneli demo sürümü · Tüm veriler örnektir.</footer></div></div>
    ${S.modal ? patientModal(D.patients.find(p => p.id === S.modal.id)) : ''}`;
    const fl = document.getElementById('filter'); if (fl) fl.value = S.filter;
  }

  /* ---------- Olaylar ---------- */
  const shift = (d, n) => { const x = new Date(d + 'T12:00:00'); x.setDate(x.getDate() + n); return D.iso(x); };
  document.addEventListener('submit', e => { e.preventDefault(); if (e.target.id === 'login') { sessionStorage.setItem('demo-auth', '1'); set({ auth: true }); } });
  document.addEventListener('click', e => {
    const t = e.target.closest('[data-go],[data-demo],[data-open],[data-new],[data-close],[data-shift],[data-today],[data-page],[data-logout],[data-menu],[data-kind],[data-cancel],.kr-form-tabs button');
    if (!t) return;
    if (t.matches('.kr-form-tabs button')) { t.parentNode.querySelectorAll('button').forEach(b => b.classList.toggle('active', b === t)); return; }
    if (t.dataset.close !== undefined && t !== e.target && !t.matches('button')) return;
    if (t.dataset.close !== undefined) return set({ modal: null });
    if (t.dataset.demo !== undefined) return demoWarn();
    if (t.dataset.go) { document.body.classList.remove('menu-open'); return set({ tab: t.dataset.go, modal: null, form: null, page: 1 }); }
    if (t.dataset.open) return set({ modal: { kind: 'patient', id: t.dataset.open } });
    if (t.dataset.new) { scrollTo(0, 0); return set({ form: t.dataset.new, modal: null }); }
    if (t.dataset.kind) return set({ form: t.dataset.kind });
    if (t.dataset.cancel !== undefined) return set({ form: null });
    if (t.dataset.shift) return set({ day: shift(S.day, +t.dataset.shift) });
    if (t.dataset.today !== undefined) return set({ day: D.today });
    if (t.dataset.page) return set({ page: +t.dataset.page });
    if (t.dataset.logout !== undefined) { sessionStorage.removeItem('demo-auth'); return set({ auth: false, modal: null }); }
    if (t.dataset.menu !== undefined) document.body.classList.toggle('menu-open');
  });
  document.addEventListener('input', e => {
    if (e.target.id === 'search') { S.search = e.target.value; S.page = 1; const pos = e.target.selectionStart; render(); const s = document.getElementById('search'); s.focus(); s.setSelectionRange(pos, pos); }
  });
  document.addEventListener('change', e => {
    if (e.target.id === 'filter') set({ filter: e.target.value, page: 1 });
    if (e.target.id === 'dayInput' && e.target.value) set({ day: e.target.value });
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && S.modal) set({ modal: null }); });

  render();
})();
