# Lịch âm

Lịch âm dương Việt Nam cho điện thoại, chạy không cần mạng (mạng chỉ dùng khi nối với Claude).

- `index.html`: giao diện. `lunar.js`: thuật toán lịch (Hồ Ngọc Đức, UTC+7).
- `photo.jpg`: ảnh nền dọc tỉ lệ 4:5, **không có trong kho** vì kho công khai. Tự đặt ảnh vào trước khi chạy.
- Đóng gói APK: `android/build.sh`. Giữ `android/licham.keystore` và `android/keystore.pass` để ra bản cập nhật cài đè được.
- Kiểm tra lịch 1901–2100: `node test/dump.js | python3 test/check.py`.

## Cài đặt (từ 2.2)

Mở bằng nút bánh răng có ở mọi tab. Lưu ở `lich-am-cai-dat`, ảnh nền tự chọn ở `lich-am-anh` (1080 x 1350, chỉ nằm trên máy).

- Ngôn ngữ: chữ trong mã viết dạng `_('Việt', 'Anh')`; chữ viết sẵn trong HTML và tên ngày lễ nằm ở bảng `EN` (nghĩa tiếng Anh không được trùng nhau vì bảng dùng cả hai chiều). Chữ của thông báo giao cho Android qua `LichAmApp.loi`.
- Cỡ chữ: mọi cỡ chữ nhân với `--z`.
- Android đọc hộ ảnh vừa chọn qua địa chỉ `anh-moi`; ảnh trang không đọc được (HEIC) thì đổi sang JPEG.

## Nhắc trước 1, 2, 3 hoặc 7 ngày (Android)

`index.html` tính danh sách nhắc cho 800 ngày tới rồi gọi `LichAmApp.remind`. `Remind.java` lưu danh sách, đặt báo thức cho lần kế tiếp và đặt lại sau khi khởi động máy, đổi giờ hoặc cập nhật app. Danh sách được làm mới mỗi lần mở app.

## Giọng nói (Android)

`voice.js` hiểu câu nói (thử: `node test/voice.js`). `Main.java` mở hộp nhận giọng nói của máy. App không xin quyền micro; việc nghe do ứng dụng nhận giọng nói của máy (thường là Google) thực hiện.

## Lịch trình

Việc một lần hoặc hằng tuần, theo giờ và theo người; lưu trong máy (`lich-am-lich-trinh`). Trang web tính sẵn giờ nhắc của 180 ngày tới, `Remind.java` đặt báo thức đúng phút cho lần kế tiếp. Mở app thì danh sách được tính lại.

## Kết nối Claude (từ 2.1)

Người dùng nhắn cho Claude, Claude ghi vào hộp thư `hop-thu/` (Netlify Functions + Blobs), app lấy về và đặt lời nhắc.

- `/mcp/<mã>`: cổng MCP, thêm vào Claude dưới dạng kết nối riêng, không cần đăng nhập. `/lich`: cổng cho app, mã gửi trong `Authorization`.
- Mã nằm ở biến môi trường `LICH_KEY` trên Netlify. **Không đưa mã hay liên kết lên kho này.** Lộ mã thì đổi biến, đưa lại lên mạng, rồi dán liên kết mới ở hai nơi.
- Mỗi mục có `id` và lúc sửa `t`; bản sửa sau thắng, xóa thì để lại dấu. App giữ bản đối chiếu ở `lich-am-noi`.
- `Nen.java` chạy ngầm khoảng 30 phút một lần, mở `index.html?nen` để dùng chung mã đồng bộ.
- Thử: `cd hop-thu && npm install && ./chuan-bi.sh && npm test`. Đưa lên: `./chuan-bi.sh <thư mục>` rồi triển khai thư mục đó.

## Bản dùng thử (Lịch Nhà)

`THU=1 android/build.sh` làm ra `android/out-thu/lich-nha.apk` từ cùng mã nguồn: mã gói `vn.lichnha.app` nên cài song song với bản chính, ảnh nền vẽ bằng `thu/nen.py`, không tên riêng, không có mục kết nối và trang bị chặn gọi ra mạng (phần Android chỉ lên mạng để hỏi và tải bản mới). Các chỗ khác biệt nằm trong `thu/trang.py`; đổi câu chữ ở `index.html` mà lệch thì lệnh đóng gói báo lỗi chứ không bỏ qua.

## Cập nhật không cần cài lại (từ 2.3)

`CapNhat.java` hỏi `cap-nhat/[mã gói].tin` trên trang của hộp thư, kiểm chữ ký bằng chính chứng thư của app, tải giao diện mới rồi mở lại trang. Trang không báo `daChay()` thì tự quay về bản trước.

Ra bản mới: tăng `versionCode` và `VER`, chạy `android/build.sh`, `THU=1 android/build.sh`, `python3 android/phat-hanh.py "ghi chú" "note"`, rồi đưa `hop-thu` lên Netlify (`hop-thu/chuan-bi.sh [thư mục]`). Nếu giao diện mới cần phần Android mới thì tăng thêm `CapNhat.LOI`, đóng gói bản chính bằng `CHUNG=1` (không mang ảnh riêng) và thêm `--apk`.

## Bản máy tính Windows (`may-tinh/`)

Electron mở đúng trang của bản Android, dưới cùng địa chỉ `appassets.androidplatform.net` nên hộp thư nhận luôn. `preload.js` là cầu nối giống `LichAmApp`, `nhac.js` cùng quy tắc với `Remind.java`, `capnhat.js` cùng cách với `CapNhat.java` và dùng chung tệp cập nhật của bản chính. Đóng cửa sổ thì thu xuống khay để còn nhắc lịch.

Đóng gói: xem đầu tệp `may-tinh/dong-goi.sh`. Thử: `node may-tinh/test/thu.js`; hộp thư tại chỗ: `node hop-thu/test/may-chu.mjs`. Bộ cài mang ảnh riêng nên không đưa lên mạng.
