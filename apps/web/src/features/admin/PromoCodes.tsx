import { useQuery } from '@tanstack/react-query'
import { useState, type FormEvent } from 'react'
import { adminCreatePromotion, adminDeletePromotion, adminListPromotions, adminTogglePromotion } from '../../api/admin'
import { Status } from '../../components/Status'
import { useAuth } from '../../hooks/useAuth'
import { lira } from '../../lib/format'
import { SHELF_ORDER } from '../../shop'
import { Problem, Table, useAction } from './parts'

const EMPTY = { code: '', percent: '', min: '', uses: '', shelf: '' }

export function PromoCodes() {
  const { token } = useAuth()
  const [form, setForm] = useState(EMPTY)
  const { data, error, refetch } = useQuery({
    queryKey: ['promo-codes'],
    queryFn: () => adminListPromotions(token),
    staleTime: 0,
  })
  const toggle = useAction((code: string) => adminTogglePromotion(code, token), ['promo-codes'])
  const remove = useAction((code: string) => adminDeletePromotion(code, token), ['promo-codes'])
  const create = useAction(
    () =>
      adminCreatePromotion(
        {
          code: form.code.trim(),
          percentOff: Number(form.percent) / 100,
          minBasketAmount: Number(form.min) || 0,
          maxUses: Number(form.uses) || null,
          categoryScope: form.shelf || null,
        },
        token,
      ),
    ['promo-codes'],
    () => setForm(EMPTY),
  )
  if (error) return <Status error={error} retry={refetch} />
  if (!data) return <Status />

  const field = (name: keyof typeof form) => ({
    value: form[name],
    onChange: (event: { target: { value: string } }) => setForm({ ...form, [name]: event.target.value }),
  })
  return (
    <>
      <Problem error={toggle.error ?? remove.error} />
      <Table columns={['Code', 'Discount', 'Works for', 'From', 'Used', 'State', 'Change']}>
        {data.map((promo) => (
          <tr key={promo.code}>
            <td>
              <strong>{promo.code}</strong>
            </td>
            <td>{Math.round(promo.percentOff * 100)}%</td>
            <td>{promo.categoryScope ?? 'Everything'}</td>
            <td>{promo.minBasketAmount ? lira(promo.minBasketAmount) : 'Any amount'}</td>
            <td>
              {promo.usedCount}
              {promo.maxUses ? ` of ${promo.maxUses}` : ''}
            </td>
            <td>{promo.active ? 'On' : 'Off'}</td>
            <td className="actions">
              <button type="button" className="link" onClick={() => toggle.mutate(promo.code)}>
                {promo.active ? 'Switch off' : 'Switch on'}
              </button>
              <button
                type="button"
                className="link"
                onClick={() => window.confirm(`Delete ${promo.code}?`) && remove.mutate(promo.code)}
              >
                Delete
              </button>
            </td>
          </tr>
        ))}
      </Table>
      <form
        className="form admin__form"
        onSubmit={(event: FormEvent) => {
          event.preventDefault()
          create.mutate(undefined)
        }}
      >
        <h2>New code</h2>
        <label>
          Code
          <input required minLength={3} maxLength={32} pattern="[A-Za-z0-9]+" title="Letters and numbers" {...field('code')} />
        </label>
        <label>
          Discount in %
          <input required type="number" min="1" max="100" step="1" {...field('percent')} />
        </label>
        <label>
          Works for
          <select {...field('shelf')}>
            <option value="">Everything</option>
            {SHELF_ORDER.map((name) => (
              <option key={name}>{name}</option>
            ))}
          </select>
        </label>
        <label>
          Smallest basket in ₺ (may stay empty)
          <input type="number" min="0" step="1" {...field('min')} />
        </label>
        <label>
          How many uses (empty means no limit)
          <input type="number" min="1" step="1" {...field('uses')} />
        </label>
        <Problem error={create.error} />
        <button type="submit" className="button" disabled={create.isPending}>
          Add code
        </button>
      </form>
    </>
  )
}
