const number = new Intl.NumberFormat('en-GB', { maximumFractionDigits: 2 })

export const lira = (amount: number) => `₺${number.format(amount)}`

/** "Kettle, 1.7 litres" -> "Kettle", for places where the details do not fit. */
export const shortName = (name: string) => name.split(',')[0]

export const things = (count: number) => (count === 1 ? '1 thing' : `${count} things`)
