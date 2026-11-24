# Spotify Floating Lyrics - VS Code Extension 🎵✨

Extension VS Code cho phép kết nối tài khoản **Spotify**, tự động tìm kiếm lời bài hát theo thời gian thực (Synced Lyrics) và hiển thị hiệu ứng **các dòng chữ (lời bài hát) xuất hiện từ dưới bay lên rồi biến mất dần** vô cùng mượt mà và đẹp mắt.



---

## 🌟 Tính Năng Nổi Bật

1. **Hiệu ứng chữ bay từ dưới lên (Rising Stream)**:
   - Dòng lời bài hát tiếp theo sẽ trồi lên từ phía dưới màn hình, phát sáng lung linh khi đang hát.
   - Nhẹ nhàng trôi lên trên và mờ dần vào không gian theo đúng nhịp điệu của bài hát.
   - Hỗ trợ thêm 2 chế độ: **Karaoke Flow** (cuộn mượt tập trung) và **Bong bóng (Danmaku)**.
2. **Đồng bộ thời gian thực siêu mượt (60 FPS)**:
   - Sử dụng vòng lặp nội suy thời gian thực, đảm bảo thanh tiến trình và hiệu ứng khớp từng mili-giây với bài hát đang phát trên Spotify.
3. **Nguồn lời bài hát tự động & miễn phí**:
   - Tích hợp **LRCLIB API** - kho dữ liệu lời bài hát đồng bộ thời gian (LRC) lớn nhất hiện nay, hoàn toàn miễn phí và không cần đăng ký tài khoản riêng.
4. **Giao diện Glassmorphism hiện đại**:
   - Nền ánh sáng mờ tự động đổi màu theo ảnh bìa album (Album Art Blur Glow).
   - Nút điều khiển nhạc: Phát/Tạm dừng, Bài trước, Bài tiếp.
   - Tinh chỉnh cỡ chữ (A- / A+) và bù trừ độ trễ lời hát (`+0.5s` / `-0.5s`).
5. **Đa dạng không gian hiển thị**:
   - Hiển thị trực tiếp ở thanh **Sidebar** (Activity Bar) để vừa code vừa nghe nhạc.
   - Mở cửa sổ riêng **Floating Panel** bên cạnh trình soạn thảo.
   - Thanh trạng thái Status Bar hiển thị tên bài hát đang phát.
6. **Chế độ Demo tức thì**:
   - Nhấn **Chạy thử Demo** để xem hiệu ứng chữ bay ngay lập tức mà không cần kết nối Spotify trước.

---

## 🚀 Hướng Dẫn Cài Đặt

### Cách 1: Cài trực tiếp từ file `.vsix` (Nhanh nhất)
1. Mở VS Code.
2. Nhấn tổ hợp phím `Ctrl + Shift + X` (mở tab Extensions).
3. Nhấp vào biểu tượng dấu 3 chấm `...` ở góc trên cùng bên phải tab Extensions -> Chọn **"Install from VSIX..."** (hoặc `Cài đặt từ VSIX...`).
4. Chọn file: `spotify-floating-lyrics-1.0.0.vsix` tại thư mục này.

Hoặc chạy lệnh từ terminal:
```bash
code --install-extension spotify-floating-lyrics-1.0.0.vsix
```

### Cách 2: Chạy Debug trực tiếp (Dành cho Developer)
1. Mở thư mục này trong VS Code.
2. Nhấn phím `F5` (Run Extension).
3. Một cửa sổ VS Code mới (Extension Development Host) sẽ mở ra và extension đã được kích hoạt sẵn.

---

## 🔑 Hướng Dẫn Kết Nối Spotify (Chỉ mất 1 phút)

Spotify yêu cầu một **Client ID** miễn phí để ứng dụng có thể lấy trạng thái bài hát bạn đang nghe:

1. Truy cập [Spotify Developer Dashboard](https://developer.spotify.com/dashboard) và đăng nhập bằng tài khoản Spotify của bạn.
2. Nhấn nút **Create App**:
   - **App Name**: `VSCode Floating Lyrics` (hoặc tên tùy thích)
   - **App Description**: `VS Code Spotify Lyrics Extension`
   - **Redirect URI**: Nhập chính xác:
     ```
     http://127.0.0.1:8888/callback
     ```
   - Tích chọn điều khoản dịch vụ và nhấn **Save**.
3. Tại trang tổng quan của App vừa tạo, nhấp vào **Settings** -> Copy chuỗi **Client ID**.
4. Mở VS Code, nhấn tổ hợp phím `Ctrl + Shift + P` -> Gõ:
   ```
   Spotify Lyrics: Đăng nhập tài khoản Spotify
   ```
5. Dán `Client ID` vào và nhấn Enter. Trình duyệt web sẽ tự động mở lên yêu cầu bạn cho phép kết nối. Nhấn **Agree** là hoàn tất!

---

## 🎮 Cách Sử Dụng

### 1. Mở giao diện lời bài hát
- **Cách 1**: Nhấp vào biểu tượng **Spotify** màu xanh ở thanh Activity Bar bên trái.
- **Cách 2**: Nhấp vào thanh trạng thái `♪ Spotify Lyrics` ở góc dưới cùng bên phải màn hình.
- **Cách 3**: Nhấn `Ctrl + Shift + P` -> Chọn `Spotify Lyrics: Mở bảng lời bài hát (Floating Panel)`.

### 2. Các nút chức năng trên giao diện:
- **Bay lên (Rising)**: Hiệu ứng lời bài hát xuất hiện từ dưới lên và mờ dần.
- **Karaoke**: Hiệu ứng cuộn danh sách lời bài hát.
- **Bong bóng**: Lời bài hát lơ lửng như bong bóng.
- **-0.5s / +0.5s**: Tăng/giảm độ trễ nếu lời bài hát chạy nhanh hoặc chậm hơn tiếng nhạc.
- **A- / A+**: Thu nhỏ / phóng to kích thước font chữ lời bài hát.
- **Phát / Tạm dừng / Next / Prev**: Điều khiển trực tiếp trình phát nhạc Spotify mà không cần chuyển cửa sổ.

---

## ⚙️ Cấu Hình Tuỳ Chỉnh (Settings)

Vào `File` -> `Preferences` -> `Settings` -> Tìm `spotifyLyrics`:

| Cài đặt | Kiểu | Mặc định | Mô tả |
| :--- | :--- | :--- | :--- |
| `spotifyLyrics.clientId` | String | `""` | Spotify Client ID của bạn |
| `spotifyLyrics.animationMode` | Enum | `"rising"` | Kiểu hiệu ứng (`rising`, `karaoke`, `danmaku`) |
| `spotifyLyrics.fontSize` | Number | `24` | Kích thước chữ (px) |
| `spotifyLyrics.lyricOffsetMs` | Number | `0` | Độ bù trừ thời gian lời bài hát (ms) |
| `spotifyLyrics.pollInterval` | Number | `1000` | Tần suất cập nhật từ Spotify (ms) |

---

Chúc bạn có những giây phút vừa code vừa chill nghe nhạc tuyệt vời cùng **Spotify Floating Lyrics**! 🎧🚀
