# ESneaker

> Đây là bản công khai của một dự án nhóm. Dự án được phát triển trong hai repo gốc của nhóm (backend và frontend)
> với khoảng 190 commit, hoàn thành tháng 3/2026. Lịch sử commit không được đưa sang,
> nên repo này chỉ chứa mã nguồn ở phiên bản cuối.

Website bán giày sneaker gồm cửa hàng cho khách và trang quản trị. Khách thanh toán bằng cách quét mã VietQR, hệ thống đối chiếu giao dịch ngân hàng qua SePay và tự xác nhận đơn.

## Tính năng

**Khách hàng**

- Xem mẫu giày 3D trên trang chủ, tìm và lọc sản phẩm, chọn phân loại
- Giỏ hàng dùng được khi chưa đăng nhập, tự gộp vào tài khoản sau khi đăng nhập
- Đặt hàng với mã giảm giá và phí vận chuyển tính qua Giao Hàng Nhanh
- Thanh toán khi nhận hàng hoặc chuyển khoản qua VietQR
- Theo dõi đơn hàng, trạng thái cập nhật theo thời gian thực và gửi qua email
- Danh sách yêu thích, đánh giá sản phẩm đã mua, đăng ký tài khoản bằng OTP gửi qua email

**Quản trị**

- Phân quyền theo ba vai trò ADMIN, MANAGER, STAFF
- Quản lý sản phẩm, phân loại, thương hiệu, voucher, đơn giao hàng và người dùng
- Nhập, xuất, điều chỉnh tồn kho và cảnh báo sắp hết hàng, hỗ trợ file Excel
- Dashboard doanh thu, trạng thái đơn, phương thức thanh toán và sản phẩm bán chạy
- Đối soát các giao dịch không khớp đơn, nhật ký thao tác

## Điểm kỹ thuật

- Tạo đơn có khóa chống trùng (idempotency key). Tồn kho và voucher được khóa ở mức bản ghi để tránh bán vượt số lượng khi nhiều người đặt cùng lúc.
- Đơn chuyển khoản quá 5 phút chưa thanh toán được hủy tự động.
- Ngoài webhook, hệ thống định kỳ đồng bộ giao dịch từ SePay để bù các thông báo bị sót. Giao dịch thiếu tiền hoặc sai mã được chuyển sang hàng chờ đối soát.

## Công nghệ

| Phần | Công nghệ |
|---|---|
| Frontend | React 19, Vite 7, Redux Toolkit, TanStack Query, Tailwind CSS 4, Three.js, Recharts |
| Backend | Java 21, Spring Boot 3.5, Spring Security (JWT), Spring Data JPA, Ehcache |
| Cơ sở dữ liệu | MySQL 8 |
| Thời gian thực | WebSocket (STOMP, SockJS) |
| Dịch vụ ngoài | SePay, VietQR, Giao Hàng Nhanh, Cloudinary, Gmail SMTP |

## Cấu trúc

```text
backend/     REST API (Spring Boot)
frontend/    Giao diện (React, Vite)
```

## Chạy trên máy

Cần có JDK 21, Node.js và MySQL 8.

1. Tạo file cấu hình cho backend rồi điền thông tin MySQL và `JWT_SECRET_KEY`. Các dịch vụ ngoài có thể để trống, khi đó tính năng tương ứng không hoạt động. Riêng đăng ký tài khoản cần Gmail để gửi OTP.

   ```bash
   cd backend
   cp .env.example .env
   ./mvnw spring-boot:run
   ```

   API chạy tại http://localhost:8080, tài liệu API tại http://localhost:8080/swagger-ui.html. Dữ liệu sản phẩm mẫu được tạo tự động.

2. Chạy giao diện tại http://localhost:5173:

   ```bash
   cd frontend
   cp .env.example .env
   npm ci
   npm run dev
   ```

Dữ liệu mẫu không có sẵn tài khoản quản trị. Hãy đăng ký một tài khoản, rồi đổi cột `role` của tài khoản đó trong bảng `users` thành `ROLE_ADMIN`, `ROLE_MANAGER` hoặc `ROLE_STAFF`.

## Ghi công

Mô hình 3D: ["Sneaker"](https://sketchfab.com/3d-models/sneaker-727370d6df3e47bfabc30ac1b10fb445) của [fec00752](https://sketchfab.com/fec00752), giấy phép [CC BY 4.0](http://creativecommons.org/licenses/by/4.0/).
