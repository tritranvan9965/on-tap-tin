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
    b('1', 'Lược sử công cụ tính toán', hk8('1')),
    b('2', 'Thông tin trong môi trường số', hk8('2')),
    b('3', 'Thực hành khai thác thông tin số', hk8('3')),
    b('4', 'Đạo đức và văn hóa trong sử dụng công nghệ kĩ thuật số', hk8('4')),
    b('5', 'Sử dụng bảng tính giải quyết bài toán thực tế', hk8('5')),
    b('6', 'Sắp xếp và lọc dữ liệu', hk8('6')),
    b('7', 'Trực quan hóa dữ liệu', hk8('7')),
    b('8a', 'Làm việc với danh sách dạng liệt kê và hình ảnh trong văn bản', hk8('8a')),
    b('8b', 'Phần mềm chỉnh sửa ảnh', chua),
    b('9a', 'Tạo đầu trang, chân trang cho văn bản', hk8('9a')),
    b('9b', 'Thay đổi khung hình, kích thước ảnh', bo('b9b-tin8')),
    b('10a', 'Định dạng nâng cao cho trang chiếu', chua),
    b('10b', 'Thêm văn bản, tạo hiệu ứng cho ảnh', bo('b10b-tin8')),
    b('11a', 'Sử dụng bản mẫu tạo bài trình chiếu', chua),
    b('11b', 'Thực hành tổng hợp', bo('b11b-tin8')),
    b('12', 'Từ thuật toán đến chương trình', bo('b12-tin8')),
    b('13', 'Biểu diễn dữ liệu', bo('b13-tin8')),
    b('14', 'Cấu trúc điều khiển', bo('b14-tin8')),
    b('15', 'Gỡ lỗi', bo('b15-tin8')),
    b('16', 'Tin học với nghề nghiệp', bo('b16-tin8')),
  ]);
  them('9', [
    b('1', 'Thế giới kĩ thuật số', hk9('tacdong')),
    b('2', 'Thông tin trong giải quyết vấn đề', chua),
    b('3', 'Thực hành đánh giá chất lượng thông tin', chua),
    b('4', 'Một số vấn đề pháp lí về sử dụng dịch vụ Internet', hk9('tacdong')),
    b('5', 'Tìm hiểu phần mềm mô phỏng', hk9('mophong')),
    b('6', 'Thực hành khai thác phần mềm mô phỏng', hk9('mophong')),
    b('7', 'Khả năng trình bày thông tin đa phương tiện của sơ đồ tư duy', hk9('sodo')),
    b('8', 'Thực hành sử dụng công cụ trực quan trong trình bày thông tin', hk9('sodo', 'trinhchieu')),
    b('9a', 'Sử dụng công cụ xác thực dữ liệu', chua),
    b('9b', 'Các chức năng chính của phần mềm làm video', bo('b9b-tin9')),
    b('10a', 'Sử dụng hàm COUNTIF', bo('b10a-tin9')),
    b('10b', 'Chuẩn bị dữ liệu và dựng video', bo('b10b-tin9')),
    b('11a', 'Sử dụng hàm SUMIF', bo('b11a-tin9')),
    b('11b', 'Thực hành dựng video theo kịch bản', bo('b11b-tin9')),
    b('12a', 'Sử dụng hàm IF', bo('b12a-tin9')),
    b('12b', 'Hoàn thành việc dựng video', bo('b12b-tin9')),
    b('13a', 'Hoàn thiện bảng tính quản lí tài chính gia đình', bo('b13a-tin9')),
    b('13b', 'Biên tập và xuất video', bo('b13b-tin9')),
    b('14', 'Giải quyết vấn đề', bo('b14-tin9')),
    b('15', 'Bài toán tin học', bo('b15-tin9')),
    b('16', 'Thực hành lập chương trình máy tính', bo('b16-tin9')),
    b('17', 'Tin học và thế giới nghề nghiệp', bo('b17-tin9')),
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
