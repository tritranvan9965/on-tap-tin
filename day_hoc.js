/* Trang giáo viên: Dạy học (chiếu slide → Luyện tập → giao lớp hoặc gọi HS lên bảng → làm bài trên màn chiếu).
   Mỗi màn một việc, dùng trên máy chiếu. Ba màn: bai1 (slide), luyen (chọn bộ câu, hình thức), goihs (gọi HS, vẽ trong ghi_diem.js).
   Nạp trước gv.js, dùng chung biến của gv.js ($, esc, goi, ME, tq, view, chuyen, hop, nhanh, mau, mauChon, sauTao).
   Trạng thái buổi học lưu trên máy (localStorage) nên tải lại trang không mất. */
let dhBai = null, dhKhoi = '8', dhHS = null, dhDiem = {}, lopGiao = null, dhCheDoVang = false, dhHienGoi = false;
let mcDem = 0, mcVeDau = 'goihs';   // màn quay về khi đóng màn làm bài

const dhLuu = (k, v) => Chung.luu('dh:' + k, v), dhDoc = (k, d) => Chung.doc('dh:' + k, d);
const homNay = () => { const d = new Date(), h = n => String(n).padStart(2, '0'); return `${d.getFullYear()}-${h(d.getMonth() + 1)}-${h(d.getDate())}`; };
const soDiem = n => Number(n).toLocaleString('vi-VN', { maximumFractionDigits: 1 });
const ngauNhien = n => Math.floor(Math.random() * n);

/* buổi của một lớp: em đã gọi trong lượt này, em vắng, câu đã hỏi; sang ngày mới thì làm lại từ đầu */
function buoi(lop) {
  const b = dhDoc('buoi:' + lop, null);
  return b && b.ngay === homNay() ? b : { ngay: homNay(), goi: [], vang: [], hoi: [] };
}
const luuBuoi = (lop, b) => dhLuu('buoi:' + lop, b);
const caiDat = () => dhDoc('cai:' + dhBai, { bo: BAI_HOC.theo[dhBai].bo, so: 5, cach: 'ngau', tay: [], giay: 0 });
const luuCai = c => dhLuu('cai:' + dhBai, c);
function cauCuaBo(bo) {   // bộ của bài thì chỉ lấy đúng chủ đề của bài; bộ khác thì lấy cả bộ
  const bai = BAI_HOC.theo[dhBai];
  return bo === bai.bo ? BAI_HOC.cau(bai) : KHO.theo[bo]?.cau || [];
}
const lopCuaKhoi = k => [...new Set(tq.lop.filter(l => l.khoi === k || (k === '8' && l.khoi === '8r')).map(l => l.lop))].sort((a, b) => a.localeCompare(b, 'vi', { numeric: true }));
const dsLop = lop => Chung.sapHS(dhHS.filter(h => h.lop === lop));   // theo STT trong DS HS NTT
async function napDiem(lop) { dhDiem[lop] = (await goi('gv/diem-lop?lop=' + encodeURIComponent(lop))).diem; return dhDiem[lop]; }

/* lớp đang dạy của mỗi khối (nhớ giữa các bài) */
const lopDangDay = () => { const k = BAI_HOC.theo[dhBai].khoi, ds = lopCuaKhoi(k); return [dhDoc('lopGhi', ''), dhDoc('lop:' + k, '')].find(l => ds.includes(l)) || ''; };

/* lượt đang dở (tải lại trang hoặc bấm Tạm ẩn) */
function dhBannerDo() {
  const L = dhDoc('luot', null); if (!L) return '';
  return `<div class="banner warn" style="width:100%"><b>Còn một lượt đang dở</b>${esc(L.ten)} · lớp ${esc(L.lop)} · ${esc(BAI_HOC.ten(L.bai))}
    <div class="row" style="margin-top:8px"><button type="button" class="btn btn-primary btn-sm" id="dhTiep">Tiếp tục</button><button type="button" class="linkbtn" id="dhBoLuot">Bỏ lượt này</button></div></div>`;
}
function dhGanBannerDo(veLai) {
  if (!$('#dhTiep')) return;
  $('#dhTiep').onclick = () => mcMo();
  $('#dhBoLuot').onclick = () => { const L = dhDoc('luot', null); if (!L) return veLai(); hop('Bỏ lượt đang dở?', `<p>Lượt của <b>${esc(L.ten)}</b> không được lưu điểm, em trở lại danh sách.</p>`, 'Bỏ lượt', () => { dhHuyLuot(); veLai(); }); };
}
function dhHuyLuot() {   // không lưu gì; em đó trở lại danh sách gọi
  const L = dhDoc('luot', null); if (!L) return;
  const b = buoi(L.lop); b.goi = b.goi.filter(i => i !== L.hs); luuBuoi(L.lop, b); dhLuu('luot', null);
}

/* ---------- chọn khối, chọn bài ---------- */
function veDayHoc() {
  dhLuu('o', null);
  $('#view').innerHTML = `<div class="stack" style="gap:4px"><span class="kick">Trên lớp</span><h1>Dạy học</h1></div>
  ${dhBannerDo()}
  <div class="tabs khoi" role="tablist">${['8', '9'].map(k => `<button type="button" class="tab ${k === dhKhoi ? 'on' : ''}" data-khoi="${k}" role="tab" aria-selected="${k === dhKhoi}">${TEN_KHOI[k]}</button>`).join('')}</div>
  <div class="bh-ds k-${dhKhoi}">${BAI_HOC.ds.filter(b => b.khoi === dhKhoi).map(b => { const n = BAI_HOC.cau(b).length;
    return `<button type="button" class="bh-o" data-bai="${b.ma}"><span class="bh-so">${b.so}</span><span class="bh-ten">${esc(b.ten)}<small>${n ? n + ' câu hỏi' : 'Chưa có bộ câu riêng'}</small></span></button>`; }).join('')}</div>`;
  $('#view').querySelectorAll('[data-khoi]').forEach(x => x.onclick = () => { dhKhoi = x.dataset.khoi; veDayHoc(); });
  $('#view').querySelectorAll('[data-bai]').forEach(x => x.onclick = () => { dhBai = x.dataset.bai; chuyen('bai1'); });
  dhGanBannerDo(veDayHoc);
}

/* đầu chung của ba màn trong một bài: nút quay lại, tên, (nút chính bên phải) */
const dhDau = (ve, chuVe, kick, tieuDe, phai) => `<div class="dh-dau"><div class="stack" style="gap:2px"><button type="button" class="linkbtn dh-ve" data-ve="${ve}">← ${chuVe}</button>
  <span class="kick">${kick}</span><h1>${tieuDe}</h1></div>${phai || ''}</div>`;
const dhGanVe = () => $('#view').querySelectorAll('[data-ve]').forEach(x => x.onclick = () => chuyen(x.dataset.ve));

/* ---------- màn một bài: tên bài, slide, nút Luyện tập ---------- */
function veMotBaiGV() {
  const bai = BAI_HOC.theo[dhBai]; if (!bai) return chuyen('day');
  dhKhoi = bai.khoi; dhLuu('o', { bai: dhBai, v: 'bai1' });
  $('#view').innerHTML = `${dhDau('day', 'Các bài', `${TEN_KHOI[bai.khoi]} · Bài ${bai.so}`, esc(bai.ten), '<button type="button" class="btn btn-primary btn-lg dh-luyen" id="dhLuyen">✏️ Luyện tập</button>')}
    <div id="dhSlide" style="width:100%"></div>`;
  dhGanVe();
  $('#dhLuyen').onclick = () => chuyen('luyen');
  XemSlide.ve($('#dhSlide'), bai.slide, BAI_HOC.ten(bai.ma), bai.ma + '.pdf');
}

/* ---------- màn Luyện tập: chọn bộ câu, rồi chọn hình thức ---------- */
function veLuyenTap() {
  const bai = BAI_HOC.theo[dhBai]; if (!bai) return chuyen('day');
  dhKhoi = bai.khoi; dhLuu('o', { bai: dhBai, v: 'luyen' });
  const c = caiDat(), bos = KHO.ds.filter(b => b.khoi === bai.khoi), cau = c.bo ? cauCuaBo(c.bo) : [];
  const soLay = c.cach === 'tay' ? Math.min(c.so, c.tay.length) : Math.min(c.so, cau.length);
  const mo = $('#dhTuy')?.open, giuCuon = $('.dh-cau-chon')?.scrollTop || 0;
  $('#view').innerHTML = `${dhDau('bai1', 'Slide bài học', esc(BAI_HOC.ten(bai.ma)), 'Luyện tập')}
  <div class="card stack" style="width:100%">
    <div class="field" style="margin:0;width:100%"><label for="dhBo">Bộ câu hỏi</label><select id="dhBo">${c.bo ? '' : '<option value="">— Chọn bộ câu hỏi —</option>'}${bos.map(b => `<option value="${b.ma}" ${b.ma === c.bo ? 'selected' : ''}>${esc(b.ten)}${b.ma === bai.bo ? ' (của bài này)' : ''}</option>`).join('')}</select></div>
    <p class="muted" style="margin:0">${!c.bo ? 'Bài này chưa có bộ câu riêng, thầy/cô chọn một bộ.' : `Mỗi lượt lên bảng: ${soLay} câu ${c.cach === 'tay' ? 'chọn tay' : 'ngẫu nhiên'} trong ${cau.length} câu · ${c.giay ? c.giay + ' giây/câu' : 'không tính giờ'}`}</p>
    <details id="dhTuy" class="dh-tuy" ${mo ? 'open' : ''}><summary>⚙ Tùy chỉnh</summary>
      <div class="row" style="align-items:flex-start;width:100%">
        <div class="field" style="flex:1 1 120px;margin:0"><label for="dhSo">Số câu mỗi lượt</label><input id="dhSo" type="number" min="1" max="30" value="${c.so}"></div>
        <div class="field" style="flex:1 1 170px;margin:0"><label for="dhCach">Cách lấy câu</label><select id="dhCach"><option value="ngau" ${c.cach === 'ngau' ? 'selected' : ''}>Ngẫu nhiên</option><option value="tay" ${c.cach === 'tay' ? 'selected' : ''}>Chọn tay</option></select></div>
        <div class="field" style="flex:1 1 170px;margin:0"><label for="dhGiay">Đồng hồ mỗi câu</label><select id="dhGiay">${[0, 15, 20, 30, 45, 60, 90, 120].map(g => `<option value="${g}" ${g === c.giay ? 'selected' : ''}>${g ? g + ' giây' : 'Không tính giờ'}</option>`).join('')}</select></div>
      </div>
      ${c.cach === 'tay' && c.bo ? `<p class="muted" style="margin:8px 0">Đã tích ${c.tay.length} câu.</p><div class="dh-cau-chon">${cau.map((q, i) => `<label><input type="checkbox" data-q="${esc(q.id)}" ${c.tay.includes(q.id) ? 'checked' : ''}><span>${i + 1}. ${esc(q.q)}</span></label>`).join('')}</div>` : ''}
    </details>
  </div>
  <div class="dh-chon2">
    <button type="button" class="dh-hinhthuc" id="dhGiao"><span aria-hidden="true">📌</span><b>Giao bài cho cả lớp tự luyện</b><small>Học sinh làm trên máy của mình</small></button>
    <button type="button" class="dh-hinhthuc chinh" id="dhBang"><span aria-hidden="true">🙋</span><b>Gọi HS lên bảng</b><small>Ghi điểm, chọn theo game, làm bài trên màn chiếu</small></button>
  </div>`;
  const danh = $('.dh-cau-chon'); if (danh) danh.scrollTop = giuCuon;
  dhGanVe();
  const doi = f => { const x = caiDat(); f(x); luuCai(x); veLuyenTap(); };
  $('#dhBo').onchange = e => doi(x => { x.bo = e.target.value; x.tay = []; });
  $('#dhSo').onchange = e => doi(x => { x.so = Math.max(1, Math.min(30, Math.round(+e.target.value) || 5)); });
  $('#dhCach').onchange = e => doi(x => { x.cach = e.target.value; });
  $('#dhGiay').onchange = e => doi(x => { x.giay = +e.target.value; });
  $('#view').querySelectorAll('[data-q]').forEach(k => k.onchange = () => doi(x => { x.tay = k.checked ? [...x.tay, k.dataset.q] : x.tay.filter(i => i !== k.dataset.q); }));
  $('#dhGiao').onclick = nhanh(dhGiaoBai);
  $('#dhBang').onclick = () => { if (!mcKiem(caiDat())) return; gdReset(); chuyen('goihs'); };
}
function mcKiem(c) {
  if (!c.bo || !cauCuaBo(c.bo).length) { toast('Chọn bộ câu hỏi trước.'); return false; }
  if (c.cach === 'tay' && !c.tay.length) { toast('Tích ít nhất một câu hỏi (trong "Tùy chỉnh").'); return false; }
  return true;
}

/* ---------- một em làm bài trên màn chiếu (màn gọi HS ở ghi_diem.js, trò chơi ở tro_goi.js) ---------- */
function dhDoiVang(lop, id) { const b = buoi(lop); b.vang = b.vang.includes(id) ? b.vang.filter(i => i !== id) : [...b.vang, id]; luuBuoi(lop, b); }
/* gọi một em: bốc câu, ghi lượt, vào màn làm bài */
function goiEm(id, lop) {
  const c = caiDat(), h = dhHS.find(x => x.id === id); if (!h || !mcKiem(c)) return;
  const vao = () => {
    dhHuyLuot();
    const b = buoi(lop); if (!b.goi.includes(id)) b.goi.push(id);
    dhLuu('luot', { hs: h.id, ten: h.ten, lop, bai: dhBai, bo: c.bo, giay: c.giay, pha: 'hoi', cau: chonCau(c, b), i: 0, tl: {}, hien: {}, hat: Date.now(), ve: view === 'diem' ? 'diem' : 'goihs' });
    luuBuoi(lop, b); mcMo();
  };
  const cu = dhDoc('luot', null);
  if (cu) return hop('Còn một lượt đang dở', `<p>Bỏ lượt của <b>${esc(cu.ten)}</b> (không lưu điểm) để gọi <b>${esc(h.ten)}</b>?</p>`, 'Bỏ và gọi', vao);
  vao();
}
function chonCau(c, b) {
  const tat = cauCuaBo(c.bo), chua = q => !b.hoi.includes(c.bo + '|' + q.id);
  if (c.cach === 'tay') { const ds = tat.filter(q => c.tay.includes(q.id)); return [...ds.filter(chua), ...ds.filter(q => !chua(q))].slice(0, c.so).map(q => q.id); }
  const moi = CHAM.shuffle(tat.filter(chua)), cu = CHAM.shuffle(tat.filter(q => !chua(q)));
  return [...moi, ...cu].slice(0, c.so).map(q => q.id);
}

/* ---------- màn chiếu: trả lời → điểm → Gửi KQ / Bỏ KQ ---------- */
function mcDong(giuToanMan) { clearInterval(mcDem); TroCau.dung(); dhDongGame(); gdDongBang(); gdBaoDong(); document.querySelector('.mc')?.remove(); document.body.classList.remove('has-stage'); if (!giuToanMan && document.fullscreenElement) document.exitFullscreen().catch(() => {}); }
function mcThoat() { mcDong(true); document.body.style.overflow = ''; gdTab = 'ghi'; chuyen(mcVeDau); }   // đóng màn làm bài, về màn đã gọi em đó
function mcMo() {
  mcDong(true);
  const L = dhDoc('luot', null); if (!L) return;
  dhBai = L.bai; mcVeDau = L.ve || 'goihs'; document.body.style.overflow = 'hidden';
  document.body.insertAdjacentHTML('beforeend', '<div class="mc" role="dialog" aria-modal="true" aria-label="Màn trả lời của học sinh"></div>');
  mcVe();
}
/* đã trả lời xong câu này chưa (câu đã chốt, hoặc đã chọn đủ) */
function mcDaTraLoi(L, q) {
  const r = L.tl[q.id];
  if (L.hien[q.id]) return true;
  if (q.t === 'tf') return q.o.every((_, k) => r?.[k] != null);
  return q.t === 'multi' ? !!r?.length : r != null;
}
function mcVe() {
  clearInterval(mcDem); TroCau.dung();
  const m = document.querySelector('.mc'), L = dhDoc('luot', null); if (!m) return; if (!L) return mcThoat();
  const luu = () => dhLuu('luot', L);
  const cau = L.cau.map(id => KHO.cau(L.bo, id)).filter(Boolean);
  if (L.pha !== 'xong') L.pha = 'hoi';
  if (L.pha === 'hoi' && !cau[L.i]) { L.pha = 'xong'; luu(); }
  const chuaLam = !Object.keys(L.tl).length && !Object.keys(L.hien).length && !L.i;
  const dau = (giua, nut) => `<div class="mc-dau"><div class="mc-ten">${esc(L.ten)}<small>Lớp ${esc(L.lop)} · ${esc(BAI_HOC.ten(L.bai))}</small></div>${giua || ''}${TroCau.o()}
    <button type="button" class="linkbtn" data-mc="full" title="Toàn màn hình" aria-label="Toàn màn hình">⛶</button><button type="button" class="linkbtn" data-mc="an">Tạm ẩn</button>${nut || ''}</div>`;
  const chung = () => {
    m.querySelector('[data-mc="tro"]').onchange = e => { dhLuu('trocau', e.target.value); mcVe(); };
    m.querySelector('[data-mc="an"]').onclick = mcThoat;
    m.querySelector('[data-mc="full"]').onclick = () => document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.().catch(() => {});
  };
  if (L.pha === 'xong') return mcKetQua(m, L, cau, dau, chung);

  const q = cau[L.i], hien = !!L.hien[q.id], r = L.tl[q.id];
  { const b = buoi(L.lop), k = L.bo + '|' + q.id; if (!b.hoi.includes(k)) { b.hoi.push(k); luuBuoi(L.lop, b); } }
  const coDinh = q.t === 'tf' || q.o.some(s => /tất cả|cả 3|cả ba/i.test(s)), idx = q.o.map((_, i) => i), tt = coDinh ? idx : Chung.xaoCoHat(idx, L.hat + ':' + q.id);
  const p = hien ? CHAM.chamCau(q, r) : 0;
  let than;
  if (q.t === 'tf') {
    than = tt.map(k => `<div class="mc-yds"><span>${'abcd'[k]}) ${esc(q.o[k])}</span><span class="row">${[true, false].map(d => {
      const chon = r?.[k] === d, cls = !hien ? (chon ? 'on' : '') : chon ? (d === q.a[k] ? 'good' : 'bad') : d === q.a[k] ? 'missed' : '';
      return `<button type="button" class="opt ds ${cls} ${hien ? 'locked' : ''}" data-tf="${k}" data-d="${+d}" aria-pressed="${chon}" ${hien ? 'disabled' : ''}>${d ? 'Đúng' : 'Sai'}</button>`; }).join('')}</span></div>`).join('');
  } else {
    than = `<div class="mc-opts">${tt.map((k, j) => {
      const chon = q.t === 'mc' ? r === k : !!r?.includes(k), dung = q.t === 'mc' ? q.a === k : q.a.includes(k);
      const cls = !hien ? (chon ? 'on' : '') : chon ? (dung ? 'good' : 'bad') : dung ? 'missed' : '';
      return `<button type="button" class="opt ${q.t === 'multi' ? 'multi' : ''} ${cls} ${hien ? 'locked' : ''}" data-k="${k}" aria-pressed="${chon}" ${hien ? 'disabled' : ''}><span class="mark"></span><span>${'ABCDEF'[j]}. ${q.oimg ? `<img class="anh-chon" src="${q.oimg[k]}" alt="Hình ${'ABCDEF'[j]}">` : esc(q.o[k])}</span></button>`; }).join('')}</div>`;
  }
  const duNut = q.t === 'tf' ? q.o.every((_, k) => r?.[k] != null) : !!r?.length;
  m.innerHTML = `${dau(`<span class="pill">Câu ${L.i + 1}/${cau.length}</span>${L.giay && !hien ? '<span class="mc-dh num" role="timer"></span>' : ''}`,
    `${chuaLam ? '<button type="button" class="linkbtn" data-mc="doi">Chọn em khác</button>' : ''}<button type="button" class="btn mc-ket" data-mc="ket">■ Kết thúc</button>`)}
  <div class="mc-than"><p class="mc-hoi">${esc(q.q)}</p>
    ${[].concat(q.img || []).map((s, i, a) => `${a.length > 1 ? `<small class="anh-so">Hình ${i + 1}</small>` : ''}<img class="anh" src="${s}" alt="Hình ${i + 1} của câu hỏi">`).join('')}
    ${q.table ? `<div class="table-wrap"><table class="table">${q.table.map((h, n) => `<tr>${h.map(o => n ? `<td>${esc(o)}</td>` : `<th>${esc(o)}</th>`).join('')}</tr>`).join('')}</table></div>` : ''}
    ${q.t === 'multi' && !hien ? '<span class="muted">Chọn tất cả đáp án đúng rồi bấm "Trả lời".</span>' : ''}
    ${than}
    <div class="mc-chan">${hien ? `<span class="mc-kq ${p === 1 ? 'ok' : 'no'}" role="status">${p === 1 ? '✓ Đúng!' : r == null ? '✗ Hết giờ' : p > 0 ? '✗ Đúng một phần' : '✗ Chưa đúng'}</span><button type="button" class="btn btn-primary btn-lg" data-mc="tiep">${L.i + 1 < cau.length ? 'Câu tiếp →' : 'Xem điểm →'}</button>`
      : q.t !== 'mc' ? `<button type="button" class="btn btn-primary btn-lg" data-mc="traloi" ${duNut ? '' : 'disabled'}>Trả lời</button>` : ''}</div></div>`;
  chung();
  m.classList.remove('xong');
  TroCau.ve(m, { L, cau, q, luu });
  m.querySelector('[data-mc="doi"]')?.addEventListener('click', () => { dhHuyLuot(); mcThoat(); });
  m.querySelector('[data-mc="ket"]').onclick = () => {
    const ketThuc = () => { const x = dhDoc('luot', null); if (!x) return; x.pha = 'xong'; dhLuu('luot', x); mcVe(); m.scrollTop = 0; };
    const con = cau.filter(c => !mcDaTraLoi(L, c)).length;
    if (!con) return ketThuc();
    hop('Kết thúc bài làm?', `<p>Còn <b>${con} câu</b> chưa trả lời, các câu này tính 0 điểm.</p>`, 'Kết thúc', ketThuc);
  };
  const chot = () => { L.hien[q.id] = 1; delete L.het; luu(); mcVe(); };
  m.querySelectorAll('[data-k]').forEach(x => x.onclick = () => {
    const k = +x.dataset.k;
    if (q.t === 'mc') { L.tl[q.id] = k; return chot(); }
    const v = L.tl[q.id] || []; L.tl[q.id] = v.includes(k) ? v.filter(i => i !== k) : [...v, k]; luu(); mcVe();
  });
  m.querySelectorAll('[data-tf]').forEach(x => x.onclick = () => { L.tl[q.id] = { ...L.tl[q.id], [x.dataset.tf]: x.dataset.d === '1' }; luu(); mcVe(); });
  m.querySelector('[data-mc="traloi"]')?.addEventListener('click', chot);
  const tiep = m.querySelector('[data-mc="tiep"]');
  if (tiep) { tiep.onclick = () => { L.i++; if (L.i >= cau.length) L.pha = 'xong'; luu(); mcVe(); m.scrollTop = 0; }; tiep.focus({ preventScroll: true }); }
  if (L.giay && !hien) {
    if (!L.het || L.hetCau !== q.id) { L.het = Date.now() + L.giay * 1000; L.hetCau = q.id; luu(); }
    const o = m.querySelector('.mc-dh'), dem = () => { const s = Math.max(0, Math.ceil((L.het - Date.now()) / 1000)); o.textContent = s; o.classList.toggle('low', s <= 5); if (!s) { clearInterval(mcDem); chot(); } };
    mcDem = setInterval(dem, 250); dem();
  }
}
function mcKetQua(m, L, cau, dau, chung) {
  const p = cau.map(q => CHAM.chamCau(q, L.tl[q.id])), dung = p.filter(x => x === 1).length, tinh = cau.length ? Math.round(p.reduce((a, x) => a + x, 0) / cau.length * 100) / 10 : 0;   // đúng/sai đúng một phần vẫn có điểm lẻ
  m.innerHTML = `${dau()}<div class="mc-than mc-giua"><span class="kick">Đúng ${dung}/${cau.length} câu</span><div class="mc-diem num">${soDiem(tinh)}</div>
    <div class="mc-chan" style="justify-content:center"><label for="mcNhap" class="muted">Điểm chuyên cần (0-10, sửa được)</label><input id="mcNhap" class="mc-nhap num" type="number" min="0" max="10" step="0.1" value="${L.diem ?? tinh}"></div>
    <div class="mc-chan" style="justify-content:center"><button type="button" class="btn btn-primary btn-lg" data-mc="gui">✓ Gửi KQ</button><button type="button" class="btn btn-ghost btn-lg" data-mc="bo">Bỏ KQ này</button></div></div>`;
  chung();
  m.classList.add('xong');
  TroCau.ve(m, { L, cau, xong: true, luu: () => dhLuu('luot', L) });
  const nutGui = m.querySelector('[data-mc="gui"]'), nutBo = m.querySelector('[data-mc="bo"]');
  m.querySelector('#mcNhap').oninput = e => { L.diem = e.target.value; dhLuu('luot', L); };
  nutBo.onclick = () => hop('Bỏ kết quả này?', `<p>Không lưu điểm của <b>${esc(L.ten)}</b>, em trở lại danh sách.</p>`, 'Bỏ KQ', () => { dhHuyLuot(); mcThoat(); });
  nutGui.onclick = async () => {
    const v = m.querySelector('#mcNhap').value.trim().replace(',', '.'), d = Number(v);
    if (v === '' || !(d >= 0 && d <= 10)) return toast('Điểm phải từ 0 đến 10.');
    nutGui.disabled = nutBo.disabled = true; nutGui.textContent = 'Đang gửi…';   // chống bấm hai lần
    try {
      await goi('gv/diem-lop', { hs_id: L.hs, bai: L.bai, bo: L.bo, so_cau: cau.length, so_dung: dung, diem: Math.round(d * 10) / 10, ly_do: 'Bài trên máy' });
      dhLuu('luot', null);
      toast('Đã gửi điểm chuyên cần của ' + L.ten + '.');
      delete dhDiem[L.lop];
      mcThoat();
    } catch (er) { toast(er.message); nutGui.disabled = nutBo.disabled = false; nutGui.textContent = '✓ Gửi KQ'; if (er.het) { mcDong(); ve(); } }
  };
}

/* Giao bài: có bài (mẫu) trùng bộ + chủ đề + tên thì vào thẳng màn giao, chưa có thì mở màn tạo bài đã điền sẵn */
async function dhGiaoBai() {
  const c = caiDat(), bai = BAI_HOC.theo[dhBai]; if (!c.bo) return toast('Chọn bộ câu hỏi trước.');
  const nhom = c.bo === bai.bo && bai.g ? bai.g : [], ten = `Tin ${bai.khoi} · ${BAI_HOC.ten(bai.ma)}`.slice(0, 120);
  const ds = (await goi('gv/bai-mau')).bai, co = ds.find(m => m.bo === c.bo && m.ten === ten && m.nhom.join() === nhom.join());
  lopGiao = lopDangDay() || null;
  if (co) { mauChon = co.id; mau = null; return chuyen('moi'); }
  mau = { ten, bo: c.bo, nhom: [...nhom], so_cau: 0, so_ds: 0, giay: 45, giay_tf: 90, khong_gio: 0 }; sauTao = 'moi'; chuyen('tao');
}
