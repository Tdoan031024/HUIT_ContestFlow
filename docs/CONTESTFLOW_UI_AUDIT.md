# ContestFlow — Rà soát giao diện và danh sách chỉnh sửa

Ngày rà soát: 03/12/2026 (giờ Việt Nam). Phạm vi: giao diện web ContestFlow trên production và mã nguồn tương ứng trong workspace. Đây là báo cáo nghiệm thu giao diện, chưa có thay đổi giao diện hay deploy.

## Phạm vi và bằng chứng

- 16 mẫu route, tương ứng 22 mục rà soát khi tách 7 tab cuộc thi. Trong đó **21 màn có giao diện riêng**, còn `/setup` chuyển hướng đến đăng nhập.
- **Ảnh**: đã chụp và xem Đăng nhập, Quên mật khẩu và Đặt lại mật khẩu trên production ở 390×844. Đăng nhập còn có ảnh tại 768, 820, 1024 và 1440px từ lượt trước.
- **Prod desktop**: đã quan sát trong phiên Admin ở các lượt trước. Đây là bằng chứng về trạng thái đã mở, không phải kiểm thử mọi tương tác hoặc kích thước.
- **Mã**: rà route, component và CSS. Các lỗi bố cục mô tả là rủi ro hoặc việc cần kiểm chứng nếu chưa quan sát trực tiếp.
- `layout/check.mjs` từng lỗi khi đọc trang đăng nhập. Chưa có kết quả checker đạt hoặc bộ ảnh đầy đủ của các màn sau đăng nhập. Script chụp của skill dùng profile Chrome riêng và không nhận phiên Admin đang mở. Phiếu Giám khảo, sự kiện đang mở và token đặt lại hợp lệ chưa được xác nhận bằng ảnh trong lượt nghiệm thu này.

## Danh sách theo từng màn

P1 = có thể cản trở thao tác hoặc đọc sai trạng thái. P2 = giảm khả năng đọc hoặc độ nhất quán. P3 = chỉnh câu chữ hay chi tiết trang trí.

| # | Màn / route | Bằng chứng | Chỉnh sửa và cách nghiệm thu |
|---|---|---|---|
| 01 | Đăng nhập · `/login` | Ảnh | **P1** 768px bẻ vụn tên thương hiệu và tiêu đề “Phiếu chấm”. Giảm chiều ngang logo hoặc chuyển form sang một cột sớm hơn. **P2** 1024×768 nút đổi giao diện chạm mép thẻ. Căn nút vào hàng đầu hoặc dành khoảng riêng. Tăng tương phản placeholder. Nghiệm thu: 390–1440px, nhãn rõ, nút đổi theme không đè thẻ. |
| 02 | Quên mật khẩu · `/forgot-password` | Ảnh 390px + mã | **P1** Mở trực tiếp thì trang yêu cầu quay lại Đăng nhập để nhập định danh; nút gửi bị khóa. Cho nhập định danh ngay tại đây, điền sẵn nếu đã có. **P2** Nút đổi theme đè góc thẻ. Chừa vị trí riêng trong hàng đầu. Nghiệm thu mở trực tiếp, email dài, lỗi và xác nhận gửi ở 390px. |
| 03 | Đặt lại mật khẩu · `/reset-password` | Ảnh 390px thiếu token + mã | **P1** Trang báo liên kết không hợp lệ nhưng vẫn hiện hai ô bị khóa và nút cập nhật. Khi thiếu hoặc hết hạn token, đưa nút “Yêu cầu liên kết mới” ngay dưới lỗi. **P2** Căn nút đổi theme tránh đè góc thẻ. Nghiệm thu token hợp lệ, hết hạn và thiếu token; Tab/Enter thao tác được. |
| 04 | Thiết lập · `/setup` | Mã | **P3** Route chỉ chuyển hướng đến đăng nhập. Loại khỏi danh sách cần thiết kế giao diện độc lập và kiểm tra link cũ chuyển đến đúng đích. |
| 05 | Tổng quan · `/` | Prod desktop + mã | **P1** Kiểm tra thẻ tiến độ và danh sách việc cần làm ở 768px khi sidebar còn mở. **P2** Căn số thống kê theo cùng đường cơ sở, tên cuộc thi dài được xuống dòng, giữ nút chính dễ thấy. Nghiệm thu Admin và Giám khảo, số 0, nhiều hoạt động, lỗi tải và thử lại. |
| 06 | Danh sách cuộc thi · `/competitions` | Prod desktop + mã | **P2** Cho nút tạo, tìm kiếm và số kết quả xuống hàng có chủ đích; tên dài không ép badge hoặc nút mở. Nghiệm thu 0/1/nhiều kết quả và chuỗi tìm kiếm dài ở 390/768px. |
| 07 | Tạo cuộc thi · `/competitions/new` | Mã | **P1** Hai ô ngày giờ phải xếp dọc khi hẹp, lỗi ngày hoặc thiếu trường xuất hiện cạnh trường. **P2** Đặt Hủy và Tạo nhất quán, giữ dữ liệu khi submit lỗi. Nghiệm thu bàn phím di động và nút gửi khi xử lý. |
| 08 | Tổng quan cuộc thi · `/competitions/[id]` | Mã | **P2** Căn tiêu đề, nút quay lại và trạng thái thành một cụm; nhóm các lối vào chức năng theo việc cần làm. Form sửa thông tin xếp một cột trên mobile. Nghiệm thu tên dài, xem/sửa/hủy, trạng thái khóa. |
| 09 | Thí sinh · `/competitions/[id]/contestants` | Mã | **P1** Menu CSV không bị cắt bởi khung; xem trước bảng trong vùng cuộn có chủ đích, lỗi nhập theo số dòng. **P2** Căn mã và tên, nhóm phiếu và nút đổi thứ tự. Nghiệm thu danh sách 133+ mục, tên dài, file lỗi, mở/hủy dialog và bàn phím. |
| 10 | Phân công Giám khảo · `/competitions/[id]/judges` | Mã | **P1** Hộp chọn nhiều tài khoản cần hiển thị số đã chọn và giữ nút xác nhận khi cuộn. **P2** Tách trạng thái phân công khỏi tiến độ, cho email dài xuống dòng. Nghiệm thu 0, 1, nhiều lựa chọn và trạng thái khóa ở 390px. |
| 11 | Tiêu chí chấm · `/competitions/[id]/rubric` | Mã | **P1** Các cụm min/max/bước, lựa chọn thang điểm và thao tác xóa không chen nhau. **P2** Tách tiêu chí và cấu hình riêng, làm rõ trạng thái sửa/khóa. Nghiệm thu mỗi loại tiêu chí, tiêu đề dài, lỗi nhập và dialog hướng dẫn. |
| 12 | Điều phối trực tiếp · `/competitions/[id]/live` | Mã | **P1** Chỉ nhấn mạnh hành động phù hợp trạng thái hiện tại. Giữ nút tiếp theo và kết thúc tách nhau. **P2** Tóm tắt lỗi preflight và cho mở chi tiết. Nghiệm thu chưa đủ giám khảo, đang thi, đã kết thúc; nút dài không tràn ở 390px. |
| 13 | Quản lý phiếu chấm · `/competitions/[id]/scores` | Mã | **P1** Cần đọc được tên lượt, số phiếu và trạng thái khi hàng chuyển sang dạng thẻ. Hành động mở lại kèm lý do nằm trong hộp thoại riêng. Nghiệm thu nhiều giám khảo, thiếu phiếu và tên dài ở 390/768px. |
| 14 | Kết quả cuộc thi · `/competitions/[id]/results` | Prod desktop + mã | **P1** Desktop đã xác nhận cảnh báo gọn, mở danh sách được và 133 lượt hiện “Chưa chấm”. Cần kiểm tra mobile: giữ mã, tên, điểm, số phiếu ở phần đầu của mỗi hàng/thẻ. **P2** Danh sách mở rộng cần viền focus, vùng cuộn rõ và không đẩy nút khóa ra khỏi ngữ cảnh. Nghiệm thu 0/133 mục thiếu, dữ liệu đã công bố và tên dài. |
| 15 | Nhật ký · `/competitions/[id]/activity` | Mã | **P2** Phân cấp hành động, người thao tác, thời gian; lý do dài xuống dòng thay vì ép cột. Nghiệm thu chuỗi tên dài, nhiều dòng cùng ngày, trạng thái rỗng và lỗi tải. |
| 16 | Danh sách tài khoản Giám khảo · `/judges` | Prod desktop + mã | **P1** Giữ các nút sửa và đặt lại mật khẩu tách nhau trên màn nhỏ; lỗi form phải ở gần trường. **P2** Thống nhất avatar, trạng thái và chỗ xuống dòng email. Nghiệm thu dialog mở/đóng, focus trở về nút và trạng thái tài khoản ngừng hoạt động. |
| 17 | Lượt được giao · `/judge` | Mã | **P1** Bộ lọc Đã nộp/Chưa nộp phải dễ nhận ra, CTA mở phiếu không ép mã hoặc tên. Nghiệm thu giám khảo có nhiều cuộc thi, không có lượt, đã nộp và lượt chỉ xem. |
| 18 | Phiếu chấm · `/judge/[entryId]` | Mã | **P1** Thanh Lưu/Nộp cố định cạnh bàn phím có nhiều rule CSS theo breakpoint. Kiểm tra bàn phím thật, tiêu chí cuối và ô nhận xét; trạng thái lưu lỗi cần khác với “Đã lưu”. **P2** Phân biệt bản nháp bị khóa với phiếu đã nộp. Nghiệm thu điểm thập phân, nhận xét dài, focus và modal xác nhận nộp. |
| 19 | Danh sách điểm danh · `/attendance` | Prod desktop + mã | **P1** Hành động quản lý và mở/đóng phải có đủ chỗ ở 768px. **P2** Cho bộ lọc, tìm kiếm và tải lại xuống hàng theo trật tự; giữ trạng thái “chưa tải được” tách khỏi “chưa có sự kiện”. Nghiệm thu 0/1/nhiều sự kiện và tên dài. |
| 20 | Chi tiết sự kiện · `/attendance/[eventId]` | Mã | **P1** QR, liên kết chia sẻ, nút sao chép và cột thao tác phải xuống hàng không tràn; tại màn hẹp đưa liên kết/QR đến chỗ dễ tìm. **P2** Thu gọn nhật ký và cột ảnh. Nghiệm thu nháp/mở/đóng, bản ghi nhiều, sao chép bị từ chối và modal sửa. |
| 21 | Check-in công khai · `/check-in/[code]` | Mã + ảnh local trước đây | **P1** Nút xác nhận phải tới được khi bàn phím mở; camera, GPS, hàng đợi, hết lượt và mạng yếu cần thông báo ở gần hành động tương ứng. **P2** Tên sự kiện/địa điểm dài và thời gian cần xuống dòng tự nhiên. Nghiệm thu thiết bị thật cho quyền camera/GPS và liên kết đã đóng. |
| 22 | Kết quả toàn hệ thống · `/results` | Prod desktop + mã | **P2** Khoảng cách giữa số thí sinh và số phiếu đã có CSS riêng. Cần xác nhận ở 390/768px với tên cuộc thi dài và hàng có snapshot. Tăng cỡ chữ nhãn thống kê hiện 9–10px trong một số rule. Nghiệm thu 0/1/nhiều cuộc thi và trạng thái chưa công bố. |

## Hộp thoại và thành phần dùng chung

| Phạm vi | Việc cần chỉnh hoặc xác minh |
|---|---|
| Tạo/sửa sự kiện và bản đồ | Kiểm tra 390×844, màn ngang thấp và bàn phím mở. Chỉ một vùng cuộn chính; footer không đè kết quả tìm địa chỉ. Bản đồ bị lỗi, địa chỉ dài hoặc không có kết quả vẫn phải giữ được nút hủy. Radius preset và tự nhập 25–2.000 m có lỗi cạnh trường. |
| Nhập CSV và thêm thí sinh | Giữ số dòng hợp lệ/lỗi ở đầu; bảng xem trước cuộn ngang trong dialog; tên tệp và thông báo dài không tràn; điều khiển Escape và trả focus. |
| Chọn giám khảo, đặt lại mật khẩu, mở lại/nộp phiếu | Tiêu đề nêu rõ tư cách và thao tác; nút xác nhận khác cấp với Hủy; lý do dài cuộn trong thân mà vẫn thấy nút. |
| Sidebar và header mobile | Kiểm tra menu ở 390px, tab đang chọn, overlay, Escape và nút đóng; kiểm tra footer/điều hướng không che nút dưới cùng và nội dung có thể cuộn khi menu đóng. |
| Phông, màu, khoảng cách | Dùng cùng thang cỡ chữ cho metadata, trạng thái và nhãn; bỏ chữ nhỏ khó đọc ở hàng dữ liệu. Chọn màu nhấn xanh thương hiệu rõ ràng, kiểm tra cả sáng/tối. Dùng cùng bộ nút, viền, bo góc và focus, gom các rule CSS trùng theo từng component. |
| Trạng thái và phản hồi | Dữ liệu rỗng, lỗi tải và đang tải nhìn khác nhau. Dùng thông báo dễ hiểu cạnh thao tác, dành chỗ ổn định để bố cục ít nhảy. Kiểm tra reduced motion và trạng thái hover/focus/disabled bằng bàn phím. |

## Lỗi cần sửa trước và bằng chứng cần bổ sung

| Mã | Ưu tiên | Hiện tượng và cách kiểm tra | Điều kiện đóng |
|---|---|---|---|
| AUTH-01 | P1 | Ảnh Đăng nhập 768px: tên HUIT ContestFlow và “Phiếu chấm” xuống dòng vụn. 1024×768: nút đổi theme chạm mép thẻ. | Kiểm tra lại hai khung sau sửa, tên thương hiệu không bị ép và nút đổi theme có khoảng riêng. |
| AUTH-02 | P1 | Ảnh production 390px: mở Quên mật khẩu trực tiếp thì nút gửi bị khóa; mở Đặt lại mật khẩu thiếu token thì vẫn thấy form bị vô hiệu hóa. | Người dùng mở trực tiếp có thể nhập định danh. Link thiếu/hết hạn có CTA yêu cầu lại ngay cạnh lỗi. |
| SCORE-01 | P1 | Rà mã `judge-workspace.tsx`: trạng thái chỉ đọc luôn ghi “Đã nộp, chỉ xem”; phiếu nháp bị khóa cũng vào nhánh này. | Mở phiếu đã nộp và phiếu nháp bị khóa, xác nhận mỗi loại có nhãn đúng ở cả hai vị trí hiển thị. |
| SCORE-02 | P1 | Rà mã `judge-workspace.tsx`: phản hồi lưu đặt cờ đã lưu mà chưa kiểm tra có thay đổi mới trong lúc gửi. Tái hiện bằng mạng chậm và nhập tiếp khi thấy “Đang lưu”. | Giao diện chỉ báo đã lưu khi phiên bản mới nhất được xác nhận. Nếu rời phiếu khi chưa lưu, người dùng có cơ hội giữ thay đổi. |
| DATA-01 | P1 | Chưa có ảnh responsive của bảng nhiều cột, menu CSV và hộp thoại bản đồ trong phiên Admin. Cần ca dữ liệu 133 lượt, tên dài, nhiều lỗi CSV và địa chỉ dài. | 390/768px không tràn trang, menu mở trọn, bảng chỉ cuộn trong khung, nút chính luôn với tới được. |
| SCORE-03 | P1 | Chưa có bằng chứng trên điện thoại thật về footer Lưu/Nộp khi bàn phím mở. | Mở ô điểm và ô nhận xét cuối trên iOS Safari/Android Chrome. Thấy con trỏ, lỗi và thao tác lưu; bàn phím đóng không để khoảng trống bất thường. |

Khi tái hiện một lỗi, ghi kèm route, vai trò, trạng thái dữ liệu, kích thước viewport, theme, các bước và ảnh. Sau sửa cần ảnh ở cùng điều kiện. Dòng nào mới rà mã hoặc chưa có ảnh vẫn để **Chưa xác minh**, kể cả khi đã viết đề xuất.

## Kết quả đối chiếu và hướng dẫn sửa

### AUTH-01/02 — Khung tài khoản và luồng khôi phục

- **Đã xác nhận bằng ảnh và mã:** ở 390px, nút theme chạm lên góc thẻ khôi phục. Chụp lại cả hai màn trên production ở 768×1024 cho thấy nút theme đã tách khỏi thẻ và không thấy tràn ngang, nhưng hai vướng mắc thao tác vẫn lặp lại ở cả hai kích thước: mở Quên mật khẩu trực tiếp không có ô nhập và CTA bị vô hiệu hóa; ở Đặt lại mật khẩu thiếu token, hai trường và CTA bị khóa nhưng vẫn chiếm chỗ.
- **Sửa trong `src/components/password-recovery-form.tsx:64` và `src/app/workspace.css`:** đặt link quay lại và nút theme trong cùng hàng của thẻ, hàng được xuống dòng ở màn hẹp. Với chế độ yêu cầu, hiển thị input định danh có nhãn và điền sẵn từ sessionStorage nếu có. Với chế độ đặt lại, chờ đọc URL xong rồi tách nhánh thiếu token thành thông báo cùng link sang Quên mật khẩu. Giữ thông báo gửi thành công chung cho mọi định danh.
- **Kiểm lại:** mở trực tiếp hai URL, chuyển từ Đăng nhập với định danh dài, phóng chữ 200%, dùng Tab đến CTA và kiểm tra màu sáng/tối. Với link hết hạn từ API, CTA yêu cầu lại vẫn phải dùng được.

### SCORE-01/02/03 — Phiếu chấm và thanh thao tác

- **Xác nhận bằng mã:** `judge-workspace.tsx:282` dùng cờ chỉ đọc cho cả nhãn “Đã nộp”; `:216` xóa cờ thay đổi khi bất kỳ lần lưu nào trả về. Rủi ro thanh thao tác che trường khi mở bàn phím vẫn chưa được xác nhận trên thiết bị.
- **Sửa:** dùng một giá trị trạng thái hiển thị chung cho tiêu đề và chi tiết: đã nộp, bản nháp bị khóa, đang chấm. Đánh số mỗi lần chỉnh, chụp phiên bản lúc gửi, chỉ ghi “Đã lưu” khi phản hồi khớp phiên bản mới nhất. Tuần tự hóa lưu và nộp, giữ dữ liệu khi lỗi và cho thử lại. Nơi đặt thanh Lưu/Nộp chỉ có một rule chính cho mobile; dành khoảng dưới nội dung theo chiều cao thanh, tính safe area một lần.
- **Kiểm lại:** trì hoãn phản hồi lưu, sửa thêm trong lúc gửi rồi xác nhận lần mới vẫn được lưu. Mở bàn phím ở trường điểm và nhận xét cuối, thử cả xoay ngang; phần đang focus và nút chính phải nhìn thấy.

### DATA-01 — Bảng, bộ lọc và hộp thoại

- **Đã xác nhận trước đó trên production desktop:** Kết quả có nút mở danh sách thiếu phiếu; hàng chưa chấm không hiện “Đạt”. Phần bố cục của các bảng Admin ở 390/768px vẫn chưa có ảnh riêng.
- **Sửa khi tái hiện:** trong `competition-workspace.tsx` và `workspace.css`, giữ mã/tên làm cụm chính, điểm/số phiếu làm cụm số, đưa chi tiết giám khảo vào phần mở rộng. Cho tên/email dài xuống dòng trong ô chính; chỉ cho bảng cuộn ngang trong wrapper nếu vẫn cần giữ cột. Với CSV và bản đồ, chỉ thân dialog cuộn, footer giữ Hủy/Xác nhận, menu không bị cắt bởi wrapper. Khi đóng, trả focus về nút mở.
- **Kiểm lại:** dữ liệu 133 lượt, tên có dấu dài, 20 lỗi CSV và địa chỉ dài ở 390×844 và 768×1024. Dùng cả bàn phím để mở menu, xuống cuối danh sách và đóng bằng Escape. Đánh dấu riêng từng ca đạt hoặc lỗi trong bảng 22 màn.

### Phạm vi nghiệm thu còn mở

| Nhóm | Trạng thái |
|---|---|
| 3 màn tài khoản công khai | Có bằng chứng giao diện. Luồng gửi email và token hợp lệ còn mở. |
| Admin | Có quan sát desktop một số màn. Ma trận responsive và trạng thái dialog vẫn chưa đủ. |
| Phiếu Giám khảo và check-in đang mở | Có đánh giá mã và ca tái hiện. Cần phiên QA riêng, một lượt được phân công và một sự kiện thử, rồi chụp bằng script của skill. |
| Checker và hiệu năng | Chưa có kết quả đạt. Không dùng ảnh chụp để thay cho kết quả checker hoặc xác nhận camera/GPS. |

## Kiểm tra trực tiếp với phiên Admin production — 03/12/2026

Phiên ContestFlow Admin đang hoạt động. Đã mở 14 màn quản trị. Kiểm tra thực hiện qua giao diện và không gửi thay đổi dữ liệu production.

| Màn | Kết quả quan sát |
|---|---|
| Tổng quan hệ thống, danh sách cuộc thi, tạo cuộc thi, tổng quan cuộc thi | Mở được. Tìm cụm không khớp đưa danh sách về 0 dòng, xóa từ khóa mở lại được cuộc thi. Nút Chỉnh sửa hiện form có Hủy và Lưu thay đổi. |
| Thí sinh, phân công giám khảo, tiêu chí chấm, điều phối trực tiếp | Mở được giao diện từng phần. Chưa nghiệm thu nhập CSV, phân công, lưu tiêu chí và chạy phiên chấm. |
| Phiếu chấm (Admin), nhật ký | Mở được hai trang. Cần kiểm tra dữ liệu đã tải, điều hướng đến hai trang từ giao diện và nội dung trên mobile. |
| Danh sách giám khảo và điểm danh | Mở được. Điểm danh hiển thị trạng thái “Chưa có sự kiện”. Hộp tạo sự kiện ở desktop rộng 720 px, có một vùng cuộn dọc đang hoạt động, ô tìm địa chỉ và bản đồ. Chọn tâm bản đồ cập nhật trạng thái đã đặt ghim. Mặc định 150 m, có tám mức định sẵn, chọn “Tự nhập” hiện trường 25–2.000 m. Nút Hủy đóng hộp thoại. |
| Kết quả toàn hệ thống và kết quả cuộc thi | Mở từ danh sách kết quả vào chi tiết, thấy 133 hàng trên desktop. Chưa xác nhận bố cục từng hàng ở 390 px sau khi dữ liệu tải xong. |

Ở 390 × 844 px, 12 màn trong bảng, trừ Phiếu chấm và Nhật ký, có chiều rộng trang đo được bằng chiều rộng viewport. Đây là phép đo khung trang tại thời điểm lấy mẫu. Bảng có dữ liệu, vùng cuộn bên trong và hộp thoại khi bàn phím mở cần kiểm tra riêng. Tab localhost:3000 báo không kết nối được tại thời điểm mở.

**Điểm cần chỉnh trong hộp thoại tạo sự kiện.** Trường bổ sung hiện yêu cầu cú pháp “Tên | text/email/tel | required/optional”. Đổi thành từng hàng gồm nhãn, danh sách loại trường tiếng Việt và ô Bắt buộc. Giữ nút Thêm trường và Xóa cạnh từng hàng. Nghiệm thu ở 390 px với một tên dài, hai trường khác loại, lỗi tên trùng hoặc thiếu, và dữ liệu còn đủ khi quay lại sửa sự kiện.

Các ca còn mở gồm phiên Giám khảo có lượt được phân công, chi tiết sự kiện, check-in thật có camera/GPS, tìm địa chỉ đến khi ghim di chuyển, kiểm thử ghi dữ liệu và đọc lại, tablet, WCAG và hiệu năng.

## Kiểm tra local với dữ liệu QA — 03/12/2026

Đã dùng một database MySQL QA riêng với chín migration, tài khoản Admin và Giám khảo, cuộc thi có tiêu chí và kết quả, cùng sự kiện đang mở. Build tối ưu và TypeScript thành công. Bộ E2E nghiệp vụ vượt qua toàn bộ khẳng định, gồm phân quyền, CSV, điều phối, lưu và nộp phiếu, khóa và công bố kết quả, vào hàng đợi, điểm danh và phục hồi lượt chờ.

Ma trận định tuyến chạy qua 21 màn và một đường dẫn chuyển hướng. Tất cả đích trả HTTP 200 khi dùng đúng vai trò. `/setup` chuyển tới `/login`. Nhật ký định tuyến nằm tại `../.tmp/local-ui-http.log`. HTTP 200 chỉ xác nhận đường dẫn mở được, cần đối chiếu ảnh để xác nhận nội dung.

### Ma trận ảnh local 390 × 844

Ảnh được chụp bằng `shoot.mjs` của design-taste-frontend trên bản build tối ưu, sau khi đi qua phiên tương ứng. Mỗi khóa ảnh bên dưới nằm trong `../.tmp/local-ui-matrix/<khóa>/first-390.png`. Script không báo tràn ngang cấp trang hoặc lỗi runtime trong lượt chụp 21 màn. Lỗi bố cục bên trong vẫn được ghi theo quan sát.

| Màn | Khóa ảnh | Nội dung đã thấy |
|---|---|---|
| Đăng nhập | `login` | Nhận diện, ô tài khoản, mật khẩu, ghi nhớ và lối vào khôi phục. |
| Quên mật khẩu | `forgot` | Mở trực tiếp, nút gửi bị khóa do thiếu định danh. |
| Đặt lại mật khẩu | `reset` | Thiếu token, lỗi hiển thị cùng form bị khóa. |
| Tổng quan Admin | `dashboard` | KPI, hai cuộc thi và ba việc cần xử lý. Tái hiện lỗi 100% khi còn thiếu phiếu. |
| Danh sách cuộc thi | `competitions` | Hai thẻ cuộc thi với mô tả, ngày và tìm kiếm. |
| Tạo cuộc thi | `competition-new` | Form một cột ở 390 px, hiển thị định dạng ngày theo Chrome. |
| Tổng quan cuộc thi | `competition-overview` | Nhóm lối vào điều phối, tiêu chí, giám khảo, thí sinh và nút chỉnh sửa. |
| Thí sinh | `competition-contestants` | Thẻ một lượt, hai phiếu, tìm kiếm và các hành động bị khóa sau chấm. |
| Phân công Giám khảo | `competition-judges` | Hai người được phân công, trạng thái đã chấm và danh sách thu gọn. |
| Tiêu chí chấm | `competition-rubric` | Ba tiêu chí đã áp dụng. Nhãn và tay nắm vẫn gợi ý chỉnh sửa khi khóa. |
| Điều phối trực tiếp | `competition-live` | Phiên hoàn tất, danh sách lượt và điều khiển bị vô hiệu hóa. Lời hướng dẫn chưa đổi theo trạng thái. |
| Quản lý phiếu chấm | `competition-scores` | Hai thẻ phiếu đã nộp, điểm và nút mở lại. Chưa kiểm tra giao diện dialog mở lại qua ảnh. |
| Kết quả cuộc thi | `competition-results` | Snapshot đã công bố, điểm tổng, mức yêu cầu phiếu và điểm từng giám khảo. |
| Nhật ký | `competition-activity` | Có bản ghi công bố kết quả. Tái hiện bộ lọc bị ép và chữ bị cắt. |
| Tài khoản Giám khảo | `judge-directory` | Hai tài khoản hoạt động, tìm kiếm và menu thao tác từng hàng. |
| Lượt được giao | `judge-queue` | Có cuộc thi được phân công. Bộ lọc Chưa chấm mặc định rỗng khi các phiếu đã nộp. |
| Phiếu chấm của Giám khảo | `judge-sheet` | Phiếu đã nộp, ba tiêu chí, nhận xét và điểm tổng. |
| Danh sách điểm danh | `attendance` | Một sự kiện đang mở, chỉ số, tìm kiếm và bộ lọc. |
| Chi tiết sự kiện | `attendance-detail` | Trạng thái mở, nút đóng, số liệu và lịch sự kiện. QR nằm dưới vùng ảnh đầu. |
| Check-in công khai | `check-in` | Sự kiện mở, tên và địa chỉ dài, nút vào hàng đợi. |
| Kết quả toàn hệ thống | `all-results` | Hai cuộc thi, một snapshot đã công bố và liên kết mở kết quả. |

Biến thể Tổng quan Giám khảo dùng chung route `/`, được chụp thêm ở `judge-dashboard`. Thẻ việc cần làm hiển thị 1/1 đã nộp, nút mở phiếu và một cuộc thi được giao.

Đã xem thêm ảnh 768 và 1440 px của Đăng nhập, Nhật ký, Phiếu chấm và Chi tiết sự kiện. Ở 768 px, Đăng nhập vẫn ngắt “HUIT ContestFlow” và “Phiếu chấm” trong cột trái. Nhật ký đủ chỗ khi rộng 768 px, nên sửa bố cục bộ lọc tại breakpoint mobile. Phiếu chấm xếp từng tiêu chí thành hàng khi rộng hơn và vẫn giữ cảnh báo sai trạng thái. Chi tiết sự kiện có QR, liên kết và nút sao chép. Ở 768 px, QR nằm sau danh sách người tham dự, còn ở 1440 px QR lên cột phải gần đầu trang.

### Bốn màn còn thiếu bằng chứng ở đợt production

| Màn | Quan sát ở 390 px | Điều chỉnh và nghiệm thu |
|---|---|---|
| Danh sách Giám khảo | Tài khoản thật của bộ QA thấy cuộc thi. Khi mọi lượt đã nộp, trang mặc định vào “Chưa chấm (0)” và hiện nút “Xem phiếu đã nộp”. | Khi chỉ có lượt đã nộp, ưu tiên bộ lọc có dữ liệu hoặc mở ngay danh sách đã nộp, đồng thời giữ con số 0 của lượt chưa chấm. Thử tài khoản có cả hai trạng thái và tài khoản chưa được phân công. |
| Phiếu chấm | Có ba tiêu chí và tổng 6,00/10. Chế độ đã nộp vẫn hiện nút tăng giảm và các trường nhập vô hiệu hóa. Cảnh báo đầu trang nói “Bản nháp” trong khi nhãn là “Đã nộp”. | Đổi thông điệp theo trạng thái thực của phiếu. Ở chế độ chỉ xem, hiện điểm và nhận xét thành văn bản có nhãn, bỏ các nút tăng giảm vô hiệu hóa để tiết kiệm chiều cao. Đối chiếu ba ca đã nộp, bản nháp bị khóa và phiếu được mở lại. |
| Chi tiết sự kiện | Tên dài xuống hai dòng, nút Đóng điểm danh và Thao tác khác nằm trong khung. Tiêu đề danh sách người tham dự nằm sát cuối ảnh. QR và chia sẻ nằm bên dưới trong vùng nội dung cuộn của ứng dụng. | Đưa nút “Chia sẻ điểm danh” gần trạng thái mở, hiển thị QR và sao chép trong cùng một thao tác. Kiểm tra bằng cuộn vùng nội dung ở 390 px với tên dài, số liệu nhiều chữ số và bản ghi có ảnh. |
| Check-in công khai | Sự kiện đang mở hiển thị tên, thời gian, địa điểm và nút Bắt đầu điểm danh. Địa điểm đang dùng biểu tượng nhóm người. | Dùng biểu tượng ghim bản đồ với nhãn địa điểm phù hợp, tăng CTA chính lên tối thiểu 44 px để dễ chạm. Kiểm tra sau khi vào hàng đợi, khi bị mất mạng và lúc bàn phím mở. |

Các ảnh đầu trang chứng minh giao diện đã hiển thị. Với khu vực quản trị ở mobile, ảnh có thể dừng ở mép dưới viewport do ứng dụng cuộn bên trong `.page-content`. Bằng chứng đó không bao phủ các phần ở dưới, vùng cuộn của bảng, trạng thái dialog và thao tác bàn phím.

Ba màn tài khoản ở 390 px tái hiện AUTH-02. Nút gửi liên kết bị vô hiệu hóa khi mở Quên mật khẩu trực tiếp. Trang đặt lại thiếu token hiện lỗi nhưng vẫn chiếm diện tích với hai ô nhập và nút bị khóa. Đăng nhập dùng logo trường trong khung chính, còn hai trang khôi phục dùng logo HUIT Media. Nên dùng cùng bộ nhận diện, vị trí đổi theme và khoảng cách cạnh form cho cả ba màn.

**P1 · Tổng quan báo 100% khi vẫn thiếu phiếu.** Fixture có hai lượt, một lượt nhận hai phiếu và lượt kia có 0/1. Thẻ tiến độ báo 100% (2/2), cùng màn hình có việc “Còn thiếu phiếu chấm” (0/1). Ở `src/app/api/dashboard/route.ts`, tính tiến độ bằng tổng số phiếu hợp lệ đã đáp ứng theo từng lượt, giới hạn số phiếu của mỗi lượt theo yêu cầu của vòng trước khi cộng. Nếu cần thống kê số phiếu nhận thực tế, hiển thị bằng nhãn riêng. Nghiệm thu fixture này cho ra 50% và vẫn giữ cảnh báo 0/1.

**P2 · Ngày giờ trong form tạo cuộc thi.** Ảnh Chrome 390 px cho thấy hai ô xếp dọc nhưng placeholder bản địa là `mm/dd/yyyy`, trong khi danh sách dùng tiếng Việt. Thêm gợi ý ngày và múi giờ cạnh nhãn, xác nhận ngày đã chọn bằng định dạng tiếng Việt. Kiểm tra với ngày 04/12 để phát hiện đảo ngày và tháng khi nhập và lưu.

**P2 · Tiêu chí đã khóa vẫn mời chỉnh sửa.** Trang báo phiên bản đã khóa, bên dưới vẫn hiện “Kéo thả để sắp xếp”, tay nắm và nút “Sửa”. Trong `rubric-builder.tsx`, hiện “Xem chi tiết” cho phần mở nội dung, ẩn tay nắm và thao tác sửa khi khóa. Nghiệm thu hai phiên bản có cùng tiêu chí ở trạng thái nháp và đã khóa.

**P2 · Điều phối đã hoàn tất vẫn hướng dẫn bắt đầu.** Ảnh có nhãn “Đã hoàn tất” cạnh lời nhắc “Bắt đầu phiên để gửi lượt thi hiện tại cho giám khảo”. Hiển thị câu theo trạng thái phiên, ví dụ “Phiên chấm đã kết thúc”, kèm đường dẫn xem phiếu hoặc kết quả nếu phù hợp. Kiểm tra riêng trước khi bắt đầu, đang chạy và đã hoàn tất.

**P2 · Nhật ký bị ép hai cột ở 390 px.** Placeholder ô tìm kiếm bị cắt, bộ lọc “Tất cả hành động trong trang” xuống ba dòng và địa chỉ dài bị tách một ký tự ở cuối. Xếp bộ lọc dọc ở 390 px, dùng nhãn ngắn “Tất cả hành động”, cho khối người thực hiện chiếm toàn hàng khi dữ liệu dài. Nghiệm thu với email dài và người thực hiện có nhiều từ.

**P2 · Kết quả mobile ưu tiên thông tin phụ quá cao.** Năm badge trải bốn dòng trước khi tới điểm. Tóm tắt trạng thái công bố và phiên bản trong một hàng, chuyển người khóa, thời gian và cấu hình ẩn danh vào khối chi tiết. Giải thích “2 phiếu nhận · yêu cầu 1” bằng nhãn khi vượt số phiếu tối thiểu. Nêu rõ đối tượng mà thiết lập ẩn điểm áp dụng, vì Admin vẫn xem được điểm từng giám khảo.

### Checker và hiệu năng

- Checker layout của skill chạy Check-in ở 1440, 1024, 820, 768 và 390 px. Cả năm không tràn ngang, không ghi lỗi runtime. Checker trả mã 1 vì yêu cầu wrapper `.wrap` của mẫu landing page ở cả năm kích thước. Check-in dùng container riêng của ứng dụng, nên kết quả này không dùng để đánh giá lề hoặc căn cột của ứng dụng. JSON nằm tại `../.tmp/local-ui-matrix/check-in.json`.
- Một lần đo headless ở 390 px ghi LCP 224 ms cho Đăng nhập và 272 ms cho Check-in, CLS 0 cho cả hai. Mỗi màn có 0 FAIL và 3 WARN do máy đang bận, lượng JavaScript phân tích và sáu tệp font. Kết quả local là mẫu tham khảo, chưa có INP thực tế hoặc dữ liệu production. Báo cáo trong thư mục ảnh từng màn, tên `perf-390.json`.
- Checklist này đã bao phủ từng màn chính của local. Các ca còn mở gồm tương tác bằng bàn phím, vùng cuộn bên trong và dialog ở mọi kích thước, token khôi phục hợp lệ, camera/GPS trên điện thoại thật và chứng nhận WCAG. Luồng ghi dữ liệu và phân quyền đã kiểm tra qua E2E API, các thao tác bằng tay trên giao diện là bước xác minh riêng.

## Sửa chi tiết giao diện trên local

| Khu vực | Thay đổi |
|---|---|
| Nút và icon | Nhãn nút tài khoản căn giữa toàn bộ chiều rộng với hai cột icon cân nhau. Nút đổi giao diện dùng SVG có kích thước nhất quán. Icon trong nút không co khi nhãn dài. Badge trong bảng chỉ rộng theo nội dung. |
| Đăng nhập và khôi phục | Thu logo trong khung tablet, giữ tên sản phẩm và “Phiếu chấm” trên một dòng. Nút đổi giao diện nằm cùng hàng quay lại ở trang khôi phục. Có thể nhập tài khoản ngay tại Quên mật khẩu. Liên kết đặt lại thiếu token đưa người dùng đến yêu cầu liên kết mới. |
| Nhật ký | Bộ lọc chia hai cột cân hàng trên màn rộng, xếp dọc ở mobile. Rút gọn nhãn và cho phép email dài xuống dòng trong hàng riêng. Bảng chia lại tỷ lệ cột để dành chỗ cho chi tiết, và các thẻ chi tiết tự xuống hàng theo chiều rộng cột. |
| Kết quả và chấm điểm | Gom thông tin phụ của bản công bố vào phần mở rộng. Sửa lời nhắc ở phiên đã kết thúc, nhãn tiêu chí đã khóa và thông báo của phiếu đã nộp. |
| Tổng quan và check-in | Tiến độ giới hạn số phiếu đáp ứng theo từng lượt thi. Trang check-in dùng icon ghim địa điểm. |

Ca hồi quy Tổng quan trả về 50% (1/2), vẫn hiện việc cần xử lý cho lượt 0/1. Build, TypeScript, toàn bộ E2E nghiệp vụ và 13 bài kiểm thử tính điểm đã qua. Đã chụp lại 10 màn bị ảnh hưởng ở 390 px, kiểm tra thêm Đăng nhập và Nhật ký ở 768, 1024 và 1440 px. Ở 768 px, các ô chi tiết Nhật ký xuống một cột để tránh cắt chữ, khiến những dòng nhiều chi tiết cao hơn. Ảnh sau sửa nằm ở `../.tmp/ui-polish/` và `../.tmp/ui-polish-final/`.

## Rà soát bổ sung các luồng dùng chung

- Danh sách lựa chọn mở trong hộp thoại được gắn vào chính hộp thoại để giữ khả năng nhận focus và tương tác khi trình duyệt khóa phần nền.
- Nút Danh sách trên phiếu chấm xác nhận trước khi điều hướng nếu bản sửa chưa lưu.

- Menu mobile chuyển focus đến nút đóng khi mở. Nội dung phía sau tạm ngừng tương tác. Escape, nút đóng và nhấp nền trả focus về nút mở menu.
- Phiếu chấm tuần tự hóa các yêu cầu lưu. Phản hồi của bản nháp cũ chỉ cập nhật trạng thái “Đã lưu” khi phiên bản đó vẫn là bản mới nhất. Bản sửa trong lúc chờ lưu được lên lịch lưu tiếp. Trình duyệt cảnh báo khi tải lại hoặc đóng trang có thay đổi chưa lưu.
- Hai thay đổi trên được xác minh bằng mã và TypeScript. Ca mạng chậm, thứ tự Tab trên thiết bị, ma trận hộp thoại và camera/GPS trên điện thoại thật vẫn cần kiểm tra trực tiếp.

## Đối chiếu giao diện sáng và tối

- Ảnh production bổ sung cho thấy hàng cuộc thi trên trang Kết quả nhận nền sáng khi rê chuột ở giao diện tối. Nền khi hover hoặc khi liên kết trong hàng nhận focus dùng màu theo giao diện. Chỉ số thứ tự được căn giữa trong ô vuông. Đã đối chiếu ảnh QA sáng và tối ở 390 và 1376 px.

- Đối chiếu ảnh ở 390 px cho Đăng nhập, Phiếu chấm đã nộp, Chi tiết sự kiện đang mở và Check-in công khai. Ảnh dùng dữ liệu QA và thiết lập giao diện của ứng dụng. Mỗi màn có một ảnh cho mỗi chế độ.
- Chữ trắng trên nút đăng nhập ở chế độ tối có tương phản 2,70:1. Sau khi dùng chung màu nút chính, tỷ lệ là 4,84:1 ở trạng thái thường và 6,50:1 khi rê chuột. Đây là phép tính cho cặp màu cụ thể của nút.
- Thanh điều hướng và khung phiếu chấm dùng màu viền theo giao diện tối để tránh đường viền sáng gắt.
- Các trạng thái lỗi, rỗng, đang tải và các hộp thoại của những màn còn lại vẫn cần chạy qua cả hai chế độ. Kiểm tra này chưa bao phủ toàn bộ WCAG.

## Hồi quy giao diện theo trạng thái

- Dùng dữ liệu QA riêng cho vai trò Admin, Giám khảo và người tham gia. Kiểm tra HTTP bao phủ 23 ca, gồm 21 màn, Tổng quan ở vai trò Giám khảo và đường dẫn chuyển hướng `/setup`. Tất cả trả HTTP 200 ở đích.
- Rà nhóm màu tương tác của Kết quả, menu Giám khảo, CSV thí sinh, bộ lọc và phân công Giám khảo, Tiêu chí chấm và bộ chọn dùng chung. Nền sáng gán cố định được thay bằng màu theo giao diện. Ô chi tiết Nhật ký và mã thí sinh cũng dùng màu theo giao diện. Rút ngắn gợi ý tìm Giám khảo để giảm cắt chữ trên mobile.
- `npm run test:ui-theme` kiểm tra sáu quy tắc màu và hai ngưỡng tương phản chữ trên nền hover. Workflow `ui-theme.yml` chạy khi push `dev` và khi mở hoặc cập nhật pull request vào `dev` hoặc `main`.
- Ảnh trạng thái ban đầu, menu Giám khảo mở và hàng Kết quả nhận focus ở 390 px nằm trong `../.tmp/theme-regression-light/` và `../.tmp/theme-regression-dark/`. Ảnh chụp lại sau bản sửa nằm trong `../.tmp/theme-final-light/` và `../.tmp/theme-final-dark/`, gồm Nhật ký, Thí sinh và Giám khảo ở 390 px, Kết quả và Giám khảo ở 768 và 1440 px.
- Cần kiểm tra tiếp toàn bộ trạng thái hộp thoại và lỗi nhập liệu, các màn còn lại ở tablet/desktop, thứ tự Tab và thiết bị thật.

## Nghiệm thu bản sửa 30 mục

Đo lại trên bản local với tài khoản ban tổ chức, dữ liệu mẫu và viewport giả lập. Các mục kiểm tra bằng quy tắc màu sử dụng bộ kiểm thử token sáng và tối. Bản sửa local cần được triển khai để xác minh lại trên production.

| Mục | Thay đổi | Bằng chứng kiểm tra |
| --- | --- | --- |
| 1 | Giữ cột form điểm danh thu nhỏ đúng kích thước. | Hộp thoại tràn ngang 0 px ở 320, 390 và 768 px. |
| 2 | Giới hạn menu CSV theo khung nút trên mobile. | Mép menu nằm trong viewport ở 320, 390, 768 và 1440 px. |
| 3 | Chuyển liên kết Phiếu chấm vào ô nhận diện thí sinh. | Hiển thị toàn bộ liên kết ở 768 px. |
| 4 | Đưa nút gửi ra khỏi vùng cuộn và cuộn trường đang nhận focus vào vùng nhìn. | Tab qua Tên, Mô tả, Địa điểm và Bắt đầu ở 390 × 380 px. Điểm giữa từng trường nhận focus đều nhìn thấy. |
| 5 | Áp dụng màu theo giao diện cho nút zoom bản đồ. | Hai ký hiệu đạt 7,71:1 ở chế độ tối. |
| 6 | Dùng màu chữ phụ cho badge trạng thái nháp. | Badge đạt 4,82:1 ở chế độ sáng. |
| 7 | Thêm nút xóa tìm kiếm hoặc bộ lọc ở trạng thái rỗng. | Thử từ khóa không khớp rồi xóa ở Giám khảo và Kết quả. |
| 8 | Dùng màu chữ và nền theo giao diện cho nút đổi thứ tự. | Nút đang bật đạt 13,36:1 trong giao diện tối trên cuộc thi QA. |
| 9 | Dùng màu chữ và màu cảnh báo theo giao diện cho nút Gỡ. | Nút đạt 13,36:1 ở chế độ tối. Chữ và nền sáng dùng cặp token đã qua kiểm thử. |
| 10 | Dùng màu chữ phụ cho dòng đếm trong bộ chọn giám khảo. | Dòng đếm đạt 5,63:1 ở chế độ sáng và 6,49:1 ở chế độ tối. |
| 11 | Dùng màu chữ phụ cho thông báo giám khảo chưa làm phiếu. | Dòng thông báo đạt 5,56:1 ở chế độ tối. Trường hợp sáng dùng màu chữ phụ đã kiểm thử trên nền thông báo. |
| 12 | Tăng tương phản dòng tiến độ cuộc thi. | Nội dung dòng tiến độ đạt 5,28:1 ở chế độ sáng. |
| 13 | Tăng tương phản mô tả trạng thái rỗng ở Tổng quan. | Kiểm tra quy tắc màu chữ phụ trên nền sáng và tối. |
| 14 | Hiện hành động yêu cầu liên kết mới khi thiếu token. | Mở trực tiếp trang đặt lại mật khẩu và xác nhận nút trỏ đến trang quên mật khẩu. |
| 15 | Dùng màu chữ chính cho liên kết quay lại ở trang đặt lại mật khẩu. | Liên kết đạt 13,36:1 ở chế độ tối. |
| 16 | Tăng tương phản hướng dẫn tài khoản ở Đăng nhập. | Đạt 5,63:1 ở chế độ sáng. |
| 17 | Tăng tương phản phần chữ phụ thương hiệu. | Hai nhãn đo được 5,05:1 ở chế độ sáng. |
| 18 | Dùng nền theo giao diện cho phần nội dung tiêu chí. | Nhãn Tên tiêu chí đạt 16,13:1 ở chế độ tối. |
| 19 | Dùng nền theo giao diện cho cấu hình thang điểm. | Nhãn Điểm thấp nhất đạt 13,36:1 ở chế độ tối. |
| 20 | Áp dụng màu theo giao diện cho nhãn và nền checkbox tiêu chí. | Nhãn Bắt buộc nhận xét đạt 13,36:1 ở chế độ tối. |
| 21 | Tăng tương phản nhãn thống kê hồ sơ giám khảo. | Nhãn đạt 4,86:1 ở chế độ sáng. |
| 22 | Hiển thị giờ tiếp nhận theo cùng quy tắc với trang công khai. | Sự kiện bật nhưng đã qua giờ hiển thị Hết giờ điểm danh ở danh sách và chi tiết, trang công khai không nhận lượt. Kiểm thử thêm đúng mốc bắt đầu và kết thúc. |
| 23 | Dùng màu chữ chính cho số tổng hợp cuộc thi. | Đạt 16,13:1 ở chế độ tối. |
| 24 | Dùng nền nhấn và màu chữ chính cho badge số kết quả. | Đạt 10,83:1 ở chế độ tối. |
| 25 | Dùng màu chữ chính cho số thí sinh trên thẻ. | Đạt 13,36:1 ở chế độ tối. |
| 26 | Dùng màu chữ phụ cho khoảng ngày trên thẻ. | Đạt 6,49:1 ở chế độ tối. |
| 27 | Tăng tương phản phần mô tả đầu trang mobile. | Phép đo tại Kết quả đạt 4,86:1 ở chế độ sáng. |
| 28 | Tăng tương phản nhãn phân mục mobile. | Phép đo tại Kết quả đạt 4,86:1 ở chế độ sáng. |
| 29 | Dùng màu chữ chính cho thông báo tải. | Kiểm tra quy tắc màu của component tải trên nền sáng và tối. |
| 30 | Dùng màu chữ chính cho ký tự avatar. | Các avatar giám khảo đo được 15,91:1 ở chế độ sáng và 10,83:1 ở chế độ tối. Avatar bản ghi điểm danh dùng cùng cặp token. |

## Nghiệm thu production sau deploy 5f1e136

Ngày 09/12/2026, chạy lại 30 mục trên production bằng tài khoản ban tổ chức, dữ liệu đang có và viewport giả lập. **28 đạt, 2 không đạt.** Bảng dưới giữ nguyên số mục của bảng nghiệm thu local.

| Mục | Kết quả production |
| --- | --- |
| 1 | Đạt. Modal tạo sự kiện tràn ngang 0 px ở 320, 360, 390 và 768 px. |
| 2 | Đạt. Menu CSV nằm trong viewport ở 320, 390, 768 và 1440 px. |
| 3 | Đạt. Hiện trọn liên kết Phiếu chấm rộng 117 px ở 768 px. |
| 4 | Đạt. Tab qua Tên, Mô tả, Địa điểm và Bắt đầu ở 390 × 380 px. Thanh nút không che điểm giữa trường đang nhận focus. |
| 5 | Đạt. Hai nút zoom đạt 7,71:1 trong giao diện tối. |
| 6 | Đạt. Nhãn Nháp đạt 4,82:1. |
| 7 | Đạt. Nút xóa trong trạng thái rỗng của Kết quả và Giám khảo đưa ô tìm kiếm về rỗng. |
| 8 | Đạt. Nút đổi thứ tự đang bật đạt 13,36:1 ở giao diện tối. |
| 9 | Đạt. Nút Gỡ đạt 17,74:1 ở giao diện sáng và 13,36:1 ở giao diện tối. |
| 10 | Đạt. Dòng đếm trong bộ chọn giám khảo đạt 6,49:1 ở giao diện tối. |
| 11 | Đạt. Dòng chưa có phiếu nháp đạt 4,77:1 ở giao diện sáng. |
| 12 | Đạt. Dòng chưa có phiếu dự kiến đạt 5,28:1. |
| 13 | Đạt. Dòng mô tả trạng thái rỗng ở Tổng quan đạt 4,74:1. |
| 14 | **Không đạt.** Mở trực tiếp trang đặt lại mật khẩu thiếu token vẫn không có nút Yêu cầu liên kết mới. |
| 15 | **Không đạt.** Liên kết Quay lại đăng nhập vẫn đạt 2,37:1 khi bật giao diện tối. |
| 16 | Đạt. Hướng dẫn tài khoản giám khảo đạt 5,63:1. |
| 17 | Đạt. Hai nhãn phụ thương hiệu đo được 5,05:1. |
| 18 | Đạt. Nhãn Tên tiêu chí đạt 16,13:1 ở 320 và 1440 px trong giao diện tối. |
| 19 | Đạt. Nhãn Điểm thấp nhất đạt 13,36:1 ở cả hai kích thước. |
| 20 | Đạt. Nhãn Bắt buộc nhận xét đạt 13,36:1 ở cả hai kích thước. |
| 21 | Đạt. Nhãn Lượt phân công đạt 4,86:1. |
| 22 | Đạt. Danh sách và chi tiết báo Hết giờ điểm danh, trang công khai của cùng sự kiện báo ngừng tiếp nhận. |
| 23 | Đạt. Số tổng hợp cuộc thi đạt 16,13:1 ở mobile tối. |
| 24 | Đạt. Badge số kết quả đạt 10,83:1. |
| 25 | Đạt. Số thí sinh trên thẻ đạt 13,36:1. |
| 26 | Đạt. Khoảng ngày tổ chức đạt 6,49:1. |
| 27 | Đạt. Mô tả đầu trang Kết quả trên mobile sáng đạt 4,86:1. |
| 28 | Đạt. Nhãn phân mục trên mobile sáng đạt 4,86:1. |
| 29 | Đạt. Tái hiện đúng thông báo Đang tải tiêu chí chấm… với mạng giả lập chậm. Giao diện tối dùng màu chữ chính. |
| 30 | Đạt. Avatar chi tiết giám khảo và bản ghi điểm danh đo được 15,91:1 ở giao diện sáng. Avatar trong bộ chọn giám khảo đạt 10,83:1 ở giao diện tối. |

Trang đặt lại mật khẩu trả `x-nextjs-cache: HIT` cùng ETag cho URL kiểm thử có và không có query. Bản commit đã có nút yêu cầu liên kết mới. Các tín hiệu này cho thấy cần kiểm tra cache của riêng route này trước khi nghiệm thu lại hai mục.

## Thứ tự xử lý và tiêu chí chốt

1. **P1 trước:** phiếu chấm khi mở bàn phím, bảng Kết quả/Phiếu chấm/Thí sinh ở màn hẹp, dialog sự kiện/CSV, đăng nhập ở 768px.
2. **P2 tiếp theo:** thang chữ phụ, nhóm nút, căn lề hàng thẻ, độ tương phản và trạng thái sáng/tối.
3. Nghiệm thu theo 5 khung **1440×900, 1024×768, 820×1180, 768×1024, 390×844**. Mỗi màn cần ít nhất trạng thái thường, rỗng hoặc lỗi nếu phù hợp, và một ca nội dung dài. Các màn thao tác nhập liệu cần thêm bàn phím mobile.
4. Đạt khi không cuộn ngang toàn trang ở mọi khung, bảng rộng nếu có cuộn thì chỉ cuộn trong vùng bảng, không có chữ hoặc nút bị che, đọc đúng trạng thái và thứ tự Tab rõ. Đối với form, lỗi hiển thị cạnh trường và giữ dữ liệu đã nhập. Dùng tài khoản và sự kiện thử nghiệm cho các thao tác ghi.

Nguồn mã chính: `src/app/workspace.css`, `src/components/app-shell.tsx`, `src/components/ui.tsx`, `src/components/competition-workspace.tsx`, `src/components/judge-workspace.tsx`, `src/components/attendance-*.tsx`, `src/components/auth-form.tsx` và `src/components/password-recovery-form.tsx`.
