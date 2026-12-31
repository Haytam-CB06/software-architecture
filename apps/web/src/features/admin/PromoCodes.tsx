import { useQuery } from '@tanstack/react-query'
import { useState, type FormEvent } from 'react'
import { adminCreatePromotion, adminDeletePromotion, adminListPromotions, adminTogglePromotion } from '../../api/admin'
import { Problem } from '../../components/Problem'
import { Status } from '../../components/Status'
import { useAuth } from '../../hooks/useAuth'
import { useLang } from '../../hooks/useLang'
import { SHELF_ORDER } from '../../shop'
import { ConfirmButton, Table, useAction } from './parts'

const EMPTY = { code: '', percent: '', min: '', uses: '', shelf: '' }

export function PromoCodes() {
  const { t, say, lira } = useLang()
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
      <Table columns={[t.admin.code, t.admin.discount, t.admin.worksFor, t.admin.from, t.admin.used, t.admin.state, t.admin.change]}>
        {data.map((promo) => (
          <tr key={promo.code}>
            <td>
              <strong>{promo.code}</strong>
            </td>
            <td>{Math.round(promo.percentOff * 100)}%</td>
            <td>{promo.categoryScope ? say(promo.categoryScope) : t.common.all}</td>
            <td>{promo.minBasketAmount ? lira(promo.minBasketAmount) : t.admin.anyAmount}</td>
            <td>{promo.maxUses ? t.admin.usedOf(promo.usedCount, promo.maxUses) : promo.usedCount}</td>
            <td>
              <span className={promo.active ? 'badge badge--paid' : 'badge badge--cancelled'}>{promo.active ? t.admin.on : t.admin.off}</span>
            </td>
            <td className="actions">
              <button type="button" className="link" onClick={() => toggle.mutate(promo.code)}>
                {promo.active ? t.admin.switchOff : t.admin.switchOn}
              </button>
              <ConfirmButton
                label={t.common.delete}
                name={t.admin.deleteNamed(promo.code)}
                onYes={() => remove.mutate(promo.code)}
              />
            </td>
          </tr>
        ))}
      </Table>
      <form
        className="panel form admin__form"
        onSubmit={(event: FormEvent) => {
          event.preventDefault()
          create.mutate(undefined)
        }}
      >
        <h2>{t.admin.newCode}</h2>
        <label>
          {t.admin.code}
          <input required minLength={3} maxLength={32} pattern="[A-Za-z0-9]+" title={t.admin.lettersAndNumbers} {...field('code')} />
        </label>
        <label>
          {t.admin.discountIn}
          <input required type="number" min="1" max="100" step="1" {...field('percent')} />
        </label>
        <label>
          {t.admin.worksFor}
          <select {...field('shelf')}>
            <option value="">{t.common.all}</option>
            {SHELF_ORDER.map((name) => (
              <option key={name} value={name}>
                {say(name)}
              </option>
            ))}
          </select>
        </label>
        <label>
          {t.admin.smallest}
          <input type="number" min="0" step="1" {...field('min')} />
        </label>
        <label>
          {t.admin.uses}
          <input type="number" min="1" step="1" {...field('uses')} />
        </label>
        <Problem error={create.error} />
        <button type="submit" className="button" disabled={create.isPending}>
          {t.admin.addCode}
        </button>
      </form>
    </>
  )
}
