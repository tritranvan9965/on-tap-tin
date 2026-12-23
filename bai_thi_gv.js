/* Trang giáo viên → "Trả bài": nạp gói bài thi, bật / tắt cho từng lớp xem, xem bài, trả lời thắc mắc, điền điểm vào Excel. */
const TraBai = (() => {
  const { $, esc, goi } = Chung;
  const d = BaiThi.diem;
  let tab = 'lop', dsHS = null, mo = {}, soCho = 0, dongHo = 0, kqNap = '', xemEm = null, locLop = '', locTT = '';
  const lui = fn => async (...a) => { try { return await fn(...a); } catch (e) { if (e.het) return ve(); toast(e.message); } };
  const conChu = ms => { const s = Math.ceil(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
  const hoi = m => ` data-hs="${m.hs_id}" data-ky="${esc(m.ky)}"`;

  async function taiDs() {
    const r = await goi('gv/bai-thi'), now = Date.now();
    dsHS = r.hs; soCho = dsHS.filter(h => h.trang_thai === 'tm').length; mo = Object.fromEntries(Object.entries(r.mo).map(([l, ms]) => [l, now + ms]));
  }
  async function man() {
    clearInterval(dongHo); BaiThi.dongAnh();
    const goc = $('#view'); goc.innerHTML = '<div class="stack"><h1>Trả bài</h1></div><p class="muted">Đang tải…</p>';
    try { await taiDs(); } catch (e) { if (e.het) return ve(); goc.innerHTML = `<div class="banner no" style="width:100%"><b>Chưa tải được</b>${esc(e.message)}</div>`; return; }
    if (view !== 'tra') return;
    const tabs = [['lop', 'Nạp bài & bật xem'], ['hs', `Học sinh (${dsHS.length})${soCho ? ` · ${soCho} thắc mắc` : ''}`], ['excel', 'Điền điểm vào Excel']];
    goc.innerHTML = `<div class="bt-man stack" style="width:100%"><div class="stack" style="gap:4px"><span class="kick">Bài thi</span><h1>Trả bài</h1></div>
      <div class="bt-tabs" role="tablist">${tabs.map(([v, t]) => `<button type="button" class="chip ${v === tab ? 'on' : ''}" role="tab" aria-selected="${v === tab}" data-tab="${v}">${t}</button>`).join('')}</div>
      <div class="stack" style="width:100%" id="tbNoi"></div></div>`;
    goc.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => { tab = b.dataset.tab; xemEm = null; kqNap = ''; man(); });
    const noi = $('#tbNoi');
    if (tab === 'hs') return xemEm ? manEm(noi) : manHocSinh(noi);
    if (tab === 'excel') return manExcel(noi);
    manLop(noi);
  }

  /* ---------- nạp bài, bật / tắt ---------- */
  function manLop(noi) {
    const lops = [...new Set([...dsHS.map(h => h.lop), ...Object.keys(mo)])].sort((a, b) => a.localeCompare(b, 'vi', { numeric: true }));
    noi.innerHTML = `
      <div class="card stack" style="width:100%"><h3>Cho học sinh xem bài</h3><p class="muted" style="margin:0">Mặc định đang tắt. Bật lớp nào thì lớp đó xem được, hết giờ máy chủ tự chặn. Học sinh đang mở web thì tải lại trang chủ để thấy.</p>
        ${lops.map(l => `<div class="bt-lop" data-lop="${esc(l)}"><b>${esc(l)}</b><span class="muted">${dsHS.filter(h => h.lop === l).length} bài</span><span class="bt-con"></span>
          <label class="muted">Thời lượng <select class="input" style="width:auto">${[15, 30, 45, 60, 90, 120].map(p => `<option value="${p}" ${p === 45 ? 'selected' : ''}>${p} phút</option>`).join('')}</select></label>
          <button type="button" class="btn btn-primary btn-sm" data-bat></button><button type="button" class="btn btn-danger btn-sm" data-tat>Tắt ngay</button></div>`).join('') || '<p class="muted">Chưa nạp bài nào. Nạp gói bên dưới trước.</p>'}</div>
      <div class="card stack" style="width:100%"><h3>Nạp gói bài thi</h3><p class="muted" style="margin:0">Chọn nhiều tệp .json cùng lúc (mỗi học sinh một tệp). Nạp lại thì ghi đè điểm và ảnh, thắc mắc đã gửi vẫn giữ.</p>
        <input type="file" id="tbTep" accept=".json,application/json" multiple aria-label="Chọn các tệp bài thi"><div id="tbKq" style="width:100%">${kqNap}</div></div>`;
    const veCon = () => noi.querySelectorAll('[data-lop]').forEach(h => {
      const con = (mo[h.dataset.lop] || 0) - Date.now(), dang = con > 0;
      h.querySelector('.bt-con').innerHTML = dang ? `<span class="pill ok">Đang mở · còn ${conChu(con)}</span>` : '<span class="pill">Đang tắt</span>';
      h.querySelector('[data-tat]').hidden = !dang; h.querySelector('[data-bat]').textContent = dang ? 'Đặt lại giờ' : 'Bật';
    });
    veCon(); dongHo = setInterval(() => { if (!noi.isConnected) return clearInterval(dongHo); veCon(); }, 1000);
    noi.querySelectorAll('[data-lop]').forEach(h => {
      const lop = h.dataset.lop, dat = lui(async phut => { const r = await goi('gv/bai-thi/mo', { lop, phut }); mo[lop] = Date.now() + r.con_ms; veCon(); toast(phut ? `Đã bật cho ${lop} trong ${phut} phút.` : `Đã tắt ${lop}.`); });
      h.querySelector('[data-bat]').onclick = () => dat(+h.querySelector('select').value);
      h.querySelector('[data-tat]').onclick = () => dat(0);
    });
    $('#tbTep').onchange = async e => {
      const tep = [...e.target.files]; if (!tep.length) return;
      const kq = $('#tbKq'), loi = [], nhac = []; let ok = 0;
      e.target.disabled = true;
      for (const [i, f] of tep.entries()) {
        kq.innerHTML = `<p class="muted">Đang nạp ${i + 1}/${tep.length}: ${esc(f.name)}…</p>`;
        try {
          let g; try { g = JSON.parse((await f.text()).replace(/^﻿/, '')); } catch (er) { throw new Error('tệp không đọc được (không phải JSON)'); }
          const r = await goi('gv/bai-thi/nap', g); ok++;
          for (const c of r.canh_bao) nhac.push(`${f.name} (${r.ten}, ${r.lop}): ${c}`);
        } catch (er) { if (er.het) return ve(); loi.push(`${f.name}: ${er.message}`); }
      }
      kqNap = `<div class="banner ${loi.length ? 'no' : 'ok'}" style="width:100%"><b>Đã nạp ${ok}/${tep.length} tệp</b>${loi.length ? `Chưa nạp được ${loi.length} tệp:<ul>${loi.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}${nhac.length ? `Cần xem lại:<ul>${nhac.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}</div>`;
      man();
    };
  }

  /* ---------- danh sách học sinh: điểm hiện tại + trạng thái ---------- */
  function manHocSinh(noi) {
    if (!dsHS.length) { noi.innerHTML = '<div class="banner" style="width:100%"><b>Chưa nạp bài nào</b>Nạp gói ở mục "Nạp bài & bật xem".</div>'; return; }
    const lops = [...new Set(dsHS.map(h => h.lop))].sort();
    if (!lops.includes(locLop)) locLop = '';
    noi.innerHTML = `<div class="thanh-cong-cu"><select class="input" id="tbLop" aria-label="Lọc theo lớp"><option value="">Tất cả lớp</option>${lops.map(l => `<option ${l === locLop ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select>
      <select class="input" id="tbTT" aria-label="Lọc theo trạng thái"><option value="">Mọi trạng thái</option>${Object.entries(BaiThi.TRANG_THAI).map(([k, v]) => `<option value="${k}" ${k === locTT ? 'selected' : ''}>${v[0]}</option>`).join('')}</select>
      <button type="button" class="linkbtn" id="tbMoi">↻ Làm mới</button></div><div id="tbBang" class="stack" style="width:100%"></div>`;
    const veBang = () => {
      const cungLop = dsHS.filter(h => !locLop || h.lop === locLop), ds = cungLop.filter(h => !locTT || h.trang_thai === locTT);
      $('#tbBang').innerHTML = `<div class="row">${Object.keys(BaiThi.TRANG_THAI).map(k => `<span>${BaiThi.ttHtml(k)} <b>${cungLop.filter(h => h.trang_thai === k).length}</b></span>`).join('')}</div>
        <div class="table-wrap" style="width:100%"><table class="table bang-gv"><thead><tr><th>Lớp</th><th>STT</th><th>Họ và tên</th><th>Kì thi</th><th>Điểm</th><th>Trạng thái</th><th></th></tr></thead><tbody>
        ${ds.map(h => `<tr><td>${esc(h.lop)}</td><td class="num">${h.stt ?? '–'}</td><td>${esc(h.ten)}</td><td>${esc(h.ten_ky)}</td><td class="num"><b>${h.tong == null ? 'chưa chấm đủ' : d(h.tong)}</b></td><td>${BaiThi.ttHtml(h.trang_thai)}${h.da_giai_quyet && h.trang_thai !== 'tm' ? ' <span class="muted">đã giải quyết thắc mắc</span>' : ''}</td><td><button type="button" class="btn ${h.trang_thai === 'tm' ? 'btn-primary' : 'btn-ghost'} btn-sm"${hoi(h)}>Xem bài</button></td></tr>`).join('') || '<tr><td colspan="6" class="muted">Không có em nào.</td></tr>'}</tbody></table></div>`;
      $('#tbBang').querySelectorAll('[data-hs]').forEach(b => b.onclick = () => { xemEm = { hs_id: +b.dataset.hs, ky: b.dataset.ky }; man(); scrollTo(0, 0); });
    };
    $('#tbLop').onchange = e => { locLop = e.target.value; veBang(); };
    $('#tbTT').onchange = e => { locTT = e.target.value; veBang(); };
    $('#tbMoi').onclick = man; veBang();
  }
  const layAnh = (hs, ky) => so_ => goi(`gv/bai-thi/anh?hs_id=${hs}&ky=${encodeURIComponent(ky)}&so=${so_}`);
  /* xem bài một em y như em thấy, kèm thắc mắc; "Giải quyết" (có thắc mắc chờ) hoặc "Sửa điểm" */
  async function manEm(noi) {
    noi.innerHTML = '<p class="muted">Đang tải…</p>';
    let x; try { x = await goi(`gv/bai-thi/xem?hs_id=${xemEm.hs_id}&ky=${encodeURIComponent(xemEm.ky)}`); } catch (e) { if (e.het) return ve(); toast(e.message); xemEm = null; return man(); }
    if (!noi.isConnected) return;
    const nho = new Map(), cho = x.thac_mac.find(t => t.trang_thai === 'cho');
    const veEm = dangSua => {
      noi.innerHTML = `<button type="button" class="linkbtn" id="tbVe">← Danh sách học sinh</button><div class="row"><h2>${esc(x.ten)} · ${esc(x.lop)}</h2>${BaiThi.ttHtml(x.trang_thai)}</div>${BaiThi.dauHtml(x)}
        ${x.thac_mac.map(BaiThi.traLoiHtml).join('')}
        ${dangSua ? '' : `<button type="button" class="btn btn-primary" id="tbSua">${cho ? 'Giải quyết' : 'Sửa điểm'}</button>`}
        <div class="bt-hai"><form class="stack" style="width:100%" id="tbForm" novalidate>${BaiThi.phanHtml(x, m => dangSua ? `<label class="bt-sua">Điểm mới <input class="input" type="number" min="0" max="${m.toi_da}" step="0.001" inputmode="decimal" data-diem="${esc(m.id)}" data-cu="${m.diem}" value="${m.diem}" aria-label="Điểm mới: ${esc(m.nhan)}"></label>` : '')}
          ${dangSua ? `<div class="card bt-nut">${cho ? '<label for="tbTra"><b>Trả lời thắc mắc</b></label><textarea id="tbTra" class="input" maxlength="300" rows="2"></textarea><span class="muted">Trả lời, sửa điểm ở các mục phía trên, hoặc cả hai.</span>' : '<span class="muted">Sửa điểm ở các mục phía trên. Tổng tự tính lại.</span>'}
            <div class="row"><button type="submit" class="btn btn-primary">${cho ? 'Giải quyết' : 'Lưu điểm'}</button><button type="button" class="linkbtn" id="tbThoi">Thôi</button></div></div>` : ''}</form>
          <div class="bt-anh" id="tbAnh"></div></div>`;
      $('#tbVe').onclick = () => { xemEm = null; man(); };
      BaiThi.veAnh($('#tbAnh'), x.so_anh, layAnh(x.hs_id, x.ky), nho);
      if (!dangSua) { $('#tbSua').onclick = () => veEm(true); return; }
      $('#tbThoi').onclick = () => veEm(false);
      if (cho) $('#tbTra').focus({ preventScroll: true });
      $('#tbForm').onsubmit = lui(async e => {
        e.preventDefault();
        const doi = {};
        for (const o of noi.querySelectorAll('[data-diem]')) {
          if (o.value === '' || !(+o.value >= 0 && +o.value <= +o.max)) { o.focus(); return toast(`Điểm phải từ 0 đến ${d(+o.max)}.`); }
          if (+o.value !== +o.dataset.cu) doi[o.dataset.diem] = +o.value;
        }
        const nut = e.submitter; nut.disabled = true;
        try {
          const r = await goi('gv/bai-thi/sua', { hs_id: x.hs_id, ky: x.ky, tm_id: cho?.id, diem: doi, tra_loi: cho ? $('#tbTra').value : '' });
          toast(`${cho ? 'Đã giải quyết.' : 'Đã lưu điểm.'} Tổng: ${r.tong == null ? 'chưa chấm đủ' : d(r.tong)}.`);
          await man(); scrollTo(0, 0);
        } finally { nut.disabled = false; }
      });
    };
    veEm(false);
  }

  /* ---------- điền điểm vào Excel (xử lý trong trình duyệt, file không gửi lên mạng) ---------- */
  function manExcel(noi) {
    const kys = [...new Map(dsHS.map(h => [h.ky, h.ten_ky])).entries()];
    if (!kys.length) { noi.innerHTML = '<div class="banner" style="width:100%"><b>Chưa nạp bài nào</b></div>'; return; }
    noi.innerHTML = `<div class="card stack" style="width:100%">
      <p class="muted" style="margin:0">Chọn file <b>DS HS NTT.xlsx</b>. File được đọc và điền ngay trong trình duyệt, <b>không gửi lên mạng</b>; web tải về một bản mới, file gốc giữ nguyên. Xem danh sách ô sẽ đổi rồi mới ghi.</p>
      <label class="muted">Kì thi <select class="input" style="width:auto" id="exKy">${kys.map(([k, t]) => `<option value="${esc(k)}">${esc(t)}</option>`).join('')}</select></label>
      <input type="file" id="exTep" accept=".xlsx" aria-label="Chọn file danh sách Excel"><div id="exKq" class="stack" style="width:100%"></div></div>`;
    let buf = null, ten = '';
    const kq = $('#exKq');
    const xemTruoc = async () => {
      if (!buf) return;
      kq.innerHTML = '<p class="muted">Đang so điểm…</p>';
      try {
        await taiDs();   // lấy điểm mới nhất (vừa sửa theo thắc mắc)
        const cua = dsHS.filter(h => h.ky === $('#exKy').value), ds = cua.filter(h => h.tong != null).map(h => ({ tk: h.tk, ten: `${h.ten} · ${h.lop}`, sheet: h.sheet_excel, cot: h.cot_excel, diem: h.tong }));
        const k = XuatExcel.keHoach(await XuatExcel.docFile(buf), ds), boQua = cua.length - ds.length;
        kq.innerHTML = `<p style="margin:0"><b>${k.doi.length} ô sẽ đổi</b> · ${k.giong} ô đã đúng điểm · ${boQua} em chưa đủ bài để chấm (bỏ qua)${k.loi.length ? ` · ${k.loi.length} em không ghi được` : ''}</p>
          ${k.loi.length ? `<div class="banner no" style="width:100%"><b>Không ghi được</b><ul>${k.loi.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>` : ''}
          ${k.doi.length ? `<div class="table-wrap" style="width:100%;max-height:50vh;overflow:auto"><table class="table bang-gv"><thead><tr><th>Sheet · ô</th><th>Học sinh</th><th>Đang có</th><th>Sẽ ghi</th></tr></thead><tbody>${k.doi.map(x => `<tr><td>${esc(x.sheet)} · ${x.o}</td><td>${esc(x.ten)}</td><td class="num">${x.cu === '' ? '(trống)' : esc(x.cu)}</td><td class="num"><b>${d(x.moi)}</b></td></tr>`).join('')}</tbody></table></div>
          <div class="row"><button type="button" class="btn btn-primary" id="exGhi">⬇ Ghi ${k.doi.length} ô và tải file</button></div>` : ''}`;
        const nut = $('#exGhi');
        if (nut) nut.onclick = lui(async () => {
          nut.disabled = true;
          const moi = await XuatExcel.docFile(buf), kh = XuatExcel.keHoach(moi, ds);   // đọc lại từ bản gốc rồi mới ghi
          XuatExcel.taiVe(await XuatExcel.ghiKeHoach(moi, kh), ten.replace(/\.xlsx$/i, '') + ' - diem thi ' + homNay() + '.xlsx');
          nut.disabled = false; toast(`Đã ghi ${kh.doi.length} ô và tải file về.`);
        });
      } catch (er) { if (er.het) return ve(); kq.innerHTML = `<div class="banner no" style="width:100%"><b>Không đọc được</b>${esc(er.message)}</div>`; }
    };
    $('#exTep').onchange = async e => { const f = e.target.files[0]; if (!f) return; buf = await f.arrayBuffer(); ten = f.name; xemTruoc(); };
    $('#exKy').onchange = xemTruoc;
  }
  return { man };
})();
