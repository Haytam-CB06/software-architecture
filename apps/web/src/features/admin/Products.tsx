import { useQuery } from '@tanstack/react-query'
import { useState, type FormEvent } from 'react'
import { createProduct, deleteProduct, fetchProductsPage, updateProduct, type Product } from '../../api/products'
import { ProductPhoto } from '../../components/ProductPhoto'
import { Status } from '../../components/Status'
import { useAuth } from '../../hooks/useAuth'
import { lira } from '../../lib/format'
import { SHELF_ORDER } from '../../shop'
import { pageParams, Pages, Problem, Search, Table, useAction } from './parts'

const LISTS = ['admin-products', 'products', 'product']

export function Products() {
  const { token } = useAuth()
  const [q, setQ] = useState('')
  const [page, setPage] = useState(1)
  const [editing, setEditing] = useState<Product | 'new' | null>(null)
  const { data, error, refetch } = useQuery({
    queryKey: ['admin-products', q, page],
    queryFn: () => fetchProductsPage({ q, ...pageParams(page) }),
    placeholderData: (before) => before,
    staleTime: 0,
  })
  const remove = useAction((id: number) => deleteProduct(id, token), LISTS)
  if (error) return <Status error={error} retry={refetch} />
  if (!data) return <Status />

  if (editing) {
    return <ProductForm product={editing === 'new' ? null : editing} onClose={() => setEditing(null)} />
  }
  return (
    <>
      <div className="admin__row">
        <Search
          label="Find a product"
          onSearch={(text) => {
            setQ(text)
            setPage(1)
          }}
        />
        <button type="button" className="button" onClick={() => setEditing('new')}>
          New product
        </button>
      </div>
      <Problem error={remove.error} />
      <Table columns={['Photo', 'Product', 'Shelf', 'Price', 'Stock', 'Change']}>
        {data.items.map((product) => (
          <tr key={product.id}>
            <td>
              <span className="table__photo">
                <ProductPhoto product={product} />
              </span>
            </td>
            <td className="wide">{product.name}</td>
            <td>{product.category}</td>
            <td>{lira(product.price)}</td>
            <td className={product.stock <= 10 ? 'problem' : undefined}>
              {product.stock}
              {product.stock <= 10 && (product.stock === 0 ? ', sold out' : ', low')}
            </td>
            <td className="actions">
              <button type="button" className="link" aria-label={`Edit ${product.name}`} onClick={() => setEditing(product)}>
                Edit
              </button>
              <button
                type="button"
                className="link"
                aria-label={`Delete ${product.name}`}
                onClick={() => window.confirm(`Delete “${product.name}” from the shop?`) && remove.mutate(product.id)}
              >
                Delete
              </button>
            </td>
          </tr>
        ))}
      </Table>
      <Pages page={page} total={data.total} onChange={setPage} />
    </>
  )
}

function ProductForm({ product, onClose }: { product: Product | null; onClose: () => void }) {
  const { token } = useAuth()
  const [form, setForm] = useState({
    name: product?.name ?? '',
    description: product?.description ?? '',
    category: product?.category ?? SHELF_ORDER[0],
    price: product ? String(product.price) : '',
    stock: product ? String(product.stock) : '',
    image_url: product?.image_url ?? '',
  })
  const save = useAction(
    () => {
      const payload = {
        ...form,
        price: Number(form.price),
        stock: Number(form.stock),
        image_url: form.image_url.trim() || null,
      }
      return product ? updateProduct(product.id, payload, token) : createProduct(payload, token)
    },
    LISTS,
    onClose,
  )
  const field = (name: keyof typeof form) => ({
    value: form[name],
    onChange: (event: { target: { value: string } }) => setForm({ ...form, [name]: event.target.value }),
  })
  return (
    <form
      className="form admin__form"
      onSubmit={(event: FormEvent) => {
        event.preventDefault()
        save.mutate(undefined)
      }}
    >
      <h2>{product ? `Edit ${product.name}` : 'New product'}</h2>
      <label>
        Name
        <input required maxLength={255} {...field('name')} />
      </label>
      <label>
        Description
        <textarea rows={3} maxLength={1024} {...field('description')} />
      </label>
      <label>
        Shelf
        <select {...field('category')}>
          {[...new Set([...SHELF_ORDER, form.category])].map((name) => (
            <option key={name}>{name}</option>
          ))}
        </select>
      </label>
      <label>
        Price in ₺
        <input required type="number" min="0.01" step="0.01" {...field('price')} />
      </label>
      <label>
        In stock
        <input required type="number" min="0" step="1" {...field('stock')} />
      </label>
      <label>
        Photo address
        <input maxLength={512} placeholder="/products/kettle.webp" {...field('image_url')} />
      </label>
      <Problem error={save.error} />
      <div className="actions">
        <button type="submit" className="button" disabled={save.isPending}>
          Save
        </button>
        <button type="button" className="button button--quiet" onClick={onClose}>
          Cancel
        </button>
      </div>
    </form>
  )
}
