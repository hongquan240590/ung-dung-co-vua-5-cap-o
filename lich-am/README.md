# Lịch âm

Lịch âm dương Việt Nam cho điện thoại, chạy không cần mạng.

- `index.html`: giao diện. `lunar.js`: thuật toán lịch (Hồ Ngọc Đức, UTC+7).
- `photo.jpg`: ảnh nền dọc tỉ lệ 4:5, **không có trong kho** vì kho công khai. Tự đặt ảnh vào trước khi chạy.
- Đóng gói APK: `android/build.sh`. Giữ `android/licham.keystore` và `android/keystore.pass` để ra bản cập nhật cài đè được.
- Kiểm tra lịch 1901–2100: `node test/dump.js | python3 test/check.py`.

## Nhắc trước 1 ngày (Android)

`index.html` tính danh sách nhắc cho 800 ngày tới rồi gọi `LichAmApp.remind`. `Remind.java` lưu danh sách, đặt báo thức cho lần kế tiếp và đặt lại sau khi khởi động máy, đổi giờ hoặc cập nhật app. Danh sách được làm mới mỗi lần mở app.

## Giọng nói (Android)

`voice.js` hiểu câu nói (thử: `node test/voice.js`). `Main.java` mở hộp nhận giọng nói của máy, `Voice.java` đọc bằng giọng tiếng Việt của máy. App không xin quyền micro hay mạng; việc nghe do ứng dụng nhận giọng nói của máy (thường là Google) thực hiện.
