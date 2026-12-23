/* Điền điểm vào file danh sách của giáo viên (DS HS NTT.xlsx) NGAY TRONG TRÌNH DUYỆT.
   File (có mật khẩu học sinh) không bao giờ gửi lên mạng: máy chủ chỉ nhận tên lớp và mã bài, trả điểm về, web tự ghép.
   Chỉ sửa đúng các ô điểm trong XML của file .xlsx, nên định dạng, lọc, đóng băng, bảng giữ nguyên.
   Ghép học sinh theo cột "Tên đăng nhập" (không phân biệt hoa thường, bỏ khoảng trắng). */
const XuatExcel = (() => {
  const NS = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main', NS_R = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
  const KHONG_GHI = ['lớp', 'stt', 'họ và tên', 'ngày sinh', 'tên đăng nhập', 'mật khẩu', 'mã định danh', 'ghi chú'];
  let napZip = null;
  const zipLib = () => napZip ||= new Promise((ok, loi) => { if (window.JSZip) return ok(window.JSZip); const s = document.createElement('script'); s.src = 'lib/jszip.min.js'; s.onload = () => ok(window.JSZip); s.onerror = () => { napZip = null; loi(new Error('Chưa tải được thư viện đọc Excel.')); }; document.head.appendChild(s); });
  const chuanTk = s => String(s ?? '').replace(/\s+/g, '').toLowerCase();
  const soCot = ref => { let n = 0; for (const c of ref.match(/^[A-Z]+/)[0]) n = n * 26 + c.charCodeAt(0) - 64; return n; };
  const tenCot = n => { let s = ''; for (; n; n = Math.floor((n - 1) / 26)) s = String.fromCharCode(65 + (n - 1) % 26) + s; return s; };
  const xml = s => { const d = new DOMParser().parseFromString(s, 'application/xml'); if (d.getElementsByTagName('parsererror').length) throw new Error('File Excel bị lỗi, không đọc được.'); return d; };
  const ra = d => { const s = new XMLSerializer().serializeToString(d); return s.startsWith('<?xml') ? s : '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\r\n' + s; };
  const tat = (nut, ten) => [...nut.getElementsByTagNameNS(NS, ten)];
  const con = (nut, ten) => [...nut.children].filter(c => c.localName === ten);
  const tao = (d, ten, tt) => { const e = d.createElementNS(NS, ten); for (const [k, v] of Object.entries(tt || {})) e.setAttribute(k, v); return e; };
  const duongDan = (goc, dich) => { if (dich.startsWith('/')) return dich.slice(1); const p = goc.split('/').slice(0, -1); for (const x of dich.split('/')) x === '..' ? p.pop() : p.push(x); return p.join('/'); };

  /* Đọc file: trả về {zip, sheet:[{ten, duong, doc, cot:[{so, ten}], hang:[{row, tk}], bang:[đường dẫn bảng]}]} chỉ gồm sheet có cột "Tên đăng nhập" */
  async function docFile(buf) {
    const JSZip = await zipLib(), zip = await JSZip.loadAsync(buf);
    const chu = async p => zip.file(p) ? zip.file(p).async('string') : null;
    const wbS = await chu('xl/workbook.xml'); if (!wbS) throw new Error('Đây không phải file Excel .xlsx.');
    const lienKet = async p => { const s = await chu(p.replace(/([^/]+)$/, '_rels/$1.rels')); return s ? [...xml(s).getElementsByTagName('Relationship')].map(r => ({ id: r.getAttribute('Id'), loai: r.getAttribute('Type'), duong: duongDan(p, r.getAttribute('Target')) })) : []; };
    const wbL = await lienKet('xl/workbook.xml');
    const ssS = await chu('xl/sharedStrings.xml');
    const chung = ssS ? tat(xml(ssS), 'si').map(si => tat(si, 't').filter(t => t.parentNode.localName !== 'rPh').map(t => t.textContent).join('')) : [];
    const giaTri = c => {
      if (!c) return '';
      const t = c.getAttribute('t'), v = con(c, 'v')[0]?.textContent ?? '';
      if (t === 's') return chung[+v] ?? '';
      if (t === 'inlineStr') return tat(c, 't').map(x => x.textContent).join('');
      return v;
    };
    const sheet = [];
    for (const s of tat(xml(wbS), 'sheet')) {
      const duong = wbL.find(r => r.id === s.getAttributeNS(NS_R, 'id'))?.duong; if (!duong || !zip.file(duong)) continue;
      const doc = xml(await chu(duong)), rows = tat(doc, 'row'), r1 = rows.find(r => r.getAttribute('r') === '1'); if (!r1) continue;
      const cot = con(r1, 'c').map(c => ({ so: soCot(c.getAttribute('r')), ten: String(giaTri(c)).trim() })).filter(c => c.ten);
      const tk = cot.find(c => c.ten.toLowerCase() === 'tên đăng nhập'); if (!tk) continue;
      const hang = [];
      for (const row of rows) {
        const n = +row.getAttribute('r'); if (n < 2) continue;
        const o = con(row, 'c').find(c => c.getAttribute('r') === tenCot(tk.so) + n), v = chuanTk(giaTri(o));
        if (v) hang.push({ row, n, tk: v });
      }
      sheet.push({ ten: s.getAttribute('name'), duong, doc, cot, hang, bang: (await lienKet(duong)).filter(r => r.loai.endsWith('/table')).map(r => r.duong) });
    }
    if (!sheet.length) throw new Error('Không thấy sheet nào có cột "Tên đăng nhập".');
    return { zip, sheet, giaTri };
  }

  const oCua = (row, so) => con(row, 'c').find(c => soCot(c.getAttribute('r')) === so);
  function taoO(sh, row, n, so, kieu) {
    let o = oCua(row, so);
    if (o) return o;
    const s = kieu ?? tat(sh.doc, 'col').find(c => +c.getAttribute('min') <= so && so <= +c.getAttribute('max'))?.getAttribute('style');
    o = tao(sh.doc, 'c', { r: tenCot(so) + n, ...(s ? { s } : {}) });
    row.insertBefore(o, con(row, 'c').find(c => soCot(c.getAttribute('r')) > so) || null);
    const sp = row.getAttribute('spans');
    if (sp) { const [a, b] = sp.split(':').map(Number); row.setAttribute('spans', Math.min(a, so) + ':' + Math.max(b, so)); }
    return o;
  }
  /* Thêm một cột mới ở cuối sheet, trả về số cột */
  async function themCot(tep, sh, ten) {
    const bang = [];
    for (const p of sh.bang) bang.push({ p, d: xml(await tep.zip.file(p).async('string')) });
    const cuoiRef = r => soCot(r.split(':').pop());
    const cuoi = Math.max(...sh.cot.map(c => c.so), ...bang.map(b => cuoiRef(b.d.documentElement.getAttribute('ref'))), ...tat(sh.doc, 'autoFilter').map(a => cuoiRef(a.getAttribute('ref'))),
      ...tat(sh.doc, 'c').filter(o => o.childElementCount).map(o => soCot(o.getAttribute('r'))));   // cột không tiêu đề nhưng có dữ liệu cũng không được đè
    const so = cuoi + 1, mauSo = (sh.cot.find(c => /web/i.test(c.ten)) || sh.cot.filter(c => !KHONG_GHI.includes(c.ten.toLowerCase())).pop())?.so || cuoi;
    for (const row of tat(sh.doc, 'row')) {
      const n = +row.getAttribute('r'), mau = oCua(row, mauSo); if (!mau) continue;
      const o = taoO(sh, row, n, so, mau.getAttribute('s'));
      if (n === 1) { o.setAttribute('t', 'inlineStr'); const is = tao(sh.doc, 'is'), t = tao(sh.doc, 't'); t.textContent = ten; is.appendChild(t); o.appendChild(is); }
    }
    const cols = tat(sh.doc, 'cols')[0];
    if (cols) {
      for (const c of con(cols, 'col')) {   // cột khai báo theo khoảng đang phủ lên vị trí mới thì tách ra
        const a = +c.getAttribute('min'), b = +c.getAttribute('max');
        if (so < a || so > b) continue;
        if (b > so) { const sau = c.cloneNode(true); sau.setAttribute('min', so + 1); cols.insertBefore(sau, c.nextSibling); }
        if (a < so) c.setAttribute('max', so - 1); else cols.removeChild(c);
      }
      cols.insertBefore(tao(sh.doc, 'col', { min: so, max: so, width: Math.min(40, Math.max(12, ten.length + 2)), customWidth: 1 }), con(cols, 'col').find(c => +c.getAttribute('min') > so) || null);
    }
    const noi = e => { const r = e.getAttribute('ref'); if (cuoiRef(r) === cuoi) e.setAttribute('ref', r.replace(/:[A-Z]+/, ':' + tenCot(so))); };
    tat(sh.doc, 'autoFilter').forEach(noi);
    const dim = tat(sh.doc, 'dimension')[0];
    if (dim && cuoiRef(dim.getAttribute('ref')) < so) dim.setAttribute('ref', dim.getAttribute('ref').replace(/:[A-Z]+/, ':' + tenCot(so)));
    for (const b of bang) {
      const g = b.d.documentElement;
      if (cuoiRef(g.getAttribute('ref')) !== cuoi) continue;
      noi(g); tat(b.d, 'autoFilter').forEach(noi);
      const tc = tat(b.d, 'tableColumns')[0], id = Math.max(...con(tc, 'tableColumn').map(c => +c.getAttribute('id'))) + 1;
      tc.appendChild(tao(b.d, 'tableColumn', { id, name: ten })); tc.setAttribute('count', con(tc, 'tableColumn').length);
      tep.zip.file(b.p, ra(b.d));
    }
    sh.cot.push({ so, ten });
    return so;
  }
  /* viec: [{diem: Map(tk → điểm), dich: {tên sheet: tên cột | '+' }, tenMoi}]. Trả về thống kê; sửa thẳng vào tep */
  async function dien(tep, viec, ghiDe) {
    const tk = new Set(), thay = new Set(), daDien = new Set();
    let ghi = 0, giu = 0, congThuc = 0;
    for (const v of viec) for (const k of v.diem.keys()) tk.add(k);
    for (const sh of tep.sheet) {
      let sua = false;
      for (const h of sh.hang) if (tk.has(h.tk)) thay.add(h.tk);
      for (const v of viec) {
        const dich = v.dich[sh.ten]; if (!dich) continue;
        const co = sh.hang.filter(h => v.diem.get(h.tk) != null); if (!co.length) continue;
        let so;
        if (dich === '+') {
          const ten = v.tenMoi.trim();
          if (sh.cot.some(c => c.ten.toLowerCase() === ten.toLowerCase())) throw new Error(`Sheet ${sh.ten} đã có cột "${ten}". Chọn cột đó trong danh sách, hoặc đặt tên khác.`);
          so = await themCot(tep, sh, ten);
        } else {
          const c = sh.cot.find(c => c.ten === dich);
          if (!c || KHONG_GHI.includes(c.ten.toLowerCase())) throw new Error('Cột đích không hợp lệ: ' + dich);
          so = c.so;
        }
        for (const h of co) {
          const o = taoO(sh, h.row, h.n, so);
          if (con(o, 'f').length) { congThuc++; continue; }
          const cu = con(o, 'v')[0]?.textContent || con(o, 'is')[0]?.textContent || '';
          if (cu !== '' && !ghiDe) { giu++; continue; }
          while (o.firstChild) o.removeChild(o.firstChild);
          o.removeAttribute('t');
          const gt = tao(sh.doc, 'v'); gt.textContent = String(v.diem.get(h.tk)); o.appendChild(gt);
          ghi++; daDien.add(h.tk); sua = true;
        }
      }
      if (sua) tep.zip.file(sh.duong, ra(sh.doc));
    }
    return { soEm: daDien.size, ghi, giu, congThuc, khongThay: [...tk].filter(k => !thay.has(k)) };
  }
  const taiVe = (blob, ten) => { const url = URL.createObjectURL(blob), a = Object.assign(document.createElement('a'), { href: url, download: ten }); document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 30000); };

  /* Điểm thi (Trả bài): chỉ lập danh sách ô SẼ ĐỔI để GV xem trước, chưa sửa gì. ds: [{tk, ten, sheet, cot, diem}] */
  function keHoach(tep, ds) {
    const doi = [], loi = []; let giong = 0;
    for (const e of ds) {
      const sh = tep.sheet.find(s => s.ten === e.sheet);
      if (!sh) { loi.push(`${e.ten}: file không có sheet "${e.sheet}" (có cột "Tên đăng nhập")`); continue; }
      const c = sh.cot.find(c => c.ten.toLowerCase() === e.cot.toLowerCase());
      if (!c || KHONG_GHI.includes(c.ten.toLowerCase())) { loi.push(`${e.ten}: sheet ${e.sheet} không có cột điểm "${e.cot}"`); continue; }
      const hang = sh.hang.filter(h => h.tk === chuanTk(e.tk));
      if (hang.length !== 1) { loi.push(`${e.ten} (${e.tk}): ${hang.length ? 'tên đăng nhập bị trùng nhiều dòng' : 'không thấy tên đăng nhập'} trong sheet ${e.sheet}`); continue; }
      const h = hang[0], o = oCua(h.row, c.so);
      if (o && con(o, 'f').length) { loi.push(`${e.ten}: ô ${tenCot(c.so) + h.n} là công thức`); continue; }
      const cu = String(tep.giaTri(o)).trim();
      if (cu !== '' && Number(cu.replace(',', '.')) === e.diem) { giong++; continue; }
      doi.push({ sheet: sh.ten, o: tenCot(c.so) + h.n, ten: e.ten, tk: e.tk, cu, moi: e.diem, sh, h, so: c.so });
    }
    return { doi, loi, giong };
  }
  /* Ghi đúng các ô trong kế hoạch (cùng tep đã lập kế hoạch) → Blob .xlsx */
  async function ghiKeHoach(tep, kh) {
    for (const x of kh.doi) {
      const o = taoO(x.sh, x.h.row, x.h.n, x.so);
      while (o.firstChild) o.removeChild(o.firstChild);
      o.removeAttribute('t');
      const gt = tao(x.sh.doc, 'v'); gt.textContent = String(x.moi); o.appendChild(gt);
    }
    for (const sh of new Set(kh.doi.map(x => x.sh))) tep.zip.file(sh.duong, ra(sh.doc), { createFolders: false });
    return tep.zip.generateAsync({ type: 'blob', compression: 'DEFLATE', mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  }

  /* ---------- giao diện ---------- */
  function ve(box, lops) {
    let tep = null, buf = null, tenFile = '', nguon = null;
    const st = { lop: new Set(), lopDiem: false, kieu: 'tb', tu: '', den: '', bai: new Set(), dich: {}, tenMoi: {}, ghiDe: false };
    box.innerHTML = `<div class="card stack" style="width:100%">
      <p class="muted" style="margin:0">Chọn file <b>DS HS NTT.xlsx</b> trên máy. File được đọc và điền ngay trong trình duyệt, <b>không gửi lên mạng</b>; web tải về một bản mới, file gốc giữ nguyên.</p>
      <input type="file" id="xeFile" accept=".xlsx" aria-label="Chọn file danh sách Excel">
      <div id="xeThan" class="stack" style="width:100%"></div></div>`;
    const than = box.querySelector('#xeThan');
    box.querySelector('#xeFile').onchange = async e => {
      const f = e.target.files[0]; if (!f) return;
      than.innerHTML = '<p class="muted">Đang đọc file…</p>';
      try {
        buf = await f.arrayBuffer(); tenFile = f.name; tep = await docFile(buf);
        nguon = (await goi('gv/diem-lop/nguon')).bai;
        veThan();
      } catch (er) { tep = null; than.innerHTML = `<div class="banner no" style="width:100%"><b>Không đọc được</b>${esc(er.message)}</div>`; }
    };
    const baiCuaLop = () => {
      const khoi = new Set(tq.lop.filter(l => st.lop.has(l.lop)).map(l => l.khoi));
      return nguon.filter(b => (b.dich.lop || []).some(l => st.lop.has(l)) || (b.dich.khoi || []).some(k => khoi.has(k)) || ((b.dich.hs || []).length && khoi.has(b.khoi)));
    };
    const cacNguon = () => [...(st.lopDiem ? [{ ma: 'lop', ten: 'Điểm chuyên cần (Sổ điểm)', moi: 'Chuyên cần (web)' }] : []), ...baiCuaLop().filter(b => st.bai.has(b.id)).map(b => ({ ma: 'b' + b.id, id: b.id, ten: b.tieu_de, moi: b.tieu_de.slice(0, 60) }))];
    function veThan() {
      const bais = baiCuaLop(), ng = cacNguon();
      than.innerHTML = `
      <p style="margin:0">Đã đọc <b>${esc(tenFile)}</b>: ${tep.sheet.map(s => `sheet <b>${esc(s.ten)}</b> ${s.hang.length} HS`).join(', ')}.</p>
      <div class="field" style="margin:0"><label>1. Lớp cần lấy điểm (theo tên lớp trên web)</label><div class="row"><button type="button" class="linkbtn" id="xeHet">Chọn tất cả</button><button type="button" class="linkbtn" id="xeKhong">Bỏ chọn</button></div>
        <div class="chon-lop">${lops.map(l => `<label><input type="checkbox" data-lop value="${esc(l)}" ${st.lop.has(l) ? 'checked' : ''}> ${esc(l)}</label>`).join('')}</div></div>
      ${!st.lop.size ? '' : `
      <div class="field" style="margin:0"><label>2. Nguồn điểm</label>
        <div class="chon-lop"><label><input type="checkbox" id="xeLopDiem" ${st.lopDiem ? 'checked' : ''}> Điểm chuyên cần (mọi điểm trong Sổ điểm)</label></div>
        ${st.lopDiem ? `<div class="row"><select id="xeKieu" class="input" style="width:auto" aria-label="Cách tính"><option value="tb" ${st.kieu === 'tb' ? 'selected' : ''}>Trung bình các lần</option><option value="cao" ${st.kieu === 'cao' ? 'selected' : ''}>Lần cao nhất</option></select>
          <label class="muted">Từ ngày <input type="date" id="xeTu" class="input" style="width:auto" value="${st.tu}"></label><label class="muted">đến <input type="date" id="xeDen" class="input" style="width:auto" value="${st.den}"></label></div>` : ''}
        <span class="muted">Bài đã giao:</span><div class="chon-lop">${bais.map(b => `<label><input type="checkbox" data-bai value="${b.id}" ${st.bai.has(b.id) ? 'checked' : ''}> ${esc(b.tieu_de)} <span class="muted">(${new Date(b.tao_luc).toLocaleDateString('vi-VN')})</span></label>`).join('') || '<span class="muted">Các lớp này chưa được giao bài nào.</span>'}</div></div>
      ${!ng.length ? '' : `<div class="field" style="margin:0"><label>3. Cột đích trong file</label>
        ${ng.map(n => { const d = st.dich[n.ma] ||= {}, coMoi = Object.values(d).includes('+'); return `<div class="row" style="width:100%"><b style="flex:1 1 200px">${esc(n.ten)}</b>
          ${tep.sheet.map(s => `<label class="muted">${esc(s.ten)} <select class="input" style="width:auto" data-dich="${n.ma}" data-sheet="${esc(s.ten)}" aria-label="Cột cho ${esc(n.ten)} ở sheet ${esc(s.ten)}"><option value="">Không ghi</option>${s.cot.filter(c => !KHONG_GHI.includes(c.ten.toLowerCase())).map(c => `<option value="${esc(c.ten)}" ${d[s.ten] === c.ten ? 'selected' : ''}>Cột ${tenCot(c.so)} · ${esc(c.ten)}</option>`).join('')}<option value="+" ${d[s.ten] === '+' ? 'selected' : ''}>＋ Cột mới ở cuối</option></select></label>`).join('')}
          ${coMoi ? `<label class="muted">Tên cột mới <input class="input" style="width:220px" maxlength="60" data-ten="${n.ma}" value="${esc(st.tenMoi[n.ma] ?? n.moi)}"></label>` : ''}</div>`; }).join('')}</div>
      <div class="chon-lop"><label><input type="checkbox" id="xeGhiDe" ${st.ghiDe ? 'checked' : ''}> Ghi đè cả ô đã có điểm</label></div>
      <div class="row"><button type="button" class="btn btn-primary" id="xeChay">⬇ Điền điểm và tải file</button></div>
      <div id="xeKq" style="width:100%"></div>`}`}`;
      const q = s => than.querySelector(s), moiLai = () => veThan();
      q('#xeHet').onclick = () => { lops.forEach(l => st.lop.add(l)); moiLai(); };
      q('#xeKhong').onclick = () => { st.lop.clear(); moiLai(); };
      than.querySelectorAll('[data-lop]').forEach(x => x.onchange = () => { x.checked ? st.lop.add(x.value) : st.lop.delete(x.value); moiLai(); });
      if (q('#xeLopDiem')) q('#xeLopDiem').onchange = e => { st.lopDiem = e.target.checked; moiLai(); };
      if (q('#xeKieu')) { q('#xeKieu').onchange = e => st.kieu = e.target.value; q('#xeTu').onchange = e => st.tu = e.target.value; q('#xeDen').onchange = e => st.den = e.target.value; }
      than.querySelectorAll('[data-bai]').forEach(x => x.onchange = () => { x.checked ? st.bai.add(+x.value) : st.bai.delete(+x.value); moiLai(); });
      than.querySelectorAll('[data-dich]').forEach(x => x.onchange = () => { st.dich[x.dataset.dich][x.dataset.sheet] = x.value; moiLai(); });
      than.querySelectorAll('[data-ten]').forEach(x => x.oninput = () => st.tenMoi[x.dataset.ten] = x.value);
      if (q('#xeGhiDe')) q('#xeGhiDe').onchange = e => st.ghiDe = e.target.checked;
      if (q('#xeChay')) q('#xeChay').onclick = chay;
    }
    async function chay() {
      const nut = than.querySelector('#xeChay'), kq = than.querySelector('#xeKq');
      const ng = cacNguon().filter(n => Object.values(st.dich[n.ma] || {}).some(Boolean));
      if (!ng.length) return toast('Chọn cột đích cho ít nhất một nguồn điểm.');
      const trung = new Set();
      for (const n of ng) for (const [s, c] of Object.entries(st.dich[n.ma])) {
        if (!c) continue;
        const k = s + '|' + (c === '+' ? '+' + (st.tenMoi[n.ma] ?? n.moi).trim().toLowerCase() : c);
        if (c === '+' && !(st.tenMoi[n.ma] ?? n.moi).trim()) return toast('Đặt tên cho cột mới.');
        if (trung.has(k)) return toast('Hai nguồn điểm đang ghi vào cùng một cột của sheet ' + s + '.');
        trung.add(k);
      }
      nut.disabled = true; kq.innerHTML = '<p class="muted">Đang lấy điểm…</p>';
      try {
        const tham = new URLSearchParams({ lop: [...st.lop].join(','), bai: ng.filter(n => n.id).map(n => n.id).join(','), tu: msTuNgay(st.tu), den: msDenNgay(st.den) });
        const d = await goi('gv/diem-lop/xuat?' + tham), tkCua = new Map(d.hs.map(h => [h.id, chuanTk(h.tk)]));
        const viec = ng.map(n => {
          const diem = new Map();
          if (n.ma === 'lop') {
            const theo = {}; for (const x of d.diem) (theo[x.hs_id] ||= []).push(x.diem);
            for (const [id, ds] of Object.entries(theo)) if (tkCua.has(+id)) diem.set(tkCua.get(+id), Math.round((st.kieu === 'cao' ? Math.max(...ds) : ds.reduce((a, x) => a + x, 0) / ds.length) * 10) / 10);
          } else for (const [id, v] of Object.entries(d.bai[n.id] || {})) if (tkCua.has(+id)) diem.set(tkCua.get(+id), Math.round(v * 100) / 100);
          return { diem, dich: st.dich[n.ma], tenMoi: st.tenMoi[n.ma] ?? n.moi };
        });
        const moi = await docFile(buf), r = await dien(moi, viec, st.ghiDe);   // đọc lại từ bản gốc mỗi lần, không chồng lên lần trước
        const hsTk = new Map(d.hs.map(h => [chuanTk(h.tk), h]));
        const thieu = r.khongThay.map(k => hsTk.get(k)).filter(Boolean);
        if (r.ghi) taiVe(await moi.zip.generateAsync({ type: 'blob', compression: 'DEFLATE', mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }),
          tenFile.replace(/\.xlsx$/i, '') + ' - diem web ' + homNay() + '.xlsx');
        kq.innerHTML = `<div class="banner ${r.ghi ? 'ok' : ''}" style="width:100%"><b>${r.ghi ? `Đã điền ${r.soEm} em (${r.ghi} ô) và tải file về` : 'Không có ô nào được điền'}</b>
          ${r.giu ? `Giữ nguyên ${r.giu} ô đã có điểm. ` : ''}${r.congThuc ? `Bỏ qua ${r.congThuc} ô công thức. ` : ''}${thieu.length ? `${thieu.length} em có điểm trên web nhưng không tìm thấy trong file:` : r.khongThay.length ? '' : 'Mọi em có điểm trên web đều tìm thấy trong file.'}
          ${thieu.length ? `<ul>${thieu.slice(0, 40).map(h => `<li>${esc(h.ten)} · ${esc(h.lop)} · ${esc(h.tk)}</li>`).join('')}${thieu.length > 40 ? `<li>… và ${thieu.length - 40} em nữa</li>` : ''}</ul>` : ''}</div>`;
      } catch (er) { kq.innerHTML = `<div class="banner no" style="width:100%"><b>Chưa xuất được</b>${esc(er.message)}</div>`; }
      nut.disabled = false;
    }
  }
  return { ve, docFile, dien, keHoach, ghiKeHoach, taiVe };
})();
