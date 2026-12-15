import assert from 'node:assert/strict'
import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createServer } from 'vite'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const read = (path) => JSON.parse(readFileSync(resolve(root, path), 'utf8').replace(/^\uFEFF/, ''))
const db = read('db.json')
const products = new Map(db.products.map((product) => [product.id, product]))
const groups = new Map(read('src/data/optionGroups.json').map((group) => [group.id, group]))
const options = new Map(read('src/data/options.json').map((option) => [option.id, option]))
const vouchers = new Map(read('src/data/vouchers.json').map((voucher) => [voucher.code, voucher]))
const checking = process.argv.includes('--check')
const unique = (values) => new Set(values).size === values.length
assert.ok(unique(db.products.map((product) => product.id)), 'ID sản phẩm bị trùng')
assert.ok(unique(db.categories.map((category) => category.id)), 'ID danh mục bị trùng')
assert.equal(db.products.length, 102, 'Product Tags V1.3: cần đủ 102 sản phẩm')
const tagCounts = { hot: 0, new: 0, unavailable: 0, normal: 0 }
for (const product of db.products) {
  assert.ok(db.categories.some((category) => category.id === product.categoryId && category.name === product.category), `${product.id}: sai danh mục`)
  for (const flag of ['isAvailable', 'isHot', 'isNew']) {
    assert.equal(typeof product[flag], 'boolean', `${product.id}: ${flag} phải là Boolean`)
  }
  assert.ok(!(product.isHot && product.isNew), `${product.id}: không được vừa HOT vừa NEW`)
  assert.ok(product.isAvailable || (!product.isHot && !product.isNew), `${product.id}: HOT/NEW phải còn hàng`)
  assert.ok(Number.isFinite(product.price) && product.price > 0, `${product.id}: giá gốc phải lớn hơn 0`)
  const tag = !product.isAvailable ? 'unavailable' : product.isHot ? 'hot' : product.isNew ? 'new' : 'normal'
  tagCounts[tag]++
}
assert.deepEqual(tagCounts, { hot: 12, new: 8, unavailable: 6, normal: 76 }, 'Product Tags V1.3: sai số lượng của một hoặc nhiều nhóm')
for (const [collection, source] of [['optionGroups', groups], ['options', options]]) {
  assert.equal(source.size, read(`src/data/${collection}.json`).length, `${collection}: ID giao diện bị trùng`)
  const api = new Map(db[collection].map((item) => [item.id, item]))
  assert.equal(api.size, db[collection].length, `${collection}: ID API bị trùng`)
  for (const [id, item] of source) {
    if (api.has(id)) assert.deepEqual(api.get(id), item, `${id}: API và giao diện khác nhau`)
    else {
      assert.ok(!checking, `${id}: chạy npm run data:sync để bổ sung tùy chọn vào API`)
      api.set(id, item)
    }
  }
  for (const [id, item] of api) assert.deepEqual(item, source.get(id), `${id}: tùy chọn API chưa có trong giao diện`)
  db[collection] = [...api.values()]
}
for (const group of groups.values()) assert.ok(products.has(group.productId), `${group.id}: sản phẩm không tồn tại`)
for (const option of options.values()) assert.ok(groups.has(option.groupId), `${option.id}: nhóm không tồn tại`)
const owners = ['person1', 'person2', 'person3']
const dataSets = owners.map((owner) => read(`src/data/demo/${owner}.json`))
const allProductIds = new Set()
const allReviewIds = new Set()
const allTemplateIds = new Set()
const allComments = new Set()
const stats = new Map()
let orders = 0
const validDate = (value) => typeof value === 'string' && Number.isFinite(Date.parse(value)) && Date.parse(value) <= Date.now()

for (const [index, data] of dataSets.entries()) {
  assert.equal(data.owner, owners[index])
  assert.ok(Number.isSafeInteger(data.version) && data.version > 0)
  assert.equal(typeof data.enabled, 'boolean')
  assert.ok(unique(data.productIds), `${data.owner}: productIds trùng`)
  for (const id of data.productIds) {
    assert.ok(products.has(id), `Không có sản phẩm ${id}`)
    assert.ok(!allProductIds.has(id), `Hai người cùng phụ trách ${id}`)
    allProductIds.add(id)
  }
  if (!data.enabled) {
    continue
  }
  const ownIds = new Set(data.productIds)
  assert.equal(data.productStats.length, ownIds.size)
  for (const stat of data.productStats) {
    assert.ok(ownIds.has(stat.productId) && !stats.has(stat.productId))
    assert.ok(Number.isSafeInteger(stat.baseSoldCount) && stat.baseSoldCount > 0)
    assert.equal(products.get(stat.productId).baseReviewCount ?? 0, 0, `${stat.productId}: không cộng hai lần đánh giá`)
    stats.set(stat.productId, stat.baseSoldCount)
  }
  const seed = { source: 'lunchgo-demo', owner: data.owner, version: data.version }
  const perProduct = new Map(data.productIds.map((id) => [id, 0]))
  const authors = new Map(data.productIds.map((id) => [id, new Set()]))
  for (const review of data.reviews) {
    assert.ok(ownIds.has(review.productId) && !allReviewIds.has(review.id))
    assert.ok(typeof review.id === 'string' && review.id.startsWith(`DEMO-P${index + 1}-REVIEW-`))
    assert.deepEqual(review.demoSeed, seed)
    assert.ok(Number.isInteger(review.rating) && review.rating >= 1 && review.rating <= 5)
    assert.ok(typeof review.userName === 'string' && review.userName.trim().length > 2 && !/khách hàng mẫu|người đánh giá\s*\d/i.test(review.userName))
    assert.ok(typeof review.comment === 'string' && review.comment.trim().length > 0 && review.comment.length <= 500, `${review.id}: nhận xét trống hoặc quá dài`)
    const commentKey = JSON.stringify([review.productId, review.comment.trim()])
    assert.ok(!allComments.has(commentKey), `${review.id}: nhận xét bị lặp trong cùng sản phẩm`)
    allComments.add(commentKey)
    assert.ok(!authors.get(review.productId).has(review.userName), `${review.productId}: tên tác giả bị lặp`)
    authors.get(review.productId).add(review.userName)
    assert.ok(validDate(review.createdAt), `${review.id}: ngày đánh giá không hợp lệ`)
    perProduct.set(review.productId, perProduct.get(review.productId) + 1)
    allReviewIds.add(review.id)
  }
  assert.ok([...perProduct.values()].every((count) => count >= 5 && count <= 8), `${data.owner}: cần 5–8 nhận xét/món`)
  assert.equal(data.orders.length, 6)
  const statuses = { placed: 0, completed: 0, cancelled: 0 }
  for (const order of data.orders) {
    assert.ok(typeof order.templateId === 'string' && /^[A-Z0-9][A-Z0-9_-]*$/i.test(order.templateId), `${data.owner}: templateId rỗng hoặc sai định dạng`)
    const key = `${data.owner}:${order.templateId}`
    assert.ok(!allTemplateIds.has(key)); allTemplateIds.add(key)
    assert.deepEqual(order.demoSeed, seed)
    assert.ok(Object.hasOwn(statuses, order.status)); statuses[order.status]++
    assert.ok(validDate(order.createdAt))
    if (order.status === 'completed') assert.ok(validDate(order.completedAt) && Date.parse(order.completedAt) >= Date.parse(order.createdAt))
    else assert.equal(order.completedAt, undefined)
    if (order.status === 'cancelled') assert.ok(validDate(order.cancelledAt) && Date.parse(order.cancelledAt) >= Date.parse(order.createdAt))
    else assert.equal(order.cancelledAt, undefined)
    assert.equal(order.paymentMethod, 'cod')
    assert.ok(typeof order.deliveryAddress === 'string' && order.deliveryAddress.trim().length > 10 && order.items.length > 0)
    assert.ok(order.useAccountAddress === undefined || typeof order.useAccountAddress === 'boolean')
    assert.ok(order.note === undefined || (typeof order.note === 'string' && order.note.length <= 500))
    assert.ok(unique(order.items.map((item) => item.itemId)))
    for (const item of order.items) {
      assert.ok(typeof item.itemId === 'string' && item.itemId.trim().length > 0)
      assert.ok(ownIds.has(item.productId))
      const product = products.get(item.productId)
      assert.equal(item.productName, product.name)
      assert.ok(Number.isSafeInteger(item.quantity) && item.quantity > 0)
      assert.ok(unique(item.selectedOptions.map((option) => option.id)))
      for (const option of item.selectedOptions) {
        const actual = options.get(option.id)
        assert.ok(actual?.isActive && groups.get(actual.groupId)?.productId === item.productId)
        assert.deepEqual(option, { id: actual.id, name: actual.name, additionalPrice: actual.additionalPrice })
      }
      for (const group of groups.values()) {
        if (group.productId !== item.productId) continue
        const count = item.selectedOptions.filter((option) => options.get(option.id).groupId === group.id).length
        assert.ok(count >= Math.max(group.minSelection, group.isRequired ? 1 : 0) && count <= group.maxSelection)
      }
      assert.equal(item.unitPrice, product.price + item.selectedOptions.reduce((sum, option) => sum + option.additionalPrice, 0))
      assert.equal(item.lineTotal, item.unitPrice * item.quantity)
    }
    assert.equal(order.subtotal, order.items.reduce((sum, item) => sum + item.lineTotal, 0))
    assert.ok(Number.isFinite(order.discount) && order.discount >= 0 && order.discount <= order.subtotal)
    if (order.voucherCode !== null) {
      assert.equal(typeof order.voucherCode, 'string')
      const voucher = vouchers.get(order.voucherCode)
      assert.ok(voucher?.isActive, `${order.templateId}: voucher không tồn tại hoặc ngừng hoạt động`)
      assert.ok(order.subtotal >= voucher.minOrderValue, `${order.templateId}: chưa đủ giá trị tối thiểu của voucher`)
      const raw = voucher.type === 'PERCENT' ? Math.floor(order.subtotal * voucher.value / 100) : voucher.value
      const capped = voucher.type === 'PERCENT' ? Math.min(raw, voucher.maxDiscount ?? Infinity) : raw
      const discount = Math.max(0, Math.min(capped, order.subtotal))
      assert.equal(order.discount, discount, `${order.templateId}: tiền giảm không đúng voucher`)
    } else assert.equal(order.discount, 0, `${order.templateId}: có giảm giá nhưng thiếu mã voucher`)
    assert.equal(order.total, order.subtotal - order.discount)
  }
  assert.deepEqual(statuses, { placed: 2, completed: 3, cancelled: 1 })
  for (const [version, states] of Object.entries(data.legacyOrderStates ?? {})) {
    assert.ok(/^\d+$/.test(version) && Number(version) < data.version, `${data.owner}: phiên bản lịch sử không hợp lệ`)
    assert.ok(typeof states === 'object' && states !== null && Object.keys(states).length > 0)
    for (const [id, status] of Object.entries(states)) {
      assert.ok(/^[A-Z0-9][A-Z0-9_-]*$/i.test(id) && Object.hasOwn(statuses, status))
    }
  }
  orders += data.orders.length
}
assert.equal(allProductIds.size, products.size, 'Danh sách phân công phải bao phủ catalog')

// Đọc đúng các nguồn TypeScript mà giao diện đang dùng, bao gồm dữ liệu Người 3.
// Middleware mode không mở cổng và luôn đóng server sau khi nạp module.
const server = await createServer({
  configFile: false,
  root,
  resolve: { alias: { '@': resolve(root, 'src') } },
  server: { middlewareMode: true, watch: null },
  appType: 'custom',
  logLevel: 'error',
})
let sharedReviews
let legacyOrders
try {
  const productModel = await server.ssrLoadModule('/src/models/product.ts')
  assert.equal(productModel.NEW_DISCOUNT_PERCENT, 20, 'NEW_DISCOUNT_PERCENT phải là 20; không lưu giá sau giảm vào dataset')
  const reviewModule = await server.ssrLoadModule('/src/data/sampleReviews.ts')
  const orderModule = await server.ssrLoadModule('/src/data/sampleOrders.ts')
  const pickupModule = await server.ssrLoadModule('/src/features/pickup/index.ts')
  const deliveryModule = await server.ssrLoadModule('/src/features/delivery/index.ts')
  const orderValidation = await server.ssrLoadModule('/src/features/orders/orderValidation.ts')
  assert.ok(Array.isArray(db.pickupSlots) && db.pickupSlots.every(pickupModule.isPickupSlot), 'Khung giờ nhận món không hợp lệ')
  assert.ok(unique(db.pickupSlots.map((slot) => slot.id)), 'ID khung giờ nhận món bị trùng')
  assert.ok(Array.isArray(db.pickupRules) && db.pickupRules.length === 1 && pickupModule.isPickupRules(db.pickupRules[0]), 'Quy tắc phải là 20 phần FOOD/ngày/khung giờ')
  assert.ok(Array.isArray(db.deliverySettings) && db.deliverySettings.length === 1 && deliveryModule.isDeliverySettings(db.deliverySettings[0]), 'Cấu hình khoảng ETA Delivery không hợp lệ')
  for (const order of db.orders) {
    assert.ok(orderValidation.isValidOrder(order), `${order.orderId ?? 'orders'}: cấu trúc đơn API không hợp lệ`)
    if (orderValidation.getOrderFulfillmentType(order) !== 'pickup') continue
    assert.ok(db.pickupSlots.some((slot) => slot.id === order.pickupSlotId), `${order.orderId}: sai khung giờ nhận`)
    assert.equal(order.mealCount, pickupModule.calculateMealCount(order.items, db.products), `${order.orderId}: sai số phần FOOD`)
  }
  sharedReviews = reviewModule.sampleReviews
  legacyOrders = orderModule.buildSampleOrders(1)
} finally {
  await server.close()
}
assert.ok(unique(sharedReviews.map((review) => review.id)), 'ID nhận xét dùng chung bị trùng')
const reviewCounts = new Map(db.products.map((product) => [product.id, 0]))
for (const review of sharedReviews) {
  assert.ok(products.has(review.productId), `${review.id}: sản phẩm không tồn tại`)
  assert.ok(Number.isInteger(review.rating) && review.rating >= 1 && review.rating <= 5, `${review.id}: sai số sao`)
  assert.ok(typeof review.userName === 'string' && review.userName.trim().length > 2 && !/khách hàng mẫu|người đánh giá\s*\d/i.test(review.userName), `${review.id}: sai tên tác giả`)
  assert.ok(typeof review.comment === 'string' && review.comment.trim().length > 0 && review.comment.length <= 500, `${review.id}: sai nội dung nhận xét`)
  assert.ok(validDate(review.createdAt), `${review.id}: ngày không hợp lệ`)
  reviewCounts.set(review.productId, reviewCounts.get(review.productId) + 1)
}
for (const [id, count] of reviewCounts) assert.ok(count >= 5 && count <= 8, `${id}: cần 5–8 nhận xét chi tiết`)
const legacyOwner = dataSets.find((data) => data.owner === 'person3')
assert.ok(!legacyOwner.enabled, 'Người 3 đang dùng sampleOrders/sampleReviews; không bật thêm bộ JSON gây trùng dữ liệu')
const legacyIds = new Set(legacyOwner.productIds)
for (const review of sharedReviews.filter((review) => !allReviewIds.has(review.id))) {
  assert.ok(legacyIds.has(review.productId), `${review.id}: nhận xét ngoài phạm vi Người 3`)
}
for (const product of db.products.filter((product) => legacyIds.has(product.id))) {
  assert.ok(Number.isSafeInteger(product.baseSoldCount) && product.baseSoldCount > 0, `${product.id}: thiếu lượt mua nền`)
}
assert.equal(legacyOrders.length, 6)
assert.ok(unique(legacyOrders.map((order) => order.orderId)), 'ID đơn Người 3 bị trùng')
const legacyStatuses = { placed: 0, completed: 0, cancelled: 0 }
for (const order of legacyOrders) {
  assert.ok(Object.hasOwn(legacyStatuses, order.status))
  legacyStatuses[order.status]++
  assert.ok(validDate(order.createdAt))
  assert.ok(unique(order.items.map((item) => item.itemId)))
  for (const item of order.items) {
    const product = products.get(item.productId)
    assert.ok(legacyIds.has(item.productId), `${order.orderId}: sản phẩm ngoài phạm vi Người 3`)
    assert.equal(item.productName, product.name, `${order.orderId}: sai tên món ${item.productId}`)
    assert.ok(Number.isSafeInteger(item.quantity) && item.quantity > 0)
    assert.equal(item.unitPrice, product.price + item.selectedOptions.reduce((sum, option) => sum + option.additionalPrice, 0))
    assert.equal(item.lineTotal, item.unitPrice * item.quantity)
  }
  assert.equal(order.subtotal, order.items.reduce((sum, item) => sum + item.lineTotal, 0))
  assert.equal(order.total, order.subtotal - order.discount)
}
assert.deepEqual(legacyStatuses, { placed: 2, completed: 3, cancelled: 1 })

if (checking) {
  for (const [id, sold] of stats) assert.equal(products.get(id).baseSoldCount, sold, `${id}: chạy npm run data:sync để cập nhật lượt mua nền`)
} else {
  for (const [id, sold] of stats) products.get(id).baseSoldCount = sold
  const file = resolve(root, 'db.json')
  const original = readFileSync(file, 'utf8')
  const newline = original.includes('\r\n') ? '\r\n' : '\n'
  writeFileSync(file, `${JSON.stringify(db, null, 2)}\n`.replace(/\n/g, newline))
}
console.log(`Đạt Product Tags V1.3: ${tagCounts.hot} HOT, ${tagCounts.new} NEW (giảm 20% theo cấu hình chung), ${tagCounts.unavailable} hết hàng, ${tagCounts.normal} thông thường; không trùng nhóm.`)
console.log(`Đạt: ${products.size} sản phẩm, ${sharedReviews.length} nhận xét chi tiết, ${orders + legacyOrders.length} đơn/tài khoản; ${groups.size} nhóm và ${options.size} tùy chọn khớp API/giao diện. Người 3 tích hợp qua sampleReviews/sampleOrders.`)
