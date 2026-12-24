import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'

// Arabic text with Western digits, so numbers match datasheets, bills and what people type.
const LOCALES = { en: 'en-GB', ar: 'ar-EG-u-nu-latn' }
const DASH = '–'
const rounded = (value, digits) => Number(value.toFixed(digits))

/** Number, money and unit formatting. Estimates are rounded to three significant figures. */
export function makeFormat(language, t) {
  const locale = LOCALES[language] ?? LOCALES.en
  const cache = new Map()
  const intl = options => {
    const key = JSON.stringify(options)
    if (!cache.has(key)) cache.set(key, new Intl.NumberFormat(locale, options))
    return cache.get(key)
  }
  // Sums over 8,760 hours leave crumbs such as 0.0000000000004. They mean zero.
  const show = (value, options) => (Number.isFinite(value) ? intl(options).format(Math.abs(value) < 1e-6 ? 0 : value) : DASH)
  const num = (value, digits = 0) => show(value, { maximumFractionDigits: digits })
  const estimate = value => show(value, { maximumSignificantDigits: 3 })
  const unit = (value, name) => (value === DASH ? DASH : t(`units.${name}`, { value }))
  return {
    num, estimate,
    // The word joiner keeps a minus sign on the same line as its amount. In Arabic the amount is
    // isolated, so that a negative one is read in the same order as a positive one.
    money: (value, currency) => {
      const amount = v => show(v, { style: 'currency', currency, currencyDisplay: 'code', maximumSignificantDigits: 3 })
      if (language !== 'ar' || !(value <= -1e-6)) return amount(value).replace('-', '-\u2060')
      return amount(-value).replace(/[\d,.]+/, '\u2066-\u2060$&\u2069')
    },
    list: items => items.join(language === 'ar' ? '، ' : ', '),
    price: (value, currency) => show(value, { style: 'currency', currency, currencyDisplay: 'code', minimumFractionDigits: 2, maximumFractionDigits: value < 0.1 ? 4 : 2 }),
    percent: (value, digits = 0) => show(value, { style: 'percent', maximumFractionDigits: digits }),
    /** A signed percentage, for differences. Isolated, so the sign stays in front in Arabic. */
    change: (value, digits = 1) => `\u2066${show(value, { style: 'percent', maximumFractionDigits: digits, signDisplay: 'exceptZero' })}\u2069`,
    /** "19–20", or one number when both ends are equal. Isolated, so Arabic does not swap the ends. */
    span: (low, high) => (low === high ? num(low) : `\u2066${num(low)}–${num(high)}\u2069`),
    kwh: value => unit(estimate(value), 'kwh'),
    kw: (value, digits = 1) => unit(num(value, digits), 'kw'),
    kwp: value => unit(num(value, 1), 'kwp'),
    volts: (value, digits = 0) => unit(num(value, digits), 'v'),
    /** For a voltage that equipment must withstand: always rounded up. */
    peakVolts: value => unit(num(Math.ceil(value)), 'v'),
    amps: (value, digits = 1) => unit(num(value, digits), 'a'),
    metres: value => unit(num(value, 1), 'm'),
    years: value => (value === null || value === undefined ? t('result.never') : t('units.years', { value: num(value, value < 10 ? 1 : 0), count: rounded(value, value < 10 ? 1 : 0) })),
    panels: value => t('units.panels', { value: num(value), count: value }),
    date: value => new Intl.DateTimeFormat(locale, { dateStyle: 'medium' }).format(new Date(value)),
    months: style => Array.from({ length: 12 }, (_, m) => new Intl.DateTimeFormat(locale, { month: style, timeZone: 'UTC' }).format(Date.UTC(2025, m, 15))),
  }
}

export function useFormat() {
  const { t, i18n } = useTranslation()
  return useMemo(() => makeFormat(i18n.language, t), [t, i18n.language])
}
