import { TONES, type AdRequest, type Tone } from '../domain/generator'
import type { AdText } from '../domain/score'

/** Обраний текст. Вигоду зберігаємо, бо без неї не перерахувати оцінку. */
export interface Favorite extends AdText {
  benefit: string
  tone: Tone
}

export interface HistoryEntry {
  request: AdRequest
  /** Час у мілісекундах. */
  at: number
}

export const FAVORITES_KEY = 'ad-texts.favorites'
export const HISTORY_KEY = 'ad-texts.history'
export const HISTORY_LIMIT = 20

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null
const hasStrings = (v: Record<string, unknown>, keys: string[]) => keys.every((k) => typeof v[k] === 'string')
const isTone = (v: unknown): v is Tone => TONES.includes(v as Tone)

export const isFavorite = (v: unknown): v is Favorite =>
  isRecord(v) && hasStrings(v, ['title', 'description', 'benefit']) && isTone(v.tone)

export const isHistoryEntry = (v: unknown): v is HistoryEntry =>
  isRecord(v) && Number.isFinite(v.at) && isRecord(v.request) &&
  hasStrings(v.request, ['product', 'benefit', 'audience', 'promo']) && isTone(v.request.tone)

export const sameFavorite = (a: Favorite, b: Favorite) =>
  a.title === b.title && a.description === b.description && a.benefit === b.benefit

/** Новий запит іде нагору, повтор не дублюється, старі понад ліміт зникають. */
export function addToHistory(history: HistoryEntry[], entry: HistoryEntry): HistoryEntry[] {
  const key = JSON.stringify(entry.request)
  return [entry, ...history.filter((h) => JSON.stringify(h.request) !== key)].slice(0, HISTORY_LIMIT)
}
