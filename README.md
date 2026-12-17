# LunchGo

Website đặt đồ ăn trưa cho cửa hàng tại tòa nhà văn phòng, phục vụ nhân viên văn phòng và khách hàng bên ngoài. Khách có thể đặt trước để nhận tại quầy hoặc chọn giao tận nơi.

## Công nghệ

- React, TypeScript, Vite và React Router.
- Redux Toolkit quản lý trạng thái; LocalStorage lưu phiên đăng nhập và dữ liệu theo tài khoản.
- Bootstrap, SCSS, Bootstrap Icons và Font Awesome.
- JSON Server cung cấp dữ liệu sản phẩm và đơn hàng; DummyJSON cung cấp xác thực.

## Cài đặt và chạy

Yêu cầu Node.js `^20.19.0` hoặc `>=22.12.0`. Cài các thư viện theo phiên bản trong `package-lock.json`:

```sh
npm ci
```

Mở hai terminal trong thư mục dự án:

```sh
# Terminal 1: API
npm run api
```

```sh
# Terminal 2: giao diện
npm run dev
```

- Giao diện: `http://localhost:5173` hoặc địa chỉ Vite thông báo.
- API: `http://127.0.0.1:3001`.
- Nếu cổng 3001 đã có JSON Server của dự án đang chạy, dùng phiên đang chạy thay vì mở thêm.
- API mặc định được khai báo tại `src/api/config.ts`. Có thể cấu hình `VITE_API_BASE_URL` và `VITE_AUTH_API_BASE_URL` qua biến môi trường khi cần đổi địa chỉ.

## Các chức năng

- Trang chủ có tìm kiếm, danh mục và món nổi bật.
- Thực đơn hỗ trợ tìm kiếm, lọc, sắp xếp, phân trang và giữ bộ lọc trong URL.
- Chi tiết món có topping, số lượng, giá, trạng thái còn hàng, sản phẩm liên quan và đánh giá theo số sao.
- Nhãn HOT, NEW và hết hàng; món NEW giảm 20% theo cấu hình chung, giữ nguyên giá gốc trong dataset.
- Giỏ hàng, yêu thích, voucher và thanh toán mô phỏng bằng QR.
- Đặt nhận tại quầy theo ngày/khung giờ hoặc giao tận nơi với ETA mô phỏng.
- Xác nhận đặt hàng, lịch sử, chi tiết đơn, hủy đơn, xác nhận đã nhận và đánh giá.
- Đăng nhập bằng email hoặc số điện thoại của tài khoản mẫu DummyJSON; quản lý hồ sơ, điểm uy tín và voucher theo tài khoản.
- Đăng ký mô phỏng qua DummyJSON; tài khoản đăng ký mới không được dịch vụ lưu để đăng nhập sau đó.

## Dữ liệu và API

| Collection | Endpoint | Nội dung |
| --- | --- | --- |
| products | `/products` | 102 sản phẩm: 90 món ăn, 12 nước uống |
| categories | `/categories` | 10 danh mục |
| optionGroups | `/optionGroups` | 98 nhóm tùy chọn |
| options | `/options` | 287 lựa chọn |
| orders | `/orders` | Đơn nhận tại quầy và giao tận nơi |
| pickupSlots | `/pickupSlots` | 8 khung nhận từ 11:00 đến 13:00 |
| pickupRules | `/pickupRules/default` | Tối đa 20 phần FOOD/ngày/khung giờ |
| deliverySettings | `/deliverySettings/default` | ETA mô phỏng 30–45 phút |

Ví dụ chi tiết sản phẩm: `http://127.0.0.1:3001/products/FOOD001`.

Ảnh món nằm trong `src/assets/products/`, chia theo danh mục. Đường dẫn ảnh trong API tương ứng với `/products/<danh mục>/<tên ảnh>`.

Đơn giao tận nơi không chiếm sức chứa Pickup; đơn Pickup đã hủy giải phóng sức chứa. Đồ uống không tính vào giới hạn 20 phần FOOD. Điểm uy tín được đối chiếu với lịch sử đơn và ảnh hưởng giới hạn số loại món có thể đặt.

JSON Server lưu thay đổi đơn vào `db.json`, không tự đặt lại khi tắt/bật API. Hồ sơ bổ sung, giỏ hàng, yêu thích, đánh giá cá nhân và voucher còn sử dụng LocalStorage; dữ liệu này phụ thuộc trình duyệt và tài khoản.

## Cấu trúc chính

```text
src/api/          Các hàm gọi API
src/app/          Store và Router
src/components/   Component dùng chung và Layout
src/data/         Tùy chọn món, voucher, đánh giá và thống kê nền
src/features/     Nghiệp vụ theo từng chức năng
src/models/       TypeScript interface/type dùng chung
src/pages/        Các trang
src/styles/       SCSS
src/assets/       Ảnh, biểu tượng và font
scripts/          Kiểm tra và đồng bộ dữ liệu
db.json           Dữ liệu JSON Server
```

## Kiểm tra và xuất bản build

```sh
npm run data:check
npm run lint
npm run build
npm run preview
```

`build` kiểm tra tính nhất quán dữ liệu và TypeScript trước khi tạo thư mục `dist/`. `data:sync` đồng bộ dữ liệu tùy chọn và thống kê sản phẩm khi cập nhật nguồn dữ liệu; lệnh này có thể ghi vào `db.json`.

Đây là đồ án Frontend: thanh toán QR và ETA là mô phỏng; không có cổng thanh toán thực tế hoặc trang Admin. JSON Server không bảo đảm giao dịch đồng thời như backend sản xuất, nên kiểm tra sức chứa và chống trùng đơn phía ứng dụng có giới hạn khi nhiều máy gửi yêu cầu cùng lúc.
