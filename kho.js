/* Kho học liệu: mỗi "bộ" là một bộ câu hỏi (một khối, một kỳ). Các bộ được liệt kê ở bo_cau_hoi.js, mỗi bộ một tệp trong bo/.
   Dùng chung cho web (trình duyệt) và bước build đáp án cho máy chủ (build_dapan.mjs). Cách thêm bộ mới: xem HUONG_DAN_THEM_BO_CAU_HOI.md */
const KHO = (() => {
  const KY = { bai: 'Bài học', gk1: 'Giữa kì 1', ck1: 'Cuối kì 1', gk2: 'Giữa kì 2', ck2: 'Cuối kì 2' };
  const TEN_KHOI = { '8': 'Tin học 8', '9': 'Tin học 9', '8r': 'Tin học 8 · rút gọn' };
  const ds = [], theo = {};
  /* Trả về danh sách lỗi của một bộ (rỗng = hợp lệ) */
  function kiem(b) {
    const e = [], ng = (c, m) => { if (!c) e.push(m); };
    ng(/^[a-z0-9-]{2,30}$/.test(b.ma || ''), 'ma phải gồm chữ thường không dấu, số, dấu gạch ngang (2-30 ký tự)');
    ng(TEN_KHOI[b.khoi], 'khoi phải là một trong: ' + Object.keys(TEN_KHOI).join(', '));
    ng(KY[b.ky], 'ky phải là một trong: ' + Object.keys(KY).join(', '));
    ng(typeof b.ten === 'string' && b.ten, 'thiếu ten');
    ng(Array.isArray(b.cau) && b.cau.length, 'cau phải là danh sách câu hỏi, không rỗng');
    const gs = b.chude ? new Set(b.chude.map(c => c.g)) : null, ids = new Set();
    (b.cau || []).forEach((q, i) => {
      const t = `câu thứ ${i + 1} (id ${q.id})`, so = (x, n) => Number.isInteger(x) && x >= 0 && x < n;
      ng(typeof q.id === 'string' && q.id, `${t}: thiếu id`); ng(!ids.has(q.id), `${t}: id bị trùng`); ids.add(q.id);
      ng(typeof q.q === 'string' && q.q, `${t}: thiếu nội dung q`); ng(typeof q.g === 'string' && q.g, `${t}: thiếu g (chủ đề)`);
      ng(!gs || gs.has(q.g), `${t}: g "${q.g}" không có trong chude`);
      ng(Array.isArray(q.o) && q.o.length >= 2 && q.o.length <= 6, `${t}: o phải có 2-6 phương án`);
      const n = (q.o || []).length;
      if (q.t === 'mc') ng(so(q.a, n), `${t}: a phải là số thứ tự đáp án đúng (0 = A)`);
      else if (q.t === 'multi') ng(Array.isArray(q.a) && q.a.length && q.a.every(x => so(x, n)), `${t}: a phải là danh sách số thứ tự đáp án đúng`);
      else if (q.t === 'tf') ng(Array.isArray(q.a) && q.a.length === n && n <= 4 && q.a.every(x => typeof x === 'boolean'), `${t}: a phải là danh sách đúng/sai (true/false) bằng số ý`);
      else ng(false, `${t}: t phải là mc, multi hoặc tf`);
    });
    return e;
  }
  function them(b) {
    const e = kiem(b);
    if (e.length) { console.error('Bộ câu hỏi lỗi (' + (b.ma || '?') + '):\n - ' + e.join('\n - ')); return; }
    if (theo[b.ma]) { console.error('Trùng mã bộ: ' + b.ma); return; }
    ds.push(b); theo[b.ma] = b;
  }
  return { KY, TEN_KHOI, ds, theo, them, kiem,
    cau: (ma, id) => (theo[ma]?.cau || []).find(q => q.id === id),
    tenChuDe: (ma, g) => (theo[ma]?.chude || []).find(c => c.g === g)?.ten || g,
    tenBo: ma => theo[ma] ? theo[ma].ten : ma };
})();
if (typeof module === 'object' && module.exports) module.exports = KHO;
