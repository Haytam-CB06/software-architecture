import { useLang } from '../hooks/useLang'

/** Why something did not work, next to the button that was pressed. */
export function Problem({ error }: { error: unknown }) {
  const { problem } = useLang()
  if (!error) return null
  return (
    <p className="problem" role="alert">
      {problem(error)}
    </p>
  )
}
