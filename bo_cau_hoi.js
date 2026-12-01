/* Danh mục các bộ câu hỏi. Thêm bộ mới = thêm một dòng tên tệp vào đây (lệnh txt_sang_bo.mjs tự thêm giúp). */
const DANH_MUC = [
  'bo/hk1.js',           // Ôn tập cuối kì 1 (Tin 8, Tin 9, Tin 8 rút gọn), lấy từ cauhoi.js + kienthuc.js
];
if (typeof document !== 'undefined') DANH_MUC.forEach(f => document.write('<script src="' + f + '"><\/script>'));
