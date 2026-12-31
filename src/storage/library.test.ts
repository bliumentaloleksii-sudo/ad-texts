import { expect, it } from 'vitest'
import { addToHistory, HISTORY_LIMIT, isFavorite, isHistoryEntry, type HistoryEntry } from './library'

const entry = (product: string, at = 0): HistoryEntry =>
  ({ at, request: { product, benefit: 'б', audience: '', tone: 'дружній', promo: '' } })

it('історія не росте понад ліміт', () => {
  let history: HistoryEntry[] = []
  for (let i = 0; i < HISTORY_LIMIT + 5; i++) history = addToHistory(history, entry(`т${i}`, i))
  expect(history).toHaveLength(HISTORY_LIMIT)
  expect(history[0]!.request.product).toBe(`т${HISTORY_LIMIT + 4}`)
})
it('повторний запит піднімається нагору без дубля', () => {
  const history = addToHistory([entry('чай', 2), entry('кава', 1)], entry('кава', 3))
  expect(history.map((h) => [h.request.product, h.at])).toEqual([['кава', 3], ['чай', 2]])
})
it('відкидає записи неправильної форми', () => {
  expect(isFavorite({ title: 'a', description: 'b', benefit: 'c', tone: 'злий' })).toBe(false)
  expect(isHistoryEntry({ at: 1, request: { product: 'a' } })).toBe(false)
  expect(isHistoryEntry(entry('a'))).toBe(true)
})
