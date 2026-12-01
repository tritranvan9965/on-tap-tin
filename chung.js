/* Lõi dùng chung (đăng nhập, gọi máy chủ, vài hàm tiện ích). Không phụ thuộc nội dung môn học:
   chép chung.js + cauhinh.js sang web khác (vd web genAI) là dùng lại được.
   Cần design-1.js (toast, openModal). */
const Chung = (() => {
  const $ = s => document.querySelector(s);
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const CFG = window.CAUHINH || {};
  const TIEN_TO = CFG.tienTo || 'othk1';
  const luu = (k, v) => { try { v == null ? localStorage.removeItem(TIEN_TO + ':' + k) : localStorage.setItem(TIEN_TO + ':' + k, JSON.stringify(v)); } catch (e) {} };
  const doc = (k, d) => { try { return JSON.parse(localStorage.getItem(TIEN_TO + ':' + k)) ?? d; } catch (e) { return d; } };

  /* Địa chỉ máy chủ: lấy từ cauhinh.js. Khi mở web ở localhost có thể thử máy chủ khác bằng ?api=... (nhớ trong phiên). */
  let API = CFG.api || '';
  if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) {
    try { const q = new URLSearchParams(location.search).get('api'); if (q) sessionStorage.setItem(TIEN_TO + ':api', q); API = sessionStorage.getItem(TIEN_TO + ':api') || API; } catch (e) {}
  }
  let token = doc('token', null), nguoi = doc('nguoi', null);

  async function goi(duong, body) {
    if (!API || /DAN-/.test(API)) throw new Error('Web chưa được nối với máy chủ (xem cauhinh.js).');
    let r;
    try {
      r = await fetch(API.replace(/\/$/, '') + '/api/' + duong, {
        method: body === undefined ? 'GET' : 'POST',
        headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}) },
        body: body === undefined ? undefined : JSON.stringify(body)
      });
    } catch (e) { throw Object.assign(new Error('Không kết nối được máy chủ. Em kiểm tra mạng rồi thử lại.'), { mang: true }); }
    let j = {}; try { j = await r.json(); } catch (e) {}
    if (!r.ok) {
      if (r.status === 401 && token && duong !== 'dang-nhap') { dangXuat(); throw Object.assign(new Error(j.loi || 'Phiên đăng nhập đã hết'), { het: true, ma: 401 }); }
      throw Object.assign(new Error(j.loi || 'Có lỗi (mã ' + r.status + ')'), { ma: r.status });
    }
    return j;
  }
  function datNguoi(t, n) { token = t; nguoi = n; luu('token', t); luu('nguoi', n); }
  function dangXuat() { token = null; nguoi = null; luu('token', null); luu('nguoi', null); }

  /* Khôi phục phiên đã lưu: hỏi máy chủ xem còn hiệu lực không (mất mạng thì dùng bản đã lưu). */
  async function khoiPhuc() {
    if (!token) return null;
    try { const r = await goi('toi'); nguoi = r.nguoi; luu('nguoi', nguoi); return nguoi; }
    catch (e) { return e.mang ? nguoi : null; }
  }
  const dangNhap = async (tk, mk) => { const r = await goi('dang-nhap', { tk, mk }); datNguoi(r.token, r.nguoi); return r.nguoi; };

  /* Màn đăng nhập. caiDat: {tieuDe, mota, nhanTk, vai} → gọi khi(nguoi) lúc đăng nhập xong */
  function veDangNhap(goc, caiDat, khi) {
    goc.innerHTML = `
    <div class="stack"><span class="kick">${esc(caiDat.kick || '')}</span><h1>${esc(caiDat.tieuDe)}</h1><p class="lede">${esc(caiDat.mota || '')}</p></div>
    <form class="card" id="fDn" style="width:100%" autocomplete="on">
      <div class="field"><label for="dnTk">${esc(caiDat.nhanTk || 'Tên đăng nhập')}</label><input id="dnTk" name="username" autocomplete="username" autocapitalize="none" spellcheck="false" value="${esc(doc('tkCuoi', ''))}"></div>
      <div class="field"><label for="dnMk">Mật khẩu</label><input id="dnMk" name="password" type="password" autocomplete="current-password"></div>
      <p class="muted" style="margin:0 0 12px">${esc(caiDat.goiY || '')}</p>
      <button class="btn btn-primary" type="submit" id="dnNut">Đăng nhập</button>
    </form>`;
    const f = $('#fDn');
    f.onsubmit = async e => {
      e.preventDefault(); const tk = $('#dnTk').value.trim(), mk = $('#dnMk').value;
      if (!tk || !mk) return toast('Em nhập đủ tên đăng nhập và mật khẩu nhé.');
      $('#dnNut').disabled = true; $('#dnNut').textContent = 'Đang vào…';
      try { const n = await dangNhap(tk, mk); luu('tkCuoi', tk); if (caiDat.vai && n.vai !== caiDat.vai) { dangXuat(); throw new Error('Tài khoản này không dùng được trang này.'); } khi(n); }
      catch (er) { toast(er.message); $('#dnNut').disabled = false; $('#dnNut').textContent = 'Đăng nhập'; }
    };
    ($('#dnTk').value ? $('#dnMk') : $('#dnTk')).focus();
  }
  /* Màn đổi mật khẩu; bat = true: bắt buộc (lần đầu) */
  function veDoiMk(goc, bat, khi) {
    goc.innerHTML = `
    <div class="stack"><span class="kick">Tài khoản</span><h1>${bat ? 'Đặt mật khẩu mới' : 'Đổi mật khẩu'}</h1>
      ${bat ? '<p class="lede">Lần đầu vào, em đặt mật khẩu của riêng mình (ít nhất 6 ký tự) để người khác không vào được bài của em.</p>' : ''}</div>
    <form class="card" id="fMk" style="width:100%">
      <div class="field"><label for="mkCu">Mật khẩu hiện tại${bat ? ' (mặc định là ngày sinh ddmmyyyy)' : ''}</label><input id="mkCu" type="password" autocomplete="current-password"></div>
      <div class="field"><label for="mkMoi">Mật khẩu mới</label><input id="mkMoi" type="password" autocomplete="new-password"></div>
      <div class="field"><label for="mkLai">Nhập lại mật khẩu mới</label><input id="mkLai" type="password" autocomplete="new-password"></div>
      <button class="btn btn-primary" type="submit" id="mkNut">Lưu mật khẩu</button>
    </form>`;
    $('#fMk').onsubmit = async e => {
      e.preventDefault(); const cu = $('#mkCu').value, moi = $('#mkMoi').value;
      if (moi.length < 6) return toast('Mật khẩu mới cần ít nhất 6 ký tự.');
      if (moi !== $('#mkLai').value) return toast('Hai lần nhập mật khẩu mới chưa giống nhau.');
      $('#mkNut').disabled = true;
      try { await goi('doi-mat-khau', { cu, moi }); nguoi = { ...nguoi, doi_mk: false }; luu('nguoi', nguoi); toast('Đã đổi mật khẩu.'); khi(); }
      catch (er) { toast(er.message); $('#mkNut').disabled = false; }
    };
    $('#mkCu').focus();
  }

  /* ---- tiện ích hiển thị ---- */
  const so = n => n == null ? '–' : Number(n).toLocaleString('vi-VN', { maximumFractionDigits: 2 });
  const gio = t => { if (!t) return '–'; const d = new Date(t), h = n => String(n).padStart(2, '0'); return `${h(d.getHours())}:${h(d.getMinutes())} · ${h(d.getDate())}/${h(d.getMonth() + 1)}`; };
  /* Tạo tệp CSV (có BOM để Excel đọc đúng tiếng Việt) và tải về */
  function taiCsv(tenTep, hang) {
    // số dùng dấu phẩy thập phân, cột ngăn bằng ; và dòng sep=; (Excel tiếng Việt mở đúng cột); BOM để đúng tiếng Việt
    const o = v => { v = v == null ? '' : typeof v === 'number' ? String(v).replace('.', ',') : String(v); return /[",\n;]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
    const url = URL.createObjectURL(new Blob(['﻿sep=;\r\n' + hang.map(r => r.map(o).join(';')).join('\r\n')], { type: 'text/csv;charset=utf-8' }));
    const a = Object.assign(document.createElement('a'), { href: url, download: tenTep }); document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 1500);
  }
  /* Xáo trộn có hạt giống: cùng lượt làm thì thứ tự đáp án luôn như nhau (tải lại trang không đổi) */
  function xaoCoHat(mang, hat) {
    let s = 0; for (const c of String(hat)) s = (s * 31 + c.charCodeAt(0)) >>> 0;
    const rnd = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    const a = [...mang]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a;
  }
  return { $, esc, so, gio, goi, dangNhap, dangXuat, khoiPhuc, veDangNhap, veDoiMk, taiCsv, xaoCoHat, luu, doc,
    get nguoi() { return nguoi; }, get coToken() { return !!token; }, get api() { return API; } };
})();
