import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import type { Product } from '../api/products'

export interface CartItem {
  product: Product
  quantity: number
}

interface CartContextValue {
  items: CartItem[]
  count: number
  total: number
  addToCart: (...products: Product[]) => void
  setQuantity: (productId: number, quantity: number) => void
  removeFromCart: (productId: number) => void
  clearCart: () => void
}

const STORAGE_KEY = 'basket'
const CartContext = createContext<CartContextValue | undefined>(undefined)

/** The basket stays on this device, so a refresh does not empty it. */
function readSaved(): CartItem[] {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]')
    return Array.isArray(saved) ? saved : []
  } catch {
    return []
  }
}

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>(readSaved)

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items))
  }, [items])

  function addToCart(...products: Product[]) {
    setItems((before) => {
      const next = [...before]
      for (const product of products) {
        const at = next.findIndex((item) => item.product.id === product.id)
        if (at === -1) next.push({ product, quantity: 1 })
        else next[at] = { product, quantity: Math.min(next[at].quantity + 1, Math.max(product.stock, 1)) }
      }
      return next
    })
  }

  function setQuantity(productId: number, quantity: number) {
    setItems((before) =>
      quantity < 1
        ? before.filter((item) => item.product.id !== productId)
        : before.map((item) => (item.product.id === productId ? { ...item, quantity } : item)),
    )
  }

  const value = useMemo(
    () => ({
      items,
      count: items.reduce((sum, item) => sum + item.quantity, 0),
      total: items.reduce((sum, item) => sum + item.product.price * item.quantity, 0),
      addToCart,
      setQuantity,
      removeFromCart: (productId: number) => setQuantity(productId, 0),
      clearCart: () => setItems([]),
    }),
    [items],
  )

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}

// Keep the context consumer next to its provider so both use the same context instance.
// eslint-disable-next-line react-refresh/only-export-components
export function useCart() {
  const context = useContext(CartContext)
  if (!context) throw new Error('useCart must be used within CartProvider')
  return context
}
