/* Trang giáo viên: giao bài, xem ai đã làm / chưa, điểm, câu sai nhiều, xuất CSV, cho làm lại. */
const { $, esc, so, gio, goi } = Chung;
const TEN_KHOI = KHO.TEN_KHOI;
const TT = { da_nop: 'Đã nộp', dang_lam: 'Đang làm', chua_lam: 'Chưa làm' };
let ME = null, view = 'tq', kyLoc = '', tq = null, dsBai = null, ct = null, mau = null;
const tenKy = bo => KHO.KY[KHO.theo[bo]?.ky] || '';
const nhanh = fn => async (...a) => { try { return await fn(...a); } catch (e) { if (e.het) return ve(); toast(e.message); } };

const MAN_BAI = ['bai1', 'luyen', 'goihs'];   // ba màn trong một bài của Dạy học
async function khoiDong() {
  ME = await Chung.khoiPhuc(); if (ME && ME.vai !== 'gv') { Chung.dangXuat(); ME = null; }
  document.querySelectorAll('.tlink').forEach(a => a.onclick = e => { e.preventDefault(); mau = null; lopGiao = null; gdTab = 'ghi'; gdReset(); gdDongBang(); gdBaoDong(); chuyen(a.dataset.v); document.body.classList.remove('menu-open'); });
  $('#outBtn').onclick = () => { mcDong(); XemSlide.huy(); Chung.dangXuat(); ME = null; dhHS = null; dhDiem = {}; ve(); };
  const o = dhDoc('o', null); if (o && BAI_HOC.theo[o.bai]) { dhBai = o.bai; view = ['luyen', 'goihs'].includes(o.v) ? o.v : 'bai1'; }   // tải lại trang giữa buổi dạy thì quay về đúng bài
  $('#lmBtn').onclick = async () => { tq = null; dsBai = null; maus = null; dhHS = null; dhDiem = {}; const y = scrollY; await ve(); scrollTo(0, y); toast('Đã làm mới.'); };
  ve();
}
function chuyen(v) { XemSlide.huy(); if (MAN_BAI.includes(view) && !MAN_BAI.includes(v)) dhLuu('o', null); view = v; ve(); scrollTo(0, 0); }
async function ve() {
  const ok = ME && !ME.doi_mk;
  document.querySelectorAll('.tlink').forEach(a => a.classList.toggle('on', a.dataset.v === (['ct', 'sua', 'giao-lai'].includes(view) ? 'dg' : ['tao', 'suamau'].includes(view) ? 'bai' : MAN_BAI.includes(view) ? 'day' : view)));
  $('#nav').hidden = !ok; $('#menuBtn').hidden = !ok; $('#outBtn').hidden = !ME;
  $('#lmBtn').hidden = !ok || !['tq', 'bai', 'dg', 'ct', 'hs', 'diem'].includes(view);   // màn có dữ liệu; màn nhập liệu thì không (tránh mất chữ đang gõ)
  if (!ME) return Chung.veDangNhap($('#view'), { kick: 'Giáo viên', tieuDe: 'Trang giáo viên', mota: 'Giao bài, xem kết quả ôn tập và bài học.', nhanTk: 'Tên đăng nhập giáo viên', vai: 'gv' }, n => { ME = n; view = 'tq'; ve(); });
  XemSlide.huy();
  if (ME.doi_mk) return Chung.veDoiMk($('#view'), true, () => { ME.doi_mk = false; ve(); });
  await nhanh(async () => { tq ||= await goi('gv/tong-quan'); })();
  if (!tq) return;
  if (view === 'tq') return veTongQuan();
  if (view === 'day') return veDayHoc();
  if (view === 'bai1') return veMotBaiGV();
  if (view === 'luyen') return veLuyenTap();
  if (view === 'goihs') return veGoiHS();
  if (view === 'diem') return veDiemLop();
  if (view === 'tra') return TraBai.man();
  if (view === 'bai') return veBaiMau();
  if (view === 'tao' || view === 'suamau') return veFormMau(view);
  if (view === 'moi' || view === 'sua' || view === 'giao-lai') return veGiao(view);
  if (view === 'hs') return veHocSinh();
  if (view === 'tk') {
    $('#view').innerHTML = '<div class="stack"><h1>Tài khoản</h1><p class="muted">Tên đăng nhập: ' + esc(ME.tk) + ' · ' + (ME.qtv ? 'Quản trị viên' : 'Giáo viên') + '</p></div><div id="mkBox" style="width:100%"></div>';
    if (!ME.qtv) return $('#mkBox').innerHTML = '<div class="banner" style="width:100%"><b>Tài khoản giáo viên dùng chung</b>Xem được mọi lớp, giao bài, đóng/mở bài, cho thêm lượt. Đặt lại mật khẩu học sinh, xoá bài và đổi mật khẩu tài khoản này do quản trị viên làm.</div>';
    return Chung.veDoiMk($('#mkBox'), false, () => chuyen('dg'));
  }
  if (view === 'ct') return veChiTiet();
  return veDanhSach();   // 'dg': các bài đã giao
}
function hop(tieu, html, nutOk, khiOk) {
  $('#hop-t').textContent = tieu; $('#hop-b').innerHTML = html; $('#hop-ok').textContent = nutOk;
  $('#hop-ok').onclick = nhanh(async () => { await khiOk(); closeModal('hop'); }); openModal('hop');
}

/* ---------- tổng quan (dashboard) ---------- */
function bdNgay(d) {   // cột chồng: lượt làm bài + ván Đấu trí, 30 ngày gần nhất
  const W = 720, H = 190, pl = 30, pb = 24, pt = 8, bw = (W - pl) / d.length, max = Math.max(5, ...d.map(x => x.luot)), y = v => pt + (H - pb - pt) * (1 - v / max);
  const cot = d.map((x, i) => { const x0 = pl + i * bw + 2, w = bw - 4, h1 = (H - pb - pt) * x.luot / max, h2 = 0, dm = x.ngay.slice(8) + '/' + x.ngay.slice(5, 7);
    return `<g><title>${dm}: ${x.luot} lượt làm bài, ${x.hs} HS hoạt động</title><rect class="luot" x="${x0}" y="${H - pb - h1}" width="${w}" height="${h1}" rx="2"/><rect class="game" x="${x0}" y="${H - pb - h1 - h2}" width="${w}" height="${h2}" rx="2"/>${i % 5 === 0 ? `<text x="${x0 + w / 2}" y="${H - 6}" text-anchor="middle">${dm}</text>` : ''}</g>`; }).join('');
  return `<svg class="bd" viewBox="0 0 ${W} ${H}" role="img" aria-label="Biểu đồ hoạt động 30 ngày gần nhất"><line class="truc" x1="${pl}" x2="${W}" y1="${y(0)}" y2="${y(0)}"/><line class="truc" x1="${pl}" x2="${W}" y1="${y(max / 2)}" y2="${y(max / 2)}" stroke-dasharray="3 4"/><text x="0" y="${y(max) + 10}">${max}</text><text x="0" y="${y(max / 2) + 4}">${Math.round(max / 2)}</text>${cot}</svg>`;
}
async function veTongQuan() {
  $('#view').innerHTML = '<div class="stack"><span class="kick">Tổng quan</span><h1>Tình hình học tập</h1></div><p class="muted">Đang tải…</p>';
  let d; await nhanh(async () => { d = await goi('gv/so-lieu'); })(); if (!d) return;
  const t = d.tong, maxTb = 10;
  $('#view').innerHTML = `<div class="row" style="justify-content:space-between;width:100%"><div class="stack" style="gap:4px"><span class="kick">Tổng quan</span><h1>Tình hình học tập</h1></div>
    ${ME.qtv ? `<div class="row"><label for="hienTen" class="muted">Bảng vàng của HS hiện</label><select id="hienTen" class="input" style="width:auto"><option value="gon" ${d.hien_ten === 'gon' ? 'selected' : ''}>tên viết gọn (N. V. An)</option><option value="day_du" ${d.hien_ten === 'day_du' ? 'selected' : ''}>tên đầy đủ</option><option value="an" ${d.hien_ten === 'an' ? 'selected' : ''}>không hiện tên</option></select></div>` : ''}</div>
  <div class="so-lieu">
    <div class="card"><span class="muted">HS đã dùng</span><b class="num">${t.hs_da_dung}/${t.n_hs}</b></div>
    <div class="card"><span class="muted">Hoạt động hôm nay</span><b class="num">${t.hom_nay} HS</b></div>
    <div class="card"><span class="muted">Lượt làm bài</span><b class="num">${t.luot}</b></div>
    <div class="card"><span class="muted">Điểm game trung bình</span><b class="num">${so(t.diem_game_tb)}</b></div>
    <div class="card"><span class="muted">Điểm trung bình</span><b class="num">${so(t.diem_tb)}</b></div>
    <div class="card"><span class="muted">Nộp đúng hạn</span><b class="num">${t.dung_han == null ? '–' : t.dung_han + '%'}</b></div></div>
  <h2>Hoạt động 30 ngày gần nhất</h2>
  <div class="card stack" style="width:100%">${bdNgay(d.theo_ngay)}<div class="row muted"><span><svg width="12" height="12"><rect width="12" height="12" rx="2" fill="var(--navy-fill)"/></svg> Lượt làm bài</span></div></div>
  <h2>Theo lớp</h2>
  <div class="card" style="width:100%"><div class="bd-lop">${d.theo_lop.map(l => `<div class="hang"><b>${esc(l.lop)}</b><div class="bar bar-${l.diem_tb == null ? 'no' : l.diem_tb >= 8 ? 'ok' : l.diem_tb >= 5 ? 'warn' : 'no'}" title="Điểm trung bình"><i style="width:${l.diem_tb == null ? 0 : l.diem_tb / maxTb * 100}%"></i></div>
    <span class="muted num">${l.diem_tb == null ? 'chưa có' : so(l.diem_tb) + ' điểm'} · ${l.hs_da_lam}/${l.n_hs} HS${l.dung_han != null ? ' · ' + l.dung_han + '% đúng hạn' : ''}</span></div>`).join('')}</div></div>
  <div class="grid" style="width:100%;grid-template-columns:repeat(auto-fit,minmax(min(100%,340px),1fr))">
    <div class="stack"><h2>Top điểm</h2><div class="table-wrap" style="width:100%"><table class="table bang-gv"><thead><tr><th>#</th><th>Họ và tên</th><th>Lớp</th><th>Điểm TB</th><th>Số bài</th></tr></thead><tbody>
    ${d.top.map((r, i) => `<tr><td>${i + 1}</td><td>${esc(r.ten)}</td><td>${esc(r.lop)}</td><td class="num"><b>${so(r.tb)}</b></td><td class="num">${r.bai}</td></tr>`).join('') || '<tr><td colspan="5" class="muted">Chưa có bài nộp.</td></tr>'}</tbody></table></div></div>
    <div class="stack"><h2>Câu sai nhiều nhất</h2><div class="table-wrap" style="width:100%"><table class="table bang-gv"><thead><tr><th>Câu</th><th>Nội dung</th><th>Chưa đúng</th></tr></thead><tbody>
    ${d.cau_sai.map(c => { const q = KHO.cau(c.bo, c.id); return `<tr><td>${esc(q?.label || c.id)}</td><td class="rong">${esc((q?.q || '').slice(0, 90))}</td><td class="num">${Math.round(c.sai / c.tong * 100)}% (${c.sai}/${c.tong})</td></tr>`; }).join('') || '<tr><td colspan="3" class="muted">Chưa đủ dữ liệu (cần ít nhất 3 lượt trả lời mỗi câu).</td></tr>'}</tbody></table></div></div></div>`;
  if ($('#hienTen')) $('#hienTen').onchange = nhanh(async e => { await goi('gv/cai-dat', { hien_ten: e.target.value }); toast('Đã lưu. Bảng vàng cập nhật trong khoảng 1 phút.'); });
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
  ${hien.map(b => `<tr><td class="rong"><b>${esc(b.tieu_de)}</b>${b.khong_gio ? ' <span class="pill">không giờ</span>' : ' <span class="pill">' + b.giay + ' giây/câu</span>'}${b.trang_thai === 'dong' ? ' <span class="pill no">Đã đóng</span>' : ''}</td><td>${esc(tenKy(b.bo))} · ${esc(TEN_KHOI[b.khoi])}${b.so_cau ? ' · ' + b.so_cau + ' câu' : ' · cả chủ đề'}</td>
    <td class="${b.han && Date.now() > b.han ? 'chu-do' : ''}">${b.han ? gio(b.han) : 'không hạn'}</td><td class="num">${b.n_nop}/${b.n_nhan}</td><td class="num">${b.n_dang}</td>
    <td><button class="btn btn-ghost btn-sm" data-ct="${b.id}">Xem kết quả</button></td></tr>`).join('')}</tbody></table></div>`
    : '<div class="banner" style="width:100%"><b>Chưa giao bài nào</b>Bấm "Giao bài mới" để chọn bộ câu, lớp nhận và hạn nộp. Học sinh chỉ làm được các bài đã giao.</div>'}`;
  const kl = $('#kyLoc'); if (kl) kl.onchange = () => { kyLoc = kl.value; veDanhSach(); };
  $('#moi').onclick = () => { mau = null; chuyen('moi'); };
  document.querySelectorAll('[data-ct]').forEach(b => b.onclick = () => { ct = { id: +b.dataset.ct }; chuyen('ct'); });
}

/* ---------- bài (mẫu): tạo một lần, giao nhiều lần ---------- */
let maus = null, mauChon = null, sauTao = null;   // sauTao: sau khi lưu bài mới thì quay lại màn giao bài
const moTa = m => `${esc(m.ten_bo)} · ${m.nhom.length ? m.nhom.length + ' chủ đề' : 'cả bộ'} · ${m.so_cau ? 'bốc ' + m.so_cau + ' câu' : 'lấy hết câu'}`;
async function veBaiMau() {
  $('#view').innerHTML = '<div class="stack"><span class="kick">Thư viện</span><h1>Bài</h1></div><p class="muted">Đang tải…</p>';
  await nhanh(async () => { maus = (await goi('gv/bai-mau')).bai; })(); if (!maus) return;
  $('#view').innerHTML = `<div class="row" style="justify-content:space-between;width:100%"><div class="stack" style="gap:4px"><span class="kick">Thư viện</span><h1>Bài</h1><p class="muted" style="margin:0">Tạo bài một lần, rồi giao cho nhiều lớp ở mục "Giao bài".</p></div>
    <button class="btn btn-primary" id="tao">+ Tạo bài mới</button></div>
  ${maus.length ? `<div class="thanh-cong-cu"><input id="timBai" class="input" placeholder="Tìm bài…" style="min-width:220px"></div><div class="grid" id="dsMau" style="width:100%"></div>`
    : '<div class="banner" style="width:100%"><b>Chưa có bài nào</b>Bấm "Tạo bài mới": chọn bộ câu hỏi (cả bộ hoặc vài chủ đề) và thời gian mỗi câu. Sau đó giao bài cho lớp.</div>'}`;
  const ve2 = () => { const t = ($('#timBai')?.value || '').toLowerCase(), r = maus.filter(m => (m.ten + ' ' + m.ten_bo).toLowerCase().includes(t));
    $('#dsMau').innerHTML = r.map(m => `<div class="card stack bai"><span class="kick">${esc(KHO.KY[m.ky] || '')} · ${esc(TEN_KHOI[m.khoi] || '')}</span><h3>${esc(m.ten)}</h3>
      <span class="muted">${moTa(m)} · ${m.khong_gio ? 'không giới hạn giờ' : m.giay + ' giây/câu'}</span><span class="muted">Đã giao ${m.n_giao} lần</span>
      <div class="hang-nut"><button class="btn btn-primary btn-sm" data-giao="${m.id}">Giao bài</button><button class="btn btn-ghost btn-sm" data-sua="${m.id}">Sửa</button><button class="btn btn-ghost btn-sm" data-nb="${m.id}">Nhân bản</button>${ME.qtv ? `<button class="btn btn-ghost btn-sm" data-xoa="${m.id}">Xóa</button>` : ''}</div></div>`).join('') || '<p class="muted">Không thấy bài nào.</p>';
    document.querySelectorAll('[data-giao]').forEach(b => b.onclick = () => { mauChon = +b.dataset.giao; mau = null; chuyen('moi'); });
    document.querySelectorAll('[data-sua]').forEach(b => b.onclick = () => { mau = maus.find(m => m.id === +b.dataset.sua); sauTao = null; chuyen('suamau'); });
    document.querySelectorAll('[data-nb]').forEach(b => b.onclick = nhanh(async () => { await goi(`gv/bai-mau/${b.dataset.nb}/nhan-ban`, {}); toast('Đã nhân bản.'); veBaiMau(); }));
    document.querySelectorAll('[data-xoa]').forEach(b => b.onclick = () => { const m = maus.find(x => x.id === +b.dataset.xoa); hop('Xóa bài?', `<p>Xóa bài "<b>${esc(m.ten)}</b>" khỏi thư viện. Những lần đã giao bài này (và điểm của học sinh) <b>vẫn giữ nguyên</b>.</p>`, 'Xóa', async () => { await goi(`gv/bai-mau/${m.id}/xoa`, {}); toast('Đã xóa.'); veBaiMau(); }); });
  };
  if (maus.length) { ve2(); $('#timBai').oninput = ve2; }
  $('#tao').onclick = () => { mau = null; sauTao = null; chuyen('tao'); };
}
function veFormMau(che) {   // che: 'tao' | 'suamau'
  const g = mau || { ten: '', bo: (tq.bo.find(b => b.khoi === '8') || tq.bo[0]).ma, nhom: [], so_cau: 0, so_ds: 0, giay: 45, giay_tf: 90, khong_gio: 0 };
  const gbo = tq.bo.find(b => b.ma === g.bo) || tq.bo[0];
  $('#view').innerHTML = `
  <div class="stack" style="gap:4px"><span class="kick">Thư viện bài</span><h1>${che === 'suamau' ? 'Sửa bài' : 'Tạo bài mới'}</h1>${che === 'suamau' ? '<p class="muted" style="margin:0">Sửa bài không đổi những lần đã giao trước đó.</p>' : ''}</div>
  <form class="card" id="fm" style="width:100%">
    <div class="field"><label for="tt">Tên bài</label><input id="tt" maxlength="120" value="${esc(g.ten)}" placeholder="vd: Tin 8 · Bài 1 đến 3"></div>
    <div class="field"><label for="timBo">Bộ câu hỏi</label><input id="timBo" class="input" placeholder="Tìm bộ câu hỏi theo tên…" autocomplete="off" style="margin-bottom:8px">
      <div class="row" style="align-items:flex-start;width:100%">
        <select id="kh" aria-label="Khối" style="flex:1 1 140px">${Object.entries(TEN_KHOI).filter(([k]) => tq.bo.some(b => b.khoi === k)).map(([k, v]) => `<option value="${k}" ${gbo.khoi === k ? 'selected' : ''}>${v}</option>`).join('')}</select>
        <select id="ky" aria-label="Kỳ" style="flex:1 1 140px"></select><select id="bo" aria-label="Bộ" style="flex:2 1 240px"></select></div></div>
    <details class="field" id="dCd"><summary id="sCd" style="cursor:pointer;font-weight:600;min-height:44px;display:flex;align-items:center"></summary><div class="chon-lop" id="cd" style="margin-top:8px"></div></details>
    <div class="row" style="align-items:flex-end;width:100%">
      <div class="field" style="flex:1 1 200px"><label for="cach">Số câu</label><select id="cach"><option value="0" ${!g.so_cau ? 'selected' : ''}>Lấy hết câu đã chọn</option><option value="1" ${g.so_cau ? 'selected' : ''}>Bốc ngẫu nhiên mỗi lần làm</option></select></div>
      <div class="field" id="fSc" style="flex:1 1 130px" ${g.so_cau ? '' : 'hidden'}><label for="sc">Câu trắc nghiệm</label><input id="sc" type="number" min="1" max="100" value="${g.so_cau || 20}"></div>
      <div class="field" id="fSd" style="flex:1 1 130px" ${g.so_cau ? '' : 'hidden'}><label for="sd">Câu đúng/sai</label><input id="sd" type="number" min="0" max="20" value="${g.so_ds}"></div>
    </div>
    <div class="row" style="align-items:flex-end;width:100%">
      <div class="field" style="flex:1 1 150px"><label for="gi">Giây mỗi câu</label><input id="gi" type="number" min="10" max="300" value="${g.giay}"></div>
      <div class="field" style="flex:1 1 150px"><label for="gt">Giây mỗi câu đúng/sai</label><input id="gt" type="number" min="10" max="300" value="${g.giay_tf}"></div>
      <div class="field" style="flex:2 1 240px"><label class="chon-lop"><span style="display:inline-flex;gap:8px;align-items:center"><input type="checkbox" id="kg" ${g.khong_gio ? 'checked' : ''}> Tắt đồng hồ (không thưởng tốc độ)</span></label></div>
    </div>
    <p class="muted" id="tomTat"></p>
    <div class="row"><button class="btn btn-primary" type="submit">${che === 'suamau' ? 'Lưu bài' : sauTao ? 'Lưu và chọn giao' : 'Lưu bài'}</button><button class="linkbtn" type="button" id="huy">Huỷ</button></div>
  </form>`;
  const kh = $('#kh'), kyS = $('#ky'), boS = $('#bo'), cdBox = $('#cd'), boHT = () => tq.bo.find(b => b.ma === boS.value);
  const veKy = ky => { const ks = Object.keys(KHO.KY).filter(k => tq.bo.some(b => b.khoi === kh.value && b.ky === k)); kyS.innerHTML = ks.map(k => `<option value="${k}" ${k === ky ? 'selected' : ''}>${KHO.KY[k]}</option>`).join(''); };
  const veBo = ma => { boS.innerHTML = tq.bo.filter(b => b.khoi === kh.value && b.ky === kyS.value).map(b => `<option value="${b.ma}" ${b.ma === ma ? 'selected' : ''}>${esc(b.ten)} (${b.so_cau} câu)</option>`).join(''); };
  const tom = () => {
    const b = boHT(); if (!b) return; const ch = [...cdBox.querySelectorAll(':checked')].map(c => c.value), tong = KHO.theo[b.ma].cau.filter(q => !ch.length || ch.includes(q.g)).length;
    $('#sCd').textContent = ch.length ? `Chủ đề: đã chọn ${ch.length}/${b.chu_de.length} (bấm để đổi)` : `Chủ đề: cả bộ, ${b.chu_de.length} chủ đề (bấm để chọn chủ đề cụ thể)`;
    $('#tomTat').textContent = `Bài gồm ${$('#cach').value === '1' ? Math.min(+$('#sc').value || 0, tong) + (+$('#sd').value ? ' + ' + $('#sd').value + ' câu đúng/sai' : '') + ' câu bốc ngẫu nhiên từ ' + tong + ' câu' : tong + ' câu'}.`;
  };
  const veChuDe = () => { const b = boHT(); cdBox.innerHTML = b ? b.chu_de.map(x => `<label><input type="checkbox" value="${x}" ${g.nhom.includes(x) && b.ma === g.bo ? 'checked' : ''}> ${esc(KHO.tenChuDe(b.ma, x))}</label>`).join('') : ''; tom(); };
  veKy(gbo.ky); veBo(gbo.ma); veChuDe();
  const doiBo = () => { g.nhom = []; g.bo = boS.value; veChuDe(); };
  kh.onchange = () => { veKy(); veBo(); doiBo(); }; kyS.onchange = () => { veBo(); doiBo(); }; boS.onchange = doiBo; cdBox.onchange = tom;
  $('#cach').onchange = () => { const r = $('#cach').value === '1'; $('#fSc').hidden = !r; $('#fSd').hidden = !r; tom(); }; $('#sc').oninput = tom; $('#sd').oninput = tom;
  $('#timBo').oninput = e => {   // tìm xuyên khối/kỳ: chọn kết quả đầu thì nhảy tới đúng khối, kỳ, bộ
    const t = e.target.value.trim().toLowerCase(); if (t.length < 2) return; const b = tq.bo.find(x => (x.ten + ' ' + TEN_KHOI[x.khoi]).toLowerCase().includes(t)); if (!b) return;
    kh.value = b.khoi; veKy(b.ky); veBo(b.ma); doiBo();
  };
  $('#huy').onclick = () => { mau = null; const v = sauTao; sauTao = null; chuyen(v ? 'moi' : 'bai'); };
  $('#fm').onsubmit = nhanh(async e => {
    e.preventDefault(); const rd = $('#cach').value === '1';
    const body = { ten: $('#tt').value.trim(), bo: boS.value, nhom: [...cdBox.querySelectorAll(':checked')].map(c => c.value), so_cau: rd ? +$('#sc').value : 0, so_ds: rd ? +$('#sd').value : 0, giay: +$('#gi').value, giay_tf: +$('#gt').value, khong_gio: $('#kg').checked ? 1 : 0 };
    if (!body.ten) return toast('Nhập tên bài.');
    const r = await goi(che === 'suamau' ? `gv/bai-mau/${mau.id}/sua` : 'gv/bai-mau', body);
    toast('Đã lưu bài.'); const v = sauTao; sauTao = null; if (v) { mauChon = r.id; mau = null; chuyen('moi'); } else { mau = null; chuyen('bai'); }
  });
}

/* ---------- giao bài: chọn bài có sẵn + lớp nhận + hạn + số lượt + cách tính ---------- */
async function veGiao(che) {   // che: 'moi' | 'giao-lai' (cùng nội dung với bài đã giao) | 'sua' (sửa bài đã giao)
  if (che === 'moi') { await nhanh(async () => { maus = (await goi('gv/bai-mau')).bai; })(); if (!maus) return; }
  const goc = che === 'moi' ? null : mau, g = goc || { so_lan: 0, han: Date.now() + 3 * 864e5, cach_tinh: 'cao', dich: { lop: lopGiao ? [lopGiao] : [], khoi: [], hs: [] } };
  const tieu = che === 'sua' ? 'Sửa bài đã giao' : che === 'giao-lai' ? 'Giao lại bài' : 'Giao bài';
  const dtl = t => { if (!t) return ''; const d = new Date(t - new Date(t).getTimezoneOffset() * 6e4); return d.toISOString().slice(0, 16); };
  const hsChon = new Map((g.dich.hs || []).map(id => [id, '#' + id]));
  if (che === 'moi' && !maus.length) { $('#view').innerHTML = `<div class="stack"><span class="kick">Giao bài</span><h1>Giao bài</h1></div><div class="banner" style="width:100%"><b>Chưa có bài nào để giao</b>Tạo một bài trước (chọn bộ câu hỏi và thời gian), rồi quay lại đây chọn lớp nhận.</div><button class="btn btn-primary" id="tao0">+ Tạo bài mới</button>`; $('#tao0').onclick = () => { mau = null; sauTao = 'moi'; chuyen('tao'); }; return; }
  if (che === 'moi' && !maus.some(m => m.id === mauChon)) mauChon = maus[0].id;
  $('#view').innerHTML = `
  <div class="stack" style="gap:4px"><span class="kick">${che === 'moi' ? 'Bước 1: chọn bài · Bước 2: chọn người nhận' : esc(goc.tieu_de)}</span><h1>${tieu}</h1></div>
  <form class="card" id="fg" style="width:100%">
    ${che === 'moi' ? `<div class="field"><label for="bm">Bài</label><input id="timBai" class="input" placeholder="Tìm bài…" style="margin-bottom:8px"><div class="row" style="width:100%;align-items:flex-start"><select id="bm" style="flex:1 1 260px"></select><button type="button" class="btn btn-ghost btn-sm" id="taoMoi">+ Tạo bài mới</button></div></div>` : ''}
    <div class="banner" id="xem" style="margin-bottom:16px"></div>
    <div class="field"><label for="tt">Tên hiển thị cho học sinh</label><input id="tt" maxlength="120" value="${esc(goc?.tieu_de || '')}" placeholder="để trống = tên bài"></div>
    <div class="row" style="align-items:flex-start;width:100%">
      <div class="field" style="flex:1 1 220px"><label for="han">Hạn nộp (bỏ trống = không hạn)</label><input id="han" type="datetime-local" value="${dtl(g.han)}"></div>
      <div class="field" style="flex:1 1 140px"><label for="sl">Số lượt làm (0 = không giới hạn)</label><input id="sl" type="number" min="0" max="20" value="${g.so_lan}"></div>
      <div class="field" style="flex:1 1 200px"><label for="ct">Điểm tính theo</label><select id="ct"><option value="cao" ${g.cach_tinh === 'cao' ? 'selected' : ''}>Lần làm cao nhất</option><option value="cuoi" ${g.cach_tinh === 'cuoi' ? 'selected' : ''}>Lần làm cuối</option><option value="dau" ${g.cach_tinh === 'dau' ? 'selected' : ''}>Lần làm đầu tiên</option></select></div>
    </div>
    <div class="field"><label>Lớp nhận bài</label><div class="chon-lop" id="lop"></div></div>
    <div class="field"><label for="tim">Hoặc chọn riêng từng học sinh</label><input id="tim" placeholder="gõ tên hoặc tên đăng nhập để tìm" autocomplete="off"><div id="goiY" class="chon-lop" style="margin-top:6px"></div><div id="chips" class="row"></div></div>
    <p class="muted" id="nhan"></p>
    <div class="row"><button class="btn btn-primary" type="submit">${che === 'sua' ? 'Lưu thay đổi' : 'Giao bài'}</button><button class="linkbtn" type="button" id="huy">Huỷ</button></div>
  </form>`;
  const lopBox = $('#lop'), mauHT = () => che === 'moi' ? maus.find(m => m.id === +$('#bm').value) : { ...goc, ten_bo: KHO.tenBo(goc.bo), ky: KHO.theo[goc.bo]?.ky };
  const khoiBai = () => mauHT().khoi || KHO.theo[mauHT().bo]?.khoi;
  const veXem = () => { const m = mauHT(); $('#xem').innerHTML = `<b>${esc(m.ten || m.tieu_de)}</b>${esc(KHO.KY[m.ky] || '')} · ${esc(TEN_KHOI[khoiBai()] || '')} · ${moTa({ ...m, ten_bo: m.ten_bo, nhom: m.nhom || [] })} · ${m.khong_gio ? 'không giới hạn giờ' : m.giay + ' giây/câu (đúng/sai ' + m.giay_tf + ')'}`; };
  const veLop = () => {
    const k = khoiBai(), ds = tq.lop.filter(l => l.khoi === k);
    lopBox.innerHTML = (k === '8r' ? `<label><input type="checkbox" data-nhom value="8r" ${(g.dich.khoi || []).includes('8r') ? 'checked' : ''}> Cả nhóm Tin 8 rút gọn (${ds.reduce((a, l) => a + l.n, 0)} HS)</label>` : '') +
      (ds.map(l => `<label><input type="checkbox" data-lop value="${esc(l.lop)}" ${(g.dich.lop || []).includes(l.lop) ? 'checked' : ''}> ${esc(l.lop)} <span class="muted">(${l.n})</span></label>`).join('') || '<span class="muted">Chưa có HS nào thuộc khối của bài này.</span>');
    capNhat();
  };
  const capNhat = () => { const n = [...lopBox.querySelectorAll('[data-lop]:checked')].reduce((a, c) => a + (tq.lop.find(l => l.lop === c.value && l.khoi === khoiBai())?.n || 0), 0); $('#nhan').textContent = `Đã chọn ${lopBox.querySelectorAll(':checked').length} lớp/nhóm (khoảng ${n} HS theo lớp) và ${hsChon.size} HS riêng lẻ.`; };
  const veChips = () => { $('#chips').innerHTML = [...hsChon].map(([id, t]) => `<span class="chip">${esc(t)}<button type="button" data-bo="${id}" aria-label="Bỏ">×</button></span>`).join(''); document.querySelectorAll('[data-bo]').forEach(b => b.onclick = () => { hsChon.delete(+b.dataset.bo); veChips(); capNhat(); }); };
  if (che === 'moi') {
    const veDs = () => { const t = ($('#timBai').value || '').toLowerCase(); $('#bm').innerHTML = maus.filter(m => !t || (m.ten + ' ' + m.ten_bo).toLowerCase().includes(t) || m.id === mauChon).map(m => `<option value="${m.id}" ${m.id === mauChon ? 'selected' : ''}>${esc(m.ten)} · ${esc(KHO.KY[m.ky] || '')} · ${esc(TEN_KHOI[m.khoi] || '')}</option>`).join(''); };
    veDs(); $('#timBai').oninput = () => { const t = $('#timBai').value.toLowerCase(), m = maus.find(x => (x.ten + ' ' + x.ten_bo).toLowerCase().includes(t)); if (m && t) mauChon = m.id; veDs(); veXem(); g.dich = { lop: [], khoi: [], hs: [] }; veLop(); };
    $('#bm').onchange = () => { mauChon = +$('#bm').value; veXem(); g.dich = { ...g.dich, lop: [], khoi: [] }; veLop(); };
    $('#taoMoi').onclick = () => { mau = null; sauTao = 'moi'; chuyen('tao'); };
  }
  veXem(); veLop(); veChips(); lopBox.onchange = capNhat;
  let ds = null;
  $('#tim').oninput = nhanh(async e => {
    const t = e.target.value.trim().toLowerCase(); if (t.length < 2) { $('#goiY').innerHTML = ''; return; }
    ds ||= (await goi('gv/hoc-sinh')).hs;
    hsChon.forEach((v, id) => { const h = ds.find(x => x.id === id); if (h && v[0] === '#') hsChon.set(id, h.ten + ' · ' + h.lop); });
    const kq = ds.filter(h => (h.ten + ' ' + h.tk).toLowerCase().includes(t)).slice(0, 12);
    $('#goiY').innerHTML = kq.map(h => `<button type="button" class="btn btn-ghost btn-sm" data-them="${h.id}" data-ten="${esc(h.ten + ' · ' + h.lop)}">+ ${esc(h.ten)} · ${esc(h.lop)}</button>`).join('') || '<span class="muted">Không thấy.</span>';
    document.querySelectorAll('[data-them]').forEach(b => b.onclick = () => { hsChon.set(+b.dataset.them, b.dataset.ten); veChips(); capNhat(); });
  });
  $('#huy').onclick = () => { mau = null; chuyen(che === 'moi' ? 'bai' : 'ct'); };
  $('#fg').onsubmit = nhanh(async e => {
    e.preventDefault();
    const lop = [...lopBox.querySelectorAll('[data-lop]:checked')].map(c => c.value), khoi = [...lopBox.querySelectorAll('[data-nhom]:checked')].map(c => c.value);
    const body = { so_lan: +$('#sl').value, han: $('#han').value ? new Date($('#han').value).getTime() : null, cach_tinh: $('#ct').value, dich: { lop, khoi, hs: [...hsChon.keys()] } };
    if ($('#tt').value.trim()) body.tieu_de = $('#tt').value.trim();
    let r;
    if (che === 'moi') r = await goi('gv/bai-giao', { ...body, bai_id: mauChon });
    else r = await goi(`gv/bai-giao/${goc.id}/${che}`, { ...body, tieu_de: body.tieu_de || goc.tieu_de });
    toast(che === 'sua' ? 'Đã lưu.' : 'Đã giao bài.'); const id = r.id || goc?.id; mau = null; ct = { id }; chuyen('ct');
  });
}

/* ---------- kết quả một bài ---------- */
async function veChiTiet() {
  $('#view').innerHTML = '<p class="muted">Đang tải kết quả…</p>';
  let d; await nhanh(async () => { d = await goi(`gv/bai-giao/${ct.id}/ket-qua`); })(); if (!d) return chuyen('dg');
  const b = d.bai, hs = Chung.sapHS(d.hs), lops = [...new Set(hs.map(h => h.lop))];
  const loc = ct.loc || '', hien = hs.filter(h => !loc || h.lop === loc);
  const dem = t => hien.filter(h => h.trang_thai === t).length, dd = hien.filter(h => h.diem != null);
  const tb = dd.length ? dd.reduce((a, h) => a + h.diem, 0) / dd.length : null;
  $('#view').innerHTML = `
  <div class="row" style="justify-content:space-between;width:100%"><div class="stack" style="gap:4px"><button class="linkbtn" id="ve">← Danh sách bài</button><h1>${esc(b.tieu_de)}</h1>
    <span class="muted">${esc(KHO.tenBo(b.bo))} · ${b.so_cau ? b.so_cau + ' câu' : 'cả chủ đề'} · ${b.khong_gio ? 'không giới hạn giờ' : b.giay + ' giây/câu (đúng/sai ' + b.giay_tf + ')'} · ${b.so_lan ? 'tối đa ' + b.so_lan + ' lần' : 'không giới hạn số lần'} · tính điểm ${b.cach_tinh === 'cao' ? 'cao nhất' : b.cach_tinh === 'cuoi' ? 'lần cuối' : 'lần đầu'} · hạn ${b.han ? gio(b.han) : 'không có'}${b.trang_thai === 'dong' ? ' · ĐÃ ĐÓNG' : ''}</span></div>
    <div class="hang-nut"><button class="btn btn-ghost btn-sm" id="csv">Tải CSV điểm</button><button class="btn btn-ghost btn-sm" id="gl">Giao lại</button><button class="btn btn-ghost btn-sm" id="sua">Sửa hạn / số lần</button>
      <button class="btn btn-ghost btn-sm" id="dong">${b.trang_thai === 'mo' ? 'Đóng bài' : 'Mở lại bài'}</button>${ME.qtv ? '<button class="btn btn-danger btn-sm" id="xoa">Xoá</button>' : ''}</div></div>
  <div class="so-lieu"><div class="card"><span class="muted">Đã nộp</span><b class="num">${dem('da_nop')}/${hien.length}</b></div><div class="card"><span class="muted">Đang làm</span><b class="num">${dem('dang_lam')}</b></div>
    <div class="card"><span class="muted">Chưa làm</span><b class="num">${dem('chua_lam')}</b></div><div class="card"><span class="muted">Điểm trung bình</span><b class="num">${so(tb)}</b></div></div>
  <div class="thanh-cong-cu"><select id="loc" class="input"><option value="">Tất cả lớp</option>${lops.map(l => `<option ${l === loc ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select>
    <button class="btn btn-ghost btn-sm" id="chonChua">Chọn HS chưa nộp</button><button class="btn btn-ghost btn-sm" id="chonThap">Chọn HS dưới 5 điểm</button>
    <button class="btn btn-primary btn-sm" id="them">Cho làm lại / gia hạn (+1 lượt) cho HS đã chọn</button></div>
  <div class="table-wrap" style="width:100%"><table class="table bang-gv"><thead><tr><th><input type="checkbox" id="chonHet" aria-label="Chọn tất cả học sinh" title="Chọn / bỏ chọn tất cả"></th><th>Lớp</th><th>STT</th><th>Họ và tên</th><th>Trạng thái</th><th>Số lần</th><th>Điểm (thang 10)</th><th>Điểm game</th><th>Các lần</th><th>Nộp lúc</th></tr></thead><tbody>
  ${hien.map(h => `<tr><td><input type="checkbox" data-hs="${h.id}" aria-label="Chọn ${esc(h.ten)}"></td><td>${esc(h.lop)}</td><td class="num">${h.stt ?? '–'}</td><td>${esc(h.ten)}</td>
    <td><span class="pill ${h.trang_thai === 'da_nop' ? 'ok' : h.trang_thai === 'dang_lam' ? 'warn' : ''}">${TT[h.trang_thai]}</span>${h.tre ? ' <span class="pill warn">trễ</span>' : ''}${h.them ? ` <span class="pill">+${h.them} lượt</span>` : ''}</td>
    <td class="num">${h.so_lan}</td><td class="num"><b>${so(h.diem)}</b></td><td class="num">${h.diem_game == null ? '–' : so(h.diem_game)}</td><td class="num">${h.diem_cac_lan.map(so).join(' · ') || '–'}</td><td class="num">${gio(h.nop_luc)}</td></tr>`).join('') || '<tr><td colspan="9" class="muted">Chưa có HS nào nhận bài này.</td></tr>'}</tbody></table></div>
  <h2>Câu sai nhiều</h2>
  ${d.cau.length ? `<div class="table-wrap" style="width:100%"><table class="table bang-gv"><thead><tr><th>Câu</th><th>Nội dung</th><th>Tỉ lệ chưa đúng</th><th>Số HS</th></tr></thead><tbody>
  ${d.cau.slice(0, 15).map(c => { const q = KHO.cau(b.bo, c.id), t = c.sai / c.tong; return `<tr><td>${esc(q?.label || c.id)}</td><td class="rong">${esc((q?.q || '').slice(0, 110))}</td><td class="num"><span class="sai-thanh" style="width:${Math.round(t * 90)}px"></span> ${Math.round(t * 100)}%</td><td class="num">${c.sai}/${c.tong}</td></tr>`; }).join('')}</tbody></table></div>` : '<p class="muted">Chưa có bài nộp nên chưa thống kê được.</p>'}`;
  $('#ve').onclick = () => chuyen('dg');
  $('#loc').onchange = e => { ct.loc = e.target.value; veChiTiet(); };
  const chon = f => document.querySelectorAll('[data-hs]').forEach(c => { c.checked = f(hien.find(h => h.id === +c.dataset.hs)); });
  const ov = () => [...document.querySelectorAll('[data-hs]')], capNhatHet = () => { const a = ov(), n = a.filter(c => c.checked).length, t = $('#chonHet'); t.checked = a.length > 0 && n === a.length; t.indeterminate = n > 0 && n < a.length; };
  $('#chonHet').onchange = e => { ov().forEach(c => c.checked = e.target.checked); capNhatHet(); };
  ov().forEach(c => c.addEventListener('change', capNhatHet));
  $('#chonChua').onclick = () => { chon(h => h.trang_thai !== 'da_nop'); capNhatHet(); };
  $('#chonThap').onclick = () => { chon(h => h.diem != null && h.diem < 5); capNhatHet(); };
  $('#them').onclick = () => {
    const ids = [...document.querySelectorAll('[data-hs]:checked')].map(c => +c.dataset.hs); if (!ids.length) return toast('Thầy/cô tick chọn HS trước.');
    hop('Cho làm lại', `<p>Cộng thêm <b>1 lượt làm</b> cho ${ids.length} học sinh đã chọn. HS có lượt thêm cũng làm được dù đã quá hạn. Các lần làm cũ vẫn giữ nguyên.</p>`, 'Cho làm lại', async () => { await goi(`gv/bai-giao/${ct.id}/them-luot`, { hs: ids, them: 1 }); toast('Đã cho thêm lượt.'); veChiTiet(); });
  };
  $('#csv').onclick = () => Chung.taiCsv(`diem-${b.tieu_de.replace(/[^\p{L}\p{N}]+/gu, '-')}.csv`, [
    ['Lớp', 'STT', 'Họ và tên', 'Tên đăng nhập', 'Trạng thái', 'Số lần làm', 'Điểm thang 10 (theo cách tính)', 'Điểm game (lần được tính)', 'Điểm game cao nhất', 'Điểm cao nhất', 'Điểm lần cuối', 'Điểm các lần', 'Nộp lúc', 'Có nộp trễ', 'Lượt thêm'],
    ...hien.map(h => [h.lop, h.stt ?? '', h.ten, h.tk, TT[h.trang_thai], h.so_lan, h.diem ?? '', h.diem_game ?? '', h.game_cao ?? '', h.cao ?? '', h.cuoi ?? '', h.diem_cac_lan.map(so).join(' | '), h.nop_luc ? new Date(h.nop_luc).toLocaleString('vi-VN') : '', h.tre ? 'có' : '', h.them || ''])]);
  const goc = (await goi('gv/bai-giao')).bai.find(x => x.id === ct.id);
  const lay = x => ({ id: x.id, goc: x.tieu_de, tieu_de: x.tieu_de, bo: x.bo, nhom: x.nhom, so_cau: x.so_cau, so_ds: x.so_ds, giay: x.giay, giay_tf: x.giay_tf, khong_gio: x.khong_gio, so_lan: x.so_lan, han: x.han, cach_tinh: x.cach_tinh, dich: x.dich });
  $('#gl').onclick = () => { mau = { ...lay(goc), tieu_de: goc.tieu_de + ' (giao lại)', han: Date.now() + 3 * 864e5, dich: { lop: [], khoi: [], hs: [] } }; chuyen('giao-lai'); };
  $('#sua').onclick = () => { mau = lay(goc); chuyen('sua'); };
  $('#dong').onclick = nhanh(async () => { await goi(`gv/bai-giao/${ct.id}/trang-thai`, { trang_thai: b.trang_thai === 'mo' ? 'dong' : 'mo' }); veChiTiet(); });
  if ($('#xoa')) $('#xoa').onclick = () => hop('Xoá bài giao?', `<p>Xoá "<b>${esc(b.tieu_de)}</b>" cùng <b>toàn bộ lượt làm và điểm</b> của học sinh. Không khôi phục được. Nếu chỉ muốn học sinh thôi làm, hãy dùng "Đóng bài".</p>`, 'Xoá hẳn', async () => { await goi(`gv/bai-giao/${ct.id}/xoa`, {}); toast('Đã xoá.'); chuyen('dg'); });
}

/* ---------- học sinh ---------- */
async function veHocSinh() {
  $('#view').innerHTML = '<div class="stack"><span class="kick">Quản lí</span><h1>Học sinh</h1></div><p class="muted">Đang tải…</p>';
  let ds; await nhanh(async () => { ds = (await goi('gv/hoc-sinh')).hs; })(); if (!ds) return;
  ds = Chung.sapHS(ds);
  const lops = [...new Set(ds.map(h => h.lop))], st = { lop: '', t: '' };
  $('#view').innerHTML = `<div class="stack"><span class="kick">Quản lí</span><h1>Học sinh (${ds.length})</h1></div>
  <div class="thanh-cong-cu"><select id="l" class="input"><option value="">Chọn lớp…</option>${lops.map(l => `<option>${esc(l)}</option>`).join('')}</select><input id="t" class="input" placeholder="Tìm theo tên / tên đăng nhập"></div>
  <p class="muted">Chọn lớp hoặc gõ tên để xem.${ME.qtv ? ' "Đặt lại mật khẩu" đưa mật khẩu về ngày sinh (ddmmyyyy), HS sẽ phải đặt mật khẩu mới ở lần vào sau.' : ''} "Đề cương" là bộ câu HS làm: chuyển HS hòa nhập sang Tin 8 rút gọn ở đây.</p>
  <div id="kq" style="width:100%"></div>`;
  const ve2 = () => {
    const t = st.t.toLowerCase(), r = ds.filter(h => (!st.lop || h.lop === st.lop) && (!t || (h.ten + ' ' + h.tk).toLowerCase().includes(t)));
    if (!st.lop && t.length < 2) return $('#kq').innerHTML = '';
    $('#kq').innerHTML = `<div class="table-wrap"><table class="table bang-gv"><thead><tr><th>Lớp</th><th>STT</th><th>Họ và tên</th><th>Tên đăng nhập</th><th>Đề cương</th><th>Mật khẩu</th><th></th></tr></thead><tbody>
    ${r.slice(0, 200).map(h => `<tr><td>${esc(h.lop)}</td><td class="num">${h.stt ?? '–'}</td><td>${esc(h.ten)}</td><td>${esc(h.tk)}</td>
      <td><select class="input" data-k="${h.id}" style="min-height:36px">${Object.entries(TEN_KHOI).map(([k, v]) => `<option value="${k}" ${h.khoi === k ? 'selected' : ''}>${v}</option>`).join('')}</select></td>
      <td>${h.da_doi ? '<span class="pill ok">đã tự đặt</span>' : '<span class="pill">mặc định</span>'}</td><td>${ME.qtv ? `<button class="btn btn-ghost btn-sm" data-r="${h.id}" data-ten="${esc(h.ten)}">Đặt lại mật khẩu</button>` : ''}</td></tr>`).join('') || '<tr><td colspan="7" class="muted">Không thấy.</td></tr>'}</tbody></table></div>${r.length > 200 ? '<p class="muted">Chỉ hiện 200 HS đầu, hãy lọc thêm.</p>' : ''}`;
    document.querySelectorAll('[data-k]').forEach(s => s.onchange = nhanh(async () => { await goi(`gv/hoc-sinh/${s.dataset.k}/khoi`, { khoi: s.value }); ds.find(h => h.id === +s.dataset.k).khoi = s.value; tq = null; toast('Đã đổi đề cương.'); }));
    document.querySelectorAll('[data-r]').forEach(b => b.onclick = () => hop('Đặt lại mật khẩu', `<p>Đưa mật khẩu của <b>${esc(b.dataset.ten)}</b> về ngày sinh (ddmmyyyy)?</p>`, 'Đặt lại', async () => { await goi(`gv/hoc-sinh/${b.dataset.r}/dat-lai-mk`, {}); ds.find(h => h.id === +b.dataset.r).da_doi = 0; toast('Đã đặt lại.'); ve2(); }));
  };
  $('#l').onchange = e => { st.lop = e.target.value; ve2(); }; $('#t').oninput = e => { st.t = e.target.value.trim(); ve2(); };
}
khoiDong();
