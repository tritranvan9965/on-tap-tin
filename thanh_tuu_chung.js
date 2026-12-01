/* Thành tựu, XP, cấp: DÙNG CHUNG cho web (hiển thị) và máy chủ (tính thật). Máy chủ tính từ bài làm và ván chơi, học sinh không tự ghi được.
   Mỗi thành tựu: {id, nhom, ten, icon, xp, mo (mô tả), k (tên số liệu), n (mốc), an (bí mật)}; đạt khi số liệu k >= n.
   Số liệu (st): nOk (tổng lượt đúng), maxRun (chuỗi đúng dài nhất), maxBad (chuỗi sai dài nhất), ngay (số ngày liền nhau dài nhất),
   baiNop, bai10, dungHan, games, sao3, kyLuc, nhanh, dem, sang.
   XP = 10 mỗi câu làm đúng lần đầu + 2 mỗi lần đúng lại + XP của thành tựu đã nhận. Cấp L cần 25·L·(L−1) XP (tối đa cấp 30). */
(function (g) {
  const LV_MAX = 30, lvTotal = L => 25 * L * (L - 1);
  function lvFromXp(xp) {
    let L = Math.max(1, Math.min(LV_MAX, Math.floor((1 + Math.sqrt(1 + xp / 6.25)) / 2)));
    while (L < LV_MAX && lvTotal(L + 1) <= xp) L++;
    while (L > 1 && lvTotal(L) > xp) L--;
    return L;
  }
  function lvInfo(xp) {
    const lv = lvFromXp(xp), a = lvTotal(lv), b = lv >= LV_MAX ? a : lvTotal(lv + 1);
    return { lv, xp, into: xp - a, need: b - a, pct: lv >= LV_MAX ? 100 : Math.round((xp - a) / (b - a) * 100) };
  }
  const NHOM = [['streak', 'Chuỗi đúng'], ['total', 'Câu đúng tích lũy'], ['days', 'Chuyên cần'], ['bai', 'Bài được giao'], ['game', 'Đấu trí & tốc độ'], ['fun', 'Vui vẻ & bí mật']];
  const DS = [];
  const them = (id, nhom, ten, icon, xp, mo, k, n, an) => DS.push({ id, nhom, ten, icon, xp, mo, k, n, an: !!an });
  [[5, 'Nóng máy', '⚡', 20], [10, 'Bùng cháy', '🔥', 40], [20, 'Không thể cản', '🚀', 80], [50, 'Huyền thoại', '👑', 200]]
    .forEach(([n, t, i, x]) => them('run' + n, 'streak', t, i, x, `Trả lời đúng ${n} câu liên tiếp.`, 'maxRun', n));
  [[10, 'Bước đầu tiên', '🌱', 10], [50, 'Chăm chỉ', '📚', 30], [100, 'Trăm câu', '💯', 60], [250, 'Cao thủ', '🎯', 120], [500, 'Bậc thầy', '🏅', 250]]
    .forEach(([n, t, i, x]) => them('ok' + n, 'total', t, i, x, `Trả lời đúng tổng cộng ${n} câu.`, 'nOk', n));
  [[3, 'Ba ngày liền', '📅', 30], [7, 'Tuần lễ vàng', '🗓️', 80], [14, 'Kiên trì bền bỉ', '🌟', 160]]
    .forEach(([n, t, i, x]) => them('day' + n, 'days', t, i, x, `Làm bài ${n} ngày liên tiếp.`, 'ngay', n));
  them('bai1', 'bai', 'Nộp bài đầu tiên', '📝', 20, 'Nộp một bài thầy/cô giao.', 'baiNop', 1);
  them('bai5', 'bai', 'Chăm làm bài', '🎫', 50, 'Nộp 5 lượt làm bài.', 'baiNop', 5);
  them('bai10', 'bai', 'Điểm 10', '💎', 150, 'Được điểm 10 một bài.', 'bai10', 1);
  them('han5', 'bai', 'Đúng hạn', '⏰', 40, 'Nộp đúng hạn 5 lượt làm bài.', 'dungHan', 5);
  them('g1', 'game', 'Tân binh Đấu trí', '🎮', 15, 'Hoàn thành một ván Đấu trí.', 'games', 1);
  them('g3', 'game', 'Ba sao', '⭐', 30, 'Một ván Đấu trí đúng từ 90% số câu.', 'sao3', 1);
  them('rec', 'game', 'Phá kỷ lục', '🏆', 20, 'Phá kỷ lục điểm Đấu trí của chính mình.', 'kyLuc', 1);
  [[5, 'Nhanh như chớp', '⚡', 20], [25, 'Tia chớp', '🌩️', 60], [100, 'Tốc độ ánh sáng', '💫', 150]]
    .forEach(([n, t, i, x]) => them('fast' + n, 'game', t, i, x, `${n} câu đúng siêu tốc trong Đấu trí (còn ≥ 75% thời gian).`, 'nhanh', n));
  them('bad5', 'fun', 'Thánh đoán bừa', '🎲', 5, 'Sai liền 5 câu. Đoán bừa cũng là một nghệ thuật!', 'maxBad', 5, true);
  them('bad10', 'fun', 'Kiên cường như đá', '🪨', 10, 'Sai liền 10 câu mà vẫn không bỏ cuộc.', 'maxBad', 10, true);
  them('night', 'fun', 'Cú đêm', '🦉', 15, 'Làm bài khi trời còn tối (0 – 4 giờ sáng). Nhớ ngủ nhé!', 'dem', 1, true);
  them('dawn', 'fun', 'Chim sớm', '🐦', 15, 'Làm bài lúc tờ mờ sáng (4 – 7 giờ).', 'sang', 1, true);
  const theo = {}; DS.forEach(d => theo[d.id] = d);
  const xpCau = st => 10 * (st.qok || 0) + 2 * (st.rep || 0);
  const api = { LV_MAX, lvFromXp, lvInfo, NHOM, DS, theo, xpCau };
  if (typeof module === 'object' && module.exports) module.exports = api; else g.TT = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
