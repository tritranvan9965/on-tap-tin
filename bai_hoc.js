/* Danh mục bài học, dùng chung cho trang học sinh (mục Bài học) và trang giáo viên (mục Dạy học).
   ma: mã bài (cũng là tên slide). bo: bộ câu hỏi; g: chủ đề trong bộ đó (bỏ trống = cả bộ).
   Bài chưa có bộ câu hỏi thì bo = ''. Slide chép bằng: node thu/chep_slide.mjs */
(function () {
  const ds = [];
  // [số bài, tên, bộ, chủ đề]
  const them = (khoi, ds_) => ds_.forEach(([so, ten, bo, g]) => {
    const ma = 'tin' + khoi + '-' + so.replace(/^(\d)(?!\d)/, '0$1');
    ds.push({ ma, khoi, so, ten, slide: 'slide/' + ma + '.pdf', bo: bo || '', g: g || null });
  });
  const hk8 = (...g) => ['hk1-8', g], hk9 = (...g) => ['hk1-9', g], bo = m => [m, null], chua = ['', null];
  const b = (so, ten, nguon) => [so, ten, ...nguon];
  them('8', [
    b('1', 'Lược sử công cụ tính toán', bo('olm8-01')),
    b('2', 'Thông tin trong môi trường số', bo('olm8-02')),
    b('3', 'Thực hành khai thác thông tin số', bo('olm8-03')),
    b('4', 'Đạo đức và văn hóa trong sử dụng công nghệ kĩ thuật số', bo('olm8-04')),
    b('5', 'Sử dụng bảng tính giải quyết bài toán thực tế', bo('olm8-05')),
    b('6', 'Sắp xếp và lọc dữ liệu', bo('olm8-06')),
    b('7', 'Trực quan hóa dữ liệu', bo('olm8-07')),
    b('8a', 'Làm việc với danh sách dạng liệt kê và hình ảnh trong văn bản', bo('olm8-08a')),
    b('8b', 'Phần mềm chỉnh sửa ảnh', bo('olm8-08b')),
    b('9a', 'Tạo đầu trang, chân trang cho văn bản', bo('olm8-09a')),
    b('9b', 'Thay đổi khung hình, kích thước ảnh', bo('olm8-09b')),
    b('10a', 'Định dạng nâng cao cho trang chiếu', bo('olm8-10a')),
    b('10b', 'Thêm văn bản, tạo hiệu ứng cho ảnh', bo('olm8-10b')),
    b('11a', 'Sử dụng bản mẫu tạo bài trình chiếu', bo('olm8-11a')),
    b('11b', 'Thực hành tổng hợp', bo('olm8-11b')),
    b('12', 'Từ thuật toán đến chương trình', bo('olm8-12')),
    b('13', 'Biểu diễn dữ liệu', bo('olm8-13')),
    b('14', 'Cấu trúc điều khiển', bo('olm8-14')),
    b('15', 'Gỡ lỗi', bo('olm8-15')),
    b('16', 'Tin học với nghề nghiệp', bo('olm8-16')),
  ]);
  them('9', [
    b('1', 'Thế giới kĩ thuật số', bo('olm9-01')),
    b('2', 'Thông tin trong giải quyết vấn đề', bo('olm9-02')),
    b('3', 'Thực hành đánh giá chất lượng thông tin', bo('olm9-03')),
    b('4', 'Một số vấn đề pháp lí về sử dụng dịch vụ Internet', bo('olm9-04')),
    b('5', 'Tìm hiểu phần mềm mô phỏng', bo('olm9-05')),
    b('6', 'Thực hành khai thác phần mềm mô phỏng', bo('olm9-06')),
    b('7', 'Khả năng trình bày thông tin đa phương tiện của sơ đồ tư duy', bo('olm9-07')),
    b('8', 'Thực hành sử dụng công cụ trực quan trong trình bày thông tin', hk9('sodo', 'trinhchieu')),
    b('9a', 'Sử dụng công cụ xác thực dữ liệu', bo('olm9-09a')),
    b('9b', 'Các chức năng chính của phần mềm làm video', bo('olm9-09b')),
    b('10a', 'Sử dụng hàm COUNTIF', bo('olm9-10a')),
    b('10b', 'Chuẩn bị dữ liệu và dựng video', bo('olm9-10b')),
    b('11a', 'Sử dụng hàm SUMIF', bo('olm9-11a')),
    b('11b', 'Thực hành dựng video theo kịch bản', bo('b11b-tin9')),
    b('12a', 'Sử dụng hàm IF', bo('olm9-12a')),
    b('12b', 'Hoàn thành việc dựng video', bo('olm9-12b')),
    b('13a', 'Hoàn thiện bảng tính quản lí tài chính gia đình', bo('olm9-13a')),
    b('13b', 'Biên tập và xuất video', bo('olm9-13b')),
    b('14', 'Giải quyết vấn đề', bo('olm9-14')),
    b('15', 'Bài toán tin học', bo('olm9-15')),
    b('16', 'Thực hành lập chương trình máy tính', bo('b16-tin9')),
    b('17', 'Tin học và thế giới nghề nghiệp', bo('olm9-17')),
  ]);
  const theo = Object.fromEntries(ds.map(x => [x.ma, x]));
  const kho = () => typeof KHO !== 'undefined' ? KHO : null;
  const trongBo = (bai, q) => !bai.g || bai.g.includes(q.g);
  window.BAI_HOC = {
    ds, theo,
    ten: ma => theo[ma] ? 'Bài ' + theo[ma].so + '. ' + theo[ma].ten : ma,
    cau: bai => bai.bo ? (kho()?.theo[bai.bo]?.cau || []).filter(q => trongBo(bai, q)) : [],
    kienThuc: bai => (bai.bo ? kho()?.theo[bai.bo]?.chude || [] : []).filter(c => c.y && (!bai.g || bai.g.includes(c.g))),
  };
})();
