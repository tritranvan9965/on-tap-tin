/* Bộ olm8-08b: Bài 8b. Phần mềm chỉnh sửa ảnh. Câu hỏi lấy nguyên văn từ OLM của giáo viên (24/12/2026); có thể sửa tay (giữ nguyên cấu trúc, không đổi id). */
KHO.them({
  ma: "olm8-08b",
  ten: "Bài 8b. Phần mềm chỉnh sửa ảnh",
  khoi: "8",
  ky: "bai",
  chude: [{"g":"1","ten":"Bài 8b. Phần mềm chỉnh sửa ảnh","y":["Phần mềm chỉnh sửa ảnh giúp tạo mới, thay đổi hình ảnh gốc và chuyển đổi định dạng hoặc độ phân giải ảnh.","Mỗi bức ảnh gồm nhiều lớp xếp chồng trên lớp ảnh nền, lớp trên che lớp dưới và thao tác chỉ tác dụng lên lớp đang chọn.","Ảnh được tạo từ lưới các điểm ảnh (pixel) có kích thước biểu diễn theo tích chiều rộng × chiều cao; định dạng JPG nén tốt còn PNG giữ dữ liệu gốc và hỗ trợ nền trong suốt.","Trong GIMP, dùng Image/Image Properties để xem thông tin ảnh, File/Save lưu tệp dự án .xcf và File/Export As để xuất sang .jpg hoặc .png."]}],
  cau: [
    {"id":"1","g":"1","label":"Câu 1","t":"mc","q":"Cho các lớp ảnh và kết quả thu được khi sắp xếp chúng như sau:\nPhương án nào sau đây nêu đúng thứ tự từ dưới lên của các lớp ảnh?","o":["4 - 2 - 1 - 3.","4 - 1 - 2 - 3.","4 - 3 - 2 - 1.","4 - 3 - 1 - 2."],"a":0,"img":"https://cdn3.olm.vn/upload/img_teacher/0413/img_teacher_2024-04-13_661a54549381a_8.png"},
    {"id":"2","g":"1","label":"Câu 2","t":"mc","q":"Cho một ảnh có chiều dài là 500 pixel, chiều rộng là 750 pixel. Phương án nào sau đây nêu đúng kích thước của ảnh?","o":["500 + 325 pixel.","500 \\(\\times\\) 750 pixel.","750 + 500 pixel.","750 \\(\\times\\) 500 pixel."],"a":3},
    {"id":"3","g":"1","label":"Câu 3","t":"mc","q":"Phương án nào sau đây là chức năng chính của phần mềm chỉnh sửa hình ảnh?","o":["Giảm dung lượng lưu trữ.","Nâng cấp chất lượng ảnh.","Tạo ra hình ảnh đẹp hơn.","Đọc kích thước hình ảnh."],"a":2},
    {"id":"4","g":"1","label":"Câu 4","t":"mc","q":"Phần mềm chỉnh sửa hình ảnh có nhiều chức năng NGOẠI TRỪ điều nào sau đây?","o":["Chuyển đổi giữa các định dạng ảnh.","Thay đổi độ phân giải của bức ảnh.","Tạo ra hình ảnh mới từ ảnh ban đầu.","Điều khiển thao tác chỉnh sửa ảnh."],"a":3},
    {"id":"5","g":"1","label":"Câu 5","t":"mc","q":"Phần mềm nào sau đây giúp chuyển đổi định dạng của hình ảnh?","o":["Phần mềm nén các tệp tin.","Phần mềm chỉnh sửa ảnh.","Phần mềm đổi tên của ảnh.","Phần mềm tạo tệp ảnh mới."],"a":1},
    {"id":"6","g":"1","label":"Câu 6","t":"mc","q":"Một ảnh có chiều cao là 126px và chiều rộng là 256px được biểu diễn là","o":["\\(126\\times256\\).","\\(256\\times126\\).","\\(126+256\\).","\\(256\\cdot126\\)."],"a":1},
    {"id":"7","g":"1","label":"Câu 7","t":"mc","q":"Kích thước của ảnh được biểu diễn dưới dạng nào sau đây?","o":["Tỉ số giữa chiều dài và chiều rộng.","Tích số của chiều dài và chiều rộng.","Tổng giữa chiều dài và chiều rông.","Hiệu số của chiều dài và chiều rộng."],"a":1},
    {"id":"8","g":"1","label":"Câu 8","t":"mc","q":"Ảnh sau khi chỉnh nên được xuất dưới định dạng nào sau đây?","o":["*.png","*.doc","*.xcf","*.pic"],"a":0},
    {"id":"9","g":"1","label":"Câu 9","t":"mc","q":"Phần mềm chỉnh sửa ảnh làm việc với đối tượng nào sau đây?","o":["Lớp ảnh.","Màu ảnh.","Nền ảnh.","Cỡ ảnh."],"a":0},
    {"id":"10","g":"1","label":"Câu 10","t":"mc","q":"Ảnh trong trường hợp nào sau đây KHÔNG cần được chỉnh sửa?","o":["Góc ảnh bị ngón tay che khuất.","Màu sắc của ảnh đúng thực tế.","Mức sáng của ảnh chưa cao.","Định dạng ảnh chưa phù hợp."],"a":1},
    {"id":"11","g":"1","label":"Câu 11","t":"mc","q":"Ảnh trong trường hợp nào sau đây cần được chỉnh sửa?","o":["Góc ảnh được căn chỉnh đúng.","Màu sắc của ảnh đúng thực tế.","Mức sáng của ảnh chưa cao.","Định dạng ảnh theo quy định."],"a":2},
    {"id":"12","g":"1","label":"Câu 12","t":"mc","q":"Ảnh trong trường hợp nào sau đây KHÔNG cần được chỉnh sửa?","o":["Góc ảnh được căn chỉnh đúng.","Một số chi tiết thừa ở viền ảnh.","Mức sáng của ảnh chưa đúng.","Định dạng ảnh chưa phù hợp."],"a":0},
    {"id":"13","g":"1","label":"Câu 13","t":"mc","q":"Ảnh trong phần mềm chỉnh sửa được biểu diễn dưới dạng nào sau đây?","o":["Mỗi lớp chứa một đối tượng.","Mỗi lớp có một tông màu sắc.","Mỗi lớp chứa một mảng màu.","Mỗi lớp chứa một hình ảnh."],"a":0},
    {"id":"14","g":"1","label":"Câu 14","t":"mc","q":"Phương án nào sau đây là biểu diễn đúng của ảnh có chiều cao là 1245 pixel và chiều rộng là 456 pixel?","o":["\\(456\\times1245\\).","\\(456+1245\\).","\\(456-1245\\).","\\(456:1245\\)."],"a":0},
    {"id":"15","g":"1","label":"Câu 15","t":"mc","q":"Lớp nằm dưới cùng của ảnh được gọi là","o":["lớp ảnh nền.","lớp nền cơ sở.","lớp ảnh cơ sở.","lớp đối tượng."],"a":0},
    {"id":"16","g":"1","label":"Câu 16","t":"mc","q":"Ảnh nhiều lớp sau khi xuất dưới dạng *.png có lớp ảnh là","o":["duy nhất một lớp ảnh.","nhiều hơn một lớp ảnh.","ảnh nền và đối tượng.","lớp ảnh nền trên cùng."],"a":0},
    {"id":"17","g":"1","label":"Câu 17","t":"mc","q":"Phần mềm chỉnh sửa ảnh chỉ làm việc trong phạm vi nào sau đây?","o":["Lớp ảnh đang được chọn.","Mã màu sắc của đối tượng.","Chức năng của công cụ.","Đối tượng nằm dưới cùng."],"a":0}
  ]
});
