// src/hooks/useCart.js
import { useState, useCallback, useMemo } from 'react'

export function useCart() {
  const [items, setItems] = useState([])

  const add = useCallback(p => setItems(prev => {
    const ex = prev.find(i => i._id === p._id)
    return ex
      ? prev.map(i => i._id === p._id ? { ...i, qty: i.qty + 1 } : i)
      : [...prev, { ...p, qty: 1 }]
  }), [])

  const inc   = useCallback(id => setItems(p => p.map(i => i._id===id ? {...i,qty:i.qty+1} : i)), [])
  const dec   = useCallback(id => setItems(p => p.map(i => i._id===id ? {...i,qty:i.qty-1} : i).filter(i=>i.qty>0)), [])
  const clear = useCallback(() => setItems([]), [])
  const qty   = useCallback(id => items.find(i => i._id===id)?.qty || 0, [items])
  const total = useMemo(() => items.reduce((s,i) => s + i.price*i.qty, 0), [items])
  const count = useMemo(() => items.reduce((s,i) => s + i.qty, 0), [items])

  return { items, add, inc, dec, clear, qty, total, count }
}
