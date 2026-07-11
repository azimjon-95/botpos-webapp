// src/lib/api.js — WebApp API client
const BASE = import.meta.env.VITE_API_URL || ''
const _cache = new Map()

export async function fetchWithCache(url, ttl = 60_000) {
  const hit = _cache.get(url)
  if (hit && Date.now() - hit.ts < ttl) return hit.data
  const res = await fetch(`${BASE}${url}`, { signal: AbortSignal.timeout(8000) })
  if (!res.ok) throw new Error('Server xatosi: ' + res.status)
  const data = await res.json()
  _cache.set(url, { data, ts: Date.now() })
  return data
}

export function clearCache(url) { _cache.delete(url) }

export const getShop    = shopId => fetchWithCache(`/api/webapp/${shopId}`, 120_000)
export const getCatalog = shopId => fetchWithCache(`/api/webapp/${shopId}/catalog`, 300_000)
export const getSale    = (shopId, saleId) => fetchWithCache(`/api/webapp/${shopId}/sale/${saleId}`, 30_000)

export async function placeOrder(shopId, payload) {
  const res = await fetch(`${BASE}/api/webapp/${shopId}/orders`, {
    method:  'POST',
    headers: { 'Content-Type': 'application/json' },
    body:    JSON.stringify(payload),
    signal:  AbortSignal.timeout(10_000),
  })
  return res.json()
}
