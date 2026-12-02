/* Lõi chấm điểm + bốc đề, DÙNG CHUNG cho trình duyệt (web) và máy chủ (Worker).
   Chỉ cần id, g (chủ đề), t (mc | multi | tf), a (đáp án) của từng câu; không cần chữ của câu hỏi. */
(function (g) {
  const KHONG_BOC = ['9-40'];   // câu còn tranh cãi (hai phương án B, D gần giống nhau): chỉ xuất hiện khi giao đúng chủ đề chứa nó
  const TRUNG = [];   // cặp câu trùng nội dung (không lấy cả hai). Đề cương HK1 đã thay hết câu trùng (12/2026) nên để trống
  const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

  /* Điểm của một câu, từ 0 đến 1. r = câu trả lời của HS (mc: số; multi: mảng số; tf: {vị trí: true/false}) */
  function chamCau(q, r) {
    if (q.t === 'mc') return r === q.a ? 1 : 0;
    if (q.t === 'multi') return Array.isArray(r) && r.length === q.a.length && q.a.every(i => r.includes(i)) ? 1 : 0;
    const dung = q.a.filter((v, i) => r && r[i] === v).length;
    return [0, .1, .25, .5, 1][dung] ?? 0;
  }
  /* Chấm cả lượt. ds = các câu (id, t, a) theo đúng thứ tự đã bốc; tl = {id: trả lời}. Đúng/sai tính trọng số 2,5. */
  function chamLuot(ds, tl) {
    let diem = 0, tong = 0, dung = 0; const items = [];
    for (const q of ds) {
      const w = q.t === 'tf' ? 2.5 : 1, p = chamCau(q, tl ? tl[q.id] : undefined);
      diem += p * w; tong += w; if (p === 1) dung++; items.push({ id: q.id, p });
    }
    return { diem: tong ? Math.round(diem / tong * 1000) / 100 : 0, dung, tong: ds.length, items };
  }
  /* Lấy n câu THEO MỘT MA TRẬN CỐ ĐỊNH: số câu mỗi chủ đề luôn như nhau giữa các lần bốc (chia đều; phần dư dồn cho chủ đề
     nhiều câu hơn, hòa thì theo thứ tự chủ đề trong bộ), chỉ có CÂU nào được chọn trong chủ đề là ngẫu nhiên.
     Ưu tiên câu không nằm trong "tranh"; không lấy cả hai câu của một cặp câu trùng. */
  function boc(pool, n, tranh) {
    tranh = tranh || new Set();
    const nhom = new Map();
    pool.forEach(q => { if (!nhom.has(q.g)) nhom.set(q.g, []); nhom.get(q.g).push(q); });
    const ds = [...nhom.values()].map((x, i) => ({ i, x: shuffle(x).sort((a, b) => tranh.has(a.id) - tranh.has(b.id)), n0: x.length }))
      .sort((a, b) => b.n0 - a.n0 || a.i - b.i);
    const out = [], co = new Set();
    while (out.length < n && ds.some(d => d.x.length)) {
      for (const d of ds) {
        if (out.length >= n) break;
        const q = d.x.shift();
        if (!q || TRUNG.some(c => c.includes(q.id) && c.some(i => co.has(i)))) continue;
        out.push(q); co.add(q.id);
      }
    }
    return shuffle(out);
  }
  /* Bốc đề cho một bài giao. bank = các câu của khối; bai = {nhom:[chủ đề] (rỗng = tất cả), so_cau, so_ds}.
     so_cau = 0 → lấy hết câu trong các chủ đề đã chọn (đúng/sai xếp cuối). Trả về mảng id. */
  function rutDe(bank, bai) {
    const nhom = bai.nhom && bai.nhom.length ? bai.nhom : null;
    const trongNhom = bank.filter(q => !nhom || nhom.includes(q.g));
    if (!bai.so_cau) {
      return shuffle(trongNhom).sort((a, b) => (a.t === 'tf') - (b.t === 'tf')).map(q => q.id);
    }
    const pool = trongNhom.filter(q => !KHONG_BOC.includes(q.id));
    return [...boc(pool.filter(q => q.t !== 'tf'), bai.so_cau), ...boc(pool.filter(q => q.t === 'tf'), bai.so_ds || 0)].map(q => q.id);
  }
  const api = { KHONG_BOC, TRUNG, shuffle, chamCau, chamLuot, boc, rutDe };
  if (typeof module === 'object' && module.exports) module.exports = api; else g.CHAM = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
