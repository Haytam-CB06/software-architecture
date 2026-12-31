import { isAxiosError } from 'axios'
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { ar } from '../i18n/ar'
import { en, type Texts } from '../i18n/en'
import { shopWords } from '../i18n/shopWords'
import { tr } from '../i18n/tr'

/** To add a language: a file like tr.ts, a column in shopWords.ts and one line here. */
const LANGUAGES = {
  en: { name: 'English', texts: en, words: null, locale: 'en-GB', dir: 'ltr' },
  tr: { name: 'Türkçe', texts: tr, words: shopWords.tr, locale: 'tr-TR', dir: 'ltr' },
  ar: { name: 'العربية', texts: ar, words: shopWords.ar, locale: 'ar-u-nu-latn', dir: 'rtl' },
} as const

export type Lang = keyof typeof LANGUAGES
const STORAGE_KEY = 'language'
const isLang = (value: string | null): value is Lang => value !== null && value in LANGUAGES

function toolsFor(lang: Lang) {
  const { texts, words, locale } = LANGUAGES[lang]
  const t: Texts = texts
  /** A word from the services in the chosen language, or as it is when there is no translation. */
  const say = (text: string) => words?.get(text) ?? text

  const whole = new Intl.NumberFormat(locale)
  const withKurus = new Intl.NumberFormat(locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 })
  const day = new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'long', year: 'numeric' })
  const moment = new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
  const shortDay = new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short', timeZone: 'UTC' })
  const rating = new Intl.NumberFormat(locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 })
  /** ₺850, but ₺3,194.10. The two invisible signs keep the ₺ in front of the number inside Arabic text. */
  const lira = (amount: number) => `\u2066₺${(Number.isInteger(amount) ? whole : withKurus).format(amount)}\u2069`

  /** The reason the server gave, or a plain sentence when there was no answer. */
  function problem(error: unknown): string {
    if (!isAxiosError(error)) return t.problems.unknown
    if (!error.response) return t.problems.offline
    const data = error.response.data
    const reason = data?.message ?? data?.detail?.message ?? data?.detail
    if (typeof reason !== 'string') return t.problems.unknown
    const shelf = /^This promo code only works for (.+)$/.exec(reason)?.[1]
    if (shelf) return t.problems.onlyFor(say(shelf))
    const amount = /^This promo code needs a basket of at least ([\d.]+)$/.exec(reason)?.[1]
    if (amount) return t.problems.atLeast(lira(Number(amount)))
    return say(reason)
  }

  return {
    lang,
    locale,
    t,
    say,
    /** Joins the parts of a short line with the comma of the language. */
    line: (...parts: string[]) => parts.join(lang === 'ar' ? '، ' : ', '),
    /** "Kettle, 1.7 litres" -> "Kettle", for places where the details do not fit. */
    sayShort: (name: string) => say(name).split(/[,،]/)[0],
    lira,
    problem,
    rating: (value: number) => rating.format(value),
    date: (iso: string) => day.format(new Date(iso)),
    dateTime: (iso: string) => moment.format(new Date(iso)),
    shortDay: (iso: string) => shortDay.format(new Date(iso)),
  }
}

type LangContextValue = ReturnType<typeof toolsFor> & { setLang: (lang: Lang) => void }
const LangContext = createContext<LangContextValue | undefined>(undefined)

export function LangProvider({ children }: { children: ReactNode }) {
  const [lang, setLang] = useState<Lang>(() => {
    const saved = localStorage.getItem(STORAGE_KEY)
    return isLang(saved) ? saved : 'en'
  })

  // The browser needs both: "lang" for fonts and screen readers, "dir" to turn the page around for Arabic.
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, lang)
    document.documentElement.lang = lang
    document.documentElement.dir = LANGUAGES[lang].dir
  }, [lang])

  const value = useMemo(() => ({ ...toolsFor(lang), setLang }), [lang])
  return <LangContext.Provider value={value}>{children}</LangContext.Provider>
}

/** Texts, prices and dates in the chosen language. Every component that shows words uses this. */
// eslint-disable-next-line react-refresh/only-export-components
export function useLang() {
  const context = useContext(LangContext)
  if (!context) throw new Error('useLang must be used within LangProvider')
  return context
}

export const LANGUAGE_NAMES = Object.entries(LANGUAGES).map(([lang, { name }]) => ({ lang: lang as Lang, name }))
