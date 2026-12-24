/* Chế độ làm bài DUY NHẤT: kiểu Đấu trí. Mỗi bài thầy/cô giao là một ván: mỗi câu có đồng hồ riêng (thầy/cô chỉnh số giây, hoặc tắt đồng hồ),
   đúng càng nhanh càng nhiều điểm (500 + tối đa 500 theo tốc độ), đúng liên tiếp được thưởng (+100 từ câu đúng thứ 2, tối đa +300).
   Câu đúng/sai nhiều ý: đúng hết mới tính là đúng; đúng một phần chỉ được 500 × tỉ lệ ý đúng và đứt chuỗi. Tắt đồng hồ: không có thưởng tốc độ.
   Máy chủ bốc câu, ghi giờ từng câu, tự tính lại điểm (điểm game và điểm thang 10); đáp án đã gửi thì không sửa được, tải lại trang làm tiếp đúng chỗ. */
let GM = null, gTimer = 0;
const gDiem = (conMs, giay, chuoi) => Math.round(500 + 500 * Math.min(1, Math.max(0, conMs / (giay * 1000)))) + 100 * Math.min(3, Math.max(0, chuoi - 1));
const gGiayCau = (g, q) => g.cfg.khong_gio ? 0 : (q.t === 'tf' ? g.cfg.giay_tf : g.cfg.giay);
function gTinh(g, q, r, m, chuoi) {   // trả về [điểm, đúng hết?]; chuoi = chuỗi đúng tính cả câu này
  const p = r != null && r !== -1 ? CHAM.chamCau(q, r) : 0, gi = gGiayCau(g, q);
  if (p === 1) return [g.cfg.khong_gio ? 500 + 100 * Math.min(3, chuoi - 1) : gDiem(gi * 1000 - Math.min(gi * 1000, m), gi, chuoi), true];
  return [Math.round(500 * p), false];
}

const gDaLam = (g, c) => g.tl[c.id] !== undefined;
function gCauTiep(g) {   // bài giao: lần lượt; luyện tập: câu chưa làm kế tiếp (vòng lại từ đầu), hết thì kết thúc
  if (!g.tap) return g.i + 1;
  const n = g.cau.length;
  for (let k = 1; k <= n; k++) { const j = (g.i + k) % n; if (!gDaLam(g, g.cau[j])) return j; }
  return n;
}
function gDanhSach(g) {   // ô số các câu: xanh đúng, đỏ sai, viền đậm câu đang làm; luyện tập thì bấm sang câu chưa làm được
  return g.cau.map((c, j) => {
    const lam = gDaLam(g, c), r = g.tl[c.id], s = !lam ? '' : r != null && r !== -1 && CHAM.chamCau(c.q, r) === 1 ? 'ok' : 'bad';
    const bam = g.tap && !lam && j !== g.i;
    return `<button type="button" class="lt-dot ${s} ${j === g.i ? 'cur' : ''}" ${bam ? `data-gi="${j}"` : 'tabindex="-1"'} aria-label="Câu ${j + 1}${s === 'ok' ? ', đúng' : s === 'bad' ? ', sai' : ', chưa làm'}">${j + 1}</button>`;
  }).join('') + `<div class="lt-ct"><span><i class="lt-dot ok"></i> Đúng</span><span><i class="lt-dot bad"></i> Sai</span><span><i class="lt-dot"></i> Chưa làm</span></div>`;
}

VIEW.game = function veGame() {
  if (GM && GM.pha === 'choi') return veCauGame();
  if (GM && GM.pha === 'xong') return veKetQuaGame();
  chuyen('home');
};

/* Màn chuẩn bị: nói rõ luật rồi mới bắt đầu (vào làm mới tính một lượt) */
async function veChuanBi(b) {
  const gi = b.khong_gio ? 'Không giới hạn thời gian cho mỗi câu (không có thưởng tốc độ).' : `Mỗi câu có <b>${b.giay} giây</b> (câu đúng/sai nhiều ý: <b>${b.giay_tf} giây</b>).`;
  $('#thanh').innerHTML = '';
  $('#view').innerHTML = `<div class="stack"><span class="kick">${esc(tenKy(b.bo, b.tieu_de))} · ${esc(TEN_KHOI[b.khoi])}</span><h1>${esc(b.tieu_de)}</h1></div>
  <div class="card stack" style="width:100%"><h3>Luật chơi</h3><ul class="luat">
    <li>${gi}</li>
    <li>Đúng càng nhanh càng nhiều điểm: <b>500</b> điểm + tối đa <b>500</b> điểm tốc độ. Đúng liên tiếp được thưởng thêm (đến +300).</li>
    <li>Câu đúng/sai nhiều ý: phải đúng hết các ý mới tính là đúng.</li>
    <li>Đã chọn đáp án là <b>không sửa được</b>. Hết giờ là mất câu đó.</li>
    <li>Điểm nộp cho thầy/cô tính theo tỉ lệ câu đúng (thang 10); điểm game để xếp hạng và phá kỷ lục.</li>
    <li>Bài có ${b.so_cau ? b.so_cau + ' câu' : 'cả bộ câu của bài'}. ${b.so_lan ? `Em còn ${b.so_lan - b.da_lam} lượt` : 'Em được làm không giới hạn số lần'}. Hạn nộp: ${hanText(b.han)}.</li></ul>
    <div class="row"><button class="btn btn-primary btn-lg" id="batDau">Bắt đầu</button><button class="linkbtn" id="veDs">← Danh sách bài</button></div></div>`;
  $('#veDs').onclick = () => chuyen('home');
  $('#batDau').onclick = () => batDauChoi(b.id, $('#batDau'));
}
async function batDauChoi(id, nut) {
  if (nut) nut.disabled = true;
  try {
    const r = await goi(`bai-giao/${id}/bat-dau`, {});
    let hs = HOSO; if (!hs) { try { hs = HOSO = await goi('ho-so'); } catch (e) {} }
    const cau = r.cau.map(i => ({ id: i, q: KHO.cau(r.bo, i) })).filter(c => c.q);
    GM = { pha: 'choi', id, luot: r.luot_id, bai: r.tieu_de, lan: r.lan, cfg: { giay: r.giay, giay_tf: r.giay_tf, khong_gio: !!r.khong_gio }, cau, tl: { ...r.tl }, ms: { ...r.ms },
      i: 0, diem: 0, chuoi: 0, hero: heroOf(hs || {}), pet: hs?.nhan_vat?.pet || '', cho: [] };
    while (GM.i < cau.length && GM.tl[cau[GM.i].id] !== undefined) {   // làm tiếp lượt đang dở: tính lại điểm các câu đã trả lời
      const c = cau[GM.i], [pt, ok] = gTinh(GM, c.q, GM.tl[c.id], GM.ms[c.id] ?? 0, GM.chuoi + 1);
      GM.chuoi = ok ? GM.chuoi + 1 : 0; GM.diem += pt; GM.i++;
    }
    view = 'game'; ve(); scrollTo(0, 0);
  } catch (e) { toast(e.message); if (nut) nut.disabled = false; if (e.het) ve(); }
}
/* Gửi câu trả lời lên máy chủ gộp 5 câu một lần (mỗi lần gửi tốn 1 lượt ghi D1, cả khối làm bài thì vượt hạn mức nếu gửi từng câu).
   Câu chưa gửi: gửi nốt khi nộp, khi về trang khác trong web, khi đóng / tải lại trang hay chuyển ứng dụng (keepalive), để không làm lại được câu đã xem đáp án.
   Lỗi mạng: giữ lại, gửi lần sau hoặc cùng lần nộp. */
const GUI_GOP = 5;
function guiCau(g, id, r, m) {
  g.tl[id] = r ?? -1; g.ms[id] = m;
  g.cho.push(id);   // luyện tập cũng gửi (ghi nhật ký chăm chỉ, không tính điểm)
  if (g.cho.length >= GUI_GOP) guiCho(g);
}
function guiCho(g, roi) {
  if (!g || (g.pha !== 'choi' && !(g.tap && g.pha === 'nop')) || !g.cho.length || (g.dangGui && !roi)) return;
  const ds = [...g.cho]; if (!roi) g.dangGui = true;
  goi(g.tap ? 'luyen/luu' : `luot/${g.luot}/luu`, { ...(g.tap ? { bo: g.bo, xong: g.pha === 'nop' } : {}), tl: Object.fromEntries(ds.map(i => [i, g.tl[i]])), ms: Object.fromEntries(ds.map(i => [i, g.ms[i]])) }, roi ? { keepalive: true } : undefined)
    .then(() => { g.cho = g.cho.filter(i => !ds.includes(i)); }).catch(e => { if (e.het && !roi) ve(); }).finally(() => { if (!roi) g.dangGui = false; });
}
addEventListener('pagehide', () => guiCho(GM, true));
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') guiCho(GM, true); });

function veCauGame() {
  clearInterval(gTimer);
  const g = GM, c = g.cau[g.i]; if (!c) return ketThucGame();
  const q = c.q, multi = q.t === 'multi', tf = q.t === 'tf', giay = gGiayCau(g, q), khong = !giay;
  const thuTu = q.o.some(s => /tất cả|cả 3|cả ba/i.test(s)) ? q.o.map((_, i) => i) : Chung.xaoCoHat(q.o.map((_, i) => i), g.luot + ':' + c.id);
  const chon = new Set(), dsv = {}; let t0 = Date.now(), xong = false;
  $('#thanh').innerHTML = '';
  const cd = g.tap && (KHO.theo[g.bo]?.chude || []).find(x => x.g === q.g && x.y && x.y.length);
  $('#view').innerHTML = `
  <div class="row g-nop-row"><button type="button" class="btn btn-ghost btn-sm" id="gNop">${g.tap ? 'Kết thúc' : '📤 Nộp bài'}</button></div>
  <div class="lt-strip g-ds" aria-label="Danh sách câu hỏi">${gDanhSach(g)}</div>
  <div class="g-top"><span class="pill">Câu ${g.i + 1}/${g.cau.length}</span><span class="g-diem num" id="gDiem">${so(g.diem)}</span><span class="pill warn" id="gChuoi">${g.chuoi > 1 ? '🔥 chuỗi ' + g.chuoi : 'Chuỗi 0'}</span></div>
  ${khong ? '<div class="g-clock g-khong"><span>Không giới hạn thời gian</span></div>' : `<div class="g-clock" role="timer" aria-label="Thời gian còn lại"><i id="gBar"></i><span class="num" id="gGiay">${giay}</span></div>`}
  <article class="card stack cau"><p class="hoi">${esc(q.q)}</p>${[].concat(q.img || []).map((s, i, a) => `${a.length > 1 ? `<small class="anh-so">Hình ${i + 1}</small>` : ''}<img class="anh" src="${s}" alt="Hình ${i + 1} của câu hỏi">`).join('')}
    ${q.table ? `<div class="table-wrap"><table class="table">${q.table.map((h, n) => `<tr>${h.map(o => n ? `<td>${esc(o)}</td>` : `<th>${esc(o)}</th>`).join('')}</tr>`).join('')}</table></div>` : ''}
    ${multi ? '<span class="muted">Chọn tất cả đáp án đúng rồi bấm "Chốt".</span>' : ''}${tf ? '<span class="muted">Chọn Đúng hoặc Sai cho từng ý rồi bấm "Chốt". Phải đúng hết các ý mới được tính là đúng.</span>' : ''}
    ${tf ? `<div id="gTf">${q.o.map((t, k) => `<div class="yds"><span>${'abcd'[k]}) ${esc(t)}</span><span class="row"><button type="button" class="opt ds" data-tf="${k}" data-d="1" aria-pressed="false">Đúng</button><button type="button" class="opt ds" data-tf="${k}" data-d="0" aria-pressed="false">Sai</button></span></div>`).join('')}</div>` : ''}
    ${tf ? '' : `<div class="opts" id="gOpts">${thuTu.map((k, j) => `<button type="button" class="opt ${multi ? 'multi' : ''}" data-k="${k}"><span class="mark"></span><span>${'ABCD'[j]}. ${q.oimg ? `<img class="anh-chon" src="${q.oimg[k]}" alt="">` : esc(q.o[k])}</span></button>`).join('')}</div>`}
    ${multi || tf ? '<button class="btn btn-primary" id="gChot">Chốt đáp án</button>' : ''}</article>
  ${cd ? `<details class="card kt lt-kien" id="gKien" ${g.moKien ? 'open' : ''}><summary>📖 Xem kiến thức: ${esc(cd.ten)}</summary><ul>${cd.y.map(y => `<li>${esc(y)}</li>`).join('')}</ul></details>` : ''}`;
  $('#gKien')?.addEventListener('toggle', e => { g.moKien = e.target.open; });
  $('#gNop').onclick = () => hoiNopSom(g);
  document.querySelectorAll('.g-ds [data-gi]').forEach(b => b.onclick = () => {   // luyện tập: nhảy sang câu chưa làm (câu đang làm bỏ dở, quay lại sau)
    const j = +b.dataset.gi; if (xong || j === g.i) return; clearInterval(gTimer); g.i = j; veCauGame(); scrollTo(0, 0);
  });
  SanKhau.set('g:' + g.luot + ':' + g.i, q, 'q');
  const sk = SanKhau.el(g.hero, g.pet, (ME.ten || '').trim().split(/\s+/).pop());   // sân khấu đặt ngay sau khung câu hỏi: Thầy sát cạnh trái, Trò sát cạnh phải (san_khau.css, .g-stage-cau)
  if (sk) { sk.classList.add('g-stage-cau'); $('#view .cau').after(sk); }
  const ms = () => Date.now() - t0;
  const hero = () => {};
  const ketThuc = r => {
    if (xong) return; xong = true; clearInterval(gTimer);
    const m = khong ? ms() : Math.min(giay * 1000, ms()), [pt, dung] = gTinh(g, q, r, m, g.chuoi + 1), p = r != null ? CHAM.chamCau(q, r) : 0;
    const prevChuoi = g.chuoi; g.chuoi = dung ? g.chuoi + 1 : 0; g.diem += pt;
    guiCau(g, c.id, r, m);
    document.querySelectorAll('#gTf [data-tf]').forEach(b => { const k = +b.dataset.tf, d = b.dataset.d === '1', on = r?.[k] === d; b.disabled = true; b.classList.add('locked');
      b.classList.toggle('good', on && d === q.a[k]); b.classList.toggle('bad', on && d !== q.a[k]); b.classList.toggle('missed', !on && d === q.a[k]); });
    document.querySelectorAll('#gOpts .opt').forEach(b => { const k = +b.dataset.k, d = multi ? q.a.includes(k) : q.a === k, on = multi ? chon.has(k) : r === k;
      b.disabled = true; b.classList.add('locked'); b.classList.toggle('good', on && d); b.classList.toggle('bad', on && !d); b.classList.toggle('missed', !on && d); });
    $('#gChot')?.setAttribute('disabled', ''); $('#gDiem').textContent = so(g.diem); $('#gChuoi').textContent = g.chuoi > 1 ? '🔥 chuỗi ' + g.chuoi : 'Chuỗi 0';
    SanKhau.react({ ok: dung, streak: g.chuoi, fast: dung && !khong && m < giay * 1000 / 3, timeout: r == null, late: false, lost: dung ? 0 : prevChuoi });
    const iNay = g.i;
    setTimeout(() => { if (GM !== g || g.pha !== 'choi' || g.i !== iNay || view !== 'game') return; g.i = gCauTiep(g); veCauGame(); }, dung ? 1300 : 3200);
  };
  document.querySelectorAll('#gOpts .opt').forEach(b => b.onclick = () => {
    if (xong) return; const k = +b.dataset.k;
    if (!multi) return ketThuc(k);
    chon.has(k) ? chon.delete(k) : chon.add(k); b.classList.toggle('on', chon.has(k)); b.setAttribute('aria-pressed', chon.has(k));
  });
  if (multi) $('#gChot').onclick = () => ketThuc([...chon]);
  document.querySelectorAll('#gTf [data-tf]').forEach(b => b.onclick = () => {
    if (xong) return; const k = +b.dataset.tf; dsv[k] = b.dataset.d === '1';
    document.querySelectorAll(`#gTf [data-tf="${k}"]`).forEach(n => { const on = (n.dataset.d === '1') === dsv[k]; n.classList.toggle('on', on); n.setAttribute('aria-pressed', on); });
  });
  if (tf) $('#gChot').onclick = () => ketThuc({ ...dsv });
  if (khong) { gTimer = setInterval(() => SanKhau.tick(!xong), 200); return; }
  let lo = false;
  gTimer = setInterval(() => {
    const left = Math.max(0, giay * 1000 - ms()), bar = $('#gBar'); if (!bar) return clearInterval(gTimer);
    bar.style.width = left / (giay * 1000) * 100 + '%'; $('#gGiay').textContent = Math.ceil(left / 1000);
    bar.classList.toggle('low', left <= 5000); if (left <= 5000 && !xong && !lo) { lo = true; SanKhau.hurry(); }
    SanKhau.tick(!xong);
    if (left <= 0) ketThuc(null);
  }, 100);
}
/* Nộp bài sớm (chưa làm hết): hỏi lại trước; câu chưa làm tính 0 điểm */
function hoiNopSom(g) {
  const con = g.cau.filter(c => !gDaLam(g, c)).length;
  document.getElementById('gHop')?.remove();
  document.body.insertAdjacentHTML('beforeend', `<div id="gHop" class="modal-ov" role="dialog" aria-modal="true" aria-labelledby="gHopT"><div class="modal">
    <div class="modal-h"><h3 id="gHopT">${g.tap ? 'Kết thúc luyện tập?' : 'Nộp bài ngay?'}</h3><button class="modal-x" aria-label="Đóng" onclick="closeModal('gHop')">×</button></div>
    <p>${con ? `Em còn <b>${con} câu chưa làm</b>${g.tap ? '.' : ', các câu này tính 0 điểm.'}` : 'Em đã làm hết các câu.'}${g.tap ? '' : ' Nộp rồi là không làm tiếp lượt này được nữa.'}</p>
    <div class="row"><button class="btn btn-primary" id="gHopOk">${g.tap ? 'Kết thúc' : 'Nộp bài'}</button><button class="btn btn-ghost" onclick="closeModal('gHop')">Làm tiếp</button></div></div></div>`);
  $('#gHopOk').onclick = () => { closeModal('gHop'); if (GM === g && g.pha === 'choi') ketThucGame(); };
  openModal('gHop');
}
async function ketThucGame() {
  clearInterval(gTimer); const g = GM; g.pha = 'nop';   // đang nộp: câu đang chờ không tự chuyển tiếp nữa
  if (g.tap) { const conCho = g.cho.length; guiCho(g, true); if (!conCho) goi('luyen/luu', { bo: g.bo, tl: {}, xong: true }, { keepalive: true }).catch(() => {}); HOSO = null; const dung = g.cau.filter(c => g.tl[c.id] != null && g.tl[c.id] !== -1 && CHAM.chamCau(c.q, g.tl[c.id]) === 1).length; g.res = { dung, tong: g.cau.length, diem_game: g.diem }; g.pha = 'xong'; veKetQuaGame(); scrollTo(0, 0); return; }
  $('#view').innerHTML = '<p class="muted">Đang nộp bài và tính điểm…</p>';
  try { g.res = await goi(`luot/${g.luot}/nop`, { tl: g.tl, ms: g.ms }); g.pha = 'xong'; HOSO = null; bai = null; veKetQuaGame(); scrollTo(0, 0); }
  catch (e) { if (e.het) return ve(); toast(e.message); $('#view').innerHTML = `<div class="banner no" style="width:100%"><b>Chưa nộp được</b>${esc(e.message)}</div><button class="btn btn-primary" id="thuLai">Thử nộp lại</button>`; $('#thuLai').onclick = ketThucGame; }
}
/* Luyện tập kiểu game (từ trang Bài học): cùng luật chơi, nhưng chạy trên máy, không nộp, không tính điểm cho thầy/cô, không tính XP */
async function batDauTap(b, ds, ra) {   // ra = {ten, bai}: chơi từ trang một bài học thì về lại đúng bài đó
  let hs = HOSO; if (!hs) { try { hs = HOSO = await goi('ho-so'); } catch (e) {} }
  const cau = ds.map(q => ({ id: q.id, q }));   // toàn bộ câu của bài / chủ đề đã chọn, đúng thứ tự trong bộ (không xáo, không giới hạn số câu)
  if (!cau.length) return toast('Chưa có câu nào để chơi.');
  GM = { tap: true, pool: ds, ra, bo: b.ma, pha: 'choi', luot: 'tap' + Date.now(), bai: ra?.ten || b.ten, lan: '', cfg: { giay: 45, giay_tf: 90, khong_gio: false }, cau, tl: {}, ms: {},
    i: 0, diem: 0, chuoi: 0, hero: heroOf(hs || {}), pet: hs?.nhan_vat?.pet || '', cho: [] };
  boChon = b.ma; view = 'game'; ve(); scrollTo(0, 0);
}
/* Các câu của ván (đã khoá, có đáp án) hiện ngay dưới phần kết quả, cùng thứ tự đáp án như lúc làm */
function gXemLai(g) {
  return `<h2 id="gXemLai" style="scroll-margin-top:80px">Xem lại các câu</h2>` + g.cau.map((c, i) => {
    const q = c.q, o = q.t === 'tf' || q.o.some(s => /tất cả|cả 3|cả ba/i.test(s)) ? q.o.map((_, k) => k) : Chung.xaoCoHat(q.o.map((_, k) => k), g.luot + ':' + c.id), r = g.tl[c.id];
    return theCau(q, o, r === -1 ? null : r, i, true);
  }).join('');
}
// Thầy + nhân vật (cố định ở góc màn hình) ẩn đi khi HS cuộn tới phần xem lại, để không che đáp án
function gAnKhiXemLai() {
  const h = document.getElementById('gXemLai'), st = document.querySelector('.g-stage');
  if (st) st.style.visibility = h && h.getBoundingClientRect().top < innerHeight * .8 ? 'hidden' : '';
}
addEventListener('scroll', gAnKhiXemLai, { passive: true });
const gXuong = () => document.getElementById('gXemLai')?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
function veKetQuaTap() {
  const g = GM, r = g.res, ty = r.tong ? r.dung / r.tong : 0;
  $('#thanh').innerHTML = '';
  $('#view').innerHTML = `<div class="stack"><span class="kick">Luyện tập kiểu game · ${esc(g.bai)}</span><h1>${ty >= .9 ? '⭐⭐⭐ Xuất sắc!' : ty >= .6 ? '⭐⭐ Khá lắm!' : '⭐ Cố lên!'}</h1></div>
  <div class="card card-dark stack ketqua"><div class="g-sk g-sk-end"><span class="g-svg">${heroSVG(g.hero, ty >= .6 ? 'happy' : 'idle')}</span>${g.pet && PETS[g.pet] ? `<span class="g-svg g-pet">${petSVG(g.pet, ty >= .6 ? 'happy' : 'sad')}</span>` : ''}</div>
    <span class="kick">Điểm game</span><b class="diem2 num">${so(r.diem_game)}</b><p>Đúng hoàn toàn ${r.dung}/${r.tong} câu.</p>
    <p class="muted">Đây là luyện tập: không nộp cho thầy/cô và không tính XP.</p></div>
  <div class="row"><button class="btn btn-primary" id="choiLai">Chơi lại</button><button class="btn btn-ghost" id="xem">Xem lại các câu ↓</button><button class="linkbtn" id="veBai">← Về bài học</button></div>
  ${gXemLai(g)}`;
  $('#xem').onclick = gXuong;
  SanKhau.end('e:' + g.luot, ty * 100); $('#view').appendChild(SanKhau.el(g.hero, g.pet, (ME.ten || '').trim().split(/\s+/).pop())); gAnKhiXemLai();
  const b = KHO.theo[g.bo];
  $('#choiLai').onclick = () => batDauTap(b, g.pool, g.ra);
  $('#veBai').onclick = () => { GM = null; if (g.ra) { baiChon = g.ra.bai; baiTab = 'lt'; view = 'bai_hoc'; } else { boChon = g.bo; view = 'bo'; } ve(); scrollTo(0, 0); };
}
/* Ô xanh đậm gọn để chụp ảnh gửi thầy/cô: tên, lớp, tên bài, điểm, số câu đúng (kèm lần làm, giờ nộp) */
function veKetQuaGame() {
  if (GM.tap) return veKetQuaTap();
  const g = GM, r = g.res, moi = (r.thanh_tuu_moi || []).map(id => TT.theo[id]).filter(Boolean), ty = r.tong ? r.dung / r.tong : 0;
  const tg = new Date().toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit', year: 'numeric' });
  $('#thanh').innerHTML = '';
  $('#view').innerHTML = `<div class="stack"><span class="kick">${esc(g.bai)} · lần ${g.lan}</span><h1>${ty >= .9 ? '⭐⭐⭐ Xuất sắc!' : ty >= .6 ? '⭐⭐ Khá lắm!' : '⭐ Cố lên!'}</h1></div>
  <div class="card card-dark ketqua kq-anh">
    <div class="kq-ai"><b class="kq-ten">${esc(ME.ten)}</b><span class="kq-lop">Lớp ${esc(ME.lop)}</span></div>
    <p class="kq-bai">${esc(g.bai)}</p>
    <div class="kq-so"><div><span class="kick">Điểm</span><b class="diem num">${so(r.diem)}<small>/10</small></b></div>
      <div><span class="kick">Số câu đúng</span><b class="diem num">${r.dung}<small>/${r.tong}</small></b></div></div>
    <p class="kq-chan">Lần ${g.lan} · ${tg}${r.tre ? ' · nộp trễ' : ''}</p></div>
  <div class="card stack" style="width:100%;gap:4px"><span class="kick">Điểm game</span><b class="diem2 num">${so(r.diem_game)}</b>
    <span class="muted">${r.ky_luc_moi ? '🏆 Phá kỷ lục! (kỷ lục cũ ' + so(r.ky_luc_cu) + ')' : r.ky_luc_cu ? 'Kỷ lục của em ở bài này: ' + so(Math.max(r.ky_luc_cu, r.diem_game)) : 'Lần đầu em chơi bài này.'} · Cấp ${r.cap} · ${so(r.xp)} XP</span></div>
  ${moi.length ? `<div class="banner ok" style="width:100%"><b>Thành tựu mới!</b>${moi.map(d => `${d.icon} ${esc(d.ten)} (+${d.xp} XP)`).join(' · ')}</div>` : ''}
  <div class="row"><button class="btn btn-primary" id="choiLai">Chơi lại</button><button class="btn btn-ghost" id="xem">Xem lại các câu ↓</button><button class="linkbtn" id="veDs">← Danh sách bài</button></div>
  ${gXemLai(g)}`;
  SanKhau.end('e:' + g.luot, ty * 100); $('#view').appendChild(SanKhau.el(g.hero, g.pet, (ME.ten || '').trim().split(/\s+/).pop())); gAnKhiXemLai();
  $('#xem').onclick = gXuong;
  $('#choiLai').onclick = async () => {   // lấy lại danh sách bài để biết còn lượt không, rồi vào màn chuẩn bị của bài này
    const nut = $('#choiLai'); nut.disabled = true;
    try { bai = (await goi('bai-giao')).bai; } catch (e) { nut.disabled = false; return toast(e.message); }
    const b = bai.find(x => x.id === g.id);
    if (!b || !(b.co_the_lam || b.dang_lam)) { nut.disabled = false; return toast('Em đã hết lượt làm bài này. Muốn làm lại, nhờ thầy/cô.'); }
    GM = null; moBai(b.id);
  };
  $('#veDs').onclick = () => { GM = null; chuyen('home'); };
}
