import { SHOP } from '../shop'

/** The text in the browser tab. React moves it into the page head. */
export function Title({ children }: { children: string }) {
  return <title>{`${children} · ${SHOP.name}`}</title>
}
