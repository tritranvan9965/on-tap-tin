/* "Bài thi của em": hiển thị bài thi đã chấm (điểm từng mục, ảnh bài làm, thắc mắc). Dùng chung cho HS (index.html) và GV (gv.html).
   Máy chủ chỉ trả bài của chính HS đang đăng nhập, và chỉ những bài thầy/cô đang bật cho lớp (mỗi bài một giờ tắt riêng). */
const BaiThi = (() => {
  const { esc, so, goi } = Chung;
  const diem = n => n == null ? '–' : Number(n).toLocaleString('vi-VN', { maximumFractionDigits: 3 });
  const lopDiem = m => m.diem >= m.toi_da - 1e-9 ? 'ok' : m.diem > 0 ? 'warn' : 'no';

  /* một mục điểm; duoi: phần thêm bên dưới (thắc mắc) */
  function mucHtml(m, duoi) {
    const chon = m.em_chon !== undefined ? `<span class="bt-chon">Em chọn: <b>${esc(m.em_chon || 'bỏ trống')}</b></span><span class="bt-chon">Đáp án: <b>${esc(m.dap_an || '–')}</b></span>` : '';
    return `<li class="bt-muc bt-${lopDiem(m)}" data-muc="${esc(m.id)}"><div class="bt-dong"><div class="bt-nhan"><b>${esc(m.nhan)}</b>${chon}${m.cu !== undefined && m.cu !== m.diem ? `<span class="pill ok">Đã sửa: ${diem(m.cu)} → ${diem(m.diem)}</span>` : ''}</div>
      <span class="bt-diem" title="Điểm / tối đa">${diem(m.diem)}<small>/${diem(m.toi_da)}</small></span></div>${duoi || ''}</li>`;
  }
  const TRANG_THAI = { chua: ['Chưa xem', ''], xem: ['Đã xem', 'warn'], oke: ['Đã OKE', 'ok'], tm: ['Có thắc mắc', 'no'] };
  const ttHtml = t => `<span class="pill ${TRANG_THAI[t][1]}">${TRANG_THAI[t][0]}</span>`;
  const traLoiHtml = t => `<div class="bt-tm"><span class="pill ${t.trang_thai === 'cho' ? 'warn' : 'ok'}">${t.trang_thai === 'cho' ? 'Đang chờ thầy/cô' : t.tong_cu !== t.tong_moi ? `Đã giải quyết: tổng ${diem(t.tong_cu)} → ${diem(t.tong_moi)}` : 'Đã giải quyết'}</span>
    <p><b>Thắc mắc:</b> ${esc(t.loi)}</p>${t.tra_loi ? `<p><b>Thầy/cô trả lời:</b> ${esc(t.tra_loi)}</p>` : ''}</div>`;
  const tongPhan = p => p.muc.reduce((a, m) => a + m.diem, 0);
  const tongToiDa = p => p.muc.reduce((a, m) => a + m.toi_da, 0);
  const dauHtml = x => `<div class="card bt-tong"><div class="stack" style="gap:2px"><span class="kick">${esc(x.ten_ky)}${x.de != null ? ' · Đề ' + esc(x.de) : ''}</span>
      ${x.tong == null ? '<b class="bt-so bt-chua">Chưa đủ bài để chấm</b>' : `<b class="bt-so">${diem(x.tong)}<small>/10</small></b>`}${x.ghi_chu ? `<span>${esc(x.ghi_chu)}</span>` : ''}</div>
    <ul class="bt-phan">${x.phan.map(p => `<li><span>${esc(p.ten)}</span><b>${diem(tongPhan(p))}<small>/${diem(tongToiDa(p))}</small></b></li>`).join('')}</ul></div>`;
  const phanHtml = (x, duoi) => x.phan.map(p => `<section class="card bt-khoi"><h3>${esc(p.ten)} <span class="muted">${diem(tongPhan(p))}/${diem(tongToiDa(p))}</span></h3>
    <ul class="bt-ds">${p.muc.map(m => mucHtml(m, duoi(m))).join('')}</ul></section>`).join('');

  /* ---------- ảnh bài làm ---------- */
  function phongTo(src) {
    dongAnh();
    const d = document.createElement('div'); d.className = 'bt-to'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true'); d.setAttribute('aria-label', 'Ảnh bài làm phóng to');
    d.innerHTML = `<div class="bt-to-thanh"><button type="button" class="btn btn-ghost btn-sm" data-z="-1" aria-label="Thu nhỏ">−</button><button type="button" class="btn btn-ghost btn-sm" data-z="1" aria-label="Phóng to">+</button>
      <button type="button" class="btn btn-primary btn-sm" data-dong>Đóng</button></div><div class="bt-to-vung"><img alt="Trang bài làm"></div>`;
    const img = d.querySelector('img'), vung = d.querySelector('.bt-to-vung'); let z = 1;
    // z = 1: thấy trọn trang (vừa chiều dọc; màn hẹp hơn trang thì vừa chiều ngang)
    const vua = () => Math.min(vung.clientWidth, vung.clientHeight * (img.naturalWidth / img.naturalHeight || 0.71));
    const ve = () => { const v = vua(); if (v) img.style.width = Math.floor(v * z) + 'px'; };
    const dat = moi => { z = Math.max(0.4, Math.min(moi, 4 * vung.clientWidth / vua())); ve(); };
    img.onload = ve; img.src = src;
    d.querySelectorAll('[data-z]').forEach(b => b.onclick = () => dat(+b.dataset.z > 0 ? z * 1.3 : z / 1.3));
    d.querySelector('[data-dong]').onclick = dongAnh;
    img.onclick = () => dat(z < 1 ? 1 : z >= 2.5 ? 1 : z + 1);
    document.body.appendChild(d); document.body.classList.add('bt-khoa'); d.querySelector('[data-dong]').focus();
    new ResizeObserver(ve).observe(vung);   // xoay điện thoại / đổi cỡ cửa sổ thì tính lại
  }
  function dongAnh() { document.querySelectorAll('.bt-to').forEach(x => x.remove()); document.body.classList.remove('bt-khoa'); }
  document.addEventListener('keydown', e => { if (e.key === 'Escape') dongAnh(); });
  /* Tải lần lượt từng trang vào box; lay(so) → Promise<{anh}>; nho: Map để khỏi tải lại */
  async function veAnh(box, soAnh, lay, nho) {
    if (!soAnh) { box.innerHTML = '<p class="muted">Không có ảnh bài làm.</p>'; return; }
    box.innerHTML = Array.from({ length: soAnh }, (_, i) => `<button type="button" class="bt-trang" data-so="${i + 1}" aria-label="Phóng to trang ${i + 1}" disabled><span class="muted">Đang tải trang ${i + 1}…</span></button>`).join('');
    for (const o of box.querySelectorAll('.bt-trang')) {
      if (!o.isConnected) return;
      try {
        const so_ = +o.dataset.so, src = nho?.get(so_) || (await lay(so_)).anh; nho?.set(so_, src);
        o.innerHTML = `<img alt="Trang ${so_} bài làm"><span>Trang ${so_}</span>`; o.querySelector('img').src = src; o.disabled = false; o.onclick = () => phongTo(src);
      } catch (e) { o.innerHTML = `<span class="muted">Trang ${o.dataset.so}: ${esc(e.message)}</span>`; }
    }
  }

  /* ---------- học sinh: tab "Bài thi của em" (danh sách bài đang được bật → xem bài → OKELA / Thắc mắc) ---------- */
  let chon = '', henTat = 0, anhNho = new Map(), anhCua = '', coMo = false;
  /* tab "Bài thi của em" chỉ hiện khi có ít nhất một bài đang bật; khiDoi: vẽ lại menu */
  const datCo = co => { if (co === coMo) return; coMo = co; api.khiDoi?.(); };
  const quen = () => { chon = ''; anhNho = new Map(); anhCua = ''; clearTimeout(henTat); dongAnh(); datCo(false); };
  const dangO = () => typeof view !== 'undefined' && (view === 'bai_thi' || view === 'bai_thi_xem');
  /* → danh sách bài đang xem được, [] nếu chưa bài nào được bật */
  async function tai() {
    const r = await goi('bai-thi');
    if (!r.mo) { quen(); return []; }
    for (const x of r.ds) x.het_luc = Date.now() + x.con_ms;
    datCo(true); henGio(r.ds);
    return r.ds;
  }
  /* đang xem một bài thì hẹn đúng giờ tắt của bài đó, còn lại thì bài tắt sớm nhất */
  function henGio(ds) {
    clearTimeout(henTat);
    const x = view === 'bai_thi_xem' && ds.find(b => b.ky === chon), het = x ? x.het_luc : Math.min(...ds.map(b => b.het_luc));
    henTat = setTimeout(async () => {
      if (x) return hetGio('Đã hết giờ xem bài thi.');
      const con = ds.filter(b => b.het_luc > Date.now());
      if (con.length) henGio(con); else datCo(false);
      if (view === 'bai_thi') ve();
    }, Math.max(0, het - Date.now()));
  }
  function hetGio(thongBao) {
    chon = ''; anhNho = new Map(); anhCua = ''; clearTimeout(henTat); dongAnh();
    if (dangO()) { view = 'bai_thi'; ve(); scrollTo(0, 0); toast(thongBao); }
  }
  const moBai = ky => { chon = ky; view = 'bai_thi_xem'; ve(); scrollTo(0, 0); };
  const theHtml = ds => ds.map((x, i) => `<button type="button" class="card card-link bt-the" data-bt="${i}"><span class="stack" style="gap:4px;align-items:flex-start"><b>${esc(x.ten_ky)}</b>${ttHtml(x.trang_thai)}</span>
    <b class="bt-so">${x.tong == null ? '–' : diem(x.tong)}<small>/10</small></b></button>`).join('');
  const noiThe = (box, ds) => box.querySelectorAll('[data-bt]').forEach(b => b.onclick = () => moBai(ds[+b.dataset.bt].ky));
  /* lối tắt ở trang chủ: chỉ hiện khi có bài của em đang được bật */
  async function muc(box) {
    let ds; try { ds = await tai(); } catch (e) { return; }
    if (!box.isConnected || !ds.length) return;
    box.innerHTML = `<div class="sec-h"><span class="sec-i" style="--sc:var(--c-indigo)" aria-hidden="true">📝</span><h2>Bài thi của em</h2></div>${theHtml(ds)}`;
    box.hidden = false; noiThe(box, ds);
  }
  const loiTai = (goc, e) => { if (e.het) return ve(); goc.innerHTML = `<div class="banner no" style="width:100%"><b>Chưa tải được</b>${esc(e.message)}</div>`; };
  async function manDs() {
    const goc = document.querySelector('#view'); goc.innerHTML = '<p class="muted">Đang tải…</p>';
    let ds; try { ds = await tai(); } catch (e) { return loiTai(goc, e); }
    if (view !== 'bai_thi') return;
    goc.innerHTML = `<div class="bt-man stack" style="width:100%"><h1>Bài thi của em</h1>
      ${ds.length ? theHtml(ds) : '<div class="banner" style="width:100%"><b>Chưa có bài thi nào được mở</b>Khi thầy/cô bật cho lớp em xem, em bấm "Tải lại".</div>'}
      <button type="button" class="btn btn-ghost" id="btLai">↻ Tải lại</button></div>`;
    noiThe(goc, ds); document.querySelector('#btLai').onclick = manDs;
  }
  async function manXem() {
    const goc = document.querySelector('#view'); if (!goc.querySelector('.bt-man')) goc.innerHTML = '<p class="muted">Đang tải bài thi…</p>';
    let ds; try { ds = await tai(); } catch (e) { return loiTai(goc, e); }
    if (view !== 'bai_thi_xem') return;
    const x = ds.find(b => b.ky === chon);
    if (!x) return hetGio('Thầy/cô đã tắt xem bài thi.');
    if (anhCua !== x.ky + x.sua_luc) { anhCua = x.ky + x.sua_luc; anhNho = new Map(); }
    if (x.trang_thai === 'chua') goi('bai-thi/da-xem', { ky: x.ky }).catch(() => {});
    const cho = x.trang_thai === 'tm', oke = x.trang_thai === 'oke';
    goc.innerHTML = `<div class="bt-man stack" style="width:100%"><div class="stack" style="gap:4px"><button type="button" class="linkbtn" id="btVe">← Bài thi của em</button><h1>${esc(x.ten_ky)}</h1>
        <span class="muted">${esc(ME.ten)} · ${esc(ME.lop)} · ${x.het_luc - Date.now() > 120 * 6e4 ? `xem được đến ${new Date(x.het_luc).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })} hôm nay` : `còn xem được khoảng ${Math.max(1, Math.ceil((x.het_luc - Date.now()) / 6e4))} phút`}</span></div>
      ${dauHtml(x)}
      ${x.thac_mac.length ? `<div class="stack" style="width:100%">${x.thac_mac.map(traLoiHtml).join('')}</div>` : ''}
      <h2>Ảnh bài làm</h2><div class="bt-anh" id="btAnh"></div>
      <h2>Điểm và đáp án</h2>
      <div class="stack bt-cac" style="width:100%">${phanHtml(x, () => '')}</div>
      <div class="card ${cho ? 'bt-cho' : 'bt-nut'}" id="btNut">${cho ? '<b>Em đã gửi thắc mắc. Đợi thầy/cô trả lời, rồi bấm "Tải lại".</b><button type="button" class="btn btn-ghost" id="btLai">↻ Tải lại</button>'
        : `<div class="row">${oke ? '<span class="pill ok">Em đã OKELA</span>' : '<button type="button" class="btn btn-primary btn-lg" id="btOke">OKELA</button>'}<button type="button" class="btn btn-ghost btn-lg" id="btHoi">Thắc mắc</button></div>`}</div></div>`;
    const q = s => goc.querySelector(s);
    q('#btVe').onclick = () => { dongAnh(); view = 'bai_thi'; ve(); scrollTo(0, 0); };
    veAnh(q('#btAnh'), x.so_anh, so_ => goi(`bai-thi/anh?ky=${encodeURIComponent(x.ky)}&so=${so_}`), anhNho);
    const ve2 = async () => { const y = scrollY; await manXem(); scrollTo(0, y); };
    const gui = async (duong, body, xong, nut) => {
      nut.disabled = true;
      try { await goi(duong, body); toast(xong); await ve2(); }
      catch (er) { if (er.het) return ve(); if (er.ma === 403) return hetGio(er.message); toast(er.message); if (er.ma === 409) await ve2(); else nut.disabled = false; }
    };
    if (q('#btLai')) q('#btLai').onclick = ve2;
    if (q('#btOke')) q('#btOke').onclick = e => gui('bai-thi/oke', { ky: x.ky, sua_luc: x.sua_luc }, 'Đã ghi: OKELA.', e.target);
    if (q('#btHoi')) q('#btHoi').onclick = () => {
      q('#btNut').innerHTML = `<form class="bt-form"><label for="btLyDo"><b>Lý do thắc mắc</b></label><textarea id="btLyDo" class="input" maxlength="300" rows="3" placeholder="Em thấy câu nào chấm chưa đúng, vì sao? (tối đa 300 chữ)" required></textarea>
        <div class="row"><button type="submit" class="btn btn-primary">Gửi thắc mắc</button><button type="button" class="linkbtn" id="btThoi">Thôi</button></div></form>`;
      q('#btLyDo').focus(); q('#btThoi').onclick = ve2;
      q('form.bt-form').onsubmit = e => { e.preventDefault(); const loi = q('#btLyDo').value.trim(); if (!loi) return toast('Em viết lý do trước đã.'); gui('bai-thi/thac-mac', { ky: x.ky, loi }, 'Đã gửi thắc mắc.', e.submitter); };
    };
  }
  if (typeof VIEW !== 'undefined') { VIEW.bai_thi = manDs; VIEW.bai_thi_xem = manXem; }

  const api = { muc, quen, coBai: () => coMo, khiDoi: null, diem, ttHtml, TRANG_THAI, mucHtml, traLoiHtml, dauHtml, phanHtml, veAnh, dongAnh };
  return api;
})();
