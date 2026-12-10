# API đơn hàng — nhận tại quầy và giao tận nơi

LunchGo là cửa hàng đồ ăn trưa tại tòa nhà văn phòng, phục vụ nhân viên và khách hàng bên ngoài qua Click & Collect và Delivery. Phạm vi Người 1: type, API Service chung, nghiệp vụ sức chứa/ETA, Home và Footer. Checkout, lịch sử đơn, Profile, đánh giá và Admin do thành viên phụ trách nối tiếp; không thay UI các module đó trong phần này.

## Quy tắc đã chốt

- Mỗi cặp `(pickupDate, pickupSlotId)` có tối đa **20 phần FOOD**, dùng chung cho mọi tài khoản.
- Một phần ăn là một đơn vị `quantity` của sản phẩm có `type: 'FOOD'` trong catalog. Không đếm số dòng giỏ, topping hoặc đồ uống `DRINK`.
- Khung giờ theo giờ địa phương Việt Nam. `pickupDate` là chuỗi ngày lịch `YYYY-MM-DD`; không chuyển ngày được chọn qua `toISOString()` làm lệch ngày.
- Tám khung nhận món đã được người phụ trách xác nhận:

| ID | Bắt đầu | Kết thúc |
| --- | --- | --- |
| PICKUP001 | 11:00 | 11:15 |
| PICKUP002 | 11:15 | 11:30 |
| PICKUP003 | 11:30 | 11:45 |
| PICKUP004 | 11:45 | 12:00 |
| PICKUP005 | 12:00 | 12:15 |
| PICKUP006 | 12:15 | 12:30 |
| PICKUP007 | 12:30 | 12:45 |
| PICKUP008 | 12:45 | 13:00 |

Chưa thêm quy tắc mở bán, thời hạn đặt trước, ngày nghỉ hoặc giờ chốt đơn. Không tự suy ra các quy tắc này từ giờ nhận món. Mỗi khung có `isActive`; khung ngừng hoạt động không nhận đơn mới.

## Cấu trúc dùng chung

Import type từ `@/models`, nghiệp vụ thuần từ `@/features/pickup` và `@/features/delivery`, API từ `@/api`. Hai hình thức cùng dùng `Order`, collection `/orders` và các trạng thái `placed | completed | cancelled`.

| Trường của Order | Kiểu / ý nghĩa |
| --- | --- |
| `fulfillmentType` | `pickup` hoặc `delivery`; có thể thiếu ở đơn cũ |
| `pickupDate` | Ngày nhận `YYYY-MM-DD` |
| `pickupSlotId` | ID trong collection `pickupSlots` |
| `mealCount` | Tổng quantity FOOD, có thể bằng 0 với đơn chỉ có đồ uống |
| `paymentMethod` | `pay_at_counter` cho Pickup mới, `cod` cho Delivery; `counter` vẫn là alias được đọc/nhận cho Pickup cũ |
| `paymentStatus` | `unpaid` hoặc `paid`; độc lập với trạng thái nhận đơn |
| `estimatedDelivery` | Delivery: `{ earliestAt, latestAt }` là hai timestamp ISO của khoảng ETA; `null` nếu cấu hình chưa có ETA |

Các trường mới tùy chọn trong `Order` để đọc được dữ liệu cũ. `PickupOrder` yêu cầu lịch nhận, số phần và trạng thái thanh toán; `fulfillmentType` vẫn cho phép thiếu ở type này để các lời gọi Pickup cũ không bị lỗi biên dịch. Khi tạo Pickup mới, Service ghi `fulfillmentType: 'pickup'`, chuẩn hóa alias `counter` thành `pay_at_counter`. Không sửa hoặc chuyển đổi các bản ghi cũ trong LocalStorage/API.

`DeliveryOrder` bắt buộc `fulfillmentType: 'delivery'`, `paymentMethod: 'cod'`, `paymentStatus` và `estimatedDelivery`. `DeliveryOrderInput` là đầu vào tạo đơn: không bắt bên gọi tính ETA; Service chụp ETA từ cấu hình. Delivery bắt buộc `customer.customerName`, `customer.phone`, `customer.address` là chuỗi không rỗng; `customer.note` tùy chọn. Không gửi `pickupDate` / `pickupSlotId` trong đơn Delivery. `mealCount` có thể thiếu và không bao giờ dùng để giữ chỗ Pickup.

Không tự gán lịch nhận/hình thức hoặc suy đoán tình trạng thanh toán cho đơn demo/COD cũ. `customer.address` vẫn có kiểu string để tương thích; đơn nhận tại quầy có thể để chuỗi rỗng. `getOrderFulfillmentType` từ `@/features/orders/orderValidation` trả hình thức khai báo hoặc nhận diện alias `counter` cũ là Pickup; đơn COD cũ không có hình thức trả `undefined` để giao diện giữ cách hiển thị cũ.

`ApiOrder.id` là khóa do JSON Server sinh, khác `orderId` là mã hiển thị/tra cứu nghiệp vụ. Không gọi `PATCH /orders/<orderId>` trực tiếp: Service tra `orderId`, lấy `id` rồi PATCH đúng bản ghi.

## API Service

Base URL tiếp tục lấy từ `VITE_API_BASE_URL`, mặc định `http://127.0.0.1:3001`. Chạy bằng `npm run api`.

| Hàm | Endpoint / tác dụng |
| --- | --- |
| `getPickupSlots(signal?)` | GET `/pickupSlots`, trả các khung nhận gồm cả khung không hoạt động |
| `getPickupRules(signal?)` | GET `/pickupRules/default`, kiểm tra quy tắc 20 phần FOOD |
| `getDeliverySettings(signal?)` | GET `/deliverySettings/default`, cấu hình ETA riêng cho Delivery |
| `getOrders(filters?, signal?)` | GET `/orders`, lọc tùy chọn theo userId, fulfillmentType, ngày, khung và status |
| `getOrderByOrderId(orderId, signal?)` | GET `/orders?orderId=...`, trả `null` nếu không có; báo lỗi nếu mã bị trùng |
| `getPickupCapacity(date, slotId, requestedMeals?, signal?)` | Tải đơn và catalog từ API để tính lại số phần còn lại |
| `createPickupOrder(order, signal?)` | Kiểm tra đơn, trùng mã và sức chứa rồi POST `/orders` |
| `createDeliveryOrder(order, signal?)` | Kiểm tra thông tin giao hàng, chụp khoảng ETA, kiểm tra trùng mã rồi POST `/orders`; không đọc sức chứa Pickup |
| `createOrder(order, signal?)` | Phân luồng theo fulfillmentType; nhận cả hai hình thức và giữ POST COD cũ thiếu fulfillmentType |
| `updateOrderStatus(orderId, status, signal?)` | PATCH trạng thái và thời điểm hoàn tất/hủy |
| `updateOrderPaymentStatus(orderId, paymentStatus, signal?)` | Xác nhận `unpaid → paid` cho Pickup hoặc Delivery chưa hủy |

Mọi hàm đều trả Promise, truyền tiếp lỗi HTTP, mất kết nối và hủy yêu cầu. Lỗi nghiệp vụ dùng `PickupError.code`: `INVALID_ORDER`, `INVALID_DATE`, `INVALID_SLOT`, `INVALID_RULES`, `UNKNOWN_PRODUCT`, `SLOT_FULL`, `ORDER_EXISTS`, `ORDER_NOT_FOUND`, `INVALID_TRANSITION`. Không biến lỗi tải API thành “còn 20 phần”.

Ví dụ dùng phần nghiệp vụ trong module Checkout của thành viên phụ trách:

```ts
import { calculateMealCount } from '@/features/pickup'
import { getPickupCapacity, createPickupOrder } from '@/api'
import type { PickupOrder } from '@/models'

const mealCount = calculateMealCount(orderItems, products)
const capacity = await getPickupCapacity(pickupDate, pickupSlotId, mealCount)
// UI hiển thị remainingMeals; isAvailable cho biết đủ chỗ với requestedMeals.
if (!capacity.isAvailable) return

const order: PickupOrder = {
  ...orderSnapshot,
  fulfillmentType: 'pickup',
  pickupDate,
  pickupSlotId,
  mealCount,
  paymentMethod: 'pay_at_counter',
  paymentStatus: 'unpaid',
  status: 'placed',
}
const saved = await createPickupOrder(order)
// Chỉ xác nhận thành công sau khi API trả kết quả.
// Thành viên phụ trách Checkout/lịch sử xử lý lưu và hiển thị saved.
```

`orderItems`, `products`, `orderSnapshot`, ngày và khung giờ trong ví dụ là dữ liệu do module gọi cung cấp, không phải biến toàn cục hoặc dữ liệu mẫu tự thêm.

## Cách tính sức chứa và trạng thái

`calculateMealCount(items, products)` tính số phần dựa trên catalog. `checkPickupCapacity(date, slot, requestedMeals, orders, products)` là hàm thuần, có thể dùng cùng API Service và kiểm thử local.

- Chỉ đơn Pickup hợp lệ `placed` và `completed` cùng ngày/khung chiếm chỗ; `unpaid` cũng giữ chỗ. Đơn Delivery không sử dụng hoặc chiếm chỗ trong khung Pickup.
- `cancelled`, dữ liệu có `demoSeed`, đơn COD cũ hoặc đơn không có lịch nhận không chiếm chỗ.
- Đếm từ quantity FOOD thực tế, không tin riêng trường `mealCount`. API tạo đơn yêu cầu `mealCount` khớp kết quả tính.
- Không cộng gộp giữa ngày khác hoặc khung khác. Không lọc theo tài khoản khi tính sức chứa.
- Đơn chỉ có đồ uống có `mealCount: 0`, không chiếm phần ăn, kể cả khi 20 phần FOOD đã hết.
- API chỉ cho `placed → completed/cancelled`; gọi lại cùng trạng thái trả bản ghi hiện tại. Hoàn tất không tự đánh dấu đã thanh toán. Thanh toán không tự chuyển đơn sang hoàn tất; chưa triển khai hoàn tiền.

Đơn nhận tại quầy mới bắt đầu ở `placed`, `unpaid`, có tổng tiền và từng dòng tiền khớp nhau, sản phẩm đang bán. Mã đơn gửi lại được báo `ORDER_EXISTS` để bên gọi tra cứu lại thay vì tạo thêm bản sao. Giữ nguyên mã đơn khi thử lại sau lỗi mạng không rõ POST đã thành công hay chưa.

## Delivery và khoảng ETA mô phỏng

`db.json` có cấu hình riêng, do nhóm chốt **30–45 phút**:

```json
{ "id": "default", "minMinutes": 30, "maxMinutes": 45 }
```

`calculateDeliveryEstimate(createdAt, settings)` trong `@/features/delivery` trả khoảng `[createdAt + minMinutes, createdAt + maxMinutes]`. ETA không phụ thuộc địa chỉ, Pickup, số phần hoặc GPS. Service tính và lưu snapshot vào `estimatedDelivery` khi tạo đơn; thay cấu hình không làm đổi ETA trên đơn cũ. Hai giá trị cấu hình cùng `null` nghĩa là chưa có ước tính. Cấu hình sai hoặc lỗi tải API phải báo lỗi, không tự gán một ETA khác.

Đầu vào `createDeliveryOrder` có thể bỏ `estimatedDelivery`; nếu bên gọi đã truyền thì Service vẫn tính lại từ cấu hình lúc tạo, tránh dùng khoảng ETA cũ hoặc tự nhập. Không bổ sung phí giao hàng, thời hạn hủy hoặc quy tắc vận chuyển khác. COD là mô phỏng, không tích hợp thanh toán trực tuyến.

## Mẫu dữ liệu

Các mẫu dưới đây chỉ nằm trong tài liệu, không seed thêm đơn vào `db.json`. JSON Server tự sinh `id` khi POST; giữ `orderId` cố định khi thử lại.

### Pickup

```json
{
  "orderId": "ORD-PICKUP-EXAMPLE",
  "userId": 1,
  "fulfillmentType": "pickup",
  "customer": { "customerName": "Nguyễn Minh An", "phone": "0901234567", "address": "", "note": "Nhận tại quầy" },
  "items": [{ "itemId": "LINE-1", "productId": "FOOD001", "productName": "Cơm tấm sườn bì chả", "quantity": 2, "unitPrice": 59000, "selectedOptions": [], "lineTotal": 118000 }],
  "subtotal": 118000,
  "discount": 0,
  "voucherCode": null,
  "total": 118000,
  "paymentMethod": "pay_at_counter",
  "paymentStatus": "unpaid",
  "pickupDate": "2026-12-11",
  "pickupSlotId": "PICKUP003",
  "mealCount": 2,
  "status": "placed",
  "createdAt": "2026-12-10T04:00:00.000Z"
}
```

### Delivery — bản ghi trả về sau khi Service chụp ETA

```json
{
  "orderId": "ORD-DELIVERY-EXAMPLE",
  "userId": 1,
  "fulfillmentType": "delivery",
  "customer": { "customerName": "Nguyễn Minh An", "phone": "0901234567", "address": "12 Nguyễn Trãi, TP. Hồ Chí Minh", "note": "Gọi khi đến nơi" },
  "items": [{ "itemId": "LINE-1", "productId": "FOOD001", "productName": "Cơm tấm sườn bì chả", "quantity": 1, "unitPrice": 59000, "selectedOptions": [], "lineTotal": 59000 }],
  "subtotal": 59000,
  "discount": 0,
  "voucherCode": null,
  "total": 59000,
  "paymentMethod": "cod",
  "paymentStatus": "unpaid",
  "estimatedDelivery": { "earliestAt": "2026-12-10T04:30:00.000Z", "latestAt": "2026-12-10T04:45:00.000Z" },
  "status": "placed",
  "createdAt": "2026-12-10T04:00:00.000Z"
}
```

### Điểm tích hợp của Người 2 và Người 3

- **Người 2 — Checkout:** dùng `createOrder` hoặc hai hàm tạo chuyên biệt; Pickup gửi ngày, slot, mealCount và `pay_at_counter`; Delivery gửi thông tin người nhận, địa chỉ, ghi chú và `cod`. Service trả bản ghi đã có `id` và ETA. Không tự dùng sức chứa Pickup để chặn Delivery. Chỉ xác nhận thành công/lưu kết quả sau khi API trả về.
- **Người 3 — Orders:** dùng `getOrders({ userId })`, `getOrderByOrderId`, `updateOrderStatus` và `updateOrderPaymentStatus`; hiển thị lịch nhận cho Pickup và khoảng ETA/địa chỉ cho Delivery. Giữ phân quyền theo tài khoản ở giao diện/tầng tích hợp; JSON Server không xác thực DummyJSON hoặc cung cấp ACL. Filter fulfillmentType chỉ khớp bản ghi khai báo rõ; nếu cần hiển thị cả đơn cũ, tải theo userId và dùng helper nhận diện khi trình bày.
- Giữ `orderId` để liên kết/tra cứu và `id` để PATCH. Không cần thay các trường items, subtotal, discount, total hoặc customer đang dùng. Khi hiển thị dữ liệu cũ thiếu fulfillmentType/paymentStatus/ETA, dùng trạng thái hiển thị tương thích thay vì tự ghi đè hoặc chuyển đổi đơn cũ.

## Ranh giới tích hợp và giới hạn Fake API

**API là nguồn kiểm tra sức chứa chung.** LocalStorage hiện vẫn là nguồn lịch sử/trạng thái cho luồng COD cũ. Service mới không tự ghi LocalStorage và không thay UI Checkout/lịch sử: thành viên phụ trách phải nối kết quả API vào module của mình. Khi hủy đơn pickup, cần PATCH API thành công để trả chỗ; chỉ đổi LocalStorage không trả chỗ trên API.

Lệnh tạo Pickup/Delivery dùng chung hàng đợi trong một tab, kiểm tra mã đơn trước POST; Pickup kiểm tra lại sức chứa. **JSON Server không có transaction/khóa giữ chỗ giữa nhiều tab hoặc máy**; hai máy có thể cùng đọc một số chỗ trống rồi cùng ghi. Giới hạn 20 hiện được kiểm tra ở API Service, chưa phải ràng buộc nguyên tử phía server. Gửi POST trực tiếp cũng bỏ qua kiểm tra Service. Không dùng kết quả này để khẳng định hệ thống production đã chống vượt chỗ khi đặt đồng thời. Không thêm backend hoặc Admin trong phần việc này.

## Review khi gộp nhánh

Kiểm tra `npm run data:check`, `npm run lint`, `npm run build`; giữ nguyên 102 sản phẩm, ID, giá, ảnh và dữ liệu đánh giá. Đối chiếu hai hình thức nhận món với Service thay vì sửa ngược kiểu của đơn demo cũ. Kiểm thử local: tạo/đọc/PATCH cả hai loại, Delivery không chiếm chỗ Pickup, khoảng ETA 30–45 phút, FOOD/DRINK, đúng 20/vượt 20, ngày/khung khác nhau, hủy trả chỗ, completed vẫn chiếm chỗ, trạng thái thanh toán, trùng mã, lỗi mạng và khôi phục đơn cũ. Không commit file test local.

## File bổ sung/cập nhật trong đợt mở rộng Delivery

| Nhóm | File |
| --- | --- |
| Type dùng chung | `src/models/order.ts`, `src/models/index.ts`; các type Pickup/Delivery nằm chung với Order |
| API dùng chung | `src/api/orders.ts`, `src/api/index.ts` |
| Kiểm tra đơn/phân biệt hình thức | `src/features/orders/orderValidation.ts`, gồm kiểm tra chung và các trường riêng của Pickup/Delivery |
| Nghiệp vụ Pickup | `src/features/pickup/index.ts`, giữ nguyên đường dẫn import `@/features/pickup` |
| Nghiệp vụ Delivery | `src/features/delivery/index.ts`, giữ nguyên đường dẫn import `@/features/delivery` |
| Dữ liệu/kiểm tra | `db.json`, `scripts/sync-demo-data.mjs` |
| Nội dung giao diện | `src/pages/HomePage.tsx`, `src/components/SiteFooter.tsx` |
| Bàn giao | `README.md`, `docs/pickup-api.md` |

`src/api/client.ts`, `src/styles/home.scss`, cơ chế lưu đơn và các khung giờ của phần Pickup trước đã đáp ứng nên giữ nguyên trong đợt mở rộng này. Bốn trang `CheckoutPage.tsx`, `OrdersPage.tsx`, `OrderDetailPage.tsx`, `AccountProfilePage.tsx` được đối chiếu với bản trước khi sửa và không thay đổi. Không reset hoặc chuyển nhánh khi làm phần Delivery; các thay đổi vẫn chưa commit/push.

Phần mới được gom vào hai nhóm commit khi bàn giao: (1) Model, API, nghiệp vụ Pickup/Delivery, dữ liệu, kiểm tra dữ liệu và tài liệu; (2) HomePage, SiteFooter và home.scss. Việc gộp file không đổi nội dung nghiệp vụ, cấu hình hay giao diện và chưa thực hiện commit/push.
