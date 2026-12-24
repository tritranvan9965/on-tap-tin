/* Trang giáo viên → "Trả bài", đi theo ba bước: danh sách bài thi → một bài (bảng lớp, bật / tắt, điền Excel) → một lớp (học sinh) → bài của một em.
   Bật / tắt cho xem theo từng bài của từng lớp. Trên cùng màn đầu: thắc mắc đang chờ của mọi bài, "Trả lời lần lượt". */
const TraBai = (() => {
  const { $, esc, goi } = Chung;
  const d = BaiThi.diem;
  const TT = BaiThi.TRANG_THAI;
  let o = { v: 'ds' };                       // màn đang đứng: ds | bai {ky} | lop {ky, lop, ten} | em {ds, i, hang, ky, lop, ten}
  let D = null;                              // số đếm gộp của mọi bài: {bai, cho, mo}
  let locNam = '', locKhoi = '', locTT = '', moNap = false, kqNap = '', dangNap = '', dongHo = 0, lan = 0;

  const lui = fn => async (...a) => { try { return await fn(...a); } catch (e) { if (e.het) return ve(); toast(e.message); } };
  const conChu = ms => { const s = Math.ceil(ms / 1000), hai = n => String(n).padStart(2, '0'); return s >= 3600 ? `${Math.floor(s / 3600)} giờ ${hai(Math.floor(s / 60) % 60)} phút` : `${Math.floor(s / 60)}:${hai(s % 60)}`; };
  const denHetNgay = () => Math.ceil((new Date().setHours(23, 59, 59, 999) - Date.now()) / 6e4);   // số phút còn lại của hôm nay
  const soSanh = (a, b) => a.localeCompare(b, 'vi', { numeric: true });
  const khoa = (ky, lop) => ky + '|' + lop;
  const conMs = (ky, lop) => Math.max(0, (D.mo[khoa(ky, lop)] || 0) - Date.now());
  const khoiCua = lop => (/^\d+/.exec(lop) || [''])[0];
  /* năm học: theo đuôi mã kì thi (…-2627), không có thì theo ngày nạp (từ tháng 8 là năm mới) */
  function namHoc(ky, napLuc) {
    const m = /(\d\d)(\d\d)$/.exec(ky);
    if (m && +m[2] === +m[1] + 1) return `20${m[1]}–20${m[2]}`;
    const t = new Date(napLuc), y = t.getFullYear() - (t.getMonth() < 7 ? 1 : 0);
    return `${y}–${y + 1}`;
  }

  async function taiTong() {
    const r = await goi('gv/bai-thi'), now = Date.now(), bai = new Map();
    for (const x of r.nhom) {
      let b = bai.get(x.ky);
      if (!b) bai.set(x.ky, b = { ky: x.ky, ten_ky: x.ten_ky, nap_luc: 0, lops: [] });
      if (x.nap_luc > b.nap_luc) { b.nap_luc = x.nap_luc; b.ten_ky = x.ten_ky; }
      b.lops.push(x);
    }
    for (const b of bai.values()) {
      b.lops.sort((a, c) => soSanh(a.lop, c.lop));
      for (const k of ['n', 'oke', 'tm']) b[k] = b.lops.reduce((a, l) => a + l[k], 0);
      b.khoi = [...new Set(b.lops.map(l => khoiCua(l.lop)).filter(Boolean))];
      b.nam = namHoc(b.ky, b.nap_luc);
    }
    D = { bai: [...bai.values()].sort((a, b) => b.nap_luc - a.nap_luc), cho: r.cho, mo: Object.fromEntries(r.mo.map(m => [khoa(m.ky, m.lop), now + m.con_ms])) };
  }

  /* ---------- khung chung ---------- */
  const conDo = l => l === lan && view === 'tra';   // người dùng chưa chuyển màn trong lúc chờ máy chủ
  const di = moi => { o = moi; return veMan(); };
  async function veMan() {
    const l = ++lan; clearInterval(dongHo); BaiThi.dongAnh();
    const goc = $('#view');
    goc.innerHTML = '<div class="bt-man stack" style="width:100%"><p class="muted">Đang tải…</p></div>';
    const man = goc.firstElementChild;
    try {
      if (o.v === 'ds') { if (!D) await taiTong(); if (conDo(l)) veDs(man); }
      else if (o.v === 'bai') { if (!D) await taiTong(); if (conDo(l)) veBai(man); }
      else if (o.v === 'lop') await veLop(man, l);
      else await veEm(man, l);
    } catch (e) {
      if (e.het) return ve();
      if (!conDo(l)) return;
      man.innerHTML = `<button type="button" class="linkbtn bt-ve" id="tbVe">← Trả bài</button><div class="banner no" style="width:100%"><b>Chưa tải được</b>${esc(e.message)}</div><button type="button" class="btn btn-ghost" id="tbLai">↻ Thử lại</button>`;
      $('#tbVe').onclick = () => { D = null; di({ v: 'ds' }); };
      $('#tbLai').onclick = () => { D = null; veMan(); };
    }
  }
  const lamMoi = () => { D = null; veMan(); };
  /* bấm mục "Trả bài" trên thanh menu: luôn về màn đầu, số liệu mới */
  function man() { D = null; moNap = !!dangNap; if (!dangNap) kqNap = ''; return di({ v: 'ds' }); }

  /* ---------- 1. danh sách bài thi ---------- */
  function veDs(man) {
    const nams = [...new Set(D.bai.map(b => b.nam))].sort().reverse(), khois = [...new Set(D.bai.flatMap(b => b.khoi))].sort(soSanh);
    if (!nams.includes(locNam)) locNam = '';
    if (!khois.includes(locKhoi)) locKhoi = '';
    const ds = D.bai.filter(b => (!locNam || b.nam === locNam) && (!locKhoi || b.khoi.includes(locKhoi))), nCho = D.cho.length;
    man.innerHTML = `<div class="stack" style="gap:4px"><span class="kick">Bài thi</span><h1>Trả bài</h1></div>
      <div class="banner ${nCho ? 'warn' : 'ok'} bt-cho-tl"><b>${nCho} thắc mắc đang chờ trả lời</b>${nCho ? '<button type="button" class="btn btn-primary" id="tbLanLuot">Trả lời lần lượt</button>' : ''}</div>
      <div class="thanh-cong-cu"><select class="input" id="tbNam" aria-label="Lọc theo năm học"><option value="">Mọi năm học</option>${nams.map(n => `<option value="${esc(n)}" ${n === locNam ? 'selected' : ''}>Năm học ${esc(n)}</option>`).join('')}</select>
        <select class="input" id="tbKhoi" aria-label="Lọc theo khối"><option value="">Mọi khối</option>${khois.map(k => `<option value="${k}" ${k === locKhoi ? 'selected' : ''}>Khối ${k}</option>`).join('')}</select>
        <button type="button" class="btn ${nCho ? 'btn-ghost' : 'btn-primary'}" id="tbNapMo" aria-expanded="${moNap}">Nạp bài thi mới</button>
        <button type="button" class="linkbtn" id="tbMoi">↻ Làm mới</button></div>
      <div class="stack" style="width:100%" id="tbNap"></div>
      <div class="stack" style="width:100%" id="tbDs"></div>`;
    const veDong = () => {
      $('#tbDs').innerHTML = ds.map(b => {
        const dangMo = b.lops.filter(l => conMs(b.ky, l.lop)).map(l => l.lop);
        return `<div class="card bt-bai"><div class="stack bt-bai-chu"><h3>${esc(b.ten_ky)}</h3>
            <span class="muted">${b.lops.length} lớp · ${b.n} bài · ${b.oke} đã OKE · năm học ${esc(b.nam)}</span>
            <div class="row">${b.tm ? `<span class="pill no">${b.tm} thắc mắc chờ</span>` : ''}${dangMo.length ? `<span class="pill ok">Đang bật: ${esc(dangMo.join(', '))}</span>` : '<span class="pill">Chưa bật lớp nào</span>'}</div></div>
          <button type="button" class="btn btn-ghost" data-ky="${esc(b.ky)}">Mở</button></div>`;
      }).join('') || `<div class="banner" style="width:100%"><b>${D.bai.length ? 'Không có bài nào khớp bộ lọc' : 'Chưa nạp bài nào'}</b>${D.bai.length ? 'Chọn lại năm học hoặc khối.' : 'Bấm "Nạp bài thi mới".'}</div>`;
      $('#tbDs').querySelectorAll('[data-ky]').forEach(b => b.onclick = () => { di({ v: 'bai', ky: b.dataset.ky }); scrollTo(0, 0); });
    };
    veDong();
    let soMo = Object.values(D.mo).filter(t => t > Date.now()).length;
    dongHo = setInterval(() => {   // hết giờ bật thì dòng tự đổi lại
      if (!man.isConnected) return clearInterval(dongHo);
      const n = Object.values(D?.mo || {}).filter(t => t > Date.now()).length;
      if (D && n !== soMo) { soMo = n; veDong(); }
    }, 1000);
    $('#tbNam').onchange = e => { locNam = e.target.value; veMan(); };
    $('#tbKhoi').onchange = e => { locKhoi = e.target.value; veMan(); };
    $('#tbMoi').onclick = lamMoi;
    $('#tbNapMo').onclick = e => { moNap = !moNap || !!dangNap; e.target.setAttribute('aria-expanded', moNap); veNap(); };
    if (nCho) $('#tbLanLuot').onclick = lui(async () => {
      await taiTong();   // hàng đợi mới nhất
      if (!D.cho.length) { toast('Không còn thắc mắc nào đang chờ.'); return veMan(); }
      di({ v: 'em', ds: D.cho, i: 0, hang: true }); scrollTo(0, 0);
    });
    veNap();
  }

  /* ---------- nạp gói bài thi: cả thư mục hoặc nhiều tệp .json ---------- */
  function veNap() {
    const box = $('#tbNap'); if (!box) return;
    if (!moNap) { box.innerHTML = ''; return; }
    box.innerHTML = `<div class="card stack" style="width:100%"><h3>Nạp gói bài thi</h3><p class="muted" style="margin:0">Mỗi học sinh một tệp .json. Chọn cả thư mục gói bài, hoặc chọn nhiều tệp. Nạp lại thì ghi đè điểm và ảnh, thắc mắc đã gửi vẫn giữ.</p>
      <div class="row"><button type="button" class="btn btn-ghost" id="tbChonTm">📁 Chọn thư mục</button><button type="button" class="btn btn-ghost" id="tbChonTep">Chọn các tệp .json</button></div>
      <input type="file" id="tbThuMuc" webkitdirectory multiple hidden aria-label="Chọn thư mục gói bài"><input type="file" id="tbTep" accept=".json,application/json" multiple hidden aria-label="Chọn các tệp bài thi">
      <div id="tbKq" style="width:100%" aria-live="polite">${dangNap || kqNap}</div></div>`;
    for (const [nut, o_] of [['#tbChonTm', '#tbThuMuc'], ['#tbChonTep', '#tbTep']]) {
      $(nut).disabled = !!dangNap;
      $(nut).onclick = () => $(o_).click();
      $(o_).onchange = e => { const tep = [...e.target.files]; e.target.value = ''; if (tep.length) nap(tep); };
    }
  }
  async function nap(chon) {
    const tep = chon.filter(f => /\.json$/i.test(f.name)).sort((a, b) => soSanh(a.name, b.name));
    if (!tep.length) { kqNap = '<div class="banner no" style="width:100%"><b>Không có tệp .json nào</b>Chọn đúng thư mục gói bài.</div>'; return veNap(); }
    const loi = [], nhac = []; let ok = 0;
    const bao = h => { dangNap = h; const kq = $('#tbKq'); if (kq) kq.innerHTML = h; };
    bao('<p class="muted">Đang nạp…</p>'); veNap();
    for (const [i, f] of tep.entries()) {
      bao(`<progress class="bt-tien" max="${tep.length}" value="${i}"></progress><p class="muted">Đang nạp ${i + 1}/${tep.length}: ${esc(f.name)}…</p>`);
      try {
        let g; try { g = JSON.parse((await f.text()).replace(/^\uFEFF/, '')); } catch (er) { throw new Error('tệp không đọc được (không phải JSON)'); }
        const r = await goi('gv/bai-thi/nap', g); ok++;
        for (const c of r.canh_bao) nhac.push(`${f.name} (${r.ten}, ${r.lop}): ${c}`);
      } catch (er) { if (er.het) { dangNap = ''; return ve(); } loi.push(`${f.name}: ${er.message}`); }
    }
    dangNap = '';
    kqNap = `<div class="banner ${loi.length ? 'no' : 'ok'}" style="width:100%"><b>Đã nạp ${ok}/${tep.length} tệp</b>${loi.length ? `Chưa nạp được ${loi.length} tệp:<ul>${loi.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}${nhac.length ? `Cần xem lại:<ul>${nhac.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}</div>`;
    D = null;
    if (view === 'tra' && o.v === 'ds') veMan(); else toast(`Đã nạp ${ok}/${tep.length} tệp${loi.length ? `, ${loi.length} tệp lỗi` : ''}.`);
  }

  /* ---------- 2. một bài thi: bảng lớp, bật / tắt, điền Excel ---------- */
  function veBai(man) {
    const b = D.bai.find(x => x.ky === o.ky);
    if (!b) return di({ v: 'ds' });
    const cot = [['chua', 'Chưa xem'], ['xem', 'Đã xem'], ['oke', 'Đã OKE'], ['tm', 'Thắc mắc']];
    man.innerHTML = `<button type="button" class="linkbtn bt-ve" id="tbVe">← Trả bài</button>
      <div class="stack" style="gap:4px"><h1>${esc(b.ten_ky)}</h1><span class="muted">${b.lops.length} lớp · ${b.n} bài · năm học ${esc(b.nam)}</span></div>
      <div class="thanh-cong-cu"><button type="button" class="btn btn-ghost" id="tbExcel" aria-expanded="false">Điền điểm vào Excel</button><button type="button" class="linkbtn" id="tbMoi">↻ Làm mới</button></div>
      <div class="stack" style="width:100%" id="tbExcelNoi" hidden></div>
      <p class="muted" style="margin:0">Bấm tên lớp để xem từng học sinh. Bật lớp nào thì lớp đó chỉ xem được bài này, hết giờ máy chủ tự chặn; học sinh đang mở web thì tải lại trang.</p>
      <div class="table-wrap" style="width:100%"><table class="table bang-gv bt-bang-lop"><thead><tr><th>Lớp</th>${cot.map(c => `<th>${c[1]}</th>`).join('')}<th>Cho xem</th></tr></thead><tbody>
        ${b.lops.map(l => `<tr data-lop="${esc(l.lop)}"><td class="bt-o-lop"><button type="button" class="tbtn" data-mo-lop aria-label="Mở lớp ${esc(l.lop)}">${esc(l.lop)} ›</button></td>${cot.map(([k, t]) => `<td class="num" data-l="${t}">${k === 'tm' && l.tm ? `<span class="pill no">${l.tm}</span>` : l[k]}</td>`).join('')}<td class="bt-o-xem"></td></tr>`).join('')}</tbody></table></div>`;
    $('#tbVe').onclick = () => di({ v: 'ds' });
    $('#tbMoi').onclick = lamMoi;
    $('#tbExcel').onclick = e => {
      const box = $('#tbExcelNoi'); box.hidden = !box.hidden; e.target.setAttribute('aria-expanded', !box.hidden);
      if (!box.hidden && !box.childElementCount) veExcel(box, b);
    };
    const hang = [...man.querySelectorAll('tr[data-lop]')];
    const veXem = h => {
      const lop = h.dataset.lop, o_ = h.querySelector('.bt-o-xem'), con = conMs(b.ky, lop);
      o_.dataset.mo = con ? '1' : '';
      o_.innerHTML = con ? `<div class="bt-xem"><span class="pill ok">Đang mở · còn <span class="bt-con">${conChu(con)}</span></span><button type="button" class="btn btn-ghost btn-sm" data-tat>Tắt</button></div>`
        : `<div class="bt-xem"><select class="input" aria-label="Thời lượng cho lớp ${esc(lop)}">${[15, 30, 45, 60, 90, 120].map(p => `<option value="${p}" ${p === 45 ? 'selected' : ''}>${p} phút</option>`).join('')}<option value="het">Đến hết hôm nay</option></select><button type="button" class="btn btn-primary btn-sm" data-bat>Bật</button></div>`;
      const dat = phut => lui(async e => {
        e.target.disabled = true;
        try {
          const r = await goi('gv/bai-thi/mo', { ky: b.ky, lop, phut: phut() });
          D && (D.mo[khoa(b.ky, lop)] = Date.now() + r.con_ms);
          if (h.isConnected) veXem(h);
          toast(!r.con_ms ? `Đã tắt ${lop}.` : r.con_ms > 120 * 6e4 ? `Đã bật cho ${lop}, còn ${conChu(r.con_ms)}.` : `Đã bật cho ${lop} trong ${r.con_ms / 6e4} phút.`);
        } finally { e.target.disabled = false; }
      });
      if (con) o_.querySelector('[data-tat]').onclick = dat(() => 0);
      else o_.querySelector('[data-bat]').onclick = dat(() => { const v = o_.querySelector('select').value; return v === 'het' ? denHetNgay() : +v; });
    };
    hang.forEach(h => { veXem(h); h.querySelector('[data-mo-lop]').onclick = () => { locTT = ''; di({ v: 'lop', ky: b.ky, lop: h.dataset.lop, ten: b.ten_ky }); scrollTo(0, 0); }; });
    dongHo = setInterval(() => {
      if (!man.isConnected || !D) return clearInterval(dongHo);
      for (const h of hang) {
        const o_ = h.querySelector('.bt-o-xem'), con = conMs(b.ky, h.dataset.lop);
        if (!o_.dataset.mo) continue;
        if (con) o_.querySelector('.bt-con').textContent = conChu(con); else veXem(h);
      }
    }, 1000);
  }

  /* ---------- điền điểm của bài này vào Excel (xử lý trong trình duyệt, file không gửi lên mạng) ---------- */
  function veExcel(box, b) {
    box.innerHTML = `<div class="card stack" style="width:100%">
      <p class="muted" style="margin:0">Chọn file <b>DS HS NTT.xlsx</b>. File được đọc và điền ngay trong trình duyệt, <b>không gửi lên mạng</b>; web tải về một bản mới, file gốc giữ nguyên. Xem danh sách ô sẽ đổi rồi mới ghi.</p>
      <input type="file" id="exTep" accept=".xlsx" aria-label="Chọn file danh sách Excel"><div id="exKq" class="stack" style="width:100%"></div></div>`;
    const kq = box.querySelector('#exKq');
    box.querySelector('#exTep').onchange = async e => {
      const f = e.target.files[0]; if (!f) return;
      kq.innerHTML = '<p class="muted">Đang so điểm…</p>';
      try {
        const buf = await f.arrayBuffer();
        const cua = (await goi(`gv/bai-thi/diem?ky=${encodeURIComponent(b.ky)}`)).hs;   // điểm mới nhất
        const ds = cua.filter(h => h.tong != null).map(h => ({ tk: h.tk, ten: `${h.ten} · ${h.lop}`, sheet: h.sheet_excel, cot: h.cot_excel, diem: h.tong }));
        const k = XuatExcel.keHoach(await XuatExcel.docFile(buf), ds), boQua = cua.length - ds.length;
        kq.innerHTML = `<p style="margin:0"><b>${k.doi.length} ô sẽ đổi</b> · ${k.giong} ô đã đúng điểm · ${boQua} em chưa đủ bài để chấm (bỏ qua)${k.loi.length ? ` · ${k.loi.length} em không ghi được` : ''}</p>
          ${k.loi.length ? `<div class="banner no" style="width:100%"><b>Không ghi được</b><ul>${k.loi.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>` : ''}
          ${k.doi.length ? `<div class="table-wrap" style="width:100%;max-height:50vh;overflow:auto"><table class="table bang-gv"><thead><tr><th>Sheet · ô</th><th>Học sinh</th><th>Đang có</th><th>Sẽ ghi</th></tr></thead><tbody>${k.doi.map(x => `<tr><td>${esc(x.sheet)} · ${x.o}</td><td>${esc(x.ten)}</td><td class="num">${x.cu === '' ? '(trống)' : esc(x.cu)}</td><td class="num"><b>${d(x.moi)}</b></td></tr>`).join('')}</tbody></table></div>
          <div class="row"><button type="button" class="btn btn-primary" id="exGhi">⬇ Ghi ${k.doi.length} ô và tải file</button></div>` : ''}`;
        const nut = kq.querySelector('#exGhi');
        if (nut) nut.onclick = lui(async () => {
          nut.disabled = true;
          const moi = await XuatExcel.docFile(buf), kh = XuatExcel.keHoach(moi, ds);   // đọc lại từ bản gốc rồi mới ghi
          XuatExcel.taiVe(await XuatExcel.ghiKeHoach(moi, kh), f.name.replace(/\.xlsx$/i, '') + ' - diem thi ' + homNay() + '.xlsx');
          nut.disabled = false; toast(`Đã ghi ${kh.doi.length} ô và tải file về.`);
        });
      } catch (er) { if (er.het) return ve(); kq.innerHTML = `<div class="banner no" style="width:100%"><b>Không đọc được</b>${esc(er.message)}</div>`; }
      e.target.value = '';   // chọn lại đúng file đó vẫn so lại
    };
  }

  /* ---------- 3. một lớp: học sinh theo STT ---------- */
  async function veLop(man, l) {
    const { ky, lop, ten } = o;
    const hs = (await goi(`gv/bai-thi/lop?ky=${encodeURIComponent(ky)}&lop=${encodeURIComponent(lop)}`)).hs;
    if (!conDo(l)) return;
    man.innerHTML = `<button type="button" class="linkbtn bt-ve" id="tbVe">← ${esc(ten)}</button>
      <div class="stack" style="gap:4px"><span class="kick">${esc(ten)}</span><h1>Lớp ${esc(lop)}</h1></div>
      <div class="thanh-cong-cu" role="group" aria-label="Lọc theo trạng thái">${[['', 'Tất cả'], ...Object.entries(TT).map(([k, v]) => [k, v[0]])].map(([k, t]) => `<button type="button" class="chip" data-tt="${k}">${t} (${hs.filter(h => !k || h.trang_thai === k).length})</button>`).join('')}
        <button type="button" class="linkbtn" id="tbMoi">↻ Làm mới</button></div><div id="tbBang" class="stack" style="width:100%"></div>`;
    const veBang = () => {
      const ds = hs.filter(h => !locTT || h.trang_thai === locTT);
      man.querySelectorAll('[data-tt]').forEach(c => { c.classList.toggle('on', c.dataset.tt === locTT); c.setAttribute('aria-pressed', c.dataset.tt === locTT); });
      $('#tbBang').innerHTML = `<div class="table-wrap" style="width:100%"><table class="table bang-gv bt-bang-hs"><thead><tr><th>STT</th><th>Họ và tên</th><th>Điểm</th><th>Trạng thái</th><th></th></tr></thead><tbody>
        ${ds.map((h, i) => `<tr><td class="num bt-o-stt">${h.stt ?? '–'}</td><td class="bt-o-ten">${esc(h.ten)}</td><td class="num bt-o-diem"><b>${h.tong == null ? 'chưa chấm đủ' : d(h.tong)}</b></td><td class="bt-o-tt">${BaiThi.ttHtml(h.trang_thai)}${h.da_giai_quyet && h.trang_thai !== 'tm' ? ' <span class="muted">đã giải quyết thắc mắc</span>' : ''}</td><td class="bt-o-nut"><button type="button" class="btn btn-ghost btn-sm" data-i="${i}">Xem bài</button></td></tr>`).join('') || '<tr><td colspan="5" class="muted">Không có em nào.</td></tr>'}</tbody></table></div>`;
      // Trước / Sau lướt đúng danh sách đang lọc lúc bấm vào
      $('#tbBang').querySelectorAll('[data-i]').forEach(b => b.onclick = () => { di({ v: 'em', ds: ds.map(h => ({ hs_id: h.hs_id, ky })), i: +b.dataset.i, hang: false, ky, lop, ten }); scrollTo(0, 0); });
    };
    man.querySelectorAll('[data-tt]').forEach(c => c.onclick = () => { locTT = c.dataset.tt; veBang(); });
    $('#tbVe').onclick = () => { D = null; di({ v: 'bai', ky }); };
    $('#tbMoi').onclick = lamMoi;
    veBang();
  }

  /* ---------- bài của một em y như em thấy, kèm thắc mắc; "Giải quyết" hoặc "Sửa điểm"; Trước / Sau ---------- */
  const layAnh = (hs, ky) => so_ => goi(`gv/bai-thi/anh?hs_id=${hs}&ky=${encodeURIComponent(ky)}&so=${so_}`);
  const roi = () => { if (o.hang) D = null; return di(o.hang ? { v: 'ds' } : { v: 'lop', ky: o.ky, lop: o.lop, ten: o.ten }); };
  const toiEm = i => { di({ ...o, i }); scrollTo(0, 0); };
  async function veEm(man, l) {
    const { ds, i, hang } = o, muc = ds[i];
    const x = await goi(`gv/bai-thi/xem?hs_id=${muc.hs_id}&ky=${encodeURIComponent(muc.ky)}`);
    if (!conDo(l)) return;
    const nho = new Map(), cho = x.thac_mac.find(t => t.trang_thai === 'cho'), cuoi = i === ds.length - 1;
    const veBai_ = dangSua => {
      man.innerHTML = `<button type="button" class="linkbtn bt-ve" id="tbVe">← ${hang ? 'Trả bài' : 'Lớp ' + esc(o.lop)}</button>
        <div class="bt-luot"><button type="button" class="btn btn-ghost btn-sm" id="tbTruoc" ${i ? '' : 'disabled'}>‹ Trước</button>
          <span class="num">${hang ? 'Thắc mắc ' : ''}${i + 1}/${ds.length}</span><button type="button" class="btn btn-ghost btn-sm" id="tbSau" ${cuoi ? 'disabled' : ''}>Sau ›</button></div>
        <div class="row"><h2>${esc(x.ten)} · ${esc(x.lop)}</h2>${BaiThi.ttHtml(x.trang_thai)}</div>${BaiThi.dauHtml(x)}
        ${x.thac_mac.map(BaiThi.traLoiHtml).join('')}
        ${dangSua ? '' : `<button type="button" class="btn btn-primary" id="tbSua">${cho ? 'Giải quyết' : 'Sửa điểm'}</button>`}
        <div class="bt-hai"><form class="stack" style="width:100%" id="tbForm" novalidate>${BaiThi.phanHtml(x, m => dangSua ? `<label class="bt-sua">Điểm mới <input class="input" type="number" min="0" max="${m.toi_da}" step="0.001" inputmode="decimal" data-diem="${esc(m.id)}" data-cu="${m.diem}" value="${m.diem}" aria-label="Điểm mới: ${esc(m.nhan)}"></label>` : '')}
          ${dangSua ? `<div class="card bt-nut">${cho ? '<label for="tbTra"><b>Trả lời thắc mắc</b></label><textarea id="tbTra" class="input" maxlength="300" rows="2"></textarea><span class="muted">Trả lời, sửa điểm ở các mục phía trên, hoặc cả hai.</span>' : '<span class="muted">Sửa điểm ở các mục phía trên. Tổng tự tính lại.</span>'}
            <div class="row"><button type="submit" class="btn btn-primary">${cho ? 'Giải quyết' : 'Lưu điểm'}</button><button type="button" class="linkbtn" id="tbThoi">Thôi</button></div></div>` : ''}</form>
          <div class="bt-anh" id="tbAnh"></div></div>`;
      $('#tbVe').onclick = roi;
      $('#tbTruoc').onclick = () => toiEm(i - 1);
      $('#tbSau').onclick = () => toiEm(i + 1);
      BaiThi.veAnh($('#tbAnh'), x.so_anh, layAnh(x.hs_id, muc.ky), nho);
      if (!dangSua) { $('#tbSua').onclick = () => veBai_(true); return; }
      $('#tbThoi').onclick = () => veBai_(false);
      if (cho) $('#tbTra').focus({ preventScroll: true });
      $('#tbForm').onsubmit = lui(async e => {
        e.preventDefault();
        const doi = {};
        for (const ô of man.querySelectorAll('[data-diem]')) {
          if (ô.value === '' || !(+ô.value >= 0 && +ô.value <= +ô.max)) { ô.focus(); return toast(`Điểm phải từ 0 đến ${d(+ô.max)}.`); }
          if (+ô.value !== +ô.dataset.cu) doi[ô.dataset.diem] = +ô.value;
        }
        const nut = e.submitter || man.querySelector('#tbForm [type=submit]'); nut.disabled = true;
        try {
          const r = await goi('gv/bai-thi/sua', { hs_id: x.hs_id, ky: muc.ky, tm_id: cho?.id, diem: doi, tra_loi: cho ? $('#tbTra').value : '' });
          const tong = `Tổng: ${r.tong == null ? 'chưa chấm đủ' : d(r.tong)}.`;
          D = null;
          if (!conDo(l)) return toast('Đã lưu. ' + tong);
          if (hang && cho) {   // đang trả lời lần lượt: sang em kế, hết thì quay về
            if (cuoi) { toast(`Đã giải quyết. ${tong} Hết lượt thắc mắc.`); await roi(); }
            else { toast(`Đã giải quyết. ${tong} Sang em kế.`); toiEm(i + 1); }
          } else { toast(`${cho ? 'Đã giải quyết.' : 'Đã lưu điểm.'} ${tong}`); await veMan(); scrollTo(0, 0); }
        } finally { nut.disabled = false; }
      });
    };
    veBai_(hang && !!cho);
  }
  return { man };
})();
