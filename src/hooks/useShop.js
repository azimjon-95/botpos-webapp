// src/hooks/useShop.js
import { useState, useEffect } from 'react'
import { getShop, getCatalog } from '../lib/api.js'

export function useShop(shopId) {
  const [shop,    setShop]    = useState(null)
  const [catalog, setCatalog] = useState([])
  const [loading, setLoading] = useState(true)
  const [error,   setError]   = useState('')

  useEffect(() => {
    if (!shopId) { setError("Shop ID yo'q"); setLoading(false); return }
    let cancelled = false
    setLoading(true)

    Promise.all([getShop(shopId), getCatalog(shopId)])
      .then(([s, c]) => {
        if (cancelled) return
        if (!s.ok) { setError(s.error || "Do'kon topilmadi"); return }
        setShop(s.data)
        setCatalog(c.ok ? c.data : [])
        if (s.data?.name) document.title = s.data.name + " — Onlayn do'kon"
        if (s.data?.theme?.bg) document.body.style.background = s.data.theme.bg
      })
      .catch(e => { if (!cancelled) setError(e.message || "Aloqa yo'q") })
      .finally(() => { if (!cancelled) setLoading(false) })

    return () => { cancelled = true }
  }, [shopId])

  return { shop, catalog, loading, error }
}
