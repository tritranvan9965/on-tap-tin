/* Ôn tập Tin học (học sinh): đăng nhập → chỉ làm các bài thầy/cô đã giao → máy chủ chấm điểm và lưu mọi lượt làm. */
const HIEN_DAP_AN = true;            // đổi thành false nếu chỉ muốn báo câu đúng/sai, không lộ đáp án
const TEN_KHOI = KHO.TEN_KHOI, tenKy = bo => KHO.KY[KHO.theo[bo]?.ky] || '';
const { $, esc, so, gio, goi } = Chung;
const VIEW = {};   // các màn khác (ho_so.js, game.js) tự đăng ký vào đây

let ME = null, view = 'home', kyLoc = '', bai = null, lam = null, dirty = false, luuTimer = null, trangLuu = '';
const cau = id => KHO.cau(lam.bo, id);
const daLam = (q, r) => q.t === 'mc' ? r != null : q.t === 'multi' ? !!r?.length : !!r && q.o.every((_, i) => r[i] != null);
const hanText = h => h ? gio(h) : 'không có hạn';

/* ---------- khung chung ---------- */
async function khoiDong() {
  ME = await Chung.khoiPhuc(); if (ME && ME.vai !== 'hs') { Chung.dangXuat(); ME = null; }
  document.querySelectorAll('.tlink').forEach(a => a.onclick = e => { e.preventDefault(); chuyen(a.dataset.v); document.body.classList.remove('menu-open'); });
  $('#outBtn').onclick = () => { Chung.dangXuat(); ME = null; bai = null; lam = null; view = 'home'; ve(); };
  ve();
}
function chuyen(v) { if (lam && !lam.kq) luuNgay(); if (typeof gTimer !== 'undefined') { clearInterval(gTimer); if (GM && GM.pha === 'choi') GM = null; } view = v; lam = null; ve(); scrollTo(0, 0); }
function ve() {
  const ok = ME && !ME.doi_mk;
  document.querySelectorAll('.tlink').forEach(a => a.classList.toggle('on', a.dataset.v === (view === 'lam' || view === 'kq' ? 'home' : view === 'tk' ? 'hs' : view)));
  $('#nav').hidden = !ok; $('#menuBtn').hidden = !ok; $('#outBtn').hidden = !ME;
  $('#thanh').innerHTML = '';
  if (!ME) return Chung.veDangNhap($('#view'), { kick: 'Năm học 2026–2027', tieuDe: 'Ôn tập Tin học', vai: 'hs',
    mota: 'Đăng nhập để làm các bài thầy/cô đã giao.', nhanTk: 'Tên đăng nhập (tài khoản OLM)',
    goiY: 'Lần đầu: mật khẩu là ngày sinh viết liền, dạng ddmmyyyy (ví dụ 05022013).' }, n => { ME = n; view = 'home'; ve(); });
  if (ME.doi_mk) return Chung.veDoiMk($('#view'), true, () => { ME.doi_mk = false; ve(); });
  if (VIEW[view]) return VIEW[view]();
  if (view === 'kt') return veKienThuc();
  if (view === 'tk') return veTaiKhoan();
  if (view === 'lam') return veLam();
  if (view === 'kq') return veKetQua();
  veNha();
}

/* ---------- danh sách bài được giao ---------- */
async function veNha() {
  $('#view').innerHTML = `<div class="stack" style="gap:4px"><span class="kick">${TEN_KHOI[ME.khoi]} · ${esc(ME.lop)}</span><h1>Chào ${esc(ME.ten.split(' ').slice(-1)[0])}</h1></div><p class="muted">Đang tải bài được giao…</p>`;
  try { bai = (await goi('bai-giao')).bai; } catch (e) { if (e.het) return ve(); $('#view').innerHTML += `<div class="banner no" style="width:100%"><b>Chưa tải được</b>${esc(e.message)}</div><button class="btn btn-ghost" id="thuLai">Thử lại</button>`; $('#thuLai').onclick = veNha; return; }
  const kyCo = [...new Set(bai.map(b => KHO.theo[b.bo]?.ky).filter(Boolean))];
  if (!kyCo.includes(kyLoc)) kyLoc = '';
  const ds = bai.filter(b => (b.trang_thai === 'mo' || b.da_nop) && (!kyLoc || KHO.theo[b.bo]?.ky === kyLoc));
  const mo = ds.filter(b => b.trang_thai === 'mo' && (b.co_the_lam || !b.da_nop)), xong = ds.filter(b => !mo.includes(b));
  $('#view').innerHTML = `
  <div class="stack" style="gap:4px"><span class="kick">${TEN_KHOI[ME.khoi]} · ${esc(ME.lop)}</span><h1>Chào ${esc(ME.ten.split(' ').slice(-1)[0])}</h1></div>
  <div class="banner" style="width:100%"><b>Cách làm</b>Em chỉ làm được các bài thầy/cô giao. Đáp án em chọn được lưu lên máy chủ, nên đổi máy hay tải lại trang vẫn làm tiếp được. Bấm Nộp bài để chấm điểm.</div>
  ${kyCo.length > 1 ? `<div class="row"><label for="kyLoc" class="muted">Xem theo kỳ</label><select id="kyLoc" class="input" style="width:auto"><option value="">Tất cả</option>${Object.keys(KHO.KY).filter(k => kyCo.includes(k)).map(k => `<option value="${k}" ${k === kyLoc ? 'selected' : ''}>${KHO.KY[k]}</option>`).join('')}</select></div>` : ''}
  <h2>Bài cần làm</h2>
  ${mo.length ? `<div class="grid" style="width:100%">${mo.map(theBai).join('')}</div>` : '<p class="muted">Hiện chưa có bài nào cần làm. Khi thầy/cô giao bài mới, bài sẽ hiện ở đây.</p>'}
  ${xong.length ? `<h2>Đã làm xong</h2><div class="grid" style="width:100%">${xong.map(theBai).join('')}</div>` : ''}
  ${bangDiem(ds)}`;
  const kl = $('#kyLoc'); if (kl) kl.onchange = () => { kyLoc = kl.value; veNha(); };
  document.querySelectorAll('[data-lam]').forEach(b => b.onclick = () => moBai(+b.dataset.lam));
  document.querySelectorAll('[data-xem]').forEach(b => b.onclick = () => xemLuot(+b.dataset.xem));
}
function theBai(b) {
  const qua = b.han && Date.now() > b.han, con = b.so_lan - b.da_lam;
  let pill = '<span class="pill">Chưa làm</span>';
  if (b.dang_lam) pill = '<span class="pill warn">Đang làm dở</span>';
  else if (b.da_nop) pill = `<span class="pill ok">${so(b.diem)} điểm</span>`;
  else if (b.trang_thai === 'dong') pill = '<span class="pill no">Đã đóng</span>';
  else if (qua && !b.co_the_lam) pill = '<span class="pill no">Quá hạn</span>';
  const nut = b.dang_lam ? `<button class="btn btn-primary btn-sm" data-lam="${b.id}">Làm tiếp</button>`
    : b.co_the_lam ? `<button class="btn btn-primary btn-sm" data-lam="${b.id}">${b.da_nop ? 'Làm lại' : 'Làm bài'}</button>` : '';
  return `<div class="card stack bai"><span class="kick">${esc(tenKy(b.bo))} · ${esc(TEN_KHOI[b.khoi])}</span><h3>${esc(b.tieu_de)}</h3>
    <span class="muted">${b.so_cau ? b.so_cau + ' câu' : 'Cả bộ câu của bài'} · Hạn: <span class="${qua ? 'chu-do' : ''}">${hanText(b.han)}</span> · Đã làm ${b.da_lam}/${b.so_lan} lần${b.da_nop && b.cach_tinh === 'cao' ? ' · tính điểm cao nhất' : b.da_nop && b.cach_tinh === 'cuoi' ? ' · tính lần cuối' : ''}</span>
    <div class="row">${pill}${b.lan_cuoi?.tre ? '<span class="pill warn">Nộp trễ</span>' : ''}</div>
    <div class="row">${nut}${b.da_nop ? `<button class="btn btn-ghost btn-sm" data-xem="${b.lan_cuoi.id}">Xem lần gần nhất</button>` : ''}${!nut && !b.da_nop && b.trang_thai === 'mo' ? '<span class="muted">Nhờ thầy/cô cho làm thêm.</span>' : ''}${!b.co_the_lam && b.da_nop && b.trang_thai === 'mo' && con <= 0 ? '<span class="muted">Hết lượt. Muốn làm lại, nhờ thầy/cô.</span>' : ''}</div></div>`;
}
function bangDiem(ds) {
  const rows = ds.filter(b => b.da_nop);
  if (!rows.length) return '';
  return `<h2>Điểm của em</h2><div class="table-wrap" style="width:100%"><table class="table"><thead><tr><th>Bài</th><th>Số lần</th><th>Các lần</th><th>Điểm tính</th></tr></thead><tbody>
  ${rows.map(b => `<tr><td>${esc(b.tieu_de)}</td><td class="num">${b.da_nop}</td><td class="num">${b.cac_lan.map(l => so(l.diem)).join(' · ')}</td><td class="num"><b>${so(b.diem)}</b></td></tr>`).join('')}
  </tbody></table></div>`;
}

/* ---------- làm bài ---------- */
async function moBai(id) {
  try {
    const r = await goi(`bai-giao/${id}/bat-dau`, {});
    const bk = Chung.doc('bk:' + r.luot_id, null); if (bk) r.tl = { ...r.tl, ...bk };   // bản lưu tạm trên máy (phòng mất mạng)
    lam = r; view = 'lam'; dirty = false; trangLuu = 'Đã lưu'; ve(); scrollTo(0, 0);
  } catch (e) { toast(e.message); if (!e.het) veNha(); }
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
function luuNhap() { Chung.luu('bk:' + lam.luot_id, lam.tl); dirty = true; trangLuu = 'Chưa lưu'; hienLuu(); clearTimeout(luuTimer); luuTimer = setTimeout(luuNgay, 5000); }
async function luuNgay() {
  if (!lam || lam.kq || !dirty) return; clearTimeout(luuTimer);
  const l = lam, tl = JSON.parse(JSON.stringify(l.tl));
  try { await goi(`luot/${l.luot_id}/luu`, { tl }); if (lam === l && JSON.stringify(lam.tl) === JSON.stringify(tl)) dirty = false; trangLuu = 'Đã lưu lên máy chủ'; }
  catch (e) { trangLuu = 'Chưa lưu được, em giữ nguyên trang nhé'; luuTimer = setTimeout(luuNgay, 15000); }
  hienLuu();
}
const hienLuu = () => { const e = $('#luu'); if (e) e.textContent = trangLuu; };
addEventListener('visibilitychange', () => { if (document.hidden) luuNgay(); });
addEventListener('pagehide', luuNgay);

function veLam() {
  const ds = dsLam(), dem = () => ds.filter(x => daLam(x.q, lam.tl[x.q.id])).length;
  $('#view').innerHTML = `
  <div class="stack" style="gap:4px"><span class="kick">${esc(ME.ten)} · ${esc(ME.lop)} · Lần ${lam.lan}</span><h1>${esc(lam.tieu_de)}</h1>
    <span class="muted">Hạn nộp: ${hanText(lam.han)}${lam.han && Date.now() > lam.han ? ' · đã quá hạn, bài sẽ ghi là nộp trễ' : ''}</span></div>
  ${ds.map((x, i) => theCau(x.q, x.o, lam.tl[x.q.id], i, false)).join('')}`;
  $('#thanh').innerHTML = `<div class="pnav"><button class="linkbtn" id="ve">← Danh sách bài</button><span class="grow"></span>
    <span class="muted" id="luu">${trangLuu}</span><span class="muted num" id="dem">${dem()}/${ds.length} câu</span><button class="btn btn-primary" id="nop">Nộp bài</button></div>`;
  $('#ve').onclick = () => chuyen('home');
  $('#nop').onclick = () => {
    const thieu = ds.length - dem();
    $('#hoi-text').textContent = (thieu ? `Còn ${thieu} câu chưa làm xong. ` : '') + 'Nộp rồi sẽ không sửa được lượt này.';
    openModal('hoi');
  };
  $('#nopthat').onclick = async () => {
    closeModal('hoi'); $('#nop').disabled = true; $('#nop').textContent = 'Đang nộp…'; clearTimeout(luuTimer);
    try {
      const kq = await goi(`luot/${lam.luot_id}/nop`, { tl: lam.tl });
      Chung.luu('bk:' + lam.luot_id, null); lam.kq = kq; dirty = false; view = 'kq'; ve(); scrollTo(0, 0);
    } catch (e) { toast(e.message + ' Đáp án của em vẫn còn trên màn hình, hãy bấm Nộp bài lại.'); if (!e.het) { $('#nop').disabled = false; $('#nop').textContent = 'Nộp bài'; } }
  };
  document.querySelectorAll('[data-q]').forEach(b => b.onclick = () => {
    const q = cau(b.dataset.q), v = +b.dataset.v;
    if (q.t === 'mc') lam.tl[q.id] = v;
    else if (q.t === 'multi') { const s = new Set(lam.tl[q.id]); s.has(v) ? s.delete(v) : s.add(v); lam.tl[q.id] = [...s]; }
    else (lam.tl[q.id] ??= {})[v] = b.dataset.d === '1';
    luuNhap();
    b.closest('.cau').querySelectorAll('[data-q]').forEach(n => {
      const i = +n.dataset.v, r = lam.tl[q.id];
      const on = q.t === 'mc' ? r === i : q.t === 'multi' ? r.includes(i) : r?.[i] === (n.dataset.d === '1');
      n.classList.toggle('on', on); n.setAttribute('aria-pressed', on);
    });
    $('#dem').textContent = `${dem()}/${ds.length} câu`;
  });
}
function veKetQua() {
  const k = lam.kq || lam.ket_qua, ds = dsLam();
  $('#view').innerHTML = `
  <div class="stack" style="gap:4px"><span class="kick">${esc(ME.ten)} · ${esc(ME.lop)} · Lần ${lam.lan}</span><h1>${esc(lam.tieu_de)}</h1></div>
  <div class="card card-dark stack ketqua"><span class="kick">Kết quả lần ${lam.lan} · nộp ${gio(k.nop_luc)}${k.tre ? ' · nộp trễ' : ''}</span>
    <b class="diem num">${so(k.diem)}<small>/10</small></b><p>Đúng hoàn toàn ${k.dung}/${k.tong} câu. Điểm đã được lưu, thầy/cô xem được.</p>${k.cap ? `<p>Cấp ${k.cap} · ${so(k.xp)} XP</p>` : ''}</div>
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
    ${q.img ? `<img class="anh" src="${q.img}" alt="Hình của câu hỏi">` : ''}
    ${q.table ? `<div class="table-wrap"><table class="table">${q.table.map((h, n) => `<tr>${h.map(o => n ? `<td>${esc(o)}</td>` : `<th>${esc(o)}</th>`).join('')}</tr>`).join('')}</table></div>` : ''}
    ${than}</article>`;
}

/* ---------- kiến thức, tài khoản ---------- */
function veKienThuc() {   // kiến thức của mọi bộ cùng khối có phần tóm tắt (chude có y)
  const bos = KHO.ds.filter(b => b.khoi === ME.khoi && b.chude?.some(c => c.y));
  $('#view').innerHTML = `<div class="stack"><span class="kick">${TEN_KHOI[ME.khoi]}</span><h1>Kiến thức cần nhớ</h1></div>
  ${bos.map(b => `${bos.length > 1 ? `<h2>${esc(b.ten)}</h2>` : ''}
    ${b.chude.filter(c => c.y).map(c => `<details class="card kt"><summary><h3>${esc(c.ten)}</h3></summary><ul>${c.y.map(y => `<li>${esc(y)}</li>`).join('')}</ul></details>`).join('')}
    ${b.tuluan?.length ? `<h3>Tự luận</h3>${b.tuluan.map((t, i) => `<details class="card kt"><summary><b>Câu ${i + 1}.</b> ${esc(t.q)}</summary><p><b>Gợi ý trả lời:</b> ${esc(t.a)}</p></details>`).join('')}` : ''}`).join('') || '<p class="muted">Chưa có tóm tắt kiến thức cho khối này.</p>'}`;
}
function veTaiKhoan() {
  $('#view').innerHTML = `<div class="stack" style="gap:4px"><span class="kick">${TEN_KHOI[ME.khoi]} · ${esc(ME.lop)}</span><h1>${esc(ME.ten)}</h1><p class="muted">Tên đăng nhập: ${esc(ME.tk)}</p></div><div id="mkBox" style="width:100%"></div>`;
  Chung.veDoiMk($('#mkBox'), false, () => { view = 'home'; ve(); });
}
