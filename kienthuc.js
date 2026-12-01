/* Chủ đề và tóm tắt kiến thức. Mỗi chủ đề là một đề; g khớp với trường g của câu hỏi. */
const CHUDE = {
 '8': [
  {g:'1', ten:'Bài 1. Lược sử công cụ tính toán', y:[
   'Ý tưởng cơ giới hoá việc tính toán đóng vai trò quan trọng trong lịch sử phát triển máy tính.',
   'Máy tính cơ khí → máy tính điện cơ (dùng rơle) → máy tính điện tử.',
   'Máy tính điện tử có 5 thế hệ: đèn điện tử chân không; bóng bán dẫn; mạch tích hợp; mạch tích hợp cỡ rất lớn (VLSI); mạch tích hợp cỡ siêu lớn (ULSI) gắn với trí tuệ nhân tạo.',
   'Xu hướng: máy nhỏ hơn, nhanh hơn, thông minh hơn, phục vụ cuộc sống ngày càng hiệu quả.']},
  {g:'2', ten:'Bài 2. Thông tin trong môi trường số', y:[
   'Thông tin số được mã hoá thành dãy bit (nhị phân), được lưu trữ, xử lí, truyền đi bằng thiết bị số.',
   'Đặc điểm: dễ nhân bản, dễ lan truyền, truy cập được từ xa, khó xoá bỏ hoàn toàn.',
   'Độ tin cậy không như nhau: cần kiểm chứng trước khi tin và chia sẻ.',
   'Tôn trọng quyền tác giả: không tự ý sửa, đăng tác phẩm của người khác; ghi rõ nguồn.']},
  {g:'3', ten:'Bài 3. Thực hành: Khai thác thông tin số', y:[
   'Chọn từ khoá sát chủ đề cần tìm.',
   'Internet cung cấp tư liệu đa dạng nhất; nguồn của cơ quan, tổ chức chính thức đáng tin cậy hơn.',
   'Các bước làm bài trình chiếu: tìm và đánh giá thông tin → hình thành ý tưởng, cấu trúc → tạo và chia sẻ bài.']},
  {g:'4', ten:'Bài 4. Đạo đức và văn hoá khi dùng công nghệ số', y:[
   'Không quay phim, chụp ảnh ở nơi bị cấm (ví dụ khu vực quân sự); chú ý các biển cấm.',
   'Không tự ý ghi âm, chụp, quay và phát tán hình ảnh người khác.',
   'Không cài phần mềm theo dõi, không phát tán thông tin bí mật hoặc sai sự thật.',
   'Trung thực trong học tập và thi cử, không dùng thiết bị để gian lận.']},
  {g:'5', ten:'Bài 5. Bảng tính giải quyết bài toán thực tế', y:[
   'Địa chỉ tương đối (A1) thay đổi khi sao chép công thức.',
   'Địa chỉ tuyệt đối ($A$1) giữ nguyên khi sao chép; kí hiệu $ đặt trước tên cột và số hàng.',
   'Phím F4 chuyển đổi giữa các loại địa chỉ khi đang nhập công thức.',
   'Ví dụ: ô F3 có =G2*$H$3, sao chép đến F9 (xuống 6 hàng) được =G8*$H$3.']},
  {g:'6', ten:'Bài 6. Sắp xếp và lọc dữ liệu', y:[
   'Sắp xếp (Sort): đổi thứ tự các hàng theo giá trị tăng dần hoặc giảm dần.',
   'Lọc (Filter): chỉ hiển thị các hàng thoả điều kiện, các hàng khác tạm ẩn.',
   'Cả hai lệnh nằm trong thẻ Data.']},
  {g:'7', ten:'Bài 7. Trình bày dữ liệu bằng biểu đồ', y:[
   'Chèn biểu đồ ở thẻ Insert, nhóm Charts.',
   'Biểu đồ cột để so sánh; biểu đồ đường để xem xu hướng; biểu đồ tròn để thể hiện tỉ lệ.',
   'Thành phần: tiêu đề, trục, chú giải, nhãn dữ liệu (nhãn dữ liệu phải thêm nếu cần).',
   'Axis Options: Minimum, Maximum là giá trị nhỏ nhất, lớn nhất của trục; Major, Minor là khoảng chia chính, phụ.']},
  {g:'8a', ten:'Bài 8a. Danh sách liệt kê và hình ảnh', y:[
   'Danh sách dấu đầu dòng cho các mục ngang hàng; danh sách có thứ tự cho các bước, thứ tự ưu tiên.',
   'Nhấn Enter trong danh sách sẽ tạo mục mới.',
   'Hình ảnh minh hoạ nội dung; có thể chèn, xoá, đổi kích thước và vị trí.']},
  {g:'9a', ten:'Bài 9a. Đầu trang, chân trang', y:[
   'Đầu trang (header) ở lề trên, chân trang (footer) ở lề dưới; nội dung tự lặp trên các trang, có thể là chữ hoặc hình.',
   'Page Number để đánh số trang tự động.',
   'Nháy đúp vào vùng đầu/chân trang để sửa; chọn Close Header and Footer để quay lại văn bản.']}
 ],
 '9': [
  {g:'tacdong', ten:'Tác động của công nghệ số và pháp lí trên Internet', y:[
   'Tích cực: học tập, làm việc, giao tiếp, mua sắm thuận tiện; nguồn tài nguyên rất lớn.',
   'Tiêu cực với con người: khô mắt, giảm thị lực, nghiện Internet, xao nhãng học hành, lộ thông tin cá nhân.',
   'Tiêu cực với môi trường: rác thải điện tử.',
   'Hành vi vi phạm: phát tán virus, lừa đảo, đánh bạc trực tuyến, đưa thông tin người khác lên mạng khi chưa được đồng ý.']},
  {g:'mophong', ten:'Phần mềm mô phỏng', y:[
   'Phần mềm mô phỏng thể hiện trực quan sự vận động của đối tượng và cho người dùng tương tác.',
   'Lợi ích: nghiên cứu sinh động, an toàn, chi phí thấp hơn làm thật.',
   'Ví dụ: PhET (khoa học và toán), GeoGebra (hình học, giải toán), Crocodile Physics (thí nghiệm vật lí), Solar System 3D Simulator (Hệ Mặt Trời), SimAEN (lây lan COVID-19).',
   'Pha màu trực tuyến: trycolors.com. Hệ màu CMYK: xanh lơ, hồng sẫm, vàng, đen.']},
  {g:'sodo', ten:'Sơ đồ tư duy, trao đổi và hợp tác', y:[
   'Sơ đồ tư duy và bài trình chiếu là công cụ trực quan để trình bày, trao đổi thông tin.',
   'Phần mềm sơ đồ tư duy: Freeplane… Có thể đính kèm hình ảnh, tệp, liên kết, video.',
   'Trình bày tiến trình lịch sử: dùng sơ đồ dòng thời gian.',
   'Cộng tác theo thời gian thực: dùng công cụ trực tuyến để cả nhóm cùng sửa.',
   'Vấn đề phức tạp nên chia nhỏ thành các phần đơn giản.']},
  {g:'trinhchieu', ten:'Bài trình chiếu', y:[
   'Bài trình chiếu là tập hợp các trang chiếu; mỗi trang thường có tiêu đề và nội dung.',
   'Nội dung: văn bản, hình ảnh, biểu đồ, âm thanh, đoạn phim.',
   'Chọn mẫu: Design → Themes. Chèn ảnh: Insert → Picture.',
   'Xoá trang chiếu: nháy phải vào ảnh thu nhỏ của trang → Delete Slide.',
   'Màu sắc, định dạng, hiệu ứng làm bài sinh động; chọn âm thanh phù hợp nội dung.']}
 ]
};
CHUDE['8r'] = CHUDE['8'].map(c => ({g:c.g, ten:c.ten, y:c.y}));
const TULUAN = [
 {q:'Thế nào là lọc dữ liệu? Cho ví dụ.', a:'Lọc dữ liệu là chỉ hiển thị các hàng thoả điều kiện người dùng đặt ra. Ví dụ: từ bảng điểm của lớp, lọc ra học sinh có điểm trung bình từ 8,0 trở lên.'},
 {q:'Nêu thứ tự các bước sao chép dữ liệu từ tệp văn bản sang trang tính.', a:'1) Mở tệp văn bản có dữ liệu. 2) Chọn dữ liệu, thực hiện Copy. 3) Mở trang tính đích. 4) Chọn một ô, thực hiện Paste.'},
 {q:'Phong chụp ảnh Lan trong tư thế không đẹp rồi đăng lên mạng xã hội khiến Lan xấu hổ, không dám đến trường. Nhận xét hành vi của Phong. Người dùng mạng xã hội nên làm gì để không làm người khác tổn thương?', a:'Hành vi sai: tự ý chụp và đăng ảnh, xâm phạm quyền riêng tư, thiếu tôn trọng, gây tổn thương cho bạn. Nên: xin phép trước khi đăng, tôn trọng quyền riêng tư và cảm xúc của người khác, chỉ chia sẻ nội dung tích cực.'},
 {q:'Trường cấm mang thiết bị điện tử vào phòng thi nhưng An lén giấu tai nghe không dây. Hành vi đó đúng hay sai? Em sẽ khuyên An điều gì?', a:'Sai: vi phạm quy định, không trung thực, có thể bị kỉ luật. Khuyên An không dùng thiết bị để gian lận, tự làm bài bằng kiến thức của mình, cùng ôn lại trước giờ thi.'}
];
