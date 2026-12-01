/* Bộ "Ôn tập cuối kì 1": giữ nguyên nội dung ở cauhoi.js và kienthuc.js, chỉ khai báo thành 3 bộ trong kho. */
['8', '9', '8r'].forEach(k => KHO.them({
  ma: 'hk1-' + k, ten: 'Ôn tập cuối kì 1 · ' + KHO.TEN_KHOI[k], khoi: k, ky: 'ck1',
  chude: CHUDE[k], tuluan: k === '9' ? [] : TULUAN, cau: CAU[k]
}));
