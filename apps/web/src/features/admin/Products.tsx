import { useQuery } from '@tanstack/react-query'
import { useState, type FormEvent } from 'react'
import { createProduct, deleteProduct, fetchProductsPage, updateProduct, type Product } from '../../api/products'
import { Problem } from '../../components/Problem'
import { ProductPhoto } from '../../components/ProductPhoto'
import { Status } from '../../components/Status'
import { useAuth } from '../../hooks/useAuth'
import { useLang } from '../../hooks/useLang'
import { SHELF_ORDER } from '../../shop'
import { ConfirmButton, pageParams, Pages, Search, Table, useAction } from './parts'

const LISTS = ['admin-products', 'products', 'product']

export function Products() {
  const { t, say, lira, line } = useLang()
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
          label={t.admin.findProduct}
          onSearch={(text) => {
            setQ(text)
            setPage(1)
          }}
        />
        <button type="button" className="button" onClick={() => setEditing('new')}>
          {t.admin.newProduct}
        </button>
      </div>
      <Problem error={remove.error} />
      <Table columns={[t.admin.photo, t.admin.product, t.admin.shelf, t.admin.price, t.admin.stock, t.admin.change]}>
        {data.items.map((product) => (
          <tr key={product.id} data-shelf={product.category}>
            <td>
              <span className="table__photo">
                <ProductPhoto product={product} />
              </span>
            </td>
            <td className="wide">
              {say(product.name)}
              {say(product.name) !== product.name && <small><bdi>{product.name}</bdi></small>}
            </td>
            <td>{product.category && say(product.category)}</td>
            <td>{lira(product.price)}</td>
            <td className={product.stock <= 10 ? 'problem' : undefined}>
              {product.stock > 10 ? product.stock : line(String(product.stock), product.stock === 0 ? t.product.soldOut : t.admin.low)}
            </td>
            <td className="actions">
              <button type="button" className="link" aria-label={t.admin.editNamed(say(product.name))} onClick={() => setEditing(product)}>
                {t.admin.edit}
              </button>
              <ConfirmButton
                label={t.common.delete}
                name={t.admin.deleteNamed(say(product.name))}
                onYes={() => remove.mutate(product.id)}
              />
            </td>
          </tr>
        ))}
      </Table>
      <Pages page={page} total={data.total} onChange={setPage} />
    </>
  )
}

function ProductForm({ product, onClose }: { product: Product | null; onClose: () => void }) {
  const { t, say } = useLang()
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
      className="panel form admin__form"
      onSubmit={(event: FormEvent) => {
        event.preventDefault()
        save.mutate(undefined)
      }}
    >
      <h2>{product ? t.admin.editNamed(product.name) : t.admin.newProduct}</h2>
      <p className="hint">{t.admin.english}</p>
      <label>
        {t.common.name}
        <input required maxLength={255} {...field('name')} />
      </label>
      <label>
        {t.admin.description}
        <textarea rows={3} maxLength={1024} {...field('description')} />
      </label>
      <label>
        {t.admin.shelf}
        <select {...field('category')}>
          {[...new Set([...SHELF_ORDER, form.category])].map((name) => (
            <option key={name} value={name}>
              {say(name)}
            </option>
          ))}
        </select>
      </label>
      <label>
        {t.admin.priceIn}
        <input required type="number" min="0.01" step="0.01" {...field('price')} />
      </label>
      <label>
        {t.admin.inStock}
        <input required type="number" min="0" step="1" {...field('stock')} />
      </label>
      <label>
        {t.admin.photoAddress}
        <input maxLength={512} placeholder="/products/kettle.webp" {...field('image_url')} />
      </label>
      <Problem error={save.error} />
      <div className="actions">
        <button type="submit" className="button" disabled={save.isPending}>
          {t.common.save}
        </button>
        <button type="button" className="button button--quiet" onClick={onClose}>
          {t.admin.cancel}
        </button>
      </div>
    </form>
  )
}
