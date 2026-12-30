import type { Product } from '../api/products'
import { SHELF_ORDER } from '../shop'

export interface Shelf {
  name: string
  products: Product[]
}

/** Groups products by category, in move-in order. */
export function toShelves(products: Product[]): Shelf[] {
  const names = [...new Set(products.map((p) => p.category ?? 'Other'))]
  const place = (name: string) => {
    const index = SHELF_ORDER.indexOf(name)
    return index === -1 ? SHELF_ORDER.length : index
  }
  return names
    .sort((a, b) => place(a) - place(b) || a.localeCompare(b))
    .map((name) => ({ name, products: products.filter((p) => (p.category ?? 'Other') === name) }))
}

export const shelfPath = (name: string) => `/shop?category=${encodeURIComponent(name)}`

/** Finds a demo product by the name of its photo, because its number may change. */
export const byPhoto = (products: Product[], photo: string) =>
  products.find((product) => product.image_url?.includes(`/${photo}.`))
