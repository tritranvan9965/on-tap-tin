/* Đang ẨN bộ '8r' (Tin 8 rút gọn, 27 câu) vì lớp không có HS hòa nhập; muốn bật lại: thêm '8r' vào danh sách dưới, chạy node may-chu/build_dapan.mjs, deploy và thêm lại bài mẫu. Dữ liệu vẫn còn trong cauhoi.js. */
/* Bộ "Ôn tập cuối kì 1": giữ nguyên nội dung ở cauhoi.js và kienthuc.js, chỉ khai báo thành 3 bộ trong kho. */
['8', '9'].forEach(k => KHO.them({
  ma: 'hk1-' + k, ten: 'Ôn tập cuối kì 1 · ' + KHO.TEN_KHOI[k], khoi: k, ky: 'ck1',
  chude: CHUDE[k], tuluan: k === '9' ? [] : TULUAN, cau: CAU[k]
}));
