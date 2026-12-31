import { Globe } from '@phosphor-icons/react'
import { LANGUAGE_NAMES, useLang, type Lang } from '../hooks/useLang'

export function LanguagePicker() {
  const { lang, setLang, t } = useLang()
  return (
    <label className="language">
      <Globe aria-hidden="true" />
      <select value={lang} aria-label={t.header.language} onChange={(event) => setLang(event.target.value as Lang)}>
        {LANGUAGE_NAMES.map((language) => (
          <option key={language.lang} value={language.lang} lang={language.lang}>
            {language.name}
          </option>
        ))}
      </select>
    </label>
  )
}
