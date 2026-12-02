/* Luyện tập một bộ câu hỏi (trang "Bài học"): làm từng câu, chấm ngay, có bảng câu hỏi (đã làm / đúng / sai), lọc theo chủ đề,
   ôn lại câu làm sai, và tab "Kiến thức" theo chủ đề. Chạy hoàn toàn trên trình duyệt, tiến độ lưu theo máy (và theo tài khoản nếu đã đăng nhập).
   Không tính điểm nộp cho thầy/cô; bài thầy/cô giao thì làm ở trang chủ (chế độ Đấu trí) và không xem kiến thức.
   Cần: kho.js (KHO), design-1.css + luyen_tap.css. Gọi: veLuyenTap(bo, phanTuDom). */
const LT = (() => {
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const TT = (window.CAUHINH && CAUHINH.tienTo) || 'othk1';
  const khoa = b => `${TT}:lt:${b.ma}:${(typeof ME !== 'undefined' && ME && (ME.tk || ME.id)) || 'khach'}`;
  const doc = b => { try { return JSON.parse(localStorage.getItem(khoa(b))) || {}; } catch (e) { return {}; } };
  const ghi = (b, s) => { try { localStorage.setItem(khoa(b), JSON.stringify(s)); } catch (e) {} };
  const sameSet = (a, b) => a.length === b.length && a.every(x => b.includes(x));
  /* Trạng thái một câu: '' chưa làm / chưa xong, 'ok' đúng hoàn toàn, 'bad' sai (hoặc đúng một phần) */
  function trangThai(q, r) {
    if (r == null) return '';
    if (q.t === 'mc') return r === q.a ? 'ok' : 'bad';
    if (q.t === 'multi') return r.sub ? (sameSet(r.v, q.a) ? 'ok' : 'bad') : '';
    if (!Array.isArray(r) || r.some(x => x == null)) return '';
    return r.every((x, i) => x === q.a[i]) ? 'ok' : 'bad';
  }
  const ten = (b, g) => (b.chude || []).find(c => c.g === g)?.ten || '';
  const nhan = (q, i) => q.label || ('Câu ' + (i + 1));

  function ve(b, box) {
    let S = doc(b); S.r = S.r || {}; S.g = S.g ?? ''; S.tab = S.tab || 'lt';
    const luu = () => ghi(b, S);
    const chuDe = b.chude && b.chude.length ? b.chude : [{ g: '', ten: b.ten }];
    const coChuDe = b.chude && b.chude.length > 1;
    const stOf = q => trangThai(q, S.r[q.id]);
    const phamVi = () => b.cau.filter(q => !S.g || S.g === '_sai' || q.g === S.g);
    const dsSai = () => b.cau.filter(q => stOf(q) === 'bad');
    const dsHienTai = () => S.g === '_sai' ? dsSai() : phamVi();

    function veTab() {
      const nSai = dsSai().length;
      box.innerHTML = `<div class="row lt-tabs"><button class="chip" data-tab="lt" aria-pressed="${S.tab === 'lt'}">✏️ Luyện tập</button><button class="chip" data-tab="kt" aria-pressed="${S.tab === 'kt'}">📖 Kiến thức</button></div>
        <div id="ltNoiDung" class="stack" style="width:100%"></div>`;
      box.querySelectorAll('[data-tab]').forEach(x => x.onclick = () => { S.tab = x.dataset.tab; luu(); veTab(); });
      S.tab === 'kt' ? veKienThuc(box.querySelector('#ltNoiDung')) : veLuyen(box.querySelector('#ltNoiDung'), nSai);
    }

    /* ---------- Kiến thức theo chủ đề ---------- */
    function veKienThuc(nd) {
      const co = chuDe.filter(c => c.y);
      nd.innerHTML = co.length ? co.map(c => {
        const n = b.cau.filter(q => q.g === c.g).length, ok = b.cau.filter(q => q.g === c.g && stOf(q) === 'ok').length;
        return `<details class="card kt" ${S.moKt === c.g ? 'open' : ''}><summary><h3>${esc(c.ten)}</h3> <span class="pill ${ok === n && n ? 'ok' : ''}">${ok}/${n} câu đúng</span></summary>
          <ul>${c.y.map(y => `<li>${esc(y)}</li>`).join('')}</ul>
          <button class="btn btn-ghost btn-sm" data-ltg="${esc(c.g)}">Luyện chủ đề này →</button></details>`;
      }).join('') : `<p class="muted">Bộ này chưa có tóm tắt kiến thức.${coChuDe ? ' Chủ đề gồm: ' + chuDe.map(c => esc(c.ten)).join('; ') + '.' : ''}</p>`;
      nd.querySelectorAll('[data-ltg]').forEach(x => x.onclick = () => { S.g = x.dataset.ltg; S.tab = 'lt'; S.cur = null; luu(); veTab(); scrollTo(0, 0); });
    }

    /* ---------- Luyện tập ---------- */
    function veLuyen(nd, nSai) {
      const pv = phamVi(), ds = dsHienTai();
      const nOk = pv.filter(q => stOf(q) === 'ok').length, nBad = pv.filter(q => stOf(q) === 'bad').length, nXong = nOk + nBad;
      let i = ds.findIndex(q => q.id === S.cur); if (i < 0) { i = Math.max(0, ds.findIndex(q => !stOf(q))); S.cur = ds[i]?.id ?? null; }
      const tieuDe = S.g === '_sai' ? 'Ôn lại câu làm sai' : S.g ? ten(b, S.g) || b.ten : 'Toàn bộ bộ câu hỏi';
      let h = `<div class="lt-chips">
        <label class="lt-sel"><span class="muted">Chủ đề</span><select id="ltChude" aria-label="Chọn chủ đề">
          <option value="" ${S.g === '' ? 'selected' : ''}>Tất cả chủ đề (${b.cau.length} câu)</option>
          ${coChuDe ? chuDe.map(c => `<option value="${esc(c.g)}" ${S.g === c.g ? 'selected' : ''}>${esc(c.ten)} (${b.cau.filter(q => q.g === c.g).length} câu)</option>`).join('') : ''}
          <option value="_sai" ${S.g === '_sai' ? 'selected' : ''}>Câu làm sai${nSai ? ` (${nSai})` : ''}</option></select></label>
        <span class="lt-sp"></span><button class="linkbtn" id="ltReset">${S.xoa ? 'Bấm lần nữa để xóa hết kết quả' : 'Làm lại từ đầu'}</button></div>
        <div class="card stack lt-prog"><div class="row" style="justify-content:space-between"><b>${esc(tieuDe)}</b><span class="muted">Đã làm <b>${nXong}/${pv.length}</b> · Đúng <b>${nOk}</b> · Sai <b>${nBad}</b></span></div>
        <div class="lt-bar"><i class="g" style="width:${pv.length ? nOk / pv.length * 100 : 0}%"></i><i class="r" style="width:${pv.length ? nBad / pv.length * 100 : 0}%"></i></div></div>`;
      if (!ds.length) { nd.innerHTML = h + `<div class="banner"><b>${S.g === '_sai' ? 'Chưa có câu nào làm sai' : 'Không có câu hỏi'}</b>${S.g === '_sai' ? 'Làm thêm câu hỏi rồi quay lại đây để ôn lại.' : ''}</div>`; gan(nd); return; }
      const q = ds[i], r = S.r[q.id], tn = ten(b, q.g), cdq = chuDe.find(c => c.g === q.g);
      h += `<div class="lt-strip" aria-label="Danh sách câu hỏi">${bang(ds, q)}</div>
        <article class="card stack lt-cau" aria-live="polite">
        <div class="row"><span class="kick">${esc(nhan(q, b.cau.indexOf(q)))}${tn && coChuDe ? ' · ' + esc(tn) : ''}</span></div>
        <p class="hoi">${esc(q.q)}</p>${q.img ? `<img class="anh" src="${q.img}" alt="Hình của câu hỏi">` : ''}
        ${q.table ? `<div class="table-wrap"><table class="table">${q.table.map((hh, n) => `<tr>${hh.map(o => n ? `<td>${esc(o)}</td>` : `<th>${esc(o)}</th>`).join('')}</tr>`).join('')}</table></div>` : ''}
        ${thanCau(q, r)}
        <div class="lt-nav"><button class="btn btn-ghost" id="ltTruoc" ${i === 0 ? 'disabled' : ''}>← Câu trước</button>
          <div class="row"><span class="pill">${i + 1}/${ds.length}</span>${stOf(q) ? '<button class="linkbtn" id="ltLai">Làm lại câu này</button>' : ''}</div>
          <button class="btn btn-primary" id="ltSau" ${i === ds.length - 1 ? 'disabled' : ''}>Câu tiếp →</button></div></article>
        ${cdq?.y ? `<details class="card kt lt-kien" id="ltKien" ${S.moKien ? 'open' : ''}><summary>📖 Xem kiến thức${coChuDe ? ': ' + esc(cdq.ten) : ''}</summary><ul>${cdq.y.map(y => `<li>${esc(y)}</li>`).join('')}</ul></details>` : ''}`;
      nd.innerHTML = h; gan(nd, ds, i, q);
    }
    function thanCau(q, r) {
      const xong = trangThai(q, r) !== '';
      if (q.t === 'mc') return `<div class="opts">${q.o.map((o, k) => `<button type="button" class="opt ${xong ? 'locked' : ''} ${xong ? (k === q.a ? 'good' : k === r ? 'bad' : '') : ''}" data-k="${k}" ${xong ? 'disabled' : ''}><span class="mark"></span><span>${'ABCDEF'[k]}. ${q.oimg ? `<img class="anh-chon" src="${q.oimg[k]}" alt="">` : esc(o)}</span></button>`).join('')}</div>${xong ? phanHoi(q, r === q.a) : ''}`;
      if (q.t === 'multi') {
        const v = r?.v || [], sub = !!r?.sub;
        return `<span class="muted">Chọn tất cả đáp án đúng rồi bấm "Kiểm tra".</span><div class="opts">${q.o.map((o, k) => `<button type="button" class="opt multi ${!sub && v.includes(k) ? 'on' : ''} ${sub ? 'locked' : ''} ${sub ? (q.a.includes(k) ? (v.includes(k) ? 'good' : 'missed') : (v.includes(k) ? 'bad' : '')) : ''}" data-m="${k}" ${sub ? 'disabled' : ''}><span class="mark"></span><span>${'ABCDEF'[k]}. ${esc(o)}</span></button>`).join('')}</div>
          ${sub ? phanHoi(q, sameSet(v, q.a)) : `<div><button class="btn btn-primary" id="ltKiem" ${v.length ? '' : 'disabled'}>Kiểm tra</button></div>`}`;
      }
      const v = r || q.a.map(() => null), n = v.filter((x, k) => x === q.a[k]).length;
      return `<span class="muted">Chọn Đúng hoặc Sai cho từng ý. Phải đúng hết các ý mới tính là đúng.</span>${q.o.map((o, k) => {
        const a = v[k], fin = v.every(x => x != null);
        const bt = (val, lab) => `<button type="button" class="opt ds ${fin ? 'locked' : ''} ${a === val && !fin ? 'on' : ''} ${fin ? (val === q.a[k] ? 'good' : a === val ? 'bad' : '') : ''}" data-tf="${k}" data-v="${val ? 1 : 0}" ${fin ? 'disabled' : ''}>${lab}</button>`;
        return `<div class="yds"><span>${'abcd'[k]}) ${esc(o)}</span><span class="row">${bt(true, 'Đúng')}${bt(false, 'Sai')}</span></div>`;
      }).join('')}${v.every(x => x != null) ? phanHoi(q, n === q.a.length, `Đúng ${n}/${q.a.length} ý.`) : ''}`;
    }
    function phanHoi(q, ok, them) {
      const dapAn = q.t === 'mc' ? 'ABCDEF'[q.a] : q.t === 'multi' ? q.a.map(i => 'ABCDEF'[i]).join(', ') : q.a.map((x, k) => `${'abcd'[k]}) ${x ? 'Đúng' : 'Sai'}`).join(', ');
      return `<div class="banner ${ok ? 'ok' : 'no'}"><b>${ok ? 'Chính xác!' : 'Chưa đúng.'}</b>${them ? them + ' ' : ''}${ok ? '' : 'Đáp án đúng: ' + esc(dapAn) + '.'}</div>`;
    }
    function bang(ds, cur) {
      let out = '', last = null;
      ds.forEach(q => {
        const gn = S.g === '_sai' ? '' : (coChuDe ? ten(b, q.g) : '');
        if (gn !== last && gn) { out += `<div class="lt-gl">${esc(gn)}</div>`; }
        last = gn; const s = stOf(q), so = (q.label || '').replace(/^.*?(\d+)\s*$/, '$1') || (b.cau.indexOf(q) + 1);
        out += `<button type="button" class="lt-dot ${s} ${q.id === cur.id ? 'cur' : ''}" data-go="${esc(q.id)}" aria-label="${esc(nhan(q, b.cau.indexOf(q)))}${s === 'ok' ? ', đúng' : s === 'bad' ? ', sai' : ', chưa làm'}">${esc(so)}</button>`;
      });
      return out + `<div class="lt-ct"><span><i class="lt-dot ok"></i> Đúng</span><span><i class="lt-dot bad"></i> Sai</span><span><i class="lt-dot"></i> Chưa làm</span></div>`;
    }
    function gan(nd, ds, i, q) {
      nd.querySelector('#ltChude')?.addEventListener('change', e => { S.g = e.target.value; S.cur = null; luu(); veTab(); });
      nd.querySelector('#ltKien')?.addEventListener('toggle', e => { S.moKien = e.target.open; luu(); });
      nd.querySelector('#ltReset')?.addEventListener('click', () => { if (!S.xoa) { S.xoa = 1; veTab(); return; } S = { r: {}, g: '', tab: 'lt' }; luu(); veTab(); });
      if (!ds) return;
      const di = d => { const j = Math.min(ds.length - 1, Math.max(0, i + d)); S.cur = ds[j].id; S.xoa = 0; luu(); veTab(); };
      nd.querySelector('#ltTruoc')?.addEventListener('click', () => di(-1)); nd.querySelector('#ltSau')?.addEventListener('click', () => di(1));
      nd.querySelector('#ltLai')?.addEventListener('click', () => { delete S.r[q.id]; luu(); veTab(); });
      nd.querySelectorAll('[data-go]').forEach(x => x.onclick = () => { S.cur = x.dataset.go; luu(); veTab(); scrollTo(0, 0); });
      nd.querySelectorAll('[data-k]').forEach(x => x.onclick = () => { S.r[q.id] = +x.dataset.k; S.cur = q.id; luu(); veTab(); });
      nd.querySelectorAll('[data-m]').forEach(x => x.onclick = () => { const o = S.r[q.id] || { v: [] }, k = +x.dataset.m; o.v = o.v.includes(k) ? o.v.filter(y => y !== k) : [...o.v, k]; S.r[q.id] = o; luu(); veTab(); });
      nd.querySelector('#ltKiem')?.addEventListener('click', () => { S.r[q.id].sub = true; luu(); veTab(); });
      nd.querySelectorAll('[data-tf]').forEach(x => x.onclick = () => { const o = S.r[q.id] || q.a.map(() => null); o[+x.dataset.tf] = x.dataset.v === '1'; S.r[q.id] = o; luu(); veTab(); });
    }
    veTab();
  }
  return { ve, trangThai };
})();
const veLuyenTap = (b, box) => LT.ve(b, box);
