import assert from 'node:assert/strict'
import { after, before, test } from 'node:test'
import { createServer } from 'vite'

function createMemoryStorage() {
  const items = new Map()
  return {
    getItem: (key) => items.get(key) ?? null,
    setItem: (key, value) => items.set(key, value),
  }
}

let server, createAppStore, clearCart, cartKey, catalog, demoCatalog, authoritativeCatalog
before(async () => {
  server = await createServer({ server: { middlewareMode: true, watch: null } })
  const storeModule = await server.ssrLoadModule('/src/app/store.ts')
  const cartModule = await server.ssrLoadModule('/src/features/cart/cartSlice.ts')
  const storageModule = await server.ssrLoadModule('/src/features/cart/cartStorage.ts')
  createAppStore = storeModule.createAppStore
  clearCart = cartModule.clearCart
  cartKey = storageModule.getCartStorageKey(null)
  catalog = await server.ssrLoadModule('/src/services/catalogService.ts')
  demoCatalog = await server.ssrLoadModule('/src/services/demoCatalogSource.ts')
  // Nguồn catalog thật của ứng dụng (API/db.json, hiện 102 món).
  authoritativeCatalog = await catalog.getCatalog()
})
after(async () => { await server?.close() })

const productId = 'local:550e8400-e29b-41d4-a716-446655440001'
const cart = { version: 1, items: [{ productId, quantity: 2 }] }

/** Model giỏ đã mở rộng (itemId, selectedOptionIds, voucherCode) — so khớp theo trường cốt lõi. */
function cartItemShape(items) {
  return items.map(({ productId, quantity }) => ({ productId, quantity }))
}

test('cart is restored on a fresh store, and clearing persists', () => {
  const storage = createMemoryStorage()
  storage.setItem(cartKey, JSON.stringify(cart))
  const first = createAppStore(storage)
  assert.deepEqual(cartItemShape(first.getState().cart.items), cart.items)
  assert.deepEqual(cartItemShape(createAppStore(storage).getState().cart.items), cart.items)
  first.dispatch(clearCart())
  assert.deepEqual(createAppStore(storage).getState().cart.items, [])
})

test('invalid cart payloads reset to a usable empty cart', () => {
  const storage = createMemoryStorage()
  assert.deepEqual(createAppStore(storage).getState().cart.items, [])
  const invalidCarts = [
    '{broken', 'null', JSON.stringify({ ...cart, version: 2 }),
    JSON.stringify({ ...cart, items: [...cart.items, ...cart.items] }),
    JSON.stringify({ ...cart, items: [{ productId, quantity: 0 }] }),
  ]
  for (const raw of invalidCarts) {
    storage.setItem(cartKey, raw)
    assert.deepEqual(createAppStore(storage).getState().cart.items, [])
    const persisted = JSON.parse(storage.getItem(cartKey))
    assert.deepEqual(persisted, { version: 1, items: [], voucherCode: persisted.voucherCode })
  }
})

test('blocked storage leaves Redux and the catalog usable', async () => {
  const blocked = {
    getItem() { throw new Error('access denied') },
    setItem() { throw new Error('quota exceeded') },
  }
  const store = createAppStore(blocked)
  store.dispatch(clearCart())
  assert.deepEqual(store.getState().cart.items, [])
  assert.equal((await catalog.getCatalog(blocked)).length, authoritativeCatalog.length)
})

test('bad, stale or edited demo caches are rebuilt from the authoritative seed', async () => {
  // Cơ chế cache seed 20 món nằm ở demoCatalogSource; kiểm thử trực tiếp
  // module đó thay vì giả lập logic trong bài test.
  const storage = createMemoryStorage()
  const key = demoCatalog.CATALOG_CACHE_KEY
  const seed = await demoCatalog.loadDemoCatalog(storage)
  const edited = structuredClone(seed)
  edited[0].price = 1
  const invalidCaches = [
    '{broken',
    JSON.stringify({ version: 'old', products: seed }),
    JSON.stringify({ version: demoCatalog.CATALOG_VERSION, products: [] }),
    JSON.stringify({ version: demoCatalog.CATALOG_VERSION, products: edited }),
  ]
  for (const raw of invalidCaches) {
    storage.setItem(key, raw)
    assert.deepEqual(await demoCatalog.loadDemoCatalog(storage), seed)
    assert.deepEqual(JSON.parse(storage.getItem(key)), { version: demoCatalog.CATALOG_VERSION, products: seed })
  }
  const cached = await demoCatalog.loadDemoCatalog(storage)
  cached[0].ingredients.push('new ingredient')
  assert.deepEqual(await demoCatalog.loadDemoCatalog(storage), seed)
})

test('independent storage keeps carts separate and catalog data identical', async () => {
  const left = createMemoryStorage()
  const right = createMemoryStorage()
  left.setItem(cartKey, JSON.stringify(cart))
  assert.deepEqual(cartItemShape(createAppStore(left).getState().cart.items), cart.items)
  assert.deepEqual(createAppStore(right).getState().cart.items, [])
  assert.deepEqual(await catalog.getCatalog(left), await catalog.getCatalog(right))
})
