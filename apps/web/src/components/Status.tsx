import { useLang } from '../hooks/useLang'

/** Shown while a page loads, or when loading failed. */
export function Status({ error, retry }: { error?: unknown; retry?: () => void }) {
  const { t, problem } = useLang()
  if (!error) {
    return (
      <p className="status" role="status">
        {t.common.loading}
      </p>
    )
  }
  return (
    <div className="status" role="alert">
      <p>{problem(error)}</p>
      {retry && (
        <button type="button" className="button" onClick={retry}>
          {t.common.retry}
        </button>
      )}
    </div>
  )
}
