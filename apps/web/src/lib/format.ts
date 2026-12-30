const whole = new Intl.NumberFormat('en-GB')
const withKurus = new Intl.NumberFormat('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

/** ₺850, but ₺3,194.10 */
export const lira = (amount: number) => `₺${(Number.isInteger(amount) ? whole : withKurus).format(amount)}`

/** "Kettle, 1.7 litres" -> "Kettle", for places where the details do not fit. */
export const shortName = (name: string) => name.split(',')[0]

export const things = (count: number) => (count === 1 ? '1 thing' : `${count} things`)

const day = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })
const moment = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })

export const date = (iso: string) => day.format(new Date(iso))
export const dateTime = (iso: string) => moment.format(new Date(iso))
