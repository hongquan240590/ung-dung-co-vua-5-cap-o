# Lịch âm

Lịch âm dương Việt Nam cho điện thoại, chạy không cần mạng.

- `index.html`: giao diện. `lunar.js`: thuật toán lịch (Hồ Ngọc Đức, UTC+7).
- `photo.jpg`: ảnh nền dọc tỉ lệ 4:5, **không có trong kho** vì kho công khai. Tự đặt ảnh vào trước khi chạy.
- Đóng gói APK: `android/build.sh`. Giữ `android/licham.keystore` và `android/keystore.pass` để ra bản cập nhật cài đè được.
- Kiểm tra lịch 1901–2100: `node test/dump.js | python3 test/check.py`.
