/* Trang chủ: chưa đăng nhập vẫn xem được giới thiệu, số liệu tổng hợp, danh sách bài học và tóm tắt kiến thức.
   Đã đăng nhập: bài chưa làm (sắp theo hạn nộp) → bài đã làm → hồ sơ rút gọn → bảng vàng rút gọn → bài học.
   Làm bài, game, hồ sơ, bảng vàng vẫn cần đăng nhập; HS chỉ làm bài đã giao. */
let hocKhoi = '', hocKy = '', boChon = null;
const hoTen = ten => ten.trim().split(/\s+/).slice(-1)[0];

/* nhãn hạn nộp: quá hạn / sắp hết hạn / còn bao lâu */
function nhanHan(b) {
  if (!b.han) return { text: 'Không có hạn nộp', cls: '' };
  const d = b.han - Date.now(), gio_ = Math.floor(d / 36e5), ngay_ = Math.floor(d / 864e5);
  if (d < 0) return { text: 'Quá hạn · ' + gio(b.han), cls: 'no' };
  if (gio_ < 24) return { text: gio_ < 1 ? 'Sắp hết hạn · còn dưới 1 giờ' : `Sắp hết hạn · còn ${gio_} giờ`, cls: 'warn' };
  if (ngay_ < 3) return { text: `Còn ${ngay_} ngày · hạn ${gio(b.han)}`, cls: 'warn' };
  return { text: `Còn ${ngay_} ngày · hạn ${gio(b.han)}`, cls: '' };
}
const heroRow = (ids, pose) => ids.map(id => `<span class="g-svg">${heroSVG(id, pose)}</span>`).join('');

/* danh sách bộ câu hỏi theo khối / kỳ (từ kho học liệu) */
function dsBoHtml() {
  const khois = Object.keys(TEN_KHOI).filter(k => KHO.ds.some(b => b.khoi === k));
  if (!khois.includes(hocKhoi)) hocKhoi = khois.includes(ME?.khoi) ? ME.khoi : khois[0];
  const trongKhoi = KHO.ds.filter(b => b.khoi === hocKhoi), kys = Object.keys(KHO.KY).filter(k => trongKhoi.some(b => b.ky === k));
  if (hocKy && !kys.includes(hocKy)) hocKy = '';
  const ds = trongKhoi.filter(b => !hocKy || b.ky === hocKy);
  return `<div class="tabs" role="tablist" aria-label="Khối">${khois.map(k => `<button type="button" class="tab ${k === hocKhoi ? 'on' : ''}" data-khoi="${k}" role="tab" aria-selected="${k === hocKhoi}">${TEN_KHOI[k]}</button>`).join('')}</div>
  ${kys.length > 1 ? `<div class="tabs ky">${['', ...kys].map(k => `<button type="button" class="tab ${k === hocKy ? 'on' : ''}" data-ky="${k}">${k ? KHO.KY[k] : 'Mọi kỳ'}</button>`).join('')}</div>` : ''}
  <div class="grid" style="width:100%">${ds.map(b => `<button type="button" class="card card-link stack de-card" data-bo="${esc(b.ma)}"><span class="kick">${esc(KHO.KY[b.ky])} · ${esc(TEN_KHOI[b.khoi])}</span><h3>${esc(b.ten)}</h3>
    <span class="muted">${b.cau.length} câu · ${(b.chude || []).length || 1} chủ đề${(b.chude || []).some(c => c.y) ? ' · có tóm tắt kiến thức' : ''}</span></button>`).join('') || '<p class="muted">Chưa có bài học nào.</p>'}</div>`;
}
function noiDsBo(goc, sau) {
  goc.querySelectorAll('[data-khoi]').forEach(b => b.onclick = () => { hocKhoi = b.dataset.khoi; hocKy = ''; sau(); });
  goc.querySelectorAll('[data-ky]').forEach(b => b.onclick = () => { hocKy = b.dataset.ky; sau(); });
  goc.querySelectorAll('[data-bo]').forEach(b => b.onclick = () => { boChon = b.dataset.bo; view = 'bo'; ve(); scrollTo(0, 0); });
}

/* ---------- chưa đăng nhập ---------- */
async function veCongKhai() {
  const ve2 = () => {
    $('#view').innerHTML = `
    <section class="hero card">
      <div class="stack hero-chu"><span class="kick">Năm học 2026–2027</span><h1>Ôn tập Tin học</h1>
        <p class="lede">Học và ôn Tin học theo từng bài. Mỗi bài thầy/cô giao là một ván Đấu trí: trả lời thật nhanh, ghi điểm, lên cấp và mở khóa nhân vật, thú cưng.</p>
        <div class="row"><button class="btn btn-primary btn-lg" id="dnNut">Đăng nhập để làm bài</button><button class="btn btn-ghost btn-lg" id="xemHoc">Xem các bài học</button></div></div>
      <div class="hero-art" aria-hidden="true"><div class="hero-row">${heroRow(['kai', 'mia', 'robo', 'zed'], 'happy')}</div><div class="hero-pets">${['meo', 'cun', 'tho'].map(id => `<span class="g-svg g-pet">${petSVG(id, 'happy')}</span>`).join('')}</div></div>
    </section>
    <div class="so-lieu" id="soKhai" hidden></div>
    <h2>Học như thế nào?</h2>
    <div class="grid" style="width:100%">
      <div class="card stack"><span class="buoc">1</span><h3>Nhận bài</h3><p class="muted">Thầy/cô giao bài cho lớp. Em đăng nhập bằng tài khoản OLM để thấy bài của mình.</p></div>
      <div class="card stack"><span class="buoc">2</span><h3>Chơi Đấu trí</h3><p class="muted">Mỗi câu có đồng hồ riêng. Đúng càng nhanh càng nhiều điểm, đúng liên tiếp được thưởng thêm.</p></div>
      <div class="card stack"><span class="buoc">3</span><h3>Lên cấp</h3><p class="muted">Nhận XP, huy hiệu, mở khóa nhân vật và thú cưng, xem tên mình trên bảng vàng.</p></div>
    </div>
    <h2>Các bài học</h2>
    <p class="muted" style="margin:0">Ai cũng xem được kiến thức tóm tắt. Muốn làm bài phải đăng nhập và chỉ làm bài đã được giao.</p>
    <div id="dsBo" class="stack" style="width:100%">${dsBoHtml()}</div>`;
    $('#dnNut').onclick = () => { view = 'dn'; ve(); scrollTo(0, 0); };
    $('#xemHoc').onclick = () => { view = 'hoc'; ve(); scrollTo(0, 0); };
    const lai = () => { $('#dsBo').innerHTML = dsBoHtml(); noiDsBo($('#dsBo'), lai); }; noiDsBo($('#dsBo'), lai);
  };
  ve2();
  goi('cong-khai').then(k => {   // số liệu tổng hợp, không có dữ liệu cá nhân
    const e = $('#soKhai'); if (!e || !k) return;
    e.innerHTML = `<div class="card"><span class="muted">Học sinh đã tham gia</span><b class="num">${so(k.hs_da_dung)}</b></div><div class="card"><span class="muted">Lượt làm bài</span><b class="num">${so(k.luot)}</b></div><div class="card"><span class="muted">Câu hỏi đã trả lời</span><b class="num">${so(k.cau)}</b></div>${k.lop_tich_cuc?.length ? `<div class="card"><span class="muted">Lớp tích cực nhất</span><b>${k.lop_tich_cuc.map(l => esc(l.lop)).join(' · ')}</b></div>` : ''}`;
    e.hidden = false;
  }).catch(() => {});
}

/* ---------- đã đăng nhập ---------- */
async function veTrangChuHS() {
  $('#view').innerHTML = `<div class="stack" style="gap:4px"><span class="kick">${TEN_KHOI[ME.khoi]} · ${esc(ME.lop)}</span><h1>Chào ${esc(hoTen(ME.ten))}</h1></div><p class="muted">Đang tải…</p>`;
  const [rb, rh, rv] = await Promise.allSettled([goi('bai-giao'), goi('ho-so'), goi('bang-vang')]);
  if (rb.status === 'rejected') { if (rb.reason.het) return ve(); $('#view').innerHTML += `<div class="banner no" style="width:100%"><b>Chưa tải được</b>${esc(rb.reason.message)}</div><button class="btn btn-ghost" id="thuLai">Thử lại</button>`; $('#thuLai').onclick = veTrangChuHS; return; }
  bai = rb.value.bai; const h = rh.status === 'fulfilled' ? (HOSO = rh.value) : null, bv = rv.status === 'fulfilled' ? rv.value : null;
  const hanSo = b => b.han || Infinity;
  const chua = bai.filter(b => b.trang_thai === 'mo' && (b.dang_lam || (b.co_the_lam && !b.da_nop))).sort((a, b) => (b.dang_lam ? 1 : 0) - (a.dang_lam ? 1 : 0) || hanSo(a) - hanSo(b));
  const xong = bai.filter(b => b.da_nop || (b.trang_thai === 'dong' && b.da_lam)).sort((a, b) => (b.lan_cuoi?.id || 0) - (a.lan_cuoi?.id || 0));
  const khongLam = bai.filter(b => !chua.includes(b) && !xong.includes(b) && b.trang_thai === 'mo' && !b.co_the_lam);   // quá hạn / hết lượt mà chưa nộp
  const hero = h ? heroOf(h) : 'kai', pet = h?.nhan_vat?.pet || '', lv = h?.tien_cap;
  const top3 = (ds, don) => (ds || []).slice(0, 3).map((r, i) => `<li><span class="bv-h">${i + 1}</span><span class="bv-t">${esc(r.ten)} <span class="muted">· ${esc(r.lop)}</span></span><b class="num">${so(r.gia_tri)}${don || ''}</b></li>`).join('');
  $('#view').innerHTML = `
  <section class="card card-dark chao">
    <div class="pf-chars"><span class="g-svg">${heroSVG(hero, 'happy')}</span>${pet && PETS[pet] ? `<span class="g-svg g-pet">${petSVG(pet, 'happy')}</span>` : ''}</div>
    <div class="stack pf-info"><span class="kick">${TEN_KHOI[ME.khoi]} · ${esc(ME.lop)}</span><h1 class="pf-ten">Chào ${esc(hoTen(ME.ten))}!</h1>
      ${lv ? `<div class="pf-lv"><b>Cấp ${lv.lv}</b><span class="num">${so(lv.xp)} XP</span></div><div class="bar"><i style="width:${lv.pct}%"></i></div>
      <div class="row"><span class="pill warn">🔥 ${h.so_lieu.chuoi_ngay} ngày liên tiếp</span><span class="pill">${h.thanh_tuu.length}/${TT.DS.length} huy hiệu</span><button class="btn btn-primary btn-sm" id="toiHoSo">Xem hồ sơ</button></div>` : ''}</div>
  </section>
  <h2>Bài chưa làm ${chua.length ? `<span class="pill">${chua.length}</span>` : ''}</h2>
  ${chua.length ? `<div class="grid" style="width:100%">${chua.map(theBai).join('')}</div>`
    : `<div class="banner ok" style="width:100%"><b>${bai.length ? 'Em đã làm hết bài được giao!' : 'Chưa có bài nào được giao'}</b>${bai.length ? 'Khi thầy/cô giao bài mới, bài sẽ hiện ngay ở đây. Em có thể xem lại kiến thức ở mục "Bài học".' : 'Khi thầy/cô giao bài, bài sẽ hiện ở đây. Trong lúc chờ, em xem kiến thức ở mục "Bài học".'}</div>`}
  ${khongLam.length ? `<h3>Bài không làm được nữa</h3><div class="grid" style="width:100%">${khongLam.map(theBai).join('')}</div>` : ''}
  ${xong.length ? `<h2>Bài đã làm</h2><div class="grid" style="width:100%">${xong.map(theBai).join('')}</div>${bangDiem(xong)}` : ''}
  ${bv ? `<h2>Bảng vàng</h2><div class="grid" style="width:100%"><div class="card stack bv"><h3>🏆 Điểm trung bình</h3><ol class="bv-ds">${top3(bv.diem) || '<li class="muted">Chưa có ai</li>'}</ol></div><div class="card stack bv"><h3>🔥 Chuỗi ngày học</h3><ol class="bv-ds">${top3(bv.chuoi, ' ngày') || '<li class="muted">Chưa có ai</li>'}</ol></div></div><button class="linkbtn" id="toiBv">Xem cả bảng vàng →</button>` : ''}
  <h2>Bài học</h2><div id="dsBo" class="stack" style="width:100%">${dsBoHtml()}</div>`;
  document.querySelectorAll('[data-lam]').forEach(b => b.onclick = () => moBai(+b.dataset.lam));
  document.querySelectorAll('[data-xem]').forEach(b => b.onclick = () => xemLuot(+b.dataset.xem));
  const hs = $('#toiHoSo'); if (hs) hs.onclick = () => chuyen('hs'); const bb = $('#toiBv'); if (bb) bb.onclick = () => chuyen('bv');
  const lai = () => { $('#dsBo').innerHTML = dsBoHtml(); noiDsBo($('#dsBo'), lai); }; noiDsBo($('#dsBo'), lai);
}

VIEW.home = () => ME ? veTrangChuHS() : veCongKhai();

/* ---------- bài học (kho học liệu, xem được khi chưa đăng nhập) ---------- */
VIEW.hoc = function veHoc() {
  const lai = () => { $('#dsBo').innerHTML = dsBoHtml(); noiDsBo($('#dsBo'), lai); };
  $('#view').innerHTML = `<div class="stack"><span class="kick">${ME ? TEN_KHOI[ME.khoi] : 'Kho học liệu'}</span><h1>Bài học</h1><p class="lede">Chọn khối và kỳ, mở một bài để xem kiến thức cần nhớ.${ME ? '' : ' Muốn làm bài, hãy đăng nhập.'}</p></div><div id="dsBo" class="stack" style="width:100%">${dsBoHtml()}</div>`;
  noiDsBo($('#dsBo'), lai);
};
VIEW.bo = function veBo() {
  const b = KHO.theo[boChon]; if (!b) { view = 'hoc'; return ve(); }
  const co = (b.chude || []).some(c => c.y);
  $('#view').innerHTML = `<div class="stack" style="gap:6px"><button class="linkbtn" id="ve">← Các bài học</button><span class="kick">${esc(KHO.KY[b.ky])} · ${esc(TEN_KHOI[b.khoi])}</span><h1>${esc(b.ten)}</h1><span class="muted">${b.cau.length} câu hỏi · ${(b.chude || []).length || 1} chủ đề</span></div>
  <div class="banner" style="width:100%"><b>${ME ? 'Muốn làm bài?' : 'Đăng nhập để làm bài'}</b>${ME ? 'Em làm các bài thầy/cô đã giao ở trang chủ. Ở đây em xem kiến thức để ôn trước.' : 'Chỉ làm được bài thầy/cô đã giao. Kiến thức tóm tắt bên dưới ai cũng xem được.'}</div>
  <div class="row"><button class="btn btn-primary" id="hanhDong">${ME ? 'Về trang chủ' : 'Đăng nhập để làm bài'}</button></div>
  <h2>Kiến thức cần nhớ</h2>
  ${co ? b.chude.filter(c => c.y).map(c => `<details class="card kt"><summary><h3>${esc(c.ten)}</h3></summary><ul>${c.y.map(y => `<li>${esc(y)}</li>`).join('')}</ul></details>`).join('') : `<p class="muted">Bộ này chưa có tóm tắt kiến thức.${(b.chude || []).length ? ' Chủ đề gồm: ' + b.chude.map(c => esc(c.ten)).join('; ') + '.' : ''}</p>`}
  ${b.tuluan?.length ? `<h2>Tự luận</h2>${b.tuluan.map((t, i) => `<details class="card kt"><summary><b>Câu ${i + 1}.</b> ${esc(t.q)}</summary><p><b>Gợi ý trả lời:</b> ${esc(t.a)}</p></details>`).join('')}` : ''}`;
  $('#ve').onclick = () => { view = 'hoc'; ve(); scrollTo(0, 0); };
  $('#hanhDong').onclick = () => { if (ME) chuyen('home'); else { view = 'dn'; ve(); } };
};
