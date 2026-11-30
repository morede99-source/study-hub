/** Arabic-aware text normalization for search & the assistant's intent matching. */
const TASHKEEL = /[ؐ-ًؚ-ٰٟۖ-ۭ]/g
const AR_DIGITS = '٠١٢٣٤٥٦٧٨٩'
const FA_DIGITS = '۰۱۲۳۴۵۶۷۸۹'

export function normalize(input: string): string {
  let s = (input ?? '').toString().toLowerCase()
  s = s.replace(TASHKEEL, '').replace(/ـ/g, '') // tashkeel + tatweel
  s = s.replace(/[إأآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي')
  s = s.replace(/[٠-٩]/g, (d) => String(AR_DIGITS.indexOf(d))).replace(/[۰-۹]/g, (d) => String(FA_DIGITS.indexOf(d)))
  s = s.replace(/[؟?!،,.:;"'()\[\]{}«»\-_/\\]+/g, ' ')
  return s.replace(/\s+/g, ' ').trim()
}

/** Strip the Arabic definite article and common clitics for looser matching (ال، وال، بال، لل). */
export function stem(word: string): string {
  let w = word
  for (const p of ['وال', 'بال', 'كال', 'فال', 'لل', 'ال']) {
    if (w.startsWith(p) && w.length - p.length >= 2) {
      w = w.slice(p.length)
      break
    }
  }
  return w
}

export function tokens(input: string): string[] {
  return normalize(input)
    .split(' ')
    .filter(Boolean)
    .map(stem)
}

/** Extract 4-digit room codes such as 2111 (Arabic-Indic digits supported). */
export function extractRoomCodes(input: string): string[] {
  return Array.from(normalize(input).matchAll(/(?:^|\D)(\d{4})(?!\d)/g)).map((m) => m[1])
}

export const toArabicDigits = (s: string | number) => String(s).replace(/\d/g, (d) => AR_DIGITS[Number(d)])

/**
 * Arabic counted noun: plural(3, ['مقرر', 'مقرران', 'مقررات', 'مقرراً']) → «3 مقررات».
 * forms = [singular (1), dual (2), plural (3–10), accusative singular (11+)]
 * 1 → «مقرر واحد» style is avoided: 1 returns the bare singular («مقرر»), 2 the dual.
 */
export function plural(n: number, forms: [string, string, string, string]): string {
  const [one, two, few, many] = forms
  if (n === 0) return `0 ${few}`
  if (n === 1) return one
  if (n === 2) return two
  if (n % 100 >= 3 && n % 100 <= 10) return `${n} ${few}`
  return `${n} ${many}`
}
