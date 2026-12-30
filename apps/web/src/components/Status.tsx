import { errorText } from '../api/client'

/** Shown while a page loads, or when loading failed. */
export function Status({ error, retry }: { error?: unknown; retry?: () => void }) {
  if (!error) {
    return (
      <p className="status" role="status">
        Loading…
      </p>
    )
  }
  return (
    <div className="status" role="alert">
      <p>{errorText(error)}</p>
      {retry && (
        <button type="button" className="button button--quiet" onClick={retry}>
          Try again
        </button>
      )}
    </div>
  )
}
