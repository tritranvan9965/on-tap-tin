/* Trang giáo viên: giao bài, xem ai đã làm / chưa, điểm, câu sai nhiều, xuất CSV, cho làm lại. */
const { $, esc, so, gio, goi } = Chung;
const TEN_KHOI = KHO.TEN_KHOI;
const TT = { da_nop: 'Đã nộp', dang_lam: 'Đang làm', chua_lam: 'Chưa làm' };
let ME = null, view = 'bai', kyLoc = '', tq = null, dsBai = null, ct = null, mau = null;
const tenKy = bo => KHO.KY[KHO.theo[bo]?.ky] || '';
const nhanh = fn => async (...a) => { try { return await fn(...a); } catch (e) { if (e.het) return ve(); toast(e.message); } };

async function khoiDong() {
  ME = await Chung.khoiPhuc(); if (ME && ME.vai !== 'gv') { Chung.dangXuat(); ME = null; }
  document.querySelectorAll('.tlink').forEach(a => a.onclick = e => { e.preventDefault(); mau = null; chuyen(a.dataset.v); document.body.classList.remove('menu-open'); });
  $('#outBtn').onclick = () => { Chung.dangXuat(); ME = null; ve(); };
  ve();
}
function chuyen(v) { view = v; ve(); scrollTo(0, 0); }
async function ve() {
  const ok = ME && !ME.doi_mk;
  document.querySelectorAll('.tlink').forEach(a => a.classList.toggle('on', a.dataset.v === (view === 'ct' ? 'bai' : view)));
  $('#nav').hidden = !ok; $('#menuBtn').hidden = !ok; $('#outBtn').hidden = !ME;
  if (!ME) return Chung.veDangNhap($('#view'), { kick: 'Giáo viên', tieuDe: 'Trang giáo viên', mota: 'Giao bài, xem kết quả ôn tập và bài học.', nhanTk: 'Tên đăng nhập giáo viên', vai: 'gv' }, n => { ME = n; view = 'bai'; ve(); });
  if (ME.doi_mk) return Chung.veDoiMk($('#view'), true, () => { ME.doi_mk = false; ve(); });
  await nhanh(async () => { tq ||= await goi('gv/tong-quan'); })();
  if (!tq) return;
  if (view === 'moi') return veFormBai('moi');
  if (view === 'sua' || view === 'giao-lai') return veFormBai(view);
  if (view === 'hs') return veHocSinh();
  if (view === 'tk') { $('#view').innerHTML = '<div class="stack"><h1>Tài khoản</h1><p class="muted">Tên đăng nhập: ' + esc(ME.tk) + '</p></div><div id="mkBox" style="width:100%"></div>'; return Chung.veDoiMk($('#mkBox'), false, () => chuyen('bai')); }
  if (view === 'ct') return veChiTiet();
  return veDanhSach();
}
function hop(tieu, html, nutOk, khiOk) {
  $('#hop-t').textContent = tieu; $('#hop-b').innerHTML = html; $('#hop-ok').textContent = nutOk;
  $('#hop-ok').onclick = nhanh(async () => { await khiOk(); closeModal('hop'); }); openModal('hop');
}

/* ---------- danh sách bài đã giao ---------- */
async function veDanhSach() {
  $('#view').innerHTML = '<div class="stack"><span class="kick">Ôn tập Tin học</span><h1>Bài đã giao</h1></div><p class="muted">Đang tải…</p>';
  await nhanh(async () => { dsBai = (await goi('gv/bai-giao')).bai; })(); if (!dsBai) return;
  const kyCo = [...new Set(dsBai.map(b => KHO.theo[b.bo]?.ky).filter(Boolean))], hien = dsBai.filter(b => !kyLoc || KHO.theo[b.bo]?.ky === kyLoc);
  $('#view').innerHTML = `
  <div class="row" style="justify-content:space-between;width:100%"><div class="stack" style="gap:4px"><span class="kick">Ôn tập Tin học</span><h1>Bài đã giao</h1></div>
    <div class="row">${kyCo.length > 1 ? `<select id="kyLoc" class="input" style="width:auto" aria-label="Lọc theo kỳ"><option value="">Mọi kỳ</option>${Object.keys(KHO.KY).filter(k => kyCo.includes(k)).map(k => `<option value="${k}" ${k === kyLoc ? 'selected' : ''}>${KHO.KY[k]}</option>`).join('')}</select>` : ''}<button class="btn btn-primary" id="moi">+ Giao bài mới</button></div></div>
  ${hien.length ? `<div class="table-wrap" style="width:100%"><table class="table bang-gv"><thead><tr><th>Bài</th><th>Bộ câu</th><th>Hạn</th><th>Đã nộp / nhận</th><th>Đang làm</th><th></th></tr></thead><tbody>
  ${hien.map(b => `<tr><td class="rong"><b>${esc(b.tieu_de)}</b>${b.trang_thai === 'dong' ? ' <span class="pill no">Đã đóng</span>' : ''}</td><td>${esc(tenKy(b.bo))} · ${esc(TEN_KHOI[b.khoi])}${b.so_cau ? ' · ' + b.so_cau + ' câu' : ' · cả chủ đề'}</td>
    <td class="${b.han && Date.now() > b.han ? 'chu-do' : ''}">${b.han ? gio(b.han) : 'không hạn'}</td><td class="num">${b.n_nop}/${b.n_nhan}</td><td class="num">${b.n_dang}</td>
    <td><button class="btn btn-ghost btn-sm" data-ct="${b.id}">Xem kết quả</button></td></tr>`).join('')}</tbody></table></div>`
    : '<div class="banner" style="width:100%"><b>Chưa giao bài nào</b>Bấm "Giao bài mới" để chọn bộ câu, lớp nhận và hạn nộp. Học sinh chỉ làm được các bài đã giao.</div>'}`;
  const kl = $('#kyLoc'); if (kl) kl.onchange = () => { kyLoc = kl.value; veDanhSach(); };
  $('#moi').onclick = () => { mau = null; chuyen('moi'); };
  document.querySelectorAll('[data-ct]').forEach(b => b.onclick = () => { ct = { id: +b.dataset.ct }; chuyen('ct'); });
}

/* ---------- giao bài mới / sửa / giao lại ---------- */
function veFormBai(che) {
  const g = mau || { tieu_de: '', bo: (tq.bo.find(b => b.khoi === '8') || tq.bo[0]).ma, nhom: [], so_cau: 20, so_ds: 0, so_lan: 2, han: Date.now() + 3 * 864e5, cach_tinh: 'cao', dich: { lop: [], khoi: [], hs: [] } };
  const tieu = che === 'sua' ? 'Sửa bài giao' : che === 'giao-lai' ? 'Giao lại bài' : 'Giao bài mới';
  const dtl = t => { if (!t) return ''; const d = new Date(t - new Date(t).getTimezoneOffset() * 6e4); return d.toISOString().slice(0, 16); };
  const gbo = tq.bo.find(b => b.ma === g.bo) || tq.bo[0];
  const hsChon = new Map((g.dich.hs || []).map(id => [id, (tq.hsTen && tq.hsTen[id]) || '#' + id]));
  $('#view').innerHTML = `
  <div class="stack" style="gap:4px"><span class="kick">${che === 'giao-lai' ? 'Bài mới, cùng bộ câu với "' + esc(mau.goc) + '"' : 'Ôn tập Tin học'}</span><h1>${tieu}</h1></div>
  <form class="card" id="fb" style="width:100%">
    <div class="field"><label for="tt">Tên bài</label><input id="tt" maxlength="120" value="${esc(g.tieu_de)}" placeholder="vd: Ôn tập Tin 8 · Bài 1 đến 3"></div>
    <div class="row" style="align-items:flex-start;width:100%">
      <div class="field" style="flex:1 1 160px"><label for="kh">Khối</label><select id="kh">${Object.entries(TEN_KHOI).filter(([k]) => tq.bo.some(b => b.khoi === k)).map(([k, v]) => `<option value="${k}" ${gbo.khoi === k ? 'selected' : ''}>${v}</option>`).join('')}</select></div>
      <div class="field" style="flex:1 1 160px"><label for="ky">Kỳ / loại bài</label><select id="ky"></select></div>
      <div class="field" style="flex:2 1 260px"><label for="bo">Bộ câu hỏi</label><select id="bo"></select></div>
    </div>
    <div class="field"><label>Chủ đề / bài (không chọn = tất cả)</label><div class="chon-lop" id="cd"></div></div>
    <div class="row" style="align-items:flex-start;width:100%">
      <div class="field" style="flex:1 1 180px"><label for="sc">Số câu trắc nghiệm (0 = lấy hết câu của chủ đề đã chọn)</label><input id="sc" type="number" min="0" max="100" value="${g.so_cau}"></div>
      <div class="field" style="flex:1 1 180px"><label for="sd">Số câu đúng/sai (chỉ khi số câu &gt; 0, Tin 9)</label><input id="sd" type="number" min="0" max="20" value="${g.so_ds}"></div>
      <div class="field" style="flex:1 1 140px"><label for="sl">Số lần được làm</label><input id="sl" type="number" min="1" max="20" value="${g.so_lan}"></div>
    </div>
    <div class="row" style="align-items:flex-start;width:100%">
      <div class="field" style="flex:1 1 220px"><label for="han">Hạn nộp (bỏ trống = không hạn)</label><input id="han" type="datetime-local" value="${dtl(g.han)}"></div>
      <div class="field" style="flex:1 1 220px"><label for="ct">Điểm tính theo</label><select id="ct"><option value="cao" ${g.cach_tinh === 'cao' ? 'selected' : ''}>Lần làm cao nhất</option><option value="cuoi" ${g.cach_tinh === 'cuoi' ? 'selected' : ''}>Lần làm cuối</option><option value="dau" ${g.cach_tinh === 'dau' ? 'selected' : ''}>Lần làm đầu tiên</option></select></div>
    </div>
    <div class="field"><label>Lớp nhận bài (chỉ hiện HS đúng bộ câu đã chọn)</label><div class="chon-lop" id="lop"></div></div>
    <div class="field"><label for="tim">Hoặc chọn riêng từng học sinh</label><input id="tim" placeholder="gõ tên hoặc tên đăng nhập để tìm" autocomplete="off"><div id="goiY" class="chon-lop" style="margin-top:6px"></div><div id="chips" class="row"></div></div>
    <p class="muted" id="nhan"></p>
    <div class="row"><button class="btn btn-primary" type="submit">${che === 'sua' ? 'Lưu thay đổi' : 'Giao bài'}</button><button class="linkbtn" type="button" id="huy">Huỷ</button></div>
  </form>`;
  const cdBox = $('#cd'), lopBox = $('#lop'), kh = $('#kh'), kyS = $('#ky'), boS = $('#bo');
  const boDangChon = () => tq.bo.find(b => b.ma === boS.value);
  const veKy = (ky) => { const ks = Object.keys(KHO.KY).filter(k => tq.bo.some(b => b.khoi === kh.value && b.ky === k)); kyS.innerHTML = ks.map(k => `<option value="${k}" ${k === ky ? 'selected' : ''}>${KHO.KY[k]}</option>`).join(''); };
  const veBo = (ma) => { boS.innerHTML = tq.bo.filter(b => b.khoi === kh.value && b.ky === kyS.value).map(b => `<option value="${b.ma}" ${b.ma === ma ? 'selected' : ''}>${esc(b.ten)} (${b.so_cau} câu)</option>`).join(''); };
  veKy(gbo.ky); veBo(gbo.ma);
  const veChuDe = () => { const b = boDangChon(); cdBox.innerHTML = b ? b.chu_de.map(x => `<label><input type="checkbox" value="${x}" ${g.nhom.includes(x) && b.ma === g.bo ? 'checked' : ''}> ${esc(KHO.tenChuDe(b.ma, x))}</label>`).join('') : ''; };
  const veLop = () => {
    const k = kh.value, ds = tq.lop.filter(l => l.khoi === k);
    lopBox.innerHTML = (k === '8r' ? `<label><input type="checkbox" data-nhom value="8r" ${(g.dich.khoi || []).includes('8r') ? 'checked' : ''}> Cả nhóm Tin 8 rút gọn (${ds.reduce((a, l) => a + l.n, 0)} HS)</label>` : '') +
      ds.map(l => `<label><input type="checkbox" data-lop value="${esc(l.lop)}" ${(g.dich.lop || []).includes(l.lop) ? 'checked' : ''}> ${esc(l.lop)} <span class="muted">(${l.n})</span></label>`).join('') || '<span class="muted">Chưa có HS nào thuộc bộ câu này.</span>';
    capNhat();
  };
  const capNhat = () => { const n = [...lopBox.querySelectorAll('[data-lop]:checked')].reduce((a, c) => a + (tq.lop.find(l => l.lop === c.value && l.khoi === kh.value)?.n || 0), 0); $('#nhan').textContent = `Đã chọn ${lopBox.querySelectorAll(':checked').length} lớp/nhóm (khoảng ${n} HS theo lớp) và ${hsChon.size} HS riêng lẻ.`; };
  const veChips = () => { $('#chips').innerHTML = [...hsChon].map(([id, t]) => `<span class="chip">${esc(t)}<button type="button" data-bo="${id}" aria-label="Bỏ">×</button></span>`).join(''); document.querySelectorAll('[data-bo]').forEach(b => b.onclick = () => { hsChon.delete(+b.dataset.bo); veChips(); capNhat(); }); };
  veChuDe(); veLop(); veChips();
  const doiBo = () => { g.nhom = []; g.bo = boS.value; g.dich = { ...g.dich, lop: [], khoi: [] }; veChuDe(); veLop(); };
  kh.onchange = () => { veKy(); veBo(); doiBo(); };
  kyS.onchange = () => { veBo(); doiBo(); };
  boS.onchange = doiBo;
  lopBox.onchange = capNhat;
  let ds = null;
  $('#tim').oninput = nhanh(async e => {
    const t = e.target.value.trim().toLowerCase(); if (t.length < 2) { $('#goiY').innerHTML = ''; return; }
    ds ||= (await goi('gv/hoc-sinh')).hs;
    const kq = ds.filter(h => (h.ten + ' ' + h.tk).toLowerCase().includes(t)).slice(0, 12);
    $('#goiY').innerHTML = kq.map(h => `<label style="cursor:pointer"><button type="button" class="btn btn-ghost btn-sm" data-them="${h.id}" data-ten="${esc(h.ten + ' · ' + h.lop)}">+ ${esc(h.ten)} · ${esc(h.lop)}</button></label>`).join('') || '<span class="muted">Không thấy.</span>';
    document.querySelectorAll('[data-them]').forEach(b => b.onclick = () => { hsChon.set(+b.dataset.them, b.dataset.ten); veChips(); capNhat(); });
  });
  $('#huy').onclick = () => { mau = null; chuyen(che === 'moi' ? 'bai' : 'ct'); };
  $('#fb').onsubmit = nhanh(async e => {
    e.preventDefault();
    const nhom = [...cdBox.querySelectorAll(':checked')].map(c => c.value), lop = [...lopBox.querySelectorAll('[data-lop]:checked')].map(c => c.value), khoi = [...lopBox.querySelectorAll('[data-nhom]:checked')].map(c => c.value);
    const body = { tieu_de: $('#tt').value.trim(), bo: boS.value, nhom, so_cau: +$('#sc').value, so_ds: +$('#sd').value, so_lan: +$('#sl').value,
      han: $('#han').value ? new Date($('#han').value).getTime() : null, cach_tinh: $('#ct').value, dich: { lop, khoi, hs: [...hsChon.keys()] } };
    if (!body.tieu_de) return toast('Em nhập tên bài.');
    const r = await goi(che === 'moi' ? 'gv/bai-giao' : `gv/bai-giao/${mau.id}/${che}`, body);
    toast(che === 'sua' ? 'Đã lưu.' : 'Đã giao bài.'); mau = null; ct = { id: r.id || ct?.id }; chuyen('ct');
  });
}

/* ---------- kết quả một bài ---------- */
async function veChiTiet() {
  $('#view').innerHTML = '<p class="muted">Đang tải kết quả…</p>';
  let d; await nhanh(async () => { d = await goi(`gv/bai-giao/${ct.id}/ket-qua`); })(); if (!d) return chuyen('bai');
  const b = d.bai, hs = d.hs, lops = [...new Set(hs.map(h => h.lop))].sort();
  const loc = ct.loc || '', hien = hs.filter(h => !loc || h.lop === loc);
  const dem = t => hien.filter(h => h.trang_thai === t).length, dd = hien.filter(h => h.diem != null);
  const tb = dd.length ? dd.reduce((a, h) => a + h.diem, 0) / dd.length : null;
  $('#view').innerHTML = `
  <div class="row" style="justify-content:space-between;width:100%"><div class="stack" style="gap:4px"><button class="linkbtn" id="ve">← Danh sách bài</button><h1>${esc(b.tieu_de)}</h1>
    <span class="muted">${esc(KHO.tenBo(b.bo))} · ${b.so_cau ? b.so_cau + ' câu' : 'cả chủ đề'} · tối đa ${b.so_lan} lần · tính điểm ${b.cach_tinh === 'cao' ? 'cao nhất' : b.cach_tinh === 'cuoi' ? 'lần cuối' : 'lần đầu'} · hạn ${b.han ? gio(b.han) : 'không có'}${b.trang_thai === 'dong' ? ' · ĐÃ ĐÓNG' : ''}</span></div>
    <div class="hang-nut"><button class="btn btn-ghost btn-sm" id="csv">Tải CSV điểm</button><button class="btn btn-ghost btn-sm" id="gl">Giao lại</button><button class="btn btn-ghost btn-sm" id="sua">Sửa hạn / số lần</button>
      <button class="btn btn-ghost btn-sm" id="dong">${b.trang_thai === 'mo' ? 'Đóng bài' : 'Mở lại bài'}</button><button class="btn btn-danger btn-sm" id="xoa">Xoá</button></div></div>
  <div class="so-lieu"><div class="card"><span class="muted">Đã nộp</span><b class="num">${dem('da_nop')}/${hien.length}</b></div><div class="card"><span class="muted">Đang làm</span><b class="num">${dem('dang_lam')}</b></div>
    <div class="card"><span class="muted">Chưa làm</span><b class="num">${dem('chua_lam')}</b></div><div class="card"><span class="muted">Điểm trung bình</span><b class="num">${so(tb)}</b></div></div>
  <div class="thanh-cong-cu"><select id="loc" class="input"><option value="">Tất cả lớp</option>${lops.map(l => `<option ${l === loc ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select>
    <button class="btn btn-ghost btn-sm" id="chonChua">Chọn HS chưa nộp</button><button class="btn btn-ghost btn-sm" id="chonThap">Chọn HS dưới 5 điểm</button>
    <button class="btn btn-primary btn-sm" id="them">Cho làm lại / gia hạn (+1 lượt) cho HS đã chọn</button></div>
  <div class="table-wrap" style="width:100%"><table class="table bang-gv"><thead><tr><th></th><th>Lớp</th><th>Họ và tên</th><th>Trạng thái</th><th>Số lần</th><th>Điểm tính</th><th>Các lần</th><th>Nộp lúc</th></tr></thead><tbody>
  ${hien.map(h => `<tr><td><input type="checkbox" data-hs="${h.id}" aria-label="Chọn ${esc(h.ten)}"></td><td>${esc(h.lop)}</td><td>${esc(h.ten)}</td>
    <td><span class="pill ${h.trang_thai === 'da_nop' ? 'ok' : h.trang_thai === 'dang_lam' ? 'warn' : ''}">${TT[h.trang_thai]}</span>${h.tre ? ' <span class="pill warn">trễ</span>' : ''}${h.them ? ` <span class="pill">+${h.them} lượt</span>` : ''}</td>
    <td class="num">${h.so_lan}</td><td class="num"><b>${so(h.diem)}</b></td><td class="num">${h.diem_cac_lan.map(so).join(' · ') || '–'}</td><td class="num">${gio(h.nop_luc)}</td></tr>`).join('') || '<tr><td colspan="8" class="muted">Chưa có HS nào nhận bài này.</td></tr>'}</tbody></table></div>
  <h2>Câu sai nhiều</h2>
  ${d.cau.length ? `<div class="table-wrap" style="width:100%"><table class="table bang-gv"><thead><tr><th>Câu</th><th>Nội dung</th><th>Tỉ lệ chưa đúng</th><th>Số HS</th></tr></thead><tbody>
  ${d.cau.slice(0, 15).map(c => { const q = KHO.cau(b.bo, c.id), t = c.sai / c.tong; return `<tr><td>${esc(q?.label || c.id)}</td><td class="rong">${esc((q?.q || '').slice(0, 110))}</td><td class="num"><span class="sai-thanh" style="width:${Math.round(t * 90)}px"></span> ${Math.round(t * 100)}%</td><td class="num">${c.sai}/${c.tong}</td></tr>`; }).join('')}</tbody></table></div>` : '<p class="muted">Chưa có bài nộp nên chưa thống kê được.</p>'}`;
  $('#ve').onclick = () => chuyen('bai');
  $('#loc').onchange = e => { ct.loc = e.target.value; veChiTiet(); };
  const chon = f => document.querySelectorAll('[data-hs]').forEach(c => { c.checked = f(hien.find(h => h.id === +c.dataset.hs)); });
  $('#chonChua').onclick = () => chon(h => h.trang_thai !== 'da_nop');
  $('#chonThap').onclick = () => chon(h => h.diem != null && h.diem < 5);
  $('#them').onclick = () => {
    const ids = [...document.querySelectorAll('[data-hs]:checked')].map(c => +c.dataset.hs); if (!ids.length) return toast('Thầy/cô tick chọn HS trước.');
    hop('Cho làm lại', `<p>Cộng thêm <b>1 lượt làm</b> cho ${ids.length} học sinh đã chọn. HS có lượt thêm cũng làm được dù đã quá hạn. Các lần làm cũ vẫn giữ nguyên.</p>`, 'Cho làm lại', async () => { await goi(`gv/bai-giao/${ct.id}/them-luot`, { hs: ids, them: 1 }); toast('Đã cho thêm lượt.'); veChiTiet(); });
  };
  $('#csv').onclick = () => Chung.taiCsv(`diem-${b.tieu_de.replace(/[^\p{L}\p{N}]+/gu, '-')}.csv`, [
    ['Lớp', 'Họ và tên', 'Tên đăng nhập', 'Trạng thái', 'Số lần làm', 'Điểm tính', 'Điểm cao nhất', 'Điểm lần cuối', 'Điểm các lần', 'Nộp lúc', 'Có nộp trễ', 'Lượt thêm'],
    ...hien.map(h => [h.lop, h.ten, h.tk, TT[h.trang_thai], h.so_lan, h.diem ?? '', h.cao ?? '', h.cuoi ?? '', h.diem_cac_lan.map(so).join(' | '), h.nop_luc ? new Date(h.nop_luc).toLocaleString('vi-VN') : '', h.tre ? 'có' : '', h.them || ''])]);
  const goc = (await goi('gv/bai-giao')).bai.find(x => x.id === ct.id);
  const lay = x => ({ id: x.id, goc: x.tieu_de, tieu_de: x.tieu_de, bo: x.bo, nhom: x.nhom, so_cau: x.so_cau, so_ds: x.so_ds, so_lan: x.so_lan, han: x.han, cach_tinh: x.cach_tinh, dich: x.dich });
  $('#gl').onclick = () => { mau = { ...lay(goc), tieu_de: goc.tieu_de + ' (giao lại)', han: Date.now() + 3 * 864e5, dich: { lop: [], khoi: [], hs: [] } }; chuyen('giao-lai'); };
  $('#sua').onclick = () => { mau = lay(goc); chuyen('sua'); };
  $('#dong').onclick = nhanh(async () => { await goi(`gv/bai-giao/${ct.id}/trang-thai`, { trang_thai: b.trang_thai === 'mo' ? 'dong' : 'mo' }); veChiTiet(); });
  $('#xoa').onclick = () => hop('Xoá bài giao?', `<p>Xoá "<b>${esc(b.tieu_de)}</b>" cùng <b>toàn bộ lượt làm và điểm</b> của học sinh. Không khôi phục được. Nếu chỉ muốn học sinh thôi làm, hãy dùng "Đóng bài".</p>`, 'Xoá hẳn', async () => { await goi(`gv/bai-giao/${ct.id}/xoa`, {}); toast('Đã xoá.'); chuyen('bai'); });
}

/* ---------- học sinh ---------- */
async function veHocSinh() {
  $('#view').innerHTML = '<div class="stack"><span class="kick">Quản lí</span><h1>Học sinh</h1></div><p class="muted">Đang tải…</p>';
  let ds; await nhanh(async () => { ds = (await goi('gv/hoc-sinh')).hs; })(); if (!ds) return;
  const lops = [...new Set(ds.map(h => h.lop))].sort(), st = { lop: '', t: '' };
  $('#view').innerHTML = `<div class="stack"><span class="kick">Quản lí</span><h1>Học sinh (${ds.length})</h1></div>
  <div class="thanh-cong-cu"><select id="l" class="input"><option value="">Chọn lớp…</option>${lops.map(l => `<option>${esc(l)}</option>`).join('')}</select><input id="t" class="input" placeholder="Tìm theo tên / tên đăng nhập"></div>
  <p class="muted">Chọn lớp hoặc gõ tên để xem. "Đặt lại mật khẩu" đưa mật khẩu về ngày sinh (ddmmyyyy), HS sẽ phải đặt mật khẩu mới ở lần vào sau. "Đề cương" là bộ câu HS làm: chuyển HS hòa nhập sang Tin 8 rút gọn ở đây.</p>
  <div id="kq" style="width:100%"></div>`;
  const ve2 = () => {
    const t = st.t.toLowerCase(), r = ds.filter(h => (!st.lop || h.lop === st.lop) && (!t || (h.ten + ' ' + h.tk).toLowerCase().includes(t)));
    if (!st.lop && t.length < 2) return $('#kq').innerHTML = '';
    $('#kq').innerHTML = `<div class="table-wrap"><table class="table bang-gv"><thead><tr><th>Lớp</th><th>Họ và tên</th><th>Tên đăng nhập</th><th>Đề cương</th><th>Mật khẩu</th><th></th></tr></thead><tbody>
    ${r.slice(0, 200).map(h => `<tr><td>${esc(h.lop)}</td><td>${esc(h.ten)}</td><td>${esc(h.tk)}</td>
      <td><select class="input" data-k="${h.id}" style="min-height:36px">${Object.entries(TEN_KHOI).map(([k, v]) => `<option value="${k}" ${h.khoi === k ? 'selected' : ''}>${v}</option>`).join('')}</select></td>
      <td>${h.da_doi ? '<span class="pill ok">đã tự đặt</span>' : '<span class="pill">mặc định</span>'}</td><td><button class="btn btn-ghost btn-sm" data-r="${h.id}" data-ten="${esc(h.ten)}">Đặt lại mật khẩu</button></td></tr>`).join('') || '<tr><td colspan="6" class="muted">Không thấy.</td></tr>'}</tbody></table></div>${r.length > 200 ? '<p class="muted">Chỉ hiện 200 HS đầu, hãy lọc thêm.</p>' : ''}`;
    document.querySelectorAll('[data-k]').forEach(s => s.onchange = nhanh(async () => { await goi(`gv/hoc-sinh/${s.dataset.k}/khoi`, { khoi: s.value }); ds.find(h => h.id === +s.dataset.k).khoi = s.value; tq = null; toast('Đã đổi đề cương.'); }));
    document.querySelectorAll('[data-r]').forEach(b => b.onclick = () => hop('Đặt lại mật khẩu', `<p>Đưa mật khẩu của <b>${esc(b.dataset.ten)}</b> về ngày sinh (ddmmyyyy)?</p>`, 'Đặt lại', async () => { await goi(`gv/hoc-sinh/${b.dataset.r}/dat-lai-mk`, {}); ds.find(h => h.id === +b.dataset.r).da_doi = 0; toast('Đã đặt lại.'); ve2(); }));
  };
  $('#l').onchange = e => { st.lop = e.target.value; ve2(); }; $('#t').oninput = e => { st.t = e.target.value.trim(); ve2(); };
}
khoiDong();
