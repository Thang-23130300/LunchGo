
import type { ReviewRating } from '@/models/review'

export interface SampleReview {
  id: string
  productId: string
  userName: string
  rating: ReviewRating
  comment: string
  createdAt: string
}

export const sampleReviews: SampleReview[] = [
  {
    id: 'SAMPLE-001',
    productId: 'FOOD013',
    userName: 'Khách hàng mẫu 01',
    rating: 5,
    comment: 'Nước dùng đậm đà, thịt bò mềm và ngon.',
    createdAt: '2026-11-01T08:00:00.000Z',
  },
  {
    id: 'SAMPLE-002',
    productId: 'FOOD013',
    userName: 'Khách hàng mẫu 02',
    rating: 4,
    comment: 'Khẩu phần vừa đủ, món ăn ngon.',
    createdAt: '2026-11-02T08:00:00.000Z',
  },
  {
    id: 'SAMPLE-003',
    productId: 'FOOD014',
    userName: 'Khách hàng mẫu 03',
    rating: 5,
    comment: 'Bò viên ngon, nước dùng thơm.',
    createdAt: '2026-11-03T08:00:00.000Z',
  },
  {
    id: 'SAMPLE-004',
    productId: 'FOOD015',
    userName: 'Khách hàng mẫu 04',
    rating: 4,
    comment: 'Thịt gà mềm, nước dùng thanh nhẹ.',
    createdAt: '2026-11-04T08:00:00.000Z',
  },
  {
    id: 'SAMPLE-005',
    productId: 'FOOD016',
    userName: 'Khách hàng mẫu 05',
    rating: 5,
    comment: 'Hủ tiếu ngon, nhiều nguyên liệu.',
    createdAt: '2026-11-05T08:00:00.000Z',
  },

  // ── FOOD025 – Nem lụi cuốn rau sống ──────────────────────────────────
  { id: 'T-RV-001', productId: 'FOOD025', userName: 'Nguyễn Hồng Nhung', rating: 5, comment: 'Nem lụi nướng thơm lừng, rau sống tươi giòn, chấm mắm nêm cực đỉnh.', createdAt: '2026-10-02T08:30:00.000Z' },
  { id: 'T-RV-002', productId: 'FOOD025', userName: 'Trần Minh Khôi', rating: 4, comment: 'Hương nem nướng lan ra cả bàn, cuốn với bánh tráng mỏng rất ngon miệng.', createdAt: '2026-10-05T09:10:00.000Z' },
  { id: 'T-RV-003', productId: 'FOOD025', userName: 'Lê Thị Bảo Châu', rating: 5, comment: 'Nem chắc thịt, không bị khô, ăn kèm khế chua và chuối xanh rất cân bằng vị.', createdAt: '2026-10-09T11:00:00.000Z' },
  { id: 'T-RV-004', productId: 'FOOD025', userName: 'Phạm Quang Huy', rating: 4, comment: 'Món này đặc trưng miền Trung, phần rau sống đa dạng và tươi ngon.', createdAt: '2026-10-14T12:20:00.000Z' },
  { id: 'T-RV-005', productId: 'FOOD025', userName: 'Võ Thị Thu Hà', rating: 5, comment: 'Cuốn một cuốn là no, nem lụi có vị khói nhẹ rất hấp dẫn.', createdAt: '2026-10-18T13:00:00.000Z' },
  { id: 'T-RV-006', productId: 'FOOD025', userName: 'Đặng Văn Dũng', rating: 3, comment: 'Nem ngon nhưng phần bánh tráng hơi dày, cuốn không được đẹp lắm.', createdAt: '2026-10-22T14:15:00.000Z' },
  { id: 'T-RV-007', productId: 'FOOD025', userName: 'Hoàng Thị Mai Linh', rating: 5, comment: 'Nước chấm mắm nêm pha chuẩn vị, ăn với nem lụi cực kỳ hợp.', createdAt: '2026-10-27T15:30:00.000Z' },

  // ── FOOD026 – Bánh tráng cuốn thịt heo ───────────────────────────────
  { id: 'T-RV-008', productId: 'FOOD026', userName: 'Bùi Thành Nam', rating: 5, comment: 'Thịt heo luộc mềm không bở, cuốn với rau sống và dưa leo rất thanh.', createdAt: '2026-10-03T08:00:00.000Z' },
  { id: 'T-RV-009', productId: 'FOOD026', userName: 'Nguyễn Hồng Nhung', rating: 4, comment: 'Bánh tráng mỏng dễ cuốn, thịt heo vừa vặn không quá mỡ.', createdAt: '2026-10-07T09:30:00.000Z' },
  { id: 'T-RV-010', productId: 'FOOD026', userName: 'Lê Minh Tuấn', rating: 5, comment: 'Món ăn chơi rất thích hợp, nhiều người cùng cuốn lại vui hơn.', createdAt: '2026-10-12T10:45:00.000Z' },
  { id: 'T-RV-011', productId: 'FOOD026', userName: 'Trần Thị Ngọc Lan', rating: 4, comment: 'Nước chấm tương hoisin pha vừa phải, chấm cuốn rất đậm vị.', createdAt: '2026-10-16T12:00:00.000Z' },
  { id: 'T-RV-012', productId: 'FOOD026', userName: 'Phan Anh Khoa', rating: 5, comment: 'Thịt ba chỉ luộc khéo, không tanh, ăn hoài không ngán.', createdAt: '2026-10-20T13:20:00.000Z' },
  { id: 'T-RV-013', productId: 'FOOD026', userName: 'Vũ Thị Thanh Thúy', rating: 3, comment: 'Rau sống ít hơn mình tưởng, nhưng thịt heo khá ngon.', createdAt: '2026-10-24T14:40:00.000Z' },
  { id: 'T-RV-014', productId: 'FOOD026', userName: 'Đỗ Việt Hùng', rating: 4, comment: 'Giá hợp lý cho một suất cuốn thịt heo đầy đặn.', createdAt: '2026-10-28T16:00:00.000Z' },

  // ── FOOD027 – Cá nướng cuốn bánh tráng ───────────────────────────────
  { id: 'T-RV-015', productId: 'FOOD027', userName: 'Trần Minh Khôi', rating: 5, comment: 'Cá nướng mỡ hành thơm phức, cuốn với bánh tráng và rau thơm rất đặc sắc.', createdAt: '2026-10-04T08:15:00.000Z' },
  { id: 'T-RV-016', productId: 'FOOD027', userName: 'Nguyễn Thị Phương Linh', rating: 4, comment: 'Cá không bị khô dù nướng, thịt cá ngọt tự nhiên.', createdAt: '2026-10-08T09:50:00.000Z' },
  { id: 'T-RV-017', productId: 'FOOD027', userName: 'Lê Thị Bảo Châu', rating: 5, comment: 'Nước mắm gừng pha chuẩn, chấm cá nướng cuốn bánh tráng ngon tuyệt.', createdAt: '2026-10-13T11:10:00.000Z' },
  { id: 'T-RV-018', productId: 'FOOD027', userName: 'Cao Xuân Phúc', rating: 4, comment: 'Món này lạ miệng, cá nướng thơm hơn so với các kiểu chế biến khác.', createdAt: '2026-10-17T12:30:00.000Z' },
  { id: 'T-RV-019', productId: 'FOOD027', userName: 'Đinh Thị Hương Giang', rating: 5, comment: 'Rau sống tươi ngon kèm khế và chuối xanh rất cân bằng với vị béo của cá.', createdAt: '2026-10-21T13:50:00.000Z' },
  { id: 'T-RV-020', productId: 'FOOD027', userName: 'Bùi Thành Nam', rating: 3, comment: 'Hơi nhiều xương nhỏ, cần cẩn thận khi ăn nhưng vị cá ngon.', createdAt: '2026-10-25T15:00:00.000Z' },
  { id: 'T-RV-021', productId: 'FOOD027', userName: 'Lê Minh Tuấn', rating: 4, comment: 'Phần cá nướng vừa đủ cho một suất, không quá ít không quá nhiều.', createdAt: '2026-10-29T16:20:00.000Z' },

  // ── FOOD028 – Bò lá lốt cuốn bánh tráng ─────────────────────────────
  { id: 'T-RV-022', productId: 'FOOD028', userName: 'Phạm Quang Huy', rating: 5, comment: 'Bò lá lốt nướng thơm đặc trưng, ăn cuốn bánh tráng rất đã miệng.', createdAt: '2026-10-02T10:00:00.000Z' },
  { id: 'T-RV-023', productId: 'FOOD028', userName: 'Trần Thị Ngọc Lan', rating: 5, comment: 'Thịt bò xay cùng lá lốt tạo mùi thơm không lẫn vào đâu được.', createdAt: '2026-10-06T11:20:00.000Z' },
  { id: 'T-RV-024', productId: 'FOOD028', userName: 'Hoàng Thị Mai Linh', rating: 4, comment: 'Nước chấm mắm nêm hơi mặn với mình nhưng bò thì rất ngon.', createdAt: '2026-10-10T12:40:00.000Z' },
  { id: 'T-RV-025', productId: 'FOOD028', userName: 'Phan Anh Khoa', rating: 5, comment: 'Cuốn bánh tráng mỏng với bò lá lốt là combo hoàn hảo.', createdAt: '2026-10-15T14:00:00.000Z' },
  { id: 'T-RV-026', productId: 'FOOD028', userName: 'Nguyễn Thị Phương Linh', rating: 4, comment: 'Món này đặc trưng miền Nam, ăn một lần là nhớ mãi.', createdAt: '2026-10-19T15:20:00.000Z' },
  { id: 'T-RV-027', productId: 'FOOD028', userName: 'Vũ Thị Thanh Thúy', rating: 5, comment: 'Phần bò cuốn vừa chín tới, không bị cháy, thơm ngon.', createdAt: '2026-10-23T16:40:00.000Z' },
  { id: 'T-RV-028', productId: 'FOOD028', userName: 'Cao Xuân Phúc', rating: 4, comment: 'Giá trị xứng đáng, bò tươi không bị bã.', createdAt: '2026-10-27T17:00:00.000Z' },

  // ── FOOD029 – Bánh xèo ────────────────────────────────────────────────
  { id: 'T-RV-029', productId: 'FOOD029', userName: 'Đinh Thị Hương Giang', rating: 5, comment: 'Bánh xèo giòn rụm, nhân tôm thịt đầy, chấm nước mắm chua ngọt ngon xuất sắc.', createdAt: '2026-10-03T09:00:00.000Z' },
  { id: 'T-RV-030', productId: 'FOOD029', userName: 'Đỗ Việt Hùng', rating: 4, comment: 'Vỏ bánh vàng đều, giòn không bị ỉu dù để lâu một chút.', createdAt: '2026-10-07T10:30:00.000Z' },
  { id: 'T-RV-031', productId: 'FOOD029', userName: 'Nguyễn Hồng Nhung', rating: 5, comment: 'Nhân bánh có giá đỗ, thịt ba chỉ và tôm, ăn cuốn rau sống rất tuyệt.', createdAt: '2026-10-11T12:00:00.000Z' },
  { id: 'T-RV-032', productId: 'FOOD029', userName: 'Lê Thị Bảo Châu', rating: 4, comment: 'Bánh xèo đúng kiểu miền Tây, kích thước to, nhân phong phú.', createdAt: '2026-10-15T13:30:00.000Z' },
  { id: 'T-RV-033', productId: 'FOOD029', userName: 'Trần Minh Khôi', rating: 5, comment: 'Tiếng xèo khi đổ bột nghe là đã thèm, bánh chín vàng đẹp.', createdAt: '2026-10-20T15:00:00.000Z' },
  { id: 'T-RV-034', productId: 'FOOD029', userName: 'Bùi Thành Nam', rating: 4, comment: 'Nước chấm pha vừa tay, không ngọt quá không chua quá.', createdAt: '2026-10-24T16:20:00.000Z' },
  { id: 'T-RV-035', productId: 'FOOD029', userName: 'Đặng Văn Dũng', rating: 3, comment: 'Bánh hơi dày ở giữa, chưa đều lửa nhưng vị nhân ngon.', createdAt: '2026-10-28T17:40:00.000Z' },

  // ── FOOD030 – Bánh giò ────────────────────────────────────────────────
  { id: 'T-RV-036', productId: 'FOOD030', userName: 'Lê Minh Tuấn', rating: 5, comment: 'Bánh giò nóng hổi, bột mịn, nhân thịt mộc nhĩ đậm vị.', createdAt: '2026-10-04T07:30:00.000Z' },
  { id: 'T-RV-037', productId: 'FOOD030', userName: 'Phạm Quang Huy', rating: 4, comment: 'Bánh vừa mềm vừa dẻo, ăn sáng rất no bụng mà không ngán.', createdAt: '2026-10-08T08:50:00.000Z' },
  { id: 'T-RV-038', productId: 'FOOD030', userName: 'Vũ Thị Thanh Thúy', rating: 5, comment: 'Nhân thịt xay nhiều, không chỉ mộc nhĩ như một số nơi khác.', createdAt: '2026-10-13T10:10:00.000Z' },
  { id: 'T-RV-039', productId: 'FOOD030', userName: 'Hoàng Thị Mai Linh', rating: 4, comment: 'Giá phải chăng cho một chiếc bánh giò chất lượng.', createdAt: '2026-10-17T11:30:00.000Z' },
  { id: 'T-RV-040', productId: 'FOOD030', userName: 'Trần Thị Ngọc Lan', rating: 5, comment: 'Lá gói còn xanh thơm mùi lá dong, ăn thêm chút tương ớt rất ngon.', createdAt: '2026-10-21T12:50:00.000Z' },
  { id: 'T-RV-041', productId: 'FOOD030', userName: 'Cao Xuân Phúc', rating: 4, comment: 'Bánh chín đều, không bị sống bột ở giữa, đạt chuẩn.', createdAt: '2026-10-25T14:10:00.000Z' },
  { id: 'T-RV-042', productId: 'FOOD030', userName: 'Đinh Thị Hương Giang', rating: 5, comment: 'Ăn sáng với bánh giò nóng là khởi đầu hoàn hảo cho ngày mới.', createdAt: '2026-10-29T07:00:00.000Z' },

  // ── FOOD031 – Bánh bao nhân thịt trứng muối ──────────────────────────
  { id: 'T-RV-043', productId: 'FOOD031', userName: 'Phan Anh Khoa', rating: 5, comment: 'Bánh bao to, vỏ mềm mịn, nhân thịt trứng muối béo ngậy rất ngon.', createdAt: '2026-10-05T08:00:00.000Z' },
  { id: 'T-RV-044', productId: 'FOOD031', userName: 'Đỗ Việt Hùng', rating: 4, comment: 'Trứng muối chảy dầu đúng chuẩn, nhân thịt đậm đà.', createdAt: '2026-10-09T09:20:00.000Z' },
  { id: 'T-RV-045', productId: 'FOOD031', userName: 'Nguyễn Hồng Nhung', rating: 5, comment: 'Vỏ bánh trắng đẹp, không bị nhão hay cứng sau khi hấp lại.', createdAt: '2026-10-13T10:40:00.000Z' },
  { id: 'T-RV-046', productId: 'FOOD031', userName: 'Lê Thị Bảo Châu', rating: 4, comment: 'Trứng muối ở chính giữa, cắn vào là chạm ngay, rất chu đáo.', createdAt: '2026-10-17T12:00:00.000Z' },
  { id: 'T-RV-047', productId: 'FOOD031', userName: 'Bùi Thành Nam', rating: 5, comment: 'Nhân lạp xưởng thêm vào tạo vị béo ngọt rất thú vị.', createdAt: '2026-10-21T13:20:00.000Z' },
  { id: 'T-RV-048', productId: 'FOOD031', userName: 'Trần Minh Khôi', rating: 3, comment: 'Vỏ bánh hơi dày so với nhân, nhưng ăn no tốt.', createdAt: '2026-10-25T14:40:00.000Z' },
  { id: 'T-RV-049', productId: 'FOOD031', userName: 'Phạm Quang Huy', rating: 4, comment: 'Hấp lại bằng nồi cơm điện vẫn mềm ngon như mới.', createdAt: '2026-10-29T16:00:00.000Z' },

  // ── FOOD032 – Bánh bột lọc ────────────────────────────────────────────
  { id: 'T-RV-050', productId: 'FOOD032', userName: 'Võ Thị Thu Hà', rating: 5, comment: 'Bánh bột lọc trong vắt, nhìn thấy tôm thịt bên trong rất đẹp mắt.', createdAt: '2026-10-02T09:30:00.000Z' },
  { id: 'T-RV-051', productId: 'FOOD032', userName: 'Đặng Văn Dũng', rating: 4, comment: 'Vỏ bánh dai dẻo đúng chuẩn, nhân tôm ngọt tự nhiên.', createdAt: '2026-10-06T10:50:00.000Z' },
  { id: 'T-RV-052', productId: 'FOOD032', userName: 'Nguyễn Thị Phương Linh', rating: 5, comment: 'Nước chấm mắm pha chua ngọt rất cân, chấm bánh bột lọc mê ly.', createdAt: '2026-10-11T12:10:00.000Z' },
  { id: 'T-RV-053', productId: 'FOOD032', userName: 'Lê Minh Tuấn', rating: 4, comment: 'Món này đúng vị Huế, không bị Việt hoá quá nhiều.', createdAt: '2026-10-15T13:30:00.000Z' },
  { id: 'T-RV-054', productId: 'FOOD032', userName: 'Vũ Thị Thanh Thúy', rating: 5, comment: 'Bánh nhỏ xinh, ăn 3–4 cái là vừa một bữa nhẹ.', createdAt: '2026-10-19T14:50:00.000Z' },
  { id: 'T-RV-055', productId: 'FOOD032', userName: 'Hoàng Thị Mai Linh', rating: 4, comment: 'Tôm trong nhân to và tươi, không bị bột ăn mất vị.', createdAt: '2026-10-23T16:10:00.000Z' },
  { id: 'T-RV-056', productId: 'FOOD032', userName: 'Cao Xuân Phúc', rating: 5, comment: 'Nhớ hương vị Huế mỗi lần ăn bánh bột lọc này.', createdAt: '2026-10-27T17:30:00.000Z' },

  // ── FOOD033 – Salad cá ngừ ────────────────────────────────────────────
  { id: 'T-RV-057', productId: 'FOOD033', userName: 'Trần Thị Ngọc Lan', rating: 5, comment: 'Cá ngừ tươi không bị mùi, trộn với rau xanh và dầu ô liu rất thanh.', createdAt: '2026-10-03T11:00:00.000Z' },
  { id: 'T-RV-058', productId: 'FOOD033', userName: 'Phan Anh Khoa', rating: 4, comment: 'Lượng protein cao, ăn trưa vừa đủ no mà không lo tăng cân.', createdAt: '2026-10-07T12:20:00.000Z' },
  { id: 'T-RV-059', productId: 'FOOD033', userName: 'Đinh Thị Hương Giang', rating: 5, comment: 'Sốt vinaigrette nhà làm vừa chua vừa thơm, trộn đều rất ngon.', createdAt: '2026-10-12T13:40:00.000Z' },
  { id: 'T-RV-060', productId: 'FOOD033', userName: 'Đỗ Việt Hùng', rating: 4, comment: 'Rau xà lách tươi, không bị héo, thêm cà chua bi và dưa leo.', createdAt: '2026-10-16T15:00:00.000Z' },
  { id: 'T-RV-061', productId: 'FOOD033', userName: 'Bùi Thành Nam', rating: 5, comment: 'Suất salad đầy đặn, cá ngừ nhiều hơn mình nghĩ.', createdAt: '2026-10-20T16:20:00.000Z' },
  { id: 'T-RV-062', productId: 'FOOD033', userName: 'Võ Thị Thu Hà', rating: 3, comment: 'Hơi nhạt vị, cần thêm sốt nhưng nguyên liệu tươi ngon.', createdAt: '2026-10-24T17:40:00.000Z' },
  { id: 'T-RV-063', productId: 'FOOD033', userName: 'Nguyễn Hồng Nhung', rating: 4, comment: 'Món ăn healthy tốt cho người giảm cân, cá ngừ chất lượng.', createdAt: '2026-10-28T09:00:00.000Z' },

  // ── FOOD034 – Salad hải sản ───────────────────────────────────────────
  { id: 'T-RV-064', productId: 'FOOD034', userName: 'Lê Thị Bảo Châu', rating: 5, comment: 'Tôm mực tươi ngon, kết hợp rau xanh và sốt chanh leo rất đặc biệt.', createdAt: '2026-10-04T10:30:00.000Z' },
  { id: 'T-RV-065', productId: 'FOOD034', userName: 'Trần Minh Khôi', rating: 4, comment: 'Hải sản chín vừa phải, không bị dai, ăn với rau thơm rất hài hòa.', createdAt: '2026-10-08T11:50:00.000Z' },
  { id: 'T-RV-066', productId: 'FOOD034', userName: 'Phạm Quang Huy', rating: 5, comment: 'Sốt salad riêng tây, chua nhẹ, không bị ngán dù ăn nhiều hải sản.', createdAt: '2026-10-13T13:10:00.000Z' },
  { id: 'T-RV-067', productId: 'FOOD034', userName: 'Đặng Văn Dũng', rating: 4, comment: 'Màu sắc đĩa salad đẹp, nhiều loại rau khác nhau.', createdAt: '2026-10-17T14:30:00.000Z' },
  { id: 'T-RV-068', productId: 'FOOD034', userName: 'Lê Minh Tuấn', rating: 5, comment: 'Tôm to, mực giòn, kết hợp hoàn hảo trong một đĩa salad nhẹ nhàng.', createdAt: '2026-10-21T15:50:00.000Z' },
  { id: 'T-RV-069', productId: 'FOOD034', userName: 'Nguyễn Thị Phương Linh', rating: 4, comment: 'Giá hơi cao nhưng nguyên liệu hải sản tươi xứng đáng.', createdAt: '2026-10-25T17:10:00.000Z' },
  { id: 'T-RV-070', productId: 'FOOD034', userName: 'Hoàng Thị Mai Linh', rating: 5, comment: 'Suất salad hải sản đủ no cho bữa trưa nhẹ, không phải ăn thêm.', createdAt: '2026-10-29T10:30:00.000Z' },

  // ── FOOD035 – Salad rong nho thanh cua ───────────────────────────────
  { id: 'T-RV-071', productId: 'FOOD035', userName: 'Vũ Thị Thanh Thúy', rating: 5, comment: 'Rong nho nổ giòn trong miệng, kết hợp thanh cua rất lạ miệng.', createdAt: '2026-10-02T12:00:00.000Z' },
  { id: 'T-RV-072', productId: 'FOOD035', userName: 'Cao Xuân Phúc', rating: 4, comment: 'Rong nho tươi ngon, không bị héo hay nát, trộn đều với sốt mè rang.', createdAt: '2026-10-06T13:20:00.000Z' },
  { id: 'T-RV-073', productId: 'FOOD035', userName: 'Đinh Thị Hương Giang', rating: 5, comment: 'Thanh cua dai giòn thêm vào tạo độ nhai thú vị, rất sáng tạo.', createdAt: '2026-10-11T14:40:00.000Z' },
  { id: 'T-RV-074', productId: 'FOOD035', userName: 'Trần Thị Ngọc Lan', rating: 4, comment: 'Món này ít nơi có, thích cái sự mới lạ của rong nho trong salad.', createdAt: '2026-10-15T16:00:00.000Z' },
  { id: 'T-RV-075', productId: 'FOOD035', userName: 'Phan Anh Khoa', rating: 5, comment: 'Giàu dinh dưỡng, rong nho nhiều khoáng chất biển, ăn thấy khỏe.', createdAt: '2026-10-19T17:20:00.000Z' },
  { id: 'T-RV-076', productId: 'FOOD035', userName: 'Đỗ Việt Hùng', rating: 3, comment: 'Mình chưa quen ăn rong nho nên hơi lạ vị nhưng sốt khá ngon.', createdAt: '2026-10-23T08:40:00.000Z' },
  { id: 'T-RV-077', productId: 'FOOD035', userName: 'Bùi Thành Nam', rating: 4, comment: 'Đĩa salad nhìn đẹp mắt, màu xanh của rong nho rất tươi.', createdAt: '2026-10-27T10:00:00.000Z' },

  // ── FOOD036 – Salad bơ trứng cút ─────────────────────────────────────
  { id: 'T-RV-078', productId: 'FOOD036', userName: 'Võ Thị Thu Hà', rating: 5, comment: 'Bơ chín mềm béo kết hợp trứng cút luộc rất ngon và bổ dưỡng.', createdAt: '2026-10-03T10:00:00.000Z' },
  { id: 'T-RV-079', productId: 'FOOD036', userName: 'Nguyễn Hồng Nhung', rating: 4, comment: 'Sốt chanh mật ong nhẹ nhàng, không lấn át vị béo tự nhiên của bơ.', createdAt: '2026-10-07T11:20:00.000Z' },
  { id: 'T-RV-080', productId: 'FOOD036', userName: 'Lê Thị Bảo Châu', rating: 5, comment: 'Trứng cút luộc vừa chín tới, lòng đào đẹp, nhìn thích mắt.', createdAt: '2026-10-12T12:40:00.000Z' },
  { id: 'T-RV-081', productId: 'FOOD036', userName: 'Trần Minh Khôi', rating: 4, comment: 'Bơ hass chín đều, không bị xơ, trộn cùng rau rocket thơm ngon.', createdAt: '2026-10-16T14:00:00.000Z' },
  { id: 'T-RV-082', productId: 'FOOD036', userName: 'Phạm Quang Huy', rating: 5, comment: 'Suất salad healthy hoàn hảo, protein từ trứng và chất béo tốt từ bơ.', createdAt: '2026-10-20T15:20:00.000Z' },
  { id: 'T-RV-083', productId: 'FOOD036', userName: 'Đặng Văn Dũng', rating: 4, comment: 'Giá vừa phải, bơ tươi không bị đen, hài lòng với chất lượng.', createdAt: '2026-10-24T16:40:00.000Z' },
  { id: 'T-RV-084', productId: 'FOOD036', userName: 'Lê Minh Tuấn', rating: 5, comment: 'Ăn salad bơ trứng cút buổi sáng thấy người nhẹ nhàng cả ngày.', createdAt: '2026-10-28T08:00:00.000Z' },

  // ── FOOD037 – Gỏi cuốn tôm thịt ─────────────────────────────────────
  { id: 'T-RV-085', productId: 'FOOD037', userName: 'Hoàng Thị Mai Linh', rating: 5, comment: 'Gỏi cuốn tươi ngon, tôm hồng đẹp nhìn thấu qua bánh tráng.', createdAt: '2026-10-04T09:00:00.000Z' },
  { id: 'T-RV-086', productId: 'FOOD037', userName: 'Nguyễn Thị Phương Linh', rating: 4, comment: 'Nhân tôm thịt đủ vị, thêm bún tươi và rau thơm rất cân bằng.', createdAt: '2026-10-08T10:20:00.000Z' },
  { id: 'T-RV-087', productId: 'FOOD037', userName: 'Vũ Thị Thanh Thúy', rating: 5, comment: 'Nước chấm tương hoisin đậu phộng sệt, chấm gỏi cuốn không thể ngon hơn.', createdAt: '2026-10-13T11:40:00.000Z' },
  { id: 'T-RV-088', productId: 'FOOD037', userName: 'Cao Xuân Phúc', rating: 4, comment: 'Cuốn chặt tay, không bị rã khi cầm, trình bày gọn gàng.', createdAt: '2026-10-17T13:00:00.000Z' },
  { id: 'T-RV-089', productId: 'FOOD037', userName: 'Trần Thị Ngọc Lan', rating: 5, comment: 'Tôm to sạch, thịt heo luộc không bị hôi, rau sống tươi xanh.', createdAt: '2026-10-21T14:20:00.000Z' },
  { id: 'T-RV-090', productId: 'FOOD037', userName: 'Phan Anh Khoa', rating: 4, comment: 'Món ăn nhẹ nhàng, phù hợp với người thích ăn uống thanh đạm.', createdAt: '2026-10-25T15:40:00.000Z' },
  { id: 'T-RV-091', productId: 'FOOD037', userName: 'Đinh Thị Hương Giang', rating: 5, comment: 'Gỏi cuốn ở đây sạch và tươi hơn nhiều nơi mình đã thử.', createdAt: '2026-10-29T17:00:00.000Z' },

  // ── FOOD038 – Phở cuốn thịt bò ───────────────────────────────────────
  { id: 'T-RV-092', productId: 'FOOD038', userName: 'Đỗ Việt Hùng', rating: 5, comment: 'Phở cuốn lạ miệng, bò tái mềm cuốn với bánh phở và rau thơm rất ngon.', createdAt: '2026-10-02T11:30:00.000Z' },
  { id: 'T-RV-093', productId: 'FOOD038', userName: 'Bùi Thành Nam', rating: 4, comment: 'Bánh phở mỏng, bò tươi, chấm nước mắm gừng là lý tưởng.', createdAt: '2026-10-06T12:50:00.000Z' },
  { id: 'T-RV-094', productId: 'FOOD038', userName: 'Võ Thị Thu Hà', rating: 5, comment: 'Sáng tạo khi cuốn phở thay vì ăn nước, giữ được vị bò tươi nguyên.', createdAt: '2026-10-11T14:10:00.000Z' },
  { id: 'T-RV-095', productId: 'FOOD038', userName: 'Nguyễn Hồng Nhung', rating: 4, comment: 'Hành lá và giá đỗ trong nhân tạo thêm độ giòn tươi ngon.', createdAt: '2026-10-15T15:30:00.000Z' },
  { id: 'T-RV-096', productId: 'FOOD038', userName: 'Lê Thị Bảo Châu', rating: 5, comment: 'Nước chấm pha chuẩn vị phở, không dùng tương bần mà dùng mắm gừng.', createdAt: '2026-10-19T16:50:00.000Z' },
  { id: 'T-RV-097', productId: 'FOOD038', userName: 'Trần Minh Khôi', rating: 3, comment: 'Hơi khó cuốn vì bánh phở ướt dễ rách, nhưng vị rất ngon.', createdAt: '2026-10-23T08:10:00.000Z' },
  { id: 'T-RV-098', productId: 'FOOD038', userName: 'Phạm Quang Huy', rating: 4, comment: 'Món ăn chơi thú vị, thích hợp dùng buổi trưa nhẹ.', createdAt: '2026-10-27T09:30:00.000Z' },

  // ── FOOD039 – Bì cuốn ────────────────────────────────────────────────
  { id: 'T-RV-099', productId: 'FOOD039', userName: 'Đặng Văn Dũng', rating: 5, comment: 'Bì heo trộn thính thơm, kết hợp bún tươi và rau sống rất đặc trưng.', createdAt: '2026-10-04T08:30:00.000Z' },
  { id: 'T-RV-100', productId: 'FOOD039', userName: 'Hoàng Thị Mai Linh', rating: 4, comment: 'Bì heo cắt mỏng đều, thính vàng thơm giòn, ăn rất quen miệng.', createdAt: '2026-10-08T09:50:00.000Z' },
  { id: 'T-RV-101', productId: 'FOOD039', userName: 'Nguyễn Thị Phương Linh', rating: 5, comment: 'Nước mắm pha chua ngọt chấm bì cuốn đúng kiểu miền Nam.', createdAt: '2026-10-13T11:10:00.000Z' },
  { id: 'T-RV-102', productId: 'FOOD039', userName: 'Vũ Thị Thanh Thúy', rating: 4, comment: 'Suất cuốn vừa đủ no, không quá nặng bụng.', createdAt: '2026-10-17T12:30:00.000Z' },
  { id: 'T-RV-103', productId: 'FOOD039', userName: 'Cao Xuân Phúc', rating: 5, comment: 'Bì giòn không bị ỉu, thính đủ vàng, nhân cuốn đủ vị.', createdAt: '2026-10-21T13:50:00.000Z' },
  { id: 'T-RV-104', productId: 'FOOD039', userName: 'Trần Thị Ngọc Lan', rating: 4, comment: 'Món này đúng vị Sài Gòn, nhớ về quê mỗi lần ăn.', createdAt: '2026-10-25T15:10:00.000Z' },
  { id: 'T-RV-105', productId: 'FOOD039', userName: 'Phan Anh Khoa', rating: 5, comment: 'Bánh tráng mỏng vừa phải, dễ cuốn và không bị rách.', createdAt: '2026-10-29T16:30:00.000Z' },

  // ── FOOD040 – Chả cá cuốn bánh tráng ─────────────────────────────────
  { id: 'T-RV-106', productId: 'FOOD040', userName: 'Đinh Thị Hương Giang', rating: 5, comment: 'Chả cá chiên vàng giòn, không bị tanh, cuốn với bún và rau thơm rất ngon.', createdAt: '2026-10-03T10:30:00.000Z' },
  { id: 'T-RV-107', productId: 'FOOD040', userName: 'Đỗ Việt Hùng', rating: 4, comment: 'Chả cá miền Trung, có vị nghệ nhẹ, cuốn bánh tráng khác hẳn chả cá Hà Nội.', createdAt: '2026-10-07T11:50:00.000Z' },
  { id: 'T-RV-108', productId: 'FOOD040', userName: 'Bùi Thành Nam', rating: 5, comment: 'Giòn bên ngoài, dai bên trong, chấm mắm gừng cực kỳ hợp vị.', createdAt: '2026-10-12T13:10:00.000Z' },
  { id: 'T-RV-109', productId: 'FOOD040', userName: 'Võ Thị Thu Hà', rating: 4, comment: 'Rau thơm đa dạng, thêm đậu phộng rang giã nhỏ rắc lên rất thơm.', createdAt: '2026-10-16T14:30:00.000Z' },
  { id: 'T-RV-110', productId: 'FOOD040', userName: 'Nguyễn Hồng Nhung', rating: 5, comment: 'Suất chả cá nhiều, cuốn được tám đến mười cuốn thoải mái.', createdAt: '2026-10-20T15:50:00.000Z' },
  { id: 'T-RV-111', productId: 'FOOD040', userName: 'Lê Thị Bảo Châu', rating: 4, comment: 'Màu vàng của nghệ trong chả cá trông rất bắt mắt.', createdAt: '2026-10-24T17:10:00.000Z' },
  { id: 'T-RV-112', productId: 'FOOD040', userName: 'Trần Minh Khôi', rating: 5, comment: 'Ăn một lần là ghiền, chả cá nướng thơm hơn chiên nhiều.', createdAt: '2026-10-28T09:30:00.000Z' },

  // ── FOOD041 – Bò tơ cuốn rau rừng ────────────────────────────────────
  { id: 'T-RV-113', productId: 'FOOD041', userName: 'Phạm Quang Huy', rating: 5, comment: 'Bò tơ non mềm ngọt, cuốn với rau rừng tươi thơm rất đặc sắc xứ miền núi.', createdAt: '2026-10-05T09:00:00.000Z' },
  { id: 'T-RV-114', productId: 'FOOD041', userName: 'Đặng Văn Dũng', rating: 4, comment: 'Rau rừng lạ miệng, thêm vị đắng nhẹ của lá bứa cân bằng vị bò.', createdAt: '2026-10-09T10:20:00.000Z' },
  { id: 'T-RV-115', productId: 'FOOD041', userName: 'Hoàng Thị Mai Linh', rating: 5, comment: 'Nước chấm muối ớt chanh đơn giản nhưng tôn vị bò tơ lên hẳn.', createdAt: '2026-10-14T11:40:00.000Z' },
  { id: 'T-RV-116', productId: 'FOOD041', userName: 'Nguyễn Thị Phương Linh', rating: 4, comment: 'Món này đặc sản vùng cao, hiếm thấy ở thành phố nên rất quý.', createdAt: '2026-10-18T13:00:00.000Z' },
  { id: 'T-RV-117', productId: 'FOOD041', userName: 'Vũ Thị Thanh Thúy', rating: 5, comment: 'Thịt bò tơ sạch, không bị mỡ thừa, ăn thanh nhẹ không ngán.', createdAt: '2026-10-22T14:20:00.000Z' },
  { id: 'T-RV-118', productId: 'FOOD041', userName: 'Cao Xuân Phúc', rating: 4, comment: 'Rau rừng tươi ngon, không bị héo khi nhận, giữ độ giòn tốt.', createdAt: '2026-10-26T15:40:00.000Z' },
  { id: 'T-RV-119', productId: 'FOOD041', userName: 'Trần Thị Ngọc Lan', rating: 5, comment: 'Trải nghiệm ăn bò tơ cuốn rau rừng như đang ngồi ở Tây Nguyên.', createdAt: '2026-10-30T17:00:00.000Z' },

  // ── FOOD042 – Tai heo cuốn bánh tráng ────────────────────────────────
  { id: 'T-RV-120', productId: 'FOOD042', userName: 'Phan Anh Khoa', rating: 5, comment: 'Tai heo luộc giòn sần sật, thái mỏng đều, cuốn bánh tráng là món nhậu tuyệt.', createdAt: '2026-10-02T18:00:00.000Z' },
  { id: 'T-RV-121', productId: 'FOOD042', userName: 'Đinh Thị Hương Giang', rating: 4, comment: 'Tai heo không bị hôi, luộc với sả và gừng thơm.', createdAt: '2026-10-06T19:20:00.000Z' },
  { id: 'T-RV-122', productId: 'FOOD042', userName: 'Đỗ Việt Hùng', rating: 5, comment: 'Chấm mắm tỏi ớt cuốn tai heo là combo không thể thiếu ngày cuối tuần.', createdAt: '2026-10-11T17:40:00.000Z' },
  { id: 'T-RV-123', productId: 'FOOD042', userName: 'Bùi Thành Nam', rating: 4, comment: 'Tai heo phần sụn giòn rất thích, thêm dưa leo và cà rốt ngâm giấm.', createdAt: '2026-10-15T18:00:00.000Z' },
  { id: 'T-RV-124', productId: 'FOOD042', userName: 'Võ Thị Thu Hà', rating: 5, comment: 'Phần rau sống kèm theo đa dạng, có cả húng quế và tía tô.', createdAt: '2026-10-19T16:20:00.000Z' },
  { id: 'T-RV-125', productId: 'FOOD042', userName: 'Nguyễn Hồng Nhung', rating: 3, comment: 'Hơi nhiều mỡ dưới tai nhưng sụn thì ngon, giòn.', createdAt: '2026-10-23T17:40:00.000Z' },
  { id: 'T-RV-126', productId: 'FOOD042', userName: 'Lê Thị Bảo Châu', rating: 4, comment: 'Món ăn kèm bia rất hợp, thịt sụn giòn không cứng.', createdAt: '2026-10-27T19:00:00.000Z' },

  // ── FOOD043 – Bánh tẻ ─────────────────────────────────────────────────
  { id: 'T-RV-127', productId: 'FOOD043', userName: 'Trần Minh Khôi', rating: 5, comment: 'Bánh tẻ Phú Thọ chính gốc, vỏ mỏng, nhân thịt mộc nhĩ thơm ngon.', createdAt: '2026-10-03T07:30:00.000Z' },
  { id: 'T-RV-128', productId: 'FOOD043', userName: 'Phạm Quang Huy', rating: 4, comment: 'Bánh dai dẻo, ăn kèm tương ớt hoặc nước mắm đều ngon.', createdAt: '2026-10-07T08:50:00.000Z' },
  { id: 'T-RV-129', productId: 'FOOD043', userName: 'Đặng Văn Dũng', rating: 5, comment: 'Nhân hành mỡ béo thơm, bánh lá dong xanh đẹp, mùi lá đặc trưng.', createdAt: '2026-10-12T10:10:00.000Z' },
  { id: 'T-RV-130', productId: 'FOOD043', userName: 'Hoàng Thị Mai Linh', rating: 4, comment: 'Ăn bánh tẻ nóng buổi sáng sớm, cảm giác rất quen thuộc miền Bắc.', createdAt: '2026-10-16T07:30:00.000Z' },
  { id: 'T-RV-131', productId: 'FOOD043', userName: 'Nguyễn Thị Phương Linh', rating: 5, comment: 'Cả nhà đều thích, bánh sạch không dùng phẩm màu hay hương liệu.', createdAt: '2026-10-20T09:00:00.000Z' },
  { id: 'T-RV-132', productId: 'FOOD043', userName: 'Vũ Thị Thanh Thúy', rating: 4, comment: 'Hai chiếc là đủ bữa sáng, giá không cao lắm.', createdAt: '2026-10-24T08:00:00.000Z' },
  { id: 'T-RV-133', productId: 'FOOD043', userName: 'Cao Xuân Phúc', rating: 5, comment: 'Bánh tẻ gợi nhớ làng quê miền Bắc, thương hiệu lâu đời đáng tin.', createdAt: '2026-10-28T07:00:00.000Z' },

  // ── FOOD044 – Bánh đúc nóng ───────────────────────────────────────────
  { id: 'T-RV-134', productId: 'FOOD044', userName: 'Trần Thị Ngọc Lan', rating: 5, comment: 'Bánh đúc nóng sốt thịt băm mộc nhĩ, ăn mùa đông cực kỳ ấm bụng.', createdAt: '2026-10-04T07:00:00.000Z' },
  { id: 'T-RV-135', productId: 'FOOD044', userName: 'Phan Anh Khoa', rating: 4, comment: 'Bánh mềm mịn, sốt thịt đậm vị, thêm hành phi lên trên rất thơm.', createdAt: '2026-10-08T08:20:00.000Z' },
  { id: 'T-RV-136', productId: 'FOOD044', userName: 'Đinh Thị Hương Giang', rating: 5, comment: 'Màu trắng đục đẹp, không bị vón cục, kết cấu bánh hoàn hảo.', createdAt: '2026-10-13T09:40:00.000Z' },
  { id: 'T-RV-137', productId: 'FOOD044', userName: 'Đỗ Việt Hùng', rating: 4, comment: 'Sốt tưới lên bánh vừa đủ, không bị loãng hay đặc quá.', createdAt: '2026-10-17T11:00:00.000Z' },
  { id: 'T-RV-138', productId: 'FOOD044', userName: 'Bùi Thành Nam', rating: 5, comment: 'Bánh đúc nóng thực sự ngon hơn nhiều so với bánh đúc lạnh.', createdAt: '2026-10-21T12:20:00.000Z' },
  { id: 'T-RV-139', productId: 'FOOD044', userName: 'Võ Thị Thu Hà', rating: 4, comment: 'Hành phi vàng giòn tăng mùi thơm đáng kể, không bị đắng.', createdAt: '2026-10-25T13:40:00.000Z' },
  { id: 'T-RV-140', productId: 'FOOD044', userName: 'Nguyễn Hồng Nhung', rating: 5, comment: 'Ăn sáng hoặc xế chiều đều hợp, nhẹ mà no lâu.', createdAt: '2026-10-29T15:00:00.000Z' },

  // ── FOOD045 – Bánh chưng ──────────────────────────────────────────────
  { id: 'T-RV-141', productId: 'FOOD045', userName: 'Lê Thị Bảo Châu', rating: 5, comment: 'Bánh chưng gói tay, nếp dẻo đậm đà, nhân đỗ thịt đủ vị truyền thống.', createdAt: '2026-10-02T08:00:00.000Z' },
  { id: 'T-RV-142', productId: 'FOOD045', userName: 'Trần Minh Khôi', rating: 4, comment: 'Bánh vuông đều, lá dong xanh tươi, luộc đủ giờ nên nếp rất dẻo.', createdAt: '2026-10-06T09:20:00.000Z' },
  { id: 'T-RV-143', productId: 'FOOD045', userName: 'Phạm Quang Huy', rating: 5, comment: 'Nhân thịt mỡ và đỗ xanh béo bùi, ăn với dưa hành muối rất chuẩn vị Tết.', createdAt: '2026-10-11T10:40:00.000Z' },
  { id: 'T-RV-144', productId: 'FOOD045', userName: 'Đặng Văn Dũng', rating: 4, comment: 'Hương lá dong thấm vào nếp rất đặc trưng, không lẫn vào đâu.', createdAt: '2026-10-15T12:00:00.000Z' },
  { id: 'T-RV-145', productId: 'FOOD045', userName: 'Hoàng Thị Mai Linh', rating: 5, comment: 'Rán trên chảo mỡ ăn với dưa hành là kiểu ăn bánh chưng ngon nhất.', createdAt: '2026-10-19T13:20:00.000Z' },
  { id: 'T-RV-146', productId: 'FOOD045', userName: 'Nguyễn Thị Phương Linh', rating: 4, comment: 'Bánh chưng ngày thường ăn cũng ngon như ngày Tết vậy.', createdAt: '2026-10-23T14:40:00.000Z' },
  { id: 'T-RV-147', productId: 'FOOD045', userName: 'Vũ Thị Thanh Thúy', rating: 5, comment: 'Nếp không bị sống, lá dong không bị rách, gói và luộc rất cẩn thận.', createdAt: '2026-10-27T16:00:00.000Z' },

  // ── FOOD046 – Bánh khọt ───────────────────────────────────────────────
  { id: 'T-RV-148', productId: 'FOOD046', userName: 'Cao Xuân Phúc', rating: 5, comment: 'Bánh khọt vỏ giòn, nhân tôm, rắc hành lá và dừa nạo lên trên rất ngon.', createdAt: '2026-10-04T11:00:00.000Z' },
  { id: 'T-RV-149', productId: 'FOOD046', userName: 'Trần Thị Ngọc Lan', rating: 4, comment: 'Đáy bánh giòn vàng, không bị dính khuôn, chín đều mặt trên.', createdAt: '2026-10-08T12:20:00.000Z' },
  { id: 'T-RV-150', productId: 'FOOD046', userName: 'Phan Anh Khoa', rating: 5, comment: 'Nước chấm chua ngọt kèm rau sống xà lách cuốn lại ăn với bánh khọt tuyệt vời.', createdAt: '2026-10-13T13:40:00.000Z' },
  { id: 'T-RV-151', productId: 'FOOD046', userName: 'Đinh Thị Hương Giang', rating: 4, comment: 'Tôm trong nhân tươi ngọt, không bị ướp quá nhiều gia vị.', createdAt: '2026-10-17T15:00:00.000Z' },
  { id: 'T-RV-152', productId: 'FOOD046', userName: 'Đỗ Việt Hùng', rating: 5, comment: 'Bánh khọt Vũng Tàu chính gốc, ngon y như ăn ở bãi biển.', createdAt: '2026-10-21T16:20:00.000Z' },
  { id: 'T-RV-153', productId: 'FOOD046', userName: 'Bùi Thành Nam', rating: 4, comment: 'Giòn dai hài hòa, hành phi rắc lên thêm mùi thơm đặc trưng.', createdAt: '2026-10-25T17:40:00.000Z' },
  { id: 'T-RV-154', productId: 'FOOD046', userName: 'Võ Thị Thu Hà', rating: 5, comment: 'Ăn bánh khọt nóng vừa ra khuôn mới ngon, không nên để nguội.', createdAt: '2026-10-29T11:00:00.000Z' },

  // ── FOOD047 – Bánh gối ────────────────────────────────────────────────
  { id: 'T-RV-155', productId: 'FOOD047', userName: 'Nguyễn Hồng Nhung', rating: 5, comment: 'Bánh gối vỏ giòn rụm, nhân miến thịt mộc nhĩ đầy, chấm nước dùng ngon.', createdAt: '2026-10-02T16:00:00.000Z' },
  { id: 'T-RV-156', productId: 'FOOD047', userName: 'Lê Thị Bảo Châu', rating: 4, comment: 'Vỏ bánh giòn không bị ngấm dầu, nhân đủ miến và thịt.', createdAt: '2026-10-06T17:20:00.000Z' },
  { id: 'T-RV-157', productId: 'FOOD047', userName: 'Trần Minh Khôi', rating: 5, comment: 'Bánh gối Hà Nội chính gốc, ăn kèm rau thơm và dưa cải chua.', createdAt: '2026-10-11T15:40:00.000Z' },
  { id: 'T-RV-158', productId: 'FOOD047', userName: 'Phạm Quang Huy', rating: 4, comment: 'Nước chấm thanh ngọt, không bị gắt, chấm bánh gối rất hợp.', createdAt: '2026-10-15T17:00:00.000Z' },
  { id: 'T-RV-159', productId: 'FOOD047', userName: 'Đặng Văn Dũng', rating: 5, comment: 'Hai chiếc bánh gối cho một suất vừa đủ no xế chiều.', createdAt: '2026-10-19T16:20:00.000Z' },
  { id: 'T-RV-160', productId: 'FOOD047', userName: 'Hoàng Thị Mai Linh', rating: 4, comment: 'Bánh chiên vàng đều, không bị cháy cạnh hay sống giữa.', createdAt: '2026-10-23T17:40:00.000Z' },
  { id: 'T-RV-161', productId: 'FOOD047', userName: 'Nguyễn Thị Phương Linh', rating: 5, comment: 'Nhân miến không bị bết, mộc nhĩ giòn dai thêm vào rất ngon.', createdAt: '2026-10-27T15:00:00.000Z' },

  // ── FOOD048 – Bánh hỏi ────────────────────────────────────────────────
  { id: 'T-RV-162', productId: 'FOOD048', userName: 'Vũ Thị Thanh Thúy', rating: 5, comment: 'Bánh hỏi sợi mỏng mềm mịn, rưới mỡ hành lên thơm nức mũi.', createdAt: '2026-10-03T08:00:00.000Z' },
  { id: 'T-RV-163', productId: 'FOOD048', userName: 'Cao Xuân Phúc', rating: 4, comment: 'Ăn kèm thịt nướng hoặc lòng heo cũng đều ngon, bánh không bị dính.', createdAt: '2026-10-07T09:20:00.000Z' },
  { id: 'T-RV-164', productId: 'FOOD048', userName: 'Trần Thị Ngọc Lan', rating: 5, comment: 'Mỡ hành xanh rải đều trên từng lớp bánh, nhìn đẹp ăn thơm.', createdAt: '2026-10-12T10:40:00.000Z' },
  { id: 'T-RV-165', productId: 'FOOD048', userName: 'Phan Anh Khoa', rating: 4, comment: 'Bánh hỏi Bình Định đúng kiểu, sợi nhỏ hơn so với bánh hỏi Phan Thiết.', createdAt: '2026-10-16T12:00:00.000Z' },
  { id: 'T-RV-166', productId: 'FOOD048', userName: 'Đinh Thị Hương Giang', rating: 5, comment: 'Mỡ hành được làm đúng tỷ lệ, không quá béo nhưng đủ thơm.', createdAt: '2026-10-20T13:20:00.000Z' },
  { id: 'T-RV-167', productId: 'FOOD048', userName: 'Đỗ Việt Hùng', rating: 4, comment: 'Bánh hỏi mua về nhà vẫn mềm, không bị khô hay cứng lại.', createdAt: '2026-10-24T14:40:00.000Z' },
  { id: 'T-RV-168', productId: 'FOOD048', userName: 'Bùi Thành Nam', rating: 5, comment: 'Sợi bánh đều nhau, không bị vón cục hay gãy vụn, chất lượng tốt.', createdAt: '2026-10-28T16:00:00.000Z' },

  // ── FOOD049 – Salad trái cây ──────────────────────────────────────────
  { id: 'T-RV-169', productId: 'FOOD049', userName: 'Võ Thị Thu Hà', rating: 5, comment: 'Trái cây tươi đa dạng, sốt sữa chua mật ong nhẹ nhàng rất phù hợp.', createdAt: '2026-10-04T14:00:00.000Z' },
  { id: 'T-RV-170', productId: 'FOOD049', userName: 'Nguyễn Hồng Nhung', rating: 4, comment: 'Dâu tây, nho, kiwi đủ màu sắc, nhìn thích mắt và ăn thanh mát.', createdAt: '2026-10-08T15:20:00.000Z' },
  { id: 'T-RV-171', productId: 'FOOD049', userName: 'Lê Thị Bảo Châu', rating: 5, comment: 'Trái cây chín đều, không bị xanh hay quá chín, chọn lọc kỹ lưỡng.', createdAt: '2026-10-13T16:40:00.000Z' },
  { id: 'T-RV-172', productId: 'FOOD049', userName: 'Trần Minh Khôi', rating: 4, comment: 'Sốt trộn không ngọt gắt, giúp trái cây tỏa vị tự nhiên.', createdAt: '2026-10-17T14:00:00.000Z' },
  { id: 'T-RV-173', productId: 'FOOD049', userName: 'Phạm Quang Huy', rating: 5, comment: 'Tráng miệng hoàn hảo sau bữa ăn chính, nhẹ và bổ.', createdAt: '2026-10-21T15:20:00.000Z' },
  { id: 'T-RV-174', productId: 'FOOD049', userName: 'Đặng Văn Dũng', rating: 4, comment: 'Suất salad to, nhiều trái cây hơn mình nghĩ, rất đáng tiền.', createdAt: '2026-10-25T16:40:00.000Z' },
  { id: 'T-RV-175', productId: 'FOOD049', userName: 'Hoàng Thị Mai Linh', rating: 5, comment: 'Giải nhiệt tốt, ăn buổi trưa nóng bức rất dễ chịu và mát lòng.', createdAt: '2026-10-29T13:00:00.000Z' },

  // ── FOOD050 – Salad ức gà ─────────────────────────────────────────────
  { id: 'T-RV-176', productId: 'FOOD050', userName: 'Nguyễn Thị Phương Linh', rating: 5, comment: 'Ức gà hấp mềm không bị xơ, trộn với rau xanh và sốt Caesar rất ngon.', createdAt: '2026-10-02T12:30:00.000Z' },
  { id: 'T-RV-177', productId: 'FOOD050', userName: 'Vũ Thị Thanh Thúy', rating: 4, comment: 'Protein cao, low-fat, ăn sau tập gym rất lý tưởng.', createdAt: '2026-10-06T13:50:00.000Z' },
  { id: 'T-RV-178', productId: 'FOOD050', userName: 'Cao Xuân Phúc', rating: 5, comment: 'Sốt Caesar tự làm đậm vị, không giống sốt đóng chai bán sẵn.', createdAt: '2026-10-11T15:10:00.000Z' },
  { id: 'T-RV-179', productId: 'FOOD050', userName: 'Trần Thị Ngọc Lan', rating: 4, comment: 'Gà không tanh, ướp đủ gia vị nhẹ, kết hợp rau tươi rất hài hòa.', createdAt: '2026-10-15T16:30:00.000Z' },
  { id: 'T-RV-180', productId: 'FOOD050', userName: 'Phan Anh Khoa', rating: 5, comment: 'Bánh mì nướng giòn cắt hạt lựu rắc lên salad thêm độ giòn thú vị.', createdAt: '2026-10-19T17:50:00.000Z' },
  { id: 'T-RV-181', productId: 'FOOD050', userName: 'Đinh Thị Hương Giang', rating: 4, comment: 'Suất salad no bụng mà không lo ngán, phù hợp ăn trưa hằng ngày.', createdAt: '2026-10-23T12:10:00.000Z' },
  { id: 'T-RV-182', productId: 'FOOD050', userName: 'Đỗ Việt Hùng', rating: 5, comment: 'Gà hấp bảo toàn dinh dưỡng, không bị mất chất như chiên xào.', createdAt: '2026-10-27T13:30:00.000Z' },

  // ── FOOD051 – Salad nui trộn ──────────────────────────────────────────
  { id: 'T-RV-183', productId: 'FOOD051', userName: 'Bùi Thành Nam', rating: 5, comment: 'Nui luộc vừa chín, trộn với rau củ màu sắc đẹp và sốt dầu giấm.', createdAt: '2026-10-03T12:00:00.000Z' },
  { id: 'T-RV-184', productId: 'FOOD051', userName: 'Võ Thị Thu Hà', rating: 4, comment: 'Có thêm oliu đen và phô mai bào, vị rất kiểu Ý nhưng phù hợp người Việt.', createdAt: '2026-10-07T13:20:00.000Z' },
  { id: 'T-RV-185', productId: 'FOOD051', userName: 'Nguyễn Hồng Nhung', rating: 5, comment: 'Sốt vinaigrette nhẹ nhàng không lấn át vị nui và rau củ.', createdAt: '2026-10-12T14:40:00.000Z' },
  { id: 'T-RV-186', productId: 'FOOD051', userName: 'Lê Thị Bảo Châu', rating: 4, comment: 'No lâu hơn salad rau thông thường vì có nui, giá trị năng lượng tốt.', createdAt: '2026-10-16T16:00:00.000Z' },
  { id: 'T-RV-187', productId: 'FOOD051', userName: 'Trần Minh Khôi', rating: 5, comment: 'Màu sắc đa dạng: đỏ cà chua, xanh rau, vàng ngô, nhìn thích mắt.', createdAt: '2026-10-20T17:20:00.000Z' },
  { id: 'T-RV-188', productId: 'FOOD051', userName: 'Phạm Quang Huy', rating: 4, comment: 'Suất vừa đủ, không quá nhiều dầu sốt, ăn không bị ngấy.', createdAt: '2026-10-24T12:40:00.000Z' },
  { id: 'T-RV-189', productId: 'FOOD051', userName: 'Đặng Văn Dũng', rating: 5, comment: 'Nui giữ được độ dai sau khi trộn, không bị nhũn hay nát.', createdAt: '2026-10-28T14:00:00.000Z' },

  // ── FOOD052 – Salad cải kale ──────────────────────────────────────────
  { id: 'T-RV-190', productId: 'FOOD052', userName: 'Hoàng Thị Mai Linh', rating: 5, comment: 'Cải kale massage với dầu ô liu mềm hơn hẳn, không bị đắng.', createdAt: '2026-10-04T13:00:00.000Z' },
  { id: 'T-RV-191', productId: 'FOOD052', userName: 'Nguyễn Thị Phương Linh', rating: 4, comment: 'Giàu vitamin K và chất xơ, ăn thường xuyên tốt cho sức khỏe.', createdAt: '2026-10-08T14:20:00.000Z' },
  { id: 'T-RV-192', productId: 'FOOD052', userName: 'Vũ Thị Thanh Thúy', rating: 5, comment: 'Thêm hạt hướng dương rang giòn tạo độ bùi, kết hợp cực kỳ hay.', createdAt: '2026-10-13T15:40:00.000Z' },
  { id: 'T-RV-193', productId: 'FOOD052', userName: 'Cao Xuân Phúc', rating: 4, comment: 'Sốt chanh tỏi nhẹ, không bị gắt, hợp với vị đắng nhẹ của kale.', createdAt: '2026-10-17T17:00:00.000Z' },
  { id: 'T-RV-194', productId: 'FOOD052', userName: 'Trần Thị Ngọc Lan', rating: 5, comment: 'Siêu thực phẩm làm salad, cải kale tươi không bị héo.', createdAt: '2026-10-21T12:20:00.000Z' },
  { id: 'T-RV-195', productId: 'FOOD052', userName: 'Phan Anh Khoa', rating: 4, comment: 'Kale sau khi massage không còn dai và đắng như ăn sống, rất ngon.', createdAt: '2026-10-25T13:40:00.000Z' },
  { id: 'T-RV-196', productId: 'FOOD052', userName: 'Đinh Thị Hương Giang', rating: 5, comment: 'Thêm quả việt quất và hạt bí, nhiều lớp vị và kết cấu trong một đĩa.', createdAt: '2026-10-29T15:00:00.000Z' },

  // ── FOOD053 – Salad bắp cải tím ───────────────────────────────────────
  { id: 'T-RV-197', productId: 'FOOD053', userName: 'Đỗ Việt Hùng', rating: 5, comment: 'Bắp cải tím giòn tươi, màu tím đẹp, trộn với sốt mù tạt mật ong rất lạ.', createdAt: '2026-10-02T14:30:00.000Z' },
  { id: 'T-RV-198', productId: 'FOOD053', userName: 'Bùi Thành Nam', rating: 4, comment: 'Bắp cải thái mỏng đều, không quá to, ăn cùng táo xanh chua ngọt rất ngon.', createdAt: '2026-10-06T15:50:00.000Z' },
  { id: 'T-RV-199', productId: 'FOOD053', userName: 'Võ Thị Thu Hà', rating: 5, comment: 'Thêm hạt mè rang rắc lên, mùi thơm hạt mè quyện với sốt rất đặc biệt.', createdAt: '2026-10-11T17:10:00.000Z' },
  { id: 'T-RV-200', productId: 'FOOD053', userName: 'Nguyễn Hồng Nhung', rating: 4, comment: 'Giàu anthocyanin, màu tím tự nhiên, ăn vừa ngon vừa đẹp.', createdAt: '2026-10-15T12:30:00.000Z' },
  { id: 'T-RV-201', productId: 'FOOD053', userName: 'Lê Thị Bảo Châu', rating: 5, comment: 'Sốt vinaigrette mù tạt tạo vị cay nhẹ rất hài hòa với bắp cải tím.', createdAt: '2026-10-19T13:50:00.000Z' },
  { id: 'T-RV-202', productId: 'FOOD053', userName: 'Trần Minh Khôi', rating: 4, comment: 'Trộn thêm hành tây đỏ ngâm giấm, vị chua nhẹ tạo chiều sâu.', createdAt: '2026-10-23T15:10:00.000Z' },
  { id: 'T-RV-203', productId: 'FOOD053', userName: 'Phạm Quang Huy', rating: 5, comment: 'Màu sắc đĩa salad đẹp không thua gì nhà hàng tây, rất ấn tượng.', createdAt: '2026-10-27T16:30:00.000Z' },

  // ── FOOD054 – Salad cơm gạo lứt ──────────────────────────────────────
  { id: 'T-RV-204', productId: 'FOOD054', userName: 'Đặng Văn Dũng', rating: 5, comment: 'Gạo lứt nấu dẻo vừa phải, trộn với rau củ và sốt miso rất lạ miệng.', createdAt: '2026-10-03T13:30:00.000Z' },
  { id: 'T-RV-205', productId: 'FOOD054', userName: 'Hoàng Thị Mai Linh', rating: 4, comment: 'Gạo lứt giàu chất xơ hơn gạo trắng, ăn no lâu và tốt cho tiêu hóa.', createdAt: '2026-10-07T14:50:00.000Z' },
  { id: 'T-RV-206', productId: 'FOOD054', userName: 'Nguyễn Thị Phương Linh', rating: 5, comment: 'Sốt miso tương bần nhẹ nhàng, thêm edamame và cà rốt bào sợi rất ngon.', createdAt: '2026-10-12T16:10:00.000Z' },
  { id: 'T-RV-207', productId: 'FOOD054', userName: 'Vũ Thị Thanh Thúy', rating: 4, comment: 'Món này đúng kiểu detox bowl, ăn thấy người nhẹ và tỉnh táo hơn.', createdAt: '2026-10-16T17:30:00.000Z' },
  { id: 'T-RV-208', productId: 'FOOD054', userName: 'Cao Xuân Phúc', rating: 5, comment: 'Rắc thêm hạt quinoa rang, giòn thơm, nâng tầm chất lượng bát salad.', createdAt: '2026-10-20T12:50:00.000Z' },
  { id: 'T-RV-209', productId: 'FOOD054', userName: 'Trần Thị Ngọc Lan', rating: 4, comment: 'Gạo lứt không bị cứng, nấu đúng kỹ thuật nên hạt vẫn tơi.', createdAt: '2026-10-24T14:10:00.000Z' },
  { id: 'T-RV-210', productId: 'FOOD054', userName: 'Phan Anh Khoa', rating: 5, comment: 'Bát salad gạo lứt lành mạnh nhất mình từng ăn, sẽ đặt lại thường xuyên.', createdAt: '2026-10-28T15:30:00.000Z' },
]

export function getSampleReviews(productId: string) {
  return sampleReviews.filter(
    (review) => review.productId === productId
  )
}
