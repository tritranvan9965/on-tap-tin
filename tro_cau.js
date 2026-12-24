/* Trò chơi khi một em được gọi lên bảng làm câu hỏi (màn chiếu trong day_hoc.js). Chỉ để cho vui: điểm do day_hoc.js tính như cũ.
   Khung trò nằm cạnh đề (màn hẹp: nằm trên đề), không che đề và phương án.
   TroCau.ve(m, { L, cau, q, xong, luu }) gọi sau mỗi lần màn làm bài vẽ lại; TroCau.dung() khi vẽ lại / đóng màn. */
const TroCau = (() => {
  const DS = [['khong', 'Không trò'], ['thay', 'Thầy & Trò'], ['trieu', 'Triệu phú'], ['boss', 'Đánh boss']];
  const chon = () => { const v = dhDoc('trocau', 'khong'); return DS.some(d => d[0] === v) ? v : 'khong'; };
  let dem = 0, daDien = '';
  const dung = () => clearInterval(dem);
  const o = () => `<label class="mc-chon-tro">Trò <select data-mc="tro" aria-label="Trò chơi khi làm bài">${DS.map(d => `<option value="${d[0]}" ${d[0] === chon() ? 'selected' : ''}>${d[1]}</option>`).join('')}</select></label>`;

  /* điểm từng câu: đang làm thì chỉ tính câu đã chốt; màn kết quả tính đúng như điểm (mọi câu, chưa làm = 0) */
  const diemCau = (L, cau, xong) => cau.map(c => xong || L.hien[c.id] ? CHAM.chamCau(c, L.tl[c.id]) : null);
  const loai = p => p == null ? '' : p === 1 ? 'ok' : p > 0 ? 'nua' : 'no';

  /* ---------- Thầy & Trò ---------- */
  const NHAN_VAT = ['kai', 'mia', 'zed', 'robo'];
  function veThay(hop, { L, cau, q, xong }, khoa, p, moi) {
    if (!SanKhau.dangBat()) SanKhau.bat(true);
    const ten = L.ten.trim().split(/\s+/).pop(), hero = NHAN_VAT[L.hs % NHAN_VAT.length];
    if (xong) { const t = diemCau(L, cau, true); SanKhau.end('mc:' + L.hat + ':xong', t.reduce((a, x) => a + x, 0) / cau.length * 100); }
    else SanKhau.set(khoa, q, 'q');
    hop.appendChild(SanKhau.el(hero, '', ten, ten));
    if (xong) return;
    const hien = !!L.hien[q.id];
    if (hien && moi) {
      let chuoi = 0, truoc = 0;
      for (let i = 0; i < L.i; i++) truoc = CHAM.chamCau(cau[i], L.tl[cau[i].id]) === 1 ? truoc + 1 : 0;
      if (p === 1) chuoi = truoc + 1;
      SanKhau.react({ ok: p === 1, streak: chuoi, fast: false, timeout: L.tl[q.id] == null, late: false, lost: p === 1 ? 0 : truoc });
    }
    dem = setInterval(() => SanKhau.tick(!hien), 200);
  }

  /* ---------- Triệu phú: thang mốc theo số câu, hai quyền trợ giúp ---------- */
  function veTrieu(hop, { L, cau, q, xong, luu }) {
    const diem = diemCau(L, cau, xong), dat = diem.filter(x => x === 1).length;
    hop.innerHTML = `<b class="tc-ten">Triệu phú</b>
      <ol class="tc-thang ${cau.length > 12 ? 'day' : ''}">${cau.map((c, i) => `<li class="${loai(diem[i])} ${!xong && i === L.i ? 'dang' : ''}"><span class="num">${i + 1}</span><i>${diem[i] == null ? (i === cau.length - 1 ? '🏆' : '') : diem[i] === 1 ? '✓' : diem[i] > 0 ? '½' : '✗'}</i></li>`).join('')}</ol>
      <p class="tc-mot num" role="status">${xong ? `Đạt ${dat}/${cau.length} mốc${dat === cau.length ? ' · Lên đỉnh! 🏆' : ''}` : `Mốc ${L.i + 1}/${cau.length}`}</p>`;
    if (xong) return;
    const hien = !!L.hien[q.id], quyen = L.quyen || {}, mot = q.t === 'mc' && q.o.length > 2;
    hop.insertAdjacentHTML('beforeend', `<div class="tc-quyen">
      <button type="button" class="btn btn-ghost" data-q="nua" ${quyen.nua || hien || !mot ? 'disabled' : ''} title="${mot ? 'Bỏ bớt phương án sai' : 'Chỉ dùng cho câu chọn một đáp án'}">50:50</button>
      <button type="button" class="btn btn-ghost" data-q="lop" ${quyen.lop || hien ? 'disabled' : ''}>✋ Hỏi cả lớp</button></div>
      ${quyen.lop === q.id ? '<p class="tc-moi" role="status">Cả lớp ơi, giơ tay chọn đáp án giúp bạn nhé! ✋</p>' : ''}`);
    hop.querySelectorAll('[data-q]').forEach(x => x.onclick = () => {
      L.quyen = { ...L.quyen, [x.dataset.q]: q.id };
      if (x.dataset.q === 'nua') {   // giữ đáp án đúng và một phương án sai, bỏ các phương án sai còn lại
        const sai = CHAM.shuffle(q.o.map((_, i) => i).filter(i => i !== q.a));
        L.an = sai.slice(1);
      }
      luu();
      veTrieu(hop, { L, cau, q, xong, luu }); loaiBot(hop.closest('.mc'), L, q);
    });
  }
  function loaiBot(m, L, q) {
    if (!q || L.quyen?.nua !== q.id) return;
    (L.an || []).forEach(k => { const x = m.querySelector(`[data-k="${k}"]`); if (x) { x.disabled = true; x.classList.add('mc-loai'); } });
  }

  /* ---------- Đánh boss: "Bọ Lỗi" (nhân vật tự vẽ) ---------- */
  const bossSVG = tt => {
    const mat = tt === 'thua' || tt === 'trung'
      ? '<path d="M42 52 l12 12 M54 52 l-12 12 M70 52 l12 12 M82 52 l-12 12" stroke="#fff" stroke-width="4" stroke-linecap="round"/>'
      : '<circle cx="48" cy="58" r="9" fill="#fff"/><circle cx="76" cy="58" r="9" fill="#fff"/><circle cx="46" cy="59" r="4" fill="#1b1030"/><circle cx="74" cy="59" r="4" fill="#1b1030"/><path d="M36 44 L58 50 M88 44 L66 50" stroke="#1b1030" stroke-width="5" stroke-linecap="round"/>';
    const mieng = tt === 'thua' ? '<path d="M50 84 Q62 74 74 84" fill="none" stroke="#1b1030" stroke-width="4" stroke-linecap="round"/>'
      : '<path d="M46 76 Q62 94 78 76 Z" fill="#1b1030"/><path d="M52 78 l4 6 4-5 M66 79 l4 5 4-6" fill="#fff"/>';
    return `<svg viewBox="0 0 124 118" aria-hidden="true"><g stroke="#4B2A8A" stroke-width="6" fill="none" stroke-linecap="round"><path d="M40 28 Q30 6 16 10 M84 28 Q94 6 108 10 M24 62 L6 54 M24 80 L8 90 M100 62 L118 54 M100 80 L116 90 M44 100 L38 114 M80 100 L86 114"/></g>
      <circle cx="16" cy="10" r="6" fill="#FFB100"/><circle cx="108" cy="10" r="6" fill="#FFB100"/>
      <ellipse cx="62" cy="66" rx="42" ry="40" fill="#7C4DCC" stroke="#4B2A8A" stroke-width="4"/>${mat}${mieng}
      <text x="62" y="38" text-anchor="middle" font-size="13" font-weight="800" fill="#FFE08A">&lt;/&gt;</text></svg>`;
  };
  function veBoss(hop, { L, cau, q, xong }, khoa, p, moi) {
    const diem = diemCau(L, cau, xong), n = cau.length, trung = diem.reduce((a, x) => a + (x || 0), 0), bi = diem.reduce((a, x) => a + (x == null ? 0 : 1 - x), 0);
    const mau = v => Math.max(0, Math.round((n - v) / n * 100)), boss = mau(trung), toi = mau(bi);
    const hien = !xong && !!L.hien[q.id], danh = hien ? (p === 1 ? 'danh' : p > 0 ? 'danh bi' : 'bi') : '';
    const tb = xong ? (boss === 0 ? '🎉 Hạ được Bọ Lỗi!' : toi === 0 ? 'Bọ Lỗi thắng lần này. Ôn rồi đấu lại nhé!' : `Bọ Lỗi còn ${boss}% máu`)
      : hien ? (p === 1 ? 'Trúng đòn! Bọ Lỗi mất máu.' : p > 0 ? 'Trúng một phần, Bọ Lỗi phản đòn!' : 'Bọ Lỗi đánh trả!') : 'Trả lời đúng để đánh Bọ Lỗi!';
    const thanh = (ten, v, cls) => `<div class="tc-mau ${cls}"><span>${ten} <b class="num">${v}%</b></span><div><i style="width:${v}%"></i></div></div>`;
    const ttHero = xong ? (boss <= 50 ? 'happy' : 'worry') : hien ? (p === 1 ? 'happy' : 'bonk') : 'think';
    const ttBoss = boss === 0 ? 'thua' : hien && p > 0 ? 'trung' : 'idle';
    hop.innerHTML = `<b class="tc-ten">Đánh boss</b>
      <div class="tc-tran ${moi ? danh : ''} ${boss === 0 ? 'ha' : ''}">
        <div class="tc-ben toi">${thanh(esc(L.ten.trim().split(/\s+/).pop()), toi, 'xanh')}<div class="tc-hinh">${heroSVG('kai', ttHero)}</div></div>
        <div class="tc-ben boss">${thanh('Bọ Lỗi', boss, 'do')}<div class="tc-hinh">${bossSVG(ttBoss)}</div></div>
        <span class="tc-don" aria-hidden="true">⚡</span><span class="tc-tra" aria-hidden="true">💥</span></div>
      <p class="tc-mot" role="status">${tb}</p>`;
  }

  function ve(m, boi) {
    const tro = chon(), than = m.querySelector('.mc-than'), sel = m.querySelector('[data-mc="tro"]');
    const { L, q, xong } = boi;
    m.classList.toggle('co-tro', tro !== 'khong');
    if (!m.querySelector('#gstage')) document.body.classList.remove('has-stage');
    if (tro === 'khong' || !than || !sel) return;
    const vung = document.createElement('div'); vung.className = 'mc-vung'; than.before(vung);
    const hop = document.createElement('aside'); hop.className = 'mc-tro tc-' + tro; hop.setAttribute('aria-label', 'Trò chơi');
    vung.append(than, hop);
    const khoa = 'mc:' + L.hat + ':' + (xong ? 'xong' : q.id), hien = !xong && !!L.hien[q.id], p = hien ? CHAM.chamCau(q, L.tl[q.id]) : 0;
    const moi = hien && daDien !== tro + khoa; if (hien) daDien = tro + khoa;
    if (tro === 'thay') veThay(hop, boi, khoa, p, moi);
    else if (tro === 'trieu') { veTrieu(hop, boi); if (!xong) loaiBot(m, L, q); }
    else veBoss(hop, boi, khoa, p, moi);
  }
  return { o, ve, dung };
})();
