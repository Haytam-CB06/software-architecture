import { useState } from 'react'
import type { Product } from '../api/products'
import { useLang } from '../hooks/useLang'

/** A product photo. When there is no photo, the name takes its place. */
export function ProductPhoto({ product, eager = false }: { product: Product; eager?: boolean }) {
  const { sayShort } = useLang()
  const [broken, setBroken] = useState(false)
  if (!product.image_url || broken) {
    return (
      <span className="photo photo--missing" aria-hidden="true">
        {sayShort(product.name)}
      </span>
    )
  }
  return (
    <img
      className="photo"
      src={product.image_url}
      alt=""
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
      onError={() => setBroken(true)}
    />
  )
}
