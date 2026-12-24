/* Ôn tập Tin học (học sinh): đăng nhập → chỉ làm các bài thầy/cô đã giao → máy chủ chấm điểm và lưu mọi lượt làm. */
const VAO_NHANH = true;              // TẠM THỜI: chọn lớp → chọn tên là vào, không mật khẩu (đặt false + đặt VAO_NHANH=false ở may-chu/src/index.js để bắt mật khẩu lại)
const HIEN_DAP_AN = true;            // đổi thành false nếu chỉ muốn báo câu đúng/sai, không lộ đáp án
const TEN_KHOI = KHO.TEN_KHOI, tenKy = (bo, td) => /làm thêm/i.test(td) ? 'Điểm thường xuyên' : KHO.KY[KHO.theo[bo]?.ky] || '';   // bài làm thêm: không gắn nhãn kì thi kẻo HS tưởng là điểm HK
const { $, esc, so, gio, goi } = Chung;
const VIEW = {};   // các màn khác (ho_so.js, game.js) tự đăng ký vào đây

let ME = null, view = 'home', bai = null, lam = null, CB = null;
let GV = null;   // thầy/cô (GV hoặc QTV) đăng nhập ở web HS: xem như khách, thêm nút "Trang GV"
/* gv.html giữ phiên ở khoá riêng (tienTo + 'gv'): bấm "Trang GV" thì chép phiên sang để khỏi đăng nhập lại; thoát ở đây thì bỏ luôn phiên đã chép. */
function phienGV(chep) {
  try {
    const k = (window.CAUHINH?.tienTo || 'othk1') + 'gv:', t = JSON.stringify(Chung.doc('token', null));
    if (chep) { localStorage.setItem(k + 'token', t); localStorage.setItem(k + 'nguoi', JSON.stringify(GV)); }
    else if (localStorage.getItem(k + 'token') === t) { localStorage.removeItem(k + 'token'); localStorage.removeItem(k + 'nguoi'); }
  } catch (e) {}
}
/* Bảng vàng, số liệu trang chủ: máy chủ chỉ tính lại 30 phút một lần, nên trên máy cũng giữ 5 phút, khỏi gọi lại mỗi lần về trang chủ */
const NHO = {};
const goiNho = (duong, giay = 300) => { const m = NHO[duong]; if (m && Date.now() - m.luc < giay * 1000) return m.p; const p = goi(duong); NHO[duong] = { p, luc: Date.now() }; p.catch(() => delete NHO[duong]); return p; };
const cau = id => KHO.cau(lam.bo, id);
const daLam = (q, r) => q.t === 'mc' ? r != null : q.t === 'multi' ? !!r?.length : !!r && q.o.every((_, i) => r[i] != null);
const hanText = h => h ? gio(h) : 'không có hạn';

/* ---------- khung chung ---------- */
const CONG_KHAI = ['home', 'hoc', 'bo', 'bai_hoc', 'dn'];   // màn xem được khi chưa đăng nhập
async function khoiDong() {
  ME = await Chung.khoiPhuc(); if (ME && ME.vai === 'gv') { GV = ME; ME = null; } else if (ME && ME.vai !== 'hs') { Chung.dangXuat(); ME = null; }
  $('#outBtn').onclick = () => { if (GV) phienGV(false); Chung.dangXuat(); ME = null; GV = null; bai = null; lam = null; HOSO = null; BaiThi.quen(); view = 'home'; ve(); };
  $('#inBtn').onclick = () => { view = 'dn'; ve(); scrollTo(0, 0); };
  $('#menuBtn').hidden = false;
  BaiThi.khiDoi = veNav;
  ve();
}
function chuyen(v) { XemSlide.huy(); if (typeof gTimer !== 'undefined') { clearInterval(gTimer); if (GM && GM.pha === 'choi') { guiCho(GM, true); GM = null; } } view = v; lam = null; ve(); scrollTo(0, 0); }
function veNav() {   // menu thay đổi theo trạng thái đăng nhập
  const ml = ME ? [['home', 'Trang chủ'], ['hoc', 'Bài học'], ...(BaiThi.coBai() || view === 'bai_thi' || view === 'bai_thi_xem' ? [['bai_thi', 'Bài thi của em']] : []), ['hs', 'Hồ sơ'], ['bv', 'Bảng vàng']] : [['home', 'Trang chủ'], ['hoc', 'Bài học']];
  const nav = $('#nav'); nav.hidden = ME && ME.doi_mk;
  const hien = view === 'game' && GM?.tap ? 'hoc' : ['lam', 'kq', 'chuanbi', 'game'].includes(view) ? 'home' : view === 'tk' ? 'hs' : view === 'bo' || view === 'bai_hoc' ? 'hoc' : view === 'bai_thi_xem' ? 'bai_thi' : view;
  nav.innerHTML = ml.map(([v, t]) => `<a class="tlink ${v === hien ? 'on' : ''}" href="#" data-v="${v}">${t}</a>`).join('') + (GV ? '<a class="tlink" href="gv.html" id="toiGV">Trang GV</a>' : '');
  if (GV) $('#toiGV').onclick = () => phienGV(true);
  nav.querySelectorAll('.tlink[data-v]').forEach(a => a.onclick = e => { e.preventDefault(); chuyen(a.dataset.v); document.body.classList.remove('menu-open'); });
  veAva();
  $('#outBtn').hidden = !ME && !GV; $('#inBtn').hidden = !!ME || !!GV || view === 'dn';   // đã vào thì ava ở góc phải thay cho nút này
}
/* Ava (nhân vật đang chọn) ở góc phải = nút xem hồ sơ */
let AVA = null;   // nhân vật đã biết, để khỏi gọi lại máy chủ mỗi lần vẽ
function veAva() {
  const b = $('#avaBtn'); b.hidden = false;
  if (!ME) { AVA = null; b.hidden = true; return; }   // chưa vào: dùng nút "Đăng nhập"
  b.classList.remove('khach'); b.title = 'Xem hồ sơ'; b.setAttribute('aria-label', 'Hồ sơ của em');
  const hero = typeof HOSO !== 'undefined' && HOSO ? heroOf(HOSO) : AVA;
  if (hero) AVA = hero;
  b.innerHTML = hero ? `<span class="g-svg">${heroSVG(hero, 'idle')}</span>` : `<span class="ava-ch">${esc((ME.ten || '?').trim().split(/\s+/).pop()[0] || '?')}</span>`;
  b.classList.toggle('on', view === 'hs');
  b.onclick = () => chuyen('hs');
  if (!hero && !veAva.dang) { veAva.dang = true; goi('ho-so').then(h => { AVA = heroOf(h); if (ME) veAva(); }).catch(() => {}).finally(() => { veAva.dang = false; }); }
}
function ve() {
  if (!ME && !CONG_KHAI.includes(view)) view = 'home';
  if (view !== 'dn') ve.gvDn = false;   // rời màn đăng nhập thì lần sau lại thấy màn chọn tên
  document.body.classList.remove('has-stage'); veNav(); $('#thanh').innerHTML = '';
  const vao = n => { if (n.vai === 'gv') { GV = n; ME = null; } else { GV = null; ME = n; } view = 'home'; ve(); };
  if (!ME && view === 'dn' && VAO_NHANH && !ve.gvDn) {
    Chung.veChonTen($('#view'), { kick: 'Năm học 2026–2027', tieuDe: 'Vào làm bài' }, vao);
    // Thầy/cô: chọn ô của mình rồi đăng nhập bằng mật khẩu như bình thường (HS vẫn vào nhanh không cần mật khẩu)
    $('#view').insertAdjacentHTML('beforeend', `<div class="card stack" style="width:100%"><span class="kick">Thầy/cô</span>
      <div class="row" style="flex-wrap:wrap;gap:8px"><button type="button" class="btn btn-ghost" data-gv="gv">👩‍🏫 Giáo viên</button><button type="button" class="btn btn-ghost" data-gv="qtv">🛡️ Quản trị viên</button></div>
      <p class="muted" style="margin:0">Cần mật khẩu để vào.</p></div>`);
    $('#view').querySelectorAll('[data-gv]').forEach(b => b.onclick = () => { ve.gvDn = b.dataset.gv; ve(); scrollTo(0, 0); });
    return;
  }
  if (!ME && view === 'dn' && ve.gvDn) {
    const qtv = ve.gvDn === 'qtv';
    Chung.veDangNhap($('#view'), qtv ? { kick: 'Quản trị viên', tieuDe: 'Đăng nhập quản trị viên', vai: 'gv', qtv: true, nhanTk: 'Tên đăng nhập quản trị viên' }
      : { kick: 'Giáo viên', tieuDe: 'Đăng nhập giáo viên', vai: 'gv', nhanTk: 'Tên đăng nhập giáo viên', tk: 'giaovien' }, n => { ve.gvDn = false; vao(n); });
    $('#view').insertAdjacentHTML('beforeend', '<p class="muted"><a href="#" id="veChon">← Quay lại chọn tên học sinh</a></p>');
    $('#veChon').onclick = e => { e.preventDefault(); ve.gvDn = false; ve(); };
    return;
  }
  if (!ME && view === 'dn') return Chung.veDangNhap($('#view'), { kick: 'Năm học 2026–2027', tieuDe: 'Đăng nhập',
    mota: 'Đăng nhập để làm các bài thầy/cô đã giao.', nhanTk: 'Tên đăng nhập (tài khoản OLM)',
    goiY: 'Lần đầu: mật khẩu là ngày sinh viết liền, dạng ddmmyyyy (ví dụ 05022013).' }, vao);
  if (ME && ME.doi_mk) return Chung.veDoiMk($('#view'), true, () => { ME.doi_mk = false; ve(); });
  if (view === 'dn') view = 'home';
  if (VIEW[view]) return VIEW[view]();
  if (view === 'tk') return veTaiKhoan();
  if (view === 'chuanbi' && CB) return veChuanBi(CB);
  if (view === 'kq') return veKetQua();
  VIEW.home();
}

/* ---------- thẻ bài được giao ---------- */
function theBai(b) {
  const qua = b.han && Date.now() > b.han, con = b.so_lan ? b.so_lan - b.da_lam : Infinity, nh = nhanHan(b);
  let pill = '<span class="pill">Chưa làm</span>';
  if (b.dang_lam) pill = '<span class="pill warn">Đang làm dở</span>';
  else if (b.da_nop) pill = `<span class="pill ok">${so(b.diem)} điểm</span>`;
  else if (b.trang_thai === 'dong') pill = '<span class="pill no">Đã đóng</span>';
  else if (qua && !b.co_the_lam) pill = '<span class="pill no">Quá hạn</span>';
  const nut = b.dang_lam ? `<button class="btn btn-primary btn-sm" data-lam="${b.id}">Chơi tiếp</button>`
    : b.co_the_lam ? `<button class="btn btn-primary btn-sm" data-lam="${b.id}">${b.da_nop ? 'Chơi lại' : 'Vào chơi'}</button>` : '';
  return `<div class="card stack bai k-${b.khoi} ${b.trang_thai === 'mo' && !b.da_nop && nh.cls ? 'u-' + nh.cls : ''}"><span class="kick">${esc(tenKy(b.bo, b.tieu_de))} · ${esc(TEN_KHOI[b.khoi])}</span><h3>${esc(b.tieu_de)}</h3>
    <span class="muted">${b.so_cau ? b.so_cau + ' câu' : 'Cả bộ câu của bài'} · ${b.khong_gio ? 'không giới hạn giờ' : b.giay + ' giây/câu'} · Đã làm ${b.da_lam}${b.so_lan ? '/' + b.so_lan : ''} lần${b.so_lan ? '' : ' · làm không giới hạn'}${b.da_nop && b.cach_tinh === 'cao' ? ' · tính điểm cao nhất' : b.da_nop && b.cach_tinh === 'cuoi' ? ' · tính lần cuối' : ''}</span>
    <div class="row">${pill}${b.trang_thai === 'mo' && !b.da_nop || nh.cls === 'no' ? `<span class="pill ${nh.cls}">${nh.text}</span>` : ''}${b.lan_cuoi?.tre ? '<span class="pill warn">Nộp trễ</span>' : ''}</div>
    <div class="row">${nut}${b.da_nop ? `<button class="btn btn-ghost btn-sm" data-xem="${b.lan_cuoi.id}">Xem lần gần nhất</button>` : ''}${!nut && !b.da_nop && b.trang_thai === 'mo' ? '<span class="muted">Nhờ thầy/cô cho làm thêm.</span>' : ''}${!b.co_the_lam && b.da_nop && b.trang_thai === 'mo' && con <= 0 ? '<span class="muted">Hết lượt. Muốn làm lại, nhờ thầy/cô.</span>' : ''}</div></div>`;
}
function bangDiem(ds) {
  const rows = ds.filter(b => b.da_nop);
  if (!rows.length) return '';
  return `<h2>Điểm của em</h2><div class="table-wrap" style="width:100%"><table class="table"><thead><tr><th>Bài</th><th>Số lần</th><th>Các lần</th><th>Điểm tính</th></tr></thead><tbody>
  ${rows.map(b => `<tr><td>${esc(b.tieu_de)}</td><td class="num">${b.da_nop}</td><td class="num">${b.cac_lan.map(l => so(l.diem)).join(' · ')}</td><td class="num"><b>${so(b.diem)}</b></td></tr>`).join('')}
  </tbody></table></div>`;
}

/* ---------- làm bài (chế độ game: xem game.js) ---------- */
async function moBai(id) {
  const b = bai.find(x => x.id === id); if (!b) return;
  if (b.dang_lam) return batDauChoi(id);       // làm tiếp lượt đang dở
  CB = b; view = 'chuanbi'; lam = null; ve(); scrollTo(0, 0);
}
async function xemLuot(id) {
  try { lam = await goi('luot/' + id); view = 'kq'; ve(); scrollTo(0, 0); } catch (e) { toast(e.message); }
}
function dsLam() {   // danh sách câu của lượt, kèm thứ tự đáp án cố định theo lượt
  return lam.cau.map(id => {
    const q = cau(id); if (!q) return null;
    const thuTu = q.o.map((_, i) => i), coDinh = q.t === 'tf' || q.o.some(s => /tất cả|cả 3|cả ba/i.test(s));
    return { q, o: coDinh ? thuTu : Chung.xaoCoHat(thuTu, lam.luot_id + ':' + id) };
  }).filter(Boolean);
}
function veKetQua() {
  const k = lam.kq || lam.ket_qua, ds = dsLam();
  $('#view').innerHTML = `
  <div class="stack" style="gap:4px"><span class="kick">${esc(ME.ten)} · ${esc(ME.lop)} · Lần ${lam.lan}</span><h1>${esc(lam.tieu_de)}</h1></div>
  <div class="card card-dark stack ketqua"><span class="kick">Kết quả lần ${lam.lan} · nộp ${gio(k.nop_luc)}${k.tre ? ' · nộp trễ' : ''}</span>
    <b class="diem num">${so(k.diem)}<small>/10</small></b><p>Đúng hoàn toàn ${k.dung}/${k.tong} câu${k.diem_game != null ? ' · điểm game ' + so(k.diem_game) : ''}. Điểm đã được lưu, thầy/cô xem được.</p>${k.cap ? `<p>Cấp ${k.cap} · ${so(k.xp)} XP</p>` : ''}</div>
  ${(k.thanh_tuu_moi || []).length ? `<div class="banner ok" style="width:100%"><b>Thành tựu mới!</b>${k.thanh_tuu_moi.map(id => TT.theo[id]).filter(Boolean).map(d => `${d.icon} ${esc(d.ten)} (+${d.xp} XP)`).join(' · ')}</div>` : ''}
  ${ds.map((x, i) => theCau(x.q, x.o, lam.tl[x.q.id], i, true)).join('')}`;
  $('#thanh').innerHTML = `<div class="pnav"><button class="btn btn-primary" id="ve">← Danh sách bài</button></div>`;
  $('#ve').onclick = () => chuyen('home');
}
function theCau(q, c, r, i, khoa) {
  const p = khoa ? CHAM.chamCau(q, r) : 0;
  const dau = khoa ? `<span class="pill ${p === 1 ? 'ok' : 'no'}">${p === 1 ? 'Đúng' : daLam(q, r) ? 'Chưa đúng' : 'Chưa làm xong'}</span>` : '';
  let than;
  if (q.t === 'tf') {
    than = c.map(k => {
      const nut = (d, chu) => {
        const chon = r?.[k] === d;
        let cls = chon ? 'on' : '';
        if (khoa) cls = chon ? (d === q.a[k] ? 'good' : 'bad') : (HIEN_DAP_AN && d === q.a[k] ? 'missed' : '');
        return `<button type="button" class="opt ds ${cls} ${khoa ? 'locked' : ''}" ${khoa ? 'disabled' : `data-q="${q.id}" data-v="${k}" data-d="${+d}"`} aria-pressed="${chon}">${chu}</button>`;
      };
      return `<div class="yds"><span>${'abcd'[k]}) ${esc(q.o[k])}</span><span class="row">${nut(true, 'Đúng')}${nut(false, 'Sai')}</span></div>`;
    }).join('');
  } else {
    than = '<div class="opts">' + c.map((k, j) => {
      const chon = q.t === 'mc' ? r === k : !!r?.includes(k), dung = q.t === 'mc' ? q.a === k : q.a.includes(k);
      let cls = chon ? 'on' : '';
      if (khoa) cls = chon ? (HIEN_DAP_AN || p === 1 ? (dung ? 'good' : 'bad') : 'on') : (HIEN_DAP_AN && dung ? 'missed' : '');
      return `<button type="button" class="opt ${q.t === 'multi' ? 'multi' : ''} ${cls} ${khoa ? 'locked' : ''}" ${khoa ? 'disabled' : `data-q="${q.id}" data-v="${k}"`} aria-pressed="${chon}">
        <span class="mark"></span><span>${'ABCD'[j]}. ${q.oimg ? `<img class="anh-chon" src="${q.oimg[k]}" alt="Hình ${'ABCD'[j]}">` : esc(q.o[k])}</span></button>`;
    }).join('') + '</div>';
  }
  return `<article class="card stack cau"><div class="row"><span class="kick">Câu ${i + 1}</span><span class="muted">Đề cương: ${q.label}</span>${dau}</div>
    <p class="hoi">${esc(q.q)}</p>
    ${[].concat(q.img || []).map((s, i, a) => `${a.length > 1 ? `<small class="anh-so">Hình ${i + 1}</small>` : ''}<img class="anh" src="${s}" alt="Hình ${i + 1} của câu hỏi">`).join('')}
    ${q.table ? `<div class="table-wrap"><table class="table">${q.table.map((h, n) => `<tr>${h.map(o => n ? `<td>${esc(o)}</td>` : `<th>${esc(o)}</th>`).join('')}</tr>`).join('')}</table></div>` : ''}
    ${than}</article>`;
}

/* ---------- kiến thức, tài khoản ---------- */
function veTaiKhoan() {
  $('#view').innerHTML = `<div class="stack" style="gap:4px"><span class="kick">${TEN_KHOI[ME.khoi]} · ${esc(ME.lop)}</span><h1>${esc(ME.ten)}</h1><p class="muted">Tên đăng nhập: ${esc(ME.tk)}</p></div><div id="mkBox" style="width:100%"></div>`;
  Chung.veDoiMk($('#mkBox'), false, () => { view = 'home'; ve(); });
}
