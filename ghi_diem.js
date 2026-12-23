/* Ghi điểm: một màn cho mọi điểm trên lớp (bảng diem_lop). Mở từ menu "Ghi điểm" hoặc từ Luyện tập → "Gọi HS lên bảng"
   (khi đó có kèm bài và bộ câu). Gồm: danh sách lớp, bảng chấm của một hay nhiều em, và Sổ điểm (xem, sửa, xoá, xuất Excel).
   Nạp sau day_hoc.js và tro_goi.js, trước gv.js. */
const LY_DO = ['Phát biểu', 'Trả lời miệng', 'Bài trên giấy/bảng', 'Thực hành', 'Ý thức'];
let gdTab = 'ghi', gdNhieu = false;
const gdChon = new Set();
const gdReset = () => { gdNhieu = dhCheDoVang = dhHienGoi = false; gdChon.clear(); };

const gdTrongBai = () => view === 'goihs';
const tatCaLop = () => [...new Set(tq.lop.map(l => l.lop))].sort((a, b) => a.localeCompare(b, 'vi', { numeric: true }));
const khoiCuaLop = l => (tq.lop.find(x => x.lop === l)?.khoi || '8').replace('r', '');
const gdLops = () => gdTrongBai() ? lopCuaKhoi(BAI_HOC.theo[dhBai].khoi) : tatCaLop();
const gdLop = () => { if (gdTrongBai()) return lopDangDay(); const l = dhDoc('lopGhi', ''); return tatCaLop().includes(l) ? l : ''; };
function gdDatLop(l) { if (!l) return; dhLuu('lopGhi', l); dhLuu('lop:' + khoiCuaLop(l), l); }
const lyDoCua = d => d.ly_do || (d.so_cau ? 'Bài trên máy' : '');
const ngayCua = t => new Date(t).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' });
const laHomNay = t => new Date(t).toDateString() === new Date().toDateString();

/* ---------- hai cửa vào ---------- */
function veDiemLop() {   // menu "Ghi điểm"
  $('#view').innerHTML = `<div class="gd-dau"><h1>Ghi điểm</h1><div class="tabs gd-tabs" role="tablist">${[['ghi', 'Ghi điểm'], ['so', 'Sổ điểm']].map(([v, t]) =>
    `<button type="button" class="tab ${gdTab === v ? 'on' : ''}" data-tab="${v}" role="tab" aria-selected="${gdTab === v}">${t}</button>`).join('')}</div></div>
  <div id="${gdTab === 'ghi' ? 'gdThan' : 'gdSo'}" class="stack" style="width:100%"></div>`;
  $('#view').querySelectorAll('[data-tab]').forEach(x => x.onclick = () => { gdTab = x.dataset.tab; gdReset(); veDiemLop(); });
  if (gdTab === 'so') return veSoDiem();
  return gdTai();
}
function veGoiHS() {   // Luyện tập → Gọi HS lên bảng
  const bai = BAI_HOC.theo[dhBai]; if (!bai) return chuyen('day');
  dhKhoi = bai.khoi; dhLuu('o', { bai: dhBai, v: 'goihs' });
  $('#view').innerHTML = `${dhDau('luyen', 'Luyện tập', esc(BAI_HOC.ten(bai.ma)), 'Gọi HS lên bảng')}<div id="gdThan" class="stack" style="width:100%"></div>`;
  dhGanVe();
  return gdTai();
}
async function gdTai() {
  const box = $('#gdThan'); box.innerHTML = '<p class="muted">Đang tải danh sách lớp…</p>';
  await nhanh(async () => { dhHS ||= (await goi('gv/hoc-sinh')).hs; const l = gdLop(); if (l) await napDiem(l); })();
  if (box.isConnected && dhHS) gdVe();
}

/* ---------- danh sách lớp ---------- */
function gdVe() {
  const box = $('#gdThan'); if (!box) return;
  const lop = gdLop(), bu = lop ? buoi(lop) : null, ds = lop ? dsLop(lop) : [], vang = new Set(bu?.vang || []), daGoi = new Set(bu?.goi || []);
  const nay = {};
  for (const d of (dhDiem[lop] || [])) if (laHomNay(d.luc)) (nay[d.hs_id] ||= []).unshift(d.diem);
  const soDaGoi = ds.filter(h => daGoi.has(h.id) && !vang.has(h.id)).length;
  const hien = ds.filter(h => gdNhieu || dhHienGoi || vang.has(h.id) || !daGoi.has(h.id));   // chọn nhiều em (thực hành nhóm) thì hiện cả lớp
  const nhac = dhCheDoVang ? '<b>Đang đánh dấu vắng:</b> bấm tên em vắng (bấm lại để bỏ), xong bấm "Xong".' : gdNhieu ? 'Bấm để chọn các em cùng được một điểm.' : 'Bấm tên một em để ghi điểm.';
  box.innerHTML = `${dhBannerDo()}
  <div class="dh-thanh"><select id="gdLop" class="input" aria-label="Lớp"><option value="">— Chọn lớp —</option>${gdLops().map(l => `<option ${l === lop ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select>
    ${lop ? `<div class="row gd-nut"><button type="button" class="btn btn-ghost" id="gdNhieu" aria-pressed="${gdNhieu}">${gdNhieu ? '✕ Thôi chọn nhiều' : '☑ Chọn nhiều em'}</button><button type="button" class="btn btn-primary" id="gdGame">🎮 Chọn theo Game</button></div>` : ''}</div>
  ${!lop ? '<p class="muted">Chọn lớp đang dạy.</p>' : `
  <p class="muted" style="margin:0">${nhac}</p>
  <div class="dh-hs">${hien.map(h => { const v = vang.has(h.id), g = daGoi.has(h.id), d = nay[h.id] || [], chon = gdChon.has(h.id);
    return `<button type="button" class="dh-em ${v ? 'vang' : g ? 'goi' : ''} ${chon ? 'chon' : ''}" data-em="${h.id}" ${gdNhieu ? `aria-pressed="${chon}"` : ''}><b class="num">${h.stt ?? '–'}</b><span>${esc(h.ten)}</span>${v ? '<i>vắng</i>' : g ? '<i>đã gọi</i>' : ''}${d.length ? `<em class="gd-nay num" title="Điểm hôm nay">${d.slice(-3).map(soDiem).join(' · ')}${d.length > 3 ? '…' : ''}</em>` : ''}</button>`; }).join('') || '<p class="muted">Đã gọi hết lớp. Bấm "Buổi mới" để gọi lại từ đầu.</p>'}</div>
  <div class="dh-phu">
    ${soDaGoi && !gdNhieu ? `<button type="button" class="linkbtn" id="gdHien">${dhHienGoi ? 'Ẩn em đã gọi' : `Hiện em đã gọi (${soDaGoi})`}</button>` : ''}
    <button type="button" class="linkbtn" id="gdVang" aria-pressed="${dhCheDoVang}">${dhCheDoVang ? '✓ Xong' : `Đánh dấu vắng${vang.size ? ` (${vang.size})` : ''}`}</button>
    <button type="button" class="linkbtn" id="gdMoi">↺ Buổi mới</button>
  </div>
  ${gdNhieu && !dhCheDoVang ? `<div class="gd-thanh-chon"><b>Đã chọn ${gdChon.size} em</b><button type="button" class="linkbtn" id="gdHet">${gdChon.size ? 'Bỏ chọn' : 'Chọn cả lớp'}</button><button type="button" class="btn btn-primary" id="gdCham" ${gdChon.size ? '' : 'disabled'}>Chấm điểm</button></div>` : ''}`}`;
  dhGanBannerDo(gdVe);
  $('#gdLop').onchange = nhanh(async e => { const l = e.target.value; if (!l) return; gdDatLop(l); gdReset(); await napDiem(l); gdVe(); });
  if (!lop) return;
  $('#gdGame').onclick = () => dhMoGame(lop);
  $('#gdNhieu').onclick = () => { gdNhieu = !gdNhieu; dhCheDoVang = false; gdChon.clear(); gdVe(); };
  $('#gdVang').onclick = () => { dhCheDoVang = !dhCheDoVang; gdVe(); };
  if ($('#gdHien')) $('#gdHien').onclick = () => { dhHienGoi = !dhHienGoi; gdVe(); };
  if ($('#gdHet')) $('#gdHet').onclick = () => { if (gdChon.size) gdChon.clear(); else ds.forEach(h => vang.has(h.id) || gdChon.add(h.id)); gdVe(); };
  if ($('#gdCham')) $('#gdCham').onclick = () => gdMoBang(ds.filter(h => gdChon.has(h.id)).map(h => h.id), lop);
  $('#gdMoi').onclick = () => hop('Bắt đầu buổi mới?', `<p>Hiện lại mọi em của lớp <b>${esc(lop)}</b> (cả em đã gọi và em vắng). Điểm đã ghi vẫn giữ nguyên.</p>`, 'Buổi mới', () => { luuBuoi(lop, { ngay: homNay(), goi: [], vang: [], hoi: [] }); gdReset(); gdVe(); });
  box.querySelectorAll('[data-em]').forEach(x => x.onclick = () => {
    const id = +x.dataset.em;
    if (dhCheDoVang) { dhDoiVang(lop, id); gdChon.delete(id); return gdVe(); }
    if (vang.has(id)) return toast('Em này đang được đánh dấu vắng.');
    if (gdNhieu) { gdChon.has(id) ? gdChon.delete(id) : gdChon.add(id); const y = scrollY; gdVe(); return scrollTo(0, y); }
    gdMoBang([id], lop);
  });
}

/* ---------- bảng chấm (hộp giữa màn hình; điện thoại: tấm trượt từ dưới) ---------- */
function gdDongBang() { document.querySelector('.gd-nen')?.remove(); if (!document.querySelector('.mc,.dh-game')) document.body.style.overflow = ''; }
function gdKhung(html) {
  gdDongBang(); document.body.style.overflow = 'hidden';
  document.body.insertAdjacentHTML('beforeend', `<div class="gd-nen"><div class="gd-bang" role="dialog" aria-modal="true" aria-labelledby="gdTen" tabindex="-1">${html}</div></div>`);
  const n = document.querySelector('.gd-nen');
  n.onclick = e => { if (e.target === n || e.target.closest('[data-dong]')) gdDongBang(); };
  n.onkeydown = e => { if (e.key === 'Escape') gdDongBang(); };
  n.firstChild.focus();
  return n;
}
const gdDauBang = (ten, phu) => `<div class="gd-bang-dau"><div><b id="gdTen">${ten}</b><small>${phu}</small></div><button type="button" class="modal-x" data-dong aria-label="Đóng">×</button></div>`;
function gdMoBang(ids, lop) {
  const mot = ids.length === 1, h = mot && dhHS.find(x => x.id === ids[0]); if (!ids.length || (mot && !h)) return;
  const cu = mot ? (dhDiem[lop] || []).filter(d => d.hs_id === h.id) : [];
  let lyDo = dhDoc('lydo', LY_DO[0]); if (!LY_DO.includes(lyDo)) lyDo = LY_DO[0];
  const lamBai = mot ? `<button type="button" class="btn ${gdTrongBai() ? 'btn-primary btn-lg' : 'btn-ghost'} gd-lam" data-lam>▶ Làm bài trên màn chiếu</button>` : '';
  const ten = mot ? `<span class="num">${h.stt ?? '–'}</span>. ${esc(h.ten)}` : `${ids.length} học sinh`;
  const phu = mot ? `Lớp ${esc(lop)}` : `Lớp ${esc(lop)} · ${ids.map(i => esc(dhHS.find(x => x.id === i)?.ten.trim().split(/\s+/).pop() || '')).join(', ')}`;
  const n = gdKhung(`${gdDauBang(ten, phu)}
    ${mot ? `<div class="gd-cu">${cu.length ? `<span class="muted">Đã có:</span>${cu.slice(0, 8).map(d => `<span class="gd-diem ${laHomNay(d.luc) ? 'nay' : ''}" title="${esc(lyDoCua(d))}"><b class="num">${soDiem(d.diem)}</b><small>${laHomNay(d.luc) ? 'nay' : ngayCua(d.luc)}</small></span>`).join('')}${cu.length > 8 ? `<span class="muted">+${cu.length - 8}</span>` : ''}` : '<span class="muted">Chưa có điểm nào.</span>'}</div>` : ''}
    ${gdTrongBai() ? lamBai : ''}
    <div class="gd-lydo" role="group" aria-label="Lý do">${LY_DO.map(l => `<button type="button" class="chip ${l === lyDo ? 'on' : ''}" data-ly="${l}" aria-pressed="${l === lyDo}">${l}</button>`).join('')}</div>
    <details class="gd-ghichu"><summary>✎ Ghi chú</summary><input id="gdGhiChu" class="input" maxlength="80" placeholder="Ghi chú ngắn (không bắt buộc)" aria-label="Ghi chú"></details>
    <div class="gd-so" role="group" aria-label="Chấm điểm, bấm là lưu">${Array.from({ length: 11 }, (_, i) => `<button type="button" class="gd-o num" data-d="${i}">${i}</button>`).join('')}</div>
    <form class="gd-le"><label for="gdLe" class="muted">Điểm lẻ</label><input id="gdLe" class="input num" inputmode="decimal" placeholder="8,5" autocomplete="off"><button type="submit" class="btn btn-ghost btn-sm">Lưu</button></form>
    <div class="gd-chan">${gdTrongBai() ? '' : lamBai}${mot ? '<button type="button" class="linkbtn" data-vang>Em vắng</button>' : ''}</div>`);
  n.querySelectorAll('[data-ly]').forEach(x => x.onclick = () => { lyDo = x.dataset.ly; if (lyDo !== 'Ý thức') dhLuu('lydo', lyDo);   /* "Ý thức" không được nhớ, kẻo em sau bị ghi nhầm */n.querySelectorAll('[data-ly]').forEach(y => { y.classList.toggle('on', y === x); y.setAttribute('aria-pressed', y === x); }); });
  let dangGhi = false;   // chống bấm hai lần
  const ghi = async diem => {
    if (dangGhi) return; dangGhi = true;
    const ghiChu = n.querySelector('#gdGhiChu').value.trim();
    try {
      await gdGhi(ids, lop, diem, ghiChu ? `${lyDo}: ${ghiChu}` : lyDo, mot ? h.ten : `${ids.length} em`);
    } catch (e) { dangGhi = false; if (e.het) { gdDongBang(); return ve(); } toast(e.message); }
  };
  n.querySelectorAll('[data-d]').forEach(x => x.onclick = () => ghi(+x.dataset.d));
  n.querySelector('.gd-le').onsubmit = e => {
    e.preventDefault(); const v = n.querySelector('#gdLe').value.trim().replace(',', '.'), d = Number(v);
    if (v === '' || !(d >= 0 && d <= 10)) return toast('Điểm phải từ 0 đến 10.');
    ghi(Math.round(d * 10) / 10);
  };
  n.querySelector('[data-lam]')?.addEventListener('click', () => gdLamBai(h.id, lop));
  n.querySelector('[data-vang]')?.addEventListener('click', () => { const b = buoi(lop); if (!b.vang.includes(h.id)) dhDoiVang(lop, h.id); gdDongBang(); gdVe(); toast('Đã đánh dấu ' + h.ten + ' vắng.'); });
}
async function gdGhi(ids, lop, diem, lyDo, ten) {
  const bai = gdTrongBai() ? dhBai : '';
  const r = await goi('gv/diem-lop', { ...(ids.length > 1 ? { hs: ids } : { hs_id: ids[0] }), bai, bo: '', so_cau: 0, diem, ly_do: lyDo });
  if (dhDiem[lop]) dhDiem[lop].unshift(...r.ds);   // khỏi tải lại cả lớp (tiết kiệm lượt đọc máy chủ)
  gdDongBang(); if (ids.length > 1) { gdNhieu = false; gdChon.clear(); }
  const y = scrollY; gdVe(); scrollTo(0, y);
  gdBao(`Đã ghi <b class="num">${soDiem(diem)}</b> cho <b>${esc(ten)}</b>`, async () => {
    const xoa = r.ds.map(d => d.id);
    await goi('gv/diem-lop/xoa', { ids: xoa });
    if (dhDiem[lop]) dhDiem[lop] = dhDiem[lop].filter(d => !xoa.includes(d.id));
    gdVe(); toast('Đã hoàn tác.');
  });
}
/* thông báo có nút Hoàn tác */
let gdBaoHen = 0;
function gdBaoDong() { clearTimeout(gdBaoHen); document.querySelector('.gd-bao')?.remove(); }
function gdBao(html, hoanTac) {
  gdBaoDong(); document.querySelector('.toast')?.classList.remove('show');   // hai thông báo cùng chỗ thì đè nhau
  document.body.insertAdjacentHTML('beforeend', `<div class="gd-bao" role="status"><span>${html}</span><button type="button">↶ Hoàn tác</button></div>`);
  const b = document.querySelector('.gd-bao'), nut = b.querySelector('button');
  nut.onclick = async () => { nut.disabled = true; clearTimeout(gdBaoHen); try { await hoanTac(); gdBaoDong(); } catch (e) { toast(e.message); nut.disabled = false; } };
  gdBaoHen = setTimeout(gdBaoDong, 8000);
}

/* "Làm bài trên màn chiếu": trong bài thì vào ngay; mở từ menu thì chọn bài và bộ câu (nhớ lần trước) */
function gdLamBai(id, lop) {
  if (gdTrongBai()) { gdDongBang(); return goiEm(id, lop); }
  const h = dhHS.find(x => x.id === id), khoi = khoiCuaLop(lop), bais = BAI_HOC.ds.filter(b => b.khoi === khoi), bos = KHO.ds.filter(b => b.khoi === khoi), cu = dhDoc('baiGhi:' + khoi, {});
  const dau = bais.find(b => b.ma === cu.bai) || bais.find(b => b.bo) || bais[0];
  if (!dau) return toast('Khối này chưa có bài học.');
  const n = gdKhung(`${gdDauBang('Làm bài trên màn chiếu', `${esc(h.ten)} · lớp ${esc(lop)}`)}
    <div class="field" style="margin:0"><label for="gdBai">Bài</label><select id="gdBai">${bais.map(b => `<option value="${b.ma}" ${b === dau ? 'selected' : ''}>${esc(BAI_HOC.ten(b.ma))}</option>`).join('')}</select></div>
    <div class="field" style="margin:0"><label for="gdBo">Bộ câu hỏi</label><select id="gdBo"><option value="">— Chọn bộ câu hỏi —</option>${bos.map(b => `<option value="${b.ma}">${esc(b.ten)}</option>`).join('')}</select></div>
    <button type="button" class="btn btn-primary btn-lg" data-bd>▶ Bắt đầu</button>`);
  const oBai = n.querySelector('#gdBai'), oBo = n.querySelector('#gdBo');
  oBo.value = (cu.bai === dau.ma && cu.bo) || dau.bo || cu.bo || '';
  oBai.onchange = () => { oBo.value = BAI_HOC.theo[oBai.value].bo || oBo.value; };
  n.querySelector('[data-bd]').onclick = () => {
    if (!oBo.value) return toast('Chọn bộ câu hỏi trước.');
    dhBai = oBai.value;
    let c = caiDat(); if (c.bo !== oBo.value) c = { ...c, bo: oBo.value, tay: [], cach: 'ngau' };
    if (!mcKiem(c)) return;
    luuCai(c); dhLuu('baiGhi:' + khoi, { bai: dhBai, bo: c.bo }); gdDongBang(); goiEm(id, lop);
  };
}

/* ---------- Sổ điểm: xem, sửa, xoá, xuất Excel ---------- */
const locDiem = { tu: '', den: '' };
const msTuNgay = s => s ? new Date(s + 'T00:00:00').getTime() : 0, msDenNgay = s => s ? new Date(s + 'T23:59:59.999').getTime() : 0;
function veSoDiem() {
  const lops = tatCaLop(), lop = gdLop();
  $('#gdSo').innerHTML = `<div class="thanh-cong-cu"><select id="dlLop" class="input" aria-label="Lớp"><option value="">— Chọn lớp —</option>${lops.map(l => `<option ${l === lop ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select>
    <label class="muted">Từ ngày <input id="dlTu" type="date" class="input" value="${locDiem.tu}"></label><label class="muted">đến <input id="dlDen" type="date" class="input" value="${locDiem.den}"></label></div>
  <div id="dlBang" style="width:100%"></div>
  <h2>Xuất Excel</h2><div id="xuatBox" class="stack" style="width:100%"></div>`;
  $('#dlLop').onchange = $('#dlTu').onchange = $('#dlDen').onchange = () => { gdDatLop($('#dlLop').value); if (!$('#dlLop').value) dhLuu('lopGhi', null); locDiem.tu = $('#dlTu').value; locDiem.den = $('#dlDen').value; veBangDiemLop(); };
  XuatExcel.ve($('#xuatBox'), lops);
  return veBangDiemLop();
}
async function veBangDiemLop() {
  const box = $('#dlBang'); if (!box) return;
  const lop = $('#dlLop').value;
  if (!lop) { box.innerHTML = '<p class="muted">Chọn lớp để xem điểm đã ghi.</p>'; return; }
  box.innerHTML = '<p class="muted">Đang tải…</p>';
  const q = new URLSearchParams({ lop, tu: msTuNgay(locDiem.tu), den: msDenNgay(locDiem.den) });
  let ds; await nhanh(async () => { ds = (await goi('gv/diem-lop?' + q)).diem; })(); if (!ds || !box.isConnected) return;
  const gioNgay = t => new Date(t).toLocaleString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  const chiTiet = d => [d.bai ? BAI_HOC.ten(d.bai) : '', d.bo ? (KHO.theo[d.bo] ? KHO.tenBo(d.bo) : d.bo) : '', d.so_cau ? `đúng ${d.so_dung}/${d.so_cau}` : ''].filter(Boolean).join(' · ');
  box.innerHTML = ds.length ? `<div class="table-wrap" style="width:100%"><table class="table bang-gv"><thead><tr><th>STT</th><th>Họ và tên</th><th>Thời điểm</th><th>Lý do</th><th>Điểm</th><th></th></tr></thead><tbody>
    ${Chung.sapHS(ds).map(d => `<tr><td class="num">${d.stt ?? '–'}</td><td>${esc(d.ten)}</td><td class="num">${gioNgay(d.luc)}</td><td class="rong">${esc(lyDoCua(d) || '–')}${chiTiet(d) ? `<br><small class="muted">${esc(chiTiet(d))}</small>` : ''}</td>
      <td><input class="input num" type="number" min="0" max="10" step="0.1" value="${d.diem}" data-sua="${d.id}" aria-label="Điểm của ${esc(d.ten)}" style="width:84px;min-height:36px"></td>
      <td><button type="button" class="btn btn-ghost btn-sm" data-xoa="${d.id}">Xoá</button></td></tr>`).join('')}</tbody></table></div>`
    : '<p class="muted">Chưa có điểm nào.</p>';
  box.querySelectorAll('[data-sua]').forEach(x => x.onchange = nhanh(async () => {
    const v = Number(x.value.replace(',', '.'));
    if (x.value === '' || !(v >= 0 && v <= 10)) { toast('Điểm phải từ 0 đến 10.'); return veBangDiemLop(); }
    await goi(`gv/diem-lop/${x.dataset.sua}/sua`, { diem: v }); x.value = Math.round(v * 10) / 10; delete dhDiem[lop]; toast('Đã sửa điểm.');
  }));
  box.querySelectorAll('[data-xoa]').forEach(x => x.onclick = () => { const d = ds.find(i => i.id === +x.dataset.xoa); hop('Xoá điểm này?', `<p>Xoá điểm <b>${soDiem(d.diem)}</b> của <b>${esc(d.ten)}</b> (${gioNgay(d.luc)}).</p>`, 'Xoá', async () => { await goi(`gv/diem-lop/${d.id}/xoa`, {}); delete dhDiem[lop]; toast('Đã xoá.'); veBangDiemLop(); }); });
}
