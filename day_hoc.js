/* Trang giáo viên: Dạy học (chiếu slide, gọi học sinh trả lời trên màn chiếu) và Điểm trên lớp.
   Nạp trước gv.js, dùng chung biến của gv.js ($, esc, goi, ME, tq, view, chuyen, hop, nhanh, mau, mauChon, sauTao).
   Trạng thái buổi học lưu trên máy (localStorage) nên tải lại trang không mất. */
let dhBai = null, dhKhoi = '8', dhHS = null, dhDiem = {}, dhChon = new Set(), lopGiao = null;
let mcDem = 0, mcHen = 0;

const dhLuu = (k, v) => Chung.luu('dh:' + k, v), dhDoc = (k, d) => Chung.doc('dh:' + k, d);
const homNay = () => { const d = new Date(), h = n => String(n).padStart(2, '0'); return `${d.getFullYear()}-${h(d.getMonth() + 1)}-${h(d.getDate())}`; };
const tenGoi = t => { const w = t.trim().split(/\s+/); return w[w.length - 1] + ' ' + t; };   // sắp theo tên gọi (từ cuối)
const soDiem = n => Number(n).toLocaleString('vi-VN', { maximumFractionDigits: 1 });
const ngauNhien = n => Math.floor(Math.random() * n);

/* buổi của một lớp: em đã gọi trong lượt này, em vắng, câu đã hỏi; sang ngày mới thì làm lại từ đầu */
function buoi(lop) {
  const b = dhDoc('buoi:' + lop, null);
  return b && b.ngay === homNay() ? b : { ngay: homNay(), goi: [], vang: [], hoi: [], cho: [] };
}
const luuBuoi = (lop, b) => dhLuu('buoi:' + lop, b);
const caiDat = () => dhDoc('cai:' + dhBai, { bo: BAI_HOC.theo[dhBai].bo, so: 5, cach: 'ngau', tay: [], giay: 0, lop: '' });
const luuCai = c => dhLuu('cai:' + dhBai, c);
function cauCuaBo(bo) {   // bộ của bài thì chỉ lấy đúng chủ đề của bài; bộ khác thì lấy cả bộ
  const bai = BAI_HOC.theo[dhBai];
  return bo === bai.bo ? BAI_HOC.cau(bai) : KHO.theo[bo]?.cau || [];
}
const lopCuaKhoi = k => [...new Set(tq.lop.filter(l => l.khoi === k || (k === '8' && l.khoi === '8r')).map(l => l.lop))].sort((a, b) => a.localeCompare(b, 'vi', { numeric: true }));
const dsLop = lop => dhHS.filter(h => h.lop === lop).sort((a, b) => tenGoi(a.ten).localeCompare(tenGoi(b.ten), 'vi'));
async function napDiem(lop) { dhDiem[lop] = (await goi('gv/diem-lop?lop=' + encodeURIComponent(lop))).diem; return dhDiem[lop]; }

/* ---------- chọn khối, chọn bài ---------- */
function veDayHoc() {
  dhLuu('o', null);
  const dang = dhDoc('luot', null);
  $('#view').innerHTML = `<div class="stack" style="gap:4px"><span class="kick">Trên lớp</span><h1>Dạy học</h1><p class="muted" style="margin:0">Chọn khối, chọn bài để chiếu slide và gọi học sinh trả lời.</p></div>
  ${dang ? `<div class="banner" style="width:100%"><b>Còn một lượt đang dở</b>${esc(dang.ten)} · lớp ${esc(dang.lop)} · ${esc(BAI_HOC.ten(dang.bai))}<div class="row" style="margin-top:8px"><button class="btn btn-primary btn-sm" id="dhTiep">Tiếp tục</button></div></div>` : ''}
  <div class="tabs khoi" role="tablist">${['8', '9'].map(k => `<button type="button" class="tab ${k === dhKhoi ? 'on' : ''}" data-khoi="${k}" role="tab" aria-selected="${k === dhKhoi}">${TEN_KHOI[k]}</button>`).join('')}</div>
  <div class="bh-ds k-${dhKhoi}">${BAI_HOC.ds.filter(b => b.khoi === dhKhoi).map(b => { const n = BAI_HOC.cau(b).length;
    return `<button type="button" class="bh-o" data-bai="${b.ma}"><span class="bh-so">${b.so}</span><span class="bh-ten">${esc(b.ten)}<small>${n ? n + ' câu hỏi' : 'Chưa có bộ câu riêng'}</small></span></button>`; }).join('')}</div>`;
  $('#view').querySelectorAll('[data-khoi]').forEach(x => x.onclick = () => { dhKhoi = x.dataset.khoi; veDayHoc(); });
  $('#view').querySelectorAll('[data-bai]').forEach(x => x.onclick = () => { dhBai = x.dataset.bai; dhChon.clear(); chuyen('bai1'); });
  if (dang) $('#dhTiep').onclick = nhanh(async () => { dhHS ||= (await goi('gv/hoc-sinh')).hs; mcMo(); });
}

/* ---------- trang một bài ---------- */
async function veMotBaiGV() {
  const bai = BAI_HOC.theo[dhBai]; if (!bai) return chuyen('day');
  dhKhoi = bai.khoi; dhLuu('o', { bai: dhBai });
  $('#view').innerHTML = `<div class="row" style="justify-content:space-between;width:100%"><div class="stack" style="gap:4px"><button class="linkbtn" id="dhVe">← Các bài</button>
      <span class="kick">${TEN_KHOI[bai.khoi]} · Bài ${bai.so}</span><h1>${esc(bai.ten)}</h1></div></div>
    <div id="dhSlide" style="width:100%"></div>
    <h2>Bài tập của buổi</h2><div id="dhBt" class="stack" style="width:100%"><p class="muted">Đang tải danh sách lớp…</p></div>`;
  $('#dhVe').onclick = () => chuyen('day');
  XemSlide.ve($('#dhSlide'), bai.slide, BAI_HOC.ten(bai.ma), bai.ma + '.pdf');
  await nhanh(async () => { dhHS ||= (await goi('gv/hoc-sinh')).hs; const c = caiDat(); if (c.lop) await napDiem(c.lop); })();
  if (view !== 'bai1' || !dhHS || !$('#dhBt')) return;
  veBaiTap();
}
function veBaiTap() {
  const box = $('#dhBt'); if (!box) return;
  const bai = BAI_HOC.theo[dhBai], c = caiDat(), lops = lopCuaKhoi(bai.khoi);
  if (c.lop && !lops.includes(c.lop)) c.lop = '';
  const bos = KHO.ds.filter(b => b.khoi === bai.khoi), cau = c.bo ? cauCuaBo(c.bo) : [];
  const bu = c.lop ? buoi(c.lop) : null, daHoi = new Set(bu?.hoi || []), moi = cau.filter(q => !daHoi.has(c.bo + '|' + q.id)).length;
  const ds = c.lop ? dsLop(c.lop) : [], diem = {};
  (dhDiem[c.lop] || []).forEach(d => (diem[d.hs_id] ||= []).push(d.diem));
  const vang = new Set(bu?.vang || []), daGoi = new Set(bu?.goi || []), conLai = ds.filter(h => !vang.has(h.id) && !daGoi.has(h.id)).length;
  [...dhChon].forEach(id => { if (vang.has(id) || !ds.some(h => h.id === id)) dhChon.delete(id); });
  const cho = (bu?.cho || []).map(id => ds.find(h => h.id === id)).filter(Boolean);
  const giuCuon = box.querySelector('.dh-cau-chon')?.scrollTop || 0;
  box.innerHTML = `
  <div class="card stack" style="width:100%">
    <div class="row" style="align-items:flex-start;width:100%">
      <div class="field" style="flex:2 1 260px;margin:0"><label for="dhBo">Bộ câu hỏi</label><select id="dhBo">${c.bo ? '' : '<option value="">— Chọn bộ câu hỏi —</option>'}${bos.map(b => `<option value="${b.ma}" ${b.ma === c.bo ? 'selected' : ''}>${esc(b.ten)}${b.ma === bai.bo ? ' (của bài này)' : ''}</option>`).join('')}</select></div>
      <div class="field" style="flex:1 1 120px;margin:0"><label for="dhSo">Số câu mỗi lượt</label><input id="dhSo" type="number" min="1" max="30" value="${c.so}"></div>
      <div class="field" style="flex:1 1 180px;margin:0"><label for="dhCach">Cách lấy câu</label><select id="dhCach"><option value="ngau" ${c.cach === 'ngau' ? 'selected' : ''}>Ngẫu nhiên</option><option value="tay" ${c.cach === 'tay' ? 'selected' : ''}>Chọn tay</option></select></div>
      <div class="field" style="flex:1 1 150px;margin:0"><label for="dhGiay">Đồng hồ mỗi câu</label><select id="dhGiay">${[0, 15, 20, 30, 45, 60, 90, 120].map(g => `<option value="${g}" ${g === c.giay ? 'selected' : ''}>${g ? g + ' giây' : 'Không tính giờ'}</option>`).join('')}</select></div>
    </div>
    ${!c.bo ? '<p class="muted" style="margin:0">Bài này chưa có bộ câu riêng, thầy/cô chọn một bộ khác.</p>' : `<p class="muted" style="margin:0">${cau.length} câu${bu ? ` · còn ${moi} câu chưa hỏi lớp ${esc(c.lop)} trong buổi` : ''}${c.cach === 'tay' ? ` · đã tích ${c.tay.length} câu, mỗi lượt lấy tối đa ${c.so} câu trong số đã tích (câu chưa hỏi trước)` : ''}</p>`}
    ${c.cach === 'tay' && c.bo ? `<div class="dh-cau-chon">${cau.map((q, i) => `<label><input type="checkbox" data-q="${esc(q.id)}" ${c.tay.includes(q.id) ? 'checked' : ''}><span>${i + 1}. ${esc(q.q)}${daHoi.has(c.bo + '|' + q.id) ? ' <span class="pill">đã hỏi</span>' : ''}</span></label>`).join('')}</div>` : ''}
    <div class="row"><button type="button" class="btn btn-ghost btn-sm" id="dhGiao">📌 Giao bài này cho lớp</button></div>
  </div>
  <div class="card stack" style="width:100%">
    <div class="row" style="align-items:flex-end;width:100%">
      <div class="field" style="flex:1 1 180px;margin:0"><label for="dhLop">Lớp</label><select id="dhLop"><option value="">— Chọn lớp —</option>${lops.map(l => `<option ${l === c.lop ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select></div>
      ${c.lop ? '<button type="button" class="linkbtn" id="dhMoi">↺ Buổi mới</button>' : ''}
    </div>
    ${!c.lop ? '<p class="muted" style="margin:0">Chọn lớp để gọi học sinh.</p>' : `
    <p class="muted" style="margin:0">${ds.length} HS · vắng ${vang.size} · chưa được gọi trong lượt này: ${conLai}</p>
    ${cho.length ? `<div class="banner" style="width:100%"><b>Đang chờ gọi</b>${cho.map(h => esc(h.ten)).join(' · ')}<div class="row" style="margin-top:8px"><button type="button" class="btn btn-primary btn-sm" id="dhCho">Gọi em tiếp theo</button><button type="button" class="linkbtn" id="dhBoCho">Bỏ danh sách chờ</button></div></div>` : ''}
    <div class="row"><button type="button" class="btn btn-primary btn-lg" id="dh1">🎲 Gọi ngẫu nhiên 1 em</button></div>
    <div class="row">
      <span class="row" style="gap:8px"><label for="dhN" class="muted">Số em</label><input id="dhN" class="input" type="number" min="2" max="20" value="3" style="width:80px"><button type="button" class="btn btn-ghost btn-sm" id="dhNn">Gọi ngẫu nhiên N em</button></span>
      <span class="row" style="gap:8px"><label for="dhStt" class="muted">Số thứ tự</label><input id="dhStt" class="input" inputmode="numeric" placeholder="vd 5, 12" style="width:120px"><button type="button" class="btn btn-ghost btn-sm" id="dhGoiStt">Gọi theo số</button></span>
      <button type="button" class="btn btn-ghost btn-sm" id="dhGoiChon" ${dhChon.size ? '' : 'disabled'}>Gọi ${dhChon.size || ''} em đã chọn</button>
    </div>
    <p class="muted" style="margin:0">Bấm vào tên để chọn tay; bấm "Vắng" để loại em đó khỏi buổi.</p>
    <div class="dh-hs">${ds.map((h, i) => `<div class="dh-em ${dhChon.has(h.id) ? 'chon' : ''} ${vang.has(h.id) ? 'vang' : ''}">
      <button type="button" class="ten" data-em="${h.id}" aria-pressed="${dhChon.has(h.id)}" ${vang.has(h.id) ? 'disabled' : ''}><b class="num">${i + 1}</b><span>${esc(h.ten)}</span></button>
      ${diem[h.id] ? `<span class="pill ok num" title="Điểm trên lớp">${diem[h.id].map(soDiem).slice(0, 2).join(' · ')}</span>` : daGoi.has(h.id) ? '<span class="pill">đã gọi</span>' : ''}
      <button type="button" class="vg" data-vang="${h.id}" aria-pressed="${vang.has(h.id)}">Vắng</button></div>`).join('')}</div>`}
  </div>`;
  const danh = box.querySelector('.dh-cau-chon'); if (danh) danh.scrollTop = giuCuon;
  const doi = f => { const x = caiDat(); f(x); luuCai(x); veBaiTap(); };
  $('#dhBo').onchange = e => doi(x => { x.bo = e.target.value; x.tay = []; });
  $('#dhSo').onchange = e => doi(x => { x.so = Math.max(1, Math.min(30, Math.round(+e.target.value) || 5)); });
  $('#dhCach').onchange = e => doi(x => { x.cach = e.target.value; });
  $('#dhGiay').onchange = e => doi(x => { x.giay = +e.target.value; });
  box.querySelectorAll('[data-q]').forEach(k => k.onchange = () => doi(x => { x.tay = k.checked ? [...x.tay, k.dataset.q] : x.tay.filter(i => i !== k.dataset.q); }));
  $('#dhGiao').onclick = nhanh(dhGiaoBai);
  $('#dhLop').onchange = nhanh(async e => { const lop = e.target.value; dhChon.clear(); const x = caiDat(); x.lop = lop; luuCai(x); if (lop) await napDiem(lop); veBaiTap(); });
  if (!c.lop) return;
  $('#dhMoi').onclick = () => hop('Bắt đầu buổi mới?', `<p>Xoá danh sách đã gọi, em vắng và câu đã hỏi của lớp <b>${esc(c.lop)}</b> trên máy này. Điểm đã lưu vẫn giữ nguyên.</p>`, 'Buổi mới', async () => { luuBuoi(c.lop, { ngay: homNay(), goi: [], vang: [], hoi: [], cho: [] }); dhChon.clear(); veBaiTap(); });
  box.querySelectorAll('[data-em]').forEach(x => x.onclick = () => { const id = +x.dataset.em; dhChon.has(id) ? dhChon.delete(id) : dhChon.add(id); veBaiTap(); });
  box.querySelectorAll('[data-vang]').forEach(x => x.onclick = () => { const id = +x.dataset.vang, b = buoi(c.lop); b.vang = b.vang.includes(id) ? b.vang.filter(i => i !== id) : [...b.vang, id]; b.cho = b.cho.filter(i => i !== id); luuBuoi(c.lop, b); veBaiTap(); });
  $('#dh1').onclick = () => goiNgauNhien(1);
  $('#dhNn').onclick = () => goiNgauNhien(Math.max(2, Math.min(20, Math.round(+$('#dhN').value) || 2)));
  $('#dhGoiStt').onclick = () => {
    const so = $('#dhStt').value.split(/[^\d]+/).filter(Boolean).map(Number), em = so.map(n => ds[n - 1]).filter(Boolean);
    if (!em.length || em.length !== so.length) return toast('Số thứ tự từ 1 đến ' + ds.length + '.');
    const v = em.find(h => vang.has(h.id)); if (v) return toast(v.ten + ' đang được đánh dấu vắng.');
    goiEm(em.map(h => h.id), false);
  };
  $('#dhStt').onkeydown = e => { if (e.key === 'Enter') $('#dhGoiStt').click(); };
  $('#dhGoiChon').onclick = () => goiEm(ds.filter(h => dhChon.has(h.id)).map(h => h.id), false);
  if ($('#dhCho')) { $('#dhCho').onclick = () => { const b = buoi(c.lop); goiEm(b.cho, false); }; $('#dhBoCho').onclick = () => { const b = buoi(c.lop); b.cho = []; luuBuoi(c.lop, b); veBaiTap(); }; }
}
/* Ngẫu nhiên: không gọi lại em đã gọi cho đến khi hết lượt; trong số còn lại, ưu tiên em chưa có điểm trên lớp */
function chonNgauNhien(lop, n) {
  const b = buoi(lop), coDiem = new Set((dhDiem[lop] || []).map(d => d.hs_id)), ra = [];
  const coMat = dsLop(lop).filter(h => !b.vang.includes(h.id)).map(h => h.id);
  let het = false;
  while (ra.length < Math.min(n, coMat.length)) {
    let con = coMat.filter(id => !b.goi.includes(id) && !ra.includes(id));
    if (!con.length) { b.goi = []; het = true; con = coMat.filter(id => !ra.includes(id)); }
    const uu = con.filter(id => !coDiem.has(id)), tu = uu.length ? uu : con;
    ra.push(tu[ngauNhien(tu.length)]);
  }
  luuBuoi(lop, b);
  return { ra, het };
}
function goiNgauNhien(n) {
  const c = caiDat(); if (!mcKiem(c)) return;
  const { ra, het } = chonNgauNhien(c.lop, n);
  if (!ra.length) return toast('Không còn em nào có mặt.');
  if (het) toast('Đã gọi hết lớp, bắt đầu lượt mới.');
  goiEm(ra, true);
}
function mcKiem(c) {
  if (!c.bo || !cauCuaBo(c.bo).length) { toast('Chọn bộ câu hỏi trước.'); return false; }
  if (c.cach === 'tay' && !c.tay.length) { toast('Tích ít nhất một câu hỏi.'); return false; }
  return true;
}
function goiEm(ids, quay) {
  const c = caiDat(); if (!mcKiem(c) || !ids.length) return;
  const [dau, ...sau] = ids, h = dhHS.find(x => x.id === dau), b = buoi(c.lop);
  b.cho = sau; if (!b.goi.includes(dau)) b.goi.push(dau); luuBuoi(c.lop, b); dhChon.clear();
  dhLuu('luot', { hs: h.id, ten: h.ten, lop: c.lop, bai: dhBai, bo: c.bo, giay: c.giay, pha: quay ? 'quay' : 'goi', cau: [], i: 0, tl: {}, hien: {} });
  mcMo();
}
function chonCau(c, b) {
  const tat = cauCuaBo(c.bo), chua = q => !b.hoi.includes(c.bo + '|' + q.id);
  if (c.cach === 'tay') { const ds = tat.filter(q => c.tay.includes(q.id)); return [...ds.filter(chua), ...ds.filter(q => !chua(q))].slice(0, c.so).map(q => q.id); }
  const moi = CHAM.shuffle(tat.filter(chua)), cu = CHAM.shuffle(tat.filter(q => !chua(q)));
  return [...moi, ...cu].slice(0, c.so).map(q => q.id);
}

/* ---------- màn chiếu: gọi tên → trả lời → điểm ---------- */
function mcDong() { clearInterval(mcDem); clearTimeout(mcHen); document.querySelector('.mc')?.remove(); document.body.style.overflow = ''; if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); }
function mcThoat() { mcDong(); if (view === 'bai1') veBaiTap(); else if (view === 'day') veDayHoc(); }
function mcMo() {
  mcDong();
  const L = dhDoc('luot', null); if (!L) return;
  dhBai = L.bai; document.body.style.overflow = 'hidden';
  document.body.insertAdjacentHTML('beforeend', '<div class="mc" role="dialog" aria-modal="true" aria-label="Màn trả lời của học sinh"></div>');
  mcVe();
}
function mcVe() {
  clearInterval(mcDem); clearTimeout(mcHen);
  const m = document.querySelector('.mc'), L = dhDoc('luot', null); if (!m || !L) return mcThoat();
  const luu = () => dhLuu('luot', L);
  const dau = (giua) => `<div class="mc-dau"><div class="mc-ten">${esc(L.ten)}<small>Lớp ${esc(L.lop)} · ${esc(BAI_HOC.ten(L.bai))}</small></div>${giua || ''}
    <button type="button" class="linkbtn" data-mc="full">⛶ Toàn màn hình</button><button type="button" class="linkbtn" data-mc="dong">✕ Thu lại</button></div>`;
  const chung = () => {
    m.querySelector('[data-mc="dong"]').onclick = mcThoat;
    m.querySelector('[data-mc="full"]').onclick = () => document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.().catch(() => {});
  };
  const batDau = () => {
    const c = caiDat(), b = buoi(L.lop);
    L.cau = chonCau(c, b); L.i = 0; L.tl = {}; L.hien = {}; L.pha = 'hoi'; L.hat = Date.now(); L.diem = null; luu(); mcVe();
  };
  if (L.pha === 'quay' || L.pha === 'goi') {
    const ten = dsLop(L.lop).filter(h => !buoi(L.lop).vang.includes(h.id)).map(h => h.ten);
    m.innerHTML = `<div class="mc-than mc-giua"><span class="kick">Lớp ${esc(L.lop)} · mời em</span><div class="mc-quay" aria-live="polite"></div>
      <div class="mc-chan" style="justify-content:center;visibility:hidden"><button type="button" class="btn btn-primary btn-lg" data-mc="bd">Bắt đầu trả lời</button><button type="button" class="btn btn-ghost" data-mc="vang">Em vắng</button><button type="button" class="linkbtn" data-mc="dong">Thu lại</button></div></div>`;
    const o = m.querySelector('.mc-quay'), chan = m.querySelector('.mc-chan');
    const xong = () => { o.textContent = L.ten; o.classList.add('xong'); chan.style.visibility = 'visible'; chan.querySelector('[data-mc="bd"]').focus(); L.pha = 'goi'; luu(); };
    m.querySelector('[data-mc="dong"]').onclick = mcThoat;
    m.querySelector('[data-mc="bd"]').onclick = batDau;
    m.querySelector('[data-mc="vang"]').onclick = () => {
      const b = buoi(L.lop); b.vang.push(L.hs); b.goi = b.goi.filter(i => i !== L.hs); luuBuoi(L.lop, b); dhLuu('luot', null);
      if (L.pha !== 'goi') return mcThoat();
      if (b.cho.length) { toast('Đã đánh dấu vắng.'); mcThoat(); goiEm(b.cho, true); } else { toast('Đã đánh dấu vắng.'); mcThoat(); goiNgauNhien(1); }
    };
    if (L.pha === 'quay' && ten.length > 1 && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      let k = 0;
      const buoc = () => { if (!o.isConnected) return; if (++k > 22) return xong(); o.textContent = ten[ngauNhien(ten.length)]; mcHen = setTimeout(buoc, 50 + k * k * 0.6); };
      buoc();
    } else xong();
    return;
  }
  const cau = L.cau.map(id => KHO.cau(L.bo, id)).filter(Boolean);
  if (L.pha === 'hoi' && !cau[L.i]) { L.pha = 'xong'; luu(); }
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
  m.innerHTML = `${dau(`<span class="pill">Câu ${L.i + 1}/${cau.length}</span>${L.giay && !hien ? '<span class="mc-dh num" role="timer"></span>' : ''}`)}
  <div class="mc-than"><p class="mc-hoi">${esc(q.q)}</p>
    ${q.img ? `<img class="anh" src="${q.img}" alt="Hình của câu hỏi">` : ''}
    ${q.table ? `<div class="table-wrap"><table class="table">${q.table.map((h, n) => `<tr>${h.map(o => n ? `<td>${esc(o)}</td>` : `<th>${esc(o)}</th>`).join('')}</tr>`).join('')}</table></div>` : ''}
    ${q.t === 'multi' && !hien ? '<span class="muted">Chọn tất cả đáp án đúng rồi bấm "Trả lời".</span>' : ''}
    ${than}
    <div class="mc-chan">${hien ? `<span class="mc-kq ${p === 1 ? 'ok' : 'no'}" role="status">${p === 1 ? '✓ Đúng!' : r == null ? '✗ Hết giờ' : p > 0 ? '✗ Đúng một phần' : '✗ Chưa đúng'}</span><button type="button" class="btn btn-primary btn-lg" data-mc="tiep">${L.i + 1 < cau.length ? 'Câu tiếp →' : 'Xem điểm →'}</button>`
      : q.t !== 'mc' ? `<button type="button" class="btn btn-primary btn-lg" data-mc="traloi" ${duNut ? '' : 'disabled'}>Trả lời</button>` : ''}</div></div>`;
  chung();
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
  const p = cau.map(q => CHAM.chamCau(q, L.tl[q.id])), dung = p.filter(x => x === 1).length, tinh = cau.length ? Math.round(p.reduce((a, x) => a + x, 0) / cau.length * 100) / 10 : 0;
  const cho = buoi(L.lop).cho;
  m.innerHTML = `${dau()}<div class="mc-than mc-giua"><span class="kick">Đúng hoàn toàn ${dung}/${cau.length} câu</span><div class="mc-diem num">${soDiem(tinh)}</div>
    <div class="mc-chan" style="justify-content:center"><label for="mcNhap" class="muted">Điểm ghi sổ (0-10)</label><input id="mcNhap" class="mc-nhap num" type="number" min="0" max="10" step="0.1" value="${L.diem ?? tinh}"></div>
    <div class="mc-chan" style="justify-content:center"><button type="button" class="btn btn-primary btn-lg" data-mc="luu">Lưu điểm${cho.length ? ' và gọi em tiếp' : ''}</button><button type="button" class="linkbtn" data-mc="bo">Không lưu</button></div></div>`;
  chung();
  const ket = () => { dhLuu('luot', null); const b = buoi(L.lop); if (b.cho.length) goiEm(b.cho, false); else mcThoat(); };
  m.querySelector('#mcNhap').oninput = e => { L.diem = e.target.value; dhLuu('luot', L); };
  m.querySelector('[data-mc="bo"]').onclick = ket;
  m.querySelector('[data-mc="luu"]').onclick = async e => {
    const v = m.querySelector('#mcNhap').value.trim().replace(',', '.'), d = Number(v);
    if (v === '' || !(d >= 0 && d <= 10)) return toast('Điểm phải từ 0 đến 10.');
    const nut = e.currentTarget; nut.disabled = true;
    try {
      await goi('gv/diem-lop', { hs_id: L.hs, bai: L.bai, bo: L.bo, so_cau: cau.length, so_dung: dung, diem: Math.round(d * 10) / 10 });
      toast('Đã lưu điểm cho ' + L.ten + '.');
      await napDiem(L.lop).catch(() => {});
      ket();
    } catch (er) { toast(er.message); nut.disabled = false; if (er.het) { mcDong(); ve(); } }
  };
}

/* Giao bài: có bài (mẫu) trùng bộ + chủ đề + tên thì vào thẳng màn giao, chưa có thì mở màn tạo bài đã điền sẵn */
async function dhGiaoBai() {
  const c = caiDat(), bai = BAI_HOC.theo[dhBai]; if (!c.bo) return toast('Chọn bộ câu hỏi trước.');
  const nhom = c.bo === bai.bo && bai.g ? bai.g : [], ten = `Tin ${bai.khoi} · ${BAI_HOC.ten(bai.ma)}`.slice(0, 120);
  const ds = (await goi('gv/bai-mau')).bai, co = ds.find(m => m.bo === c.bo && m.ten === ten && m.nhom.join() === nhom.join());
  lopGiao = c.lop || null;
  if (co) { mauChon = co.id; mau = null; return chuyen('moi'); }
  mau = { ten, bo: c.bo, nhom: [...nhom], so_cau: 0, so_ds: 0, giay: 45, giay_tf: 90, khong_gio: 0 }; sauTao = 'moi'; chuyen('tao');
}

/* ---------- điểm trên lớp: xem, sửa, xoá, xuất Excel ---------- */
const locDiem = { lop: '', tu: '', den: '' };
async function veDiemLop() {
  const lops = [...new Set(tq.lop.map(l => l.lop))].sort((a, b) => a.localeCompare(b, 'vi', { numeric: true }));
  if (!locDiem.lop) locDiem.lop = dhDoc('lopDiem', '');
  if (!lops.includes(locDiem.lop)) locDiem.lop = '';
  $('#view').innerHTML = `<div class="stack" style="gap:4px"><span class="kick">Trên lớp</span><h1>Điểm trên lớp</h1></div>
  <div class="thanh-cong-cu"><select id="dlLop" class="input" aria-label="Lớp"><option value="">— Chọn lớp —</option>${lops.map(l => `<option ${l === locDiem.lop ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select>
    <label class="muted">Từ ngày <input id="dlTu" type="date" class="input" value="${locDiem.tu}"></label><label class="muted">đến <input id="dlDen" type="date" class="input" value="${locDiem.den}"></label></div>
  <div id="dlBang" style="width:100%"></div>
  <h2>Xuất Excel</h2><div id="xuatBox" class="stack" style="width:100%"></div>`;
  const doi = () => { locDiem.lop = $('#dlLop').value; locDiem.tu = $('#dlTu').value; locDiem.den = $('#dlDen').value; dhLuu('lopDiem', locDiem.lop); veBangDiemLop(); };
  $('#dlLop').onchange = $('#dlTu').onchange = $('#dlDen').onchange = doi;
  XuatExcel.ve($('#xuatBox'), lops);
  veBangDiemLop();
}
const msTuNgay = s => s ? new Date(s + 'T00:00:00').getTime() : 0, msDenNgay = s => s ? new Date(s + 'T23:59:59.999').getTime() : 0;
async function veBangDiemLop() {
  const box = $('#dlBang'); if (!box) return;
  if (!locDiem.lop) { box.innerHTML = '<p class="muted">Chọn lớp để xem điểm đã chấm.</p>'; return; }
  box.innerHTML = '<p class="muted">Đang tải…</p>';
  const q = new URLSearchParams({ lop: locDiem.lop, tu: msTuNgay(locDiem.tu), den: msDenNgay(locDiem.den) });
  let ds; await nhanh(async () => { ds = (await goi('gv/diem-lop?' + q)).diem; })(); if (!ds || !box.isConnected) return;
  const gioNgay = t => new Date(t).toLocaleString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  box.innerHTML = ds.length ? `<div class="table-wrap" style="width:100%"><table class="table bang-gv"><thead><tr><th>Thời điểm</th><th>Họ và tên</th><th>Bài</th><th>Đúng</th><th>Điểm</th><th></th></tr></thead><tbody>
    ${ds.map(d => `<tr><td class="num">${gioNgay(d.luc)}</td><td>${esc(d.ten)}</td><td class="rong">${esc(BAI_HOC.ten(d.bai))}</td><td class="num">${d.so_dung}/${d.so_cau}</td>
      <td><input class="input num" type="number" min="0" max="10" step="0.1" value="${d.diem}" data-sua="${d.id}" aria-label="Điểm của ${esc(d.ten)}" style="width:84px;min-height:36px"></td>
      <td><button type="button" class="btn btn-ghost btn-sm" data-xoa="${d.id}">Xoá</button></td></tr>`).join('')}</tbody></table></div>`
    : '<p class="muted">Chưa có điểm nào.</p>';
  box.querySelectorAll('[data-sua]').forEach(x => x.onchange = nhanh(async () => {
    const v = Number(x.value.replace(',', '.'));
    if (x.value === '' || !(v >= 0 && v <= 10)) { toast('Điểm phải từ 0 đến 10.'); return veBangDiemLop(); }
    await goi(`gv/diem-lop/${x.dataset.sua}/sua`, { diem: v }); x.value = Math.round(v * 10) / 10; delete dhDiem[locDiem.lop]; toast('Đã sửa điểm.');
  }));
  box.querySelectorAll('[data-xoa]').forEach(x => x.onclick = () => { const d = ds.find(i => i.id === +x.dataset.xoa); hop('Xoá điểm này?', `<p>Xoá điểm <b>${soDiem(d.diem)}</b> của <b>${esc(d.ten)}</b> (${gioNgay(d.luc)}).</p>`, 'Xoá', async () => { await goi(`gv/diem-lop/${d.id}/xoa`, {}); delete dhDiem[locDiem.lop]; toast('Đã xoá.'); veBangDiemLop(); }); });
}
