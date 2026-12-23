/* Danh mục các bộ câu hỏi. Thêm bộ mới = thêm một dòng tên tệp vào đây (lệnh txt_sang_bo.mjs tự thêm giúp). */
const DANH_MUC = [
  'bo/hk1.js',           // Ôn tập cuối kì 1 (Tin 8, Tin 9, Tin 8 rút gọn), lấy từ cauhoi.js + kienthuc.js
  'bo/b9b-tin8.js',
  'bo/b10b-tin8.js',
  'bo/b11b-tin8.js',
  'bo/b12-tin8.js',
  'bo/b13-tin8.js',
  'bo/b14-tin8.js',
  'bo/b15-tin8.js',
  'bo/b16-tin8.js',
  'bo/b10a-tin9.js',
  'bo/b11a-tin9.js',
  'bo/b12a-tin9.js',
  'bo/b13a-tin9.js',
  'bo/b9b-tin9.js',
  'bo/b10b-tin9.js',
  'bo/b11b-tin9.js',
  'bo/b12b-tin9.js',
  'bo/b13b-tin9.js',
  'bo/b14-tin9.js',
  'bo/b15-tin9.js',
  'bo/b16-tin9.js',
  'bo/b17-tin9.js',
];
if (typeof document !== 'undefined') DANH_MUC.forEach(f => document.write('<script src="' + f + '"><\/script>'));
