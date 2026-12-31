import { useLang } from '../hooks/useLang'

export function Crash({ onRetry }: { onRetry: () => void }) {
  const { t } = useLang()
  return (
    <div className="status" role="alert">
      <h1>{t.problems.crash}</h1>
      <button type="button" className="button" onClick={onRetry}>
        {t.common.retry}
      </button>
    </div>
  )
}
