import { describe, expect, it } from 'vitest'
import { TemplateGenerator, TONES, VARIANTS, type AdRequest } from './generator'
import { DESCRIPTION_LIMIT, scoreAd, TITLE_LIMIT } from './score'
import { TEMPLATES } from './templates'

const generator = new TemplateGenerator()
const request = (extra: Partial<AdRequest> = {}): AdRequest => ({
  product: 'кава', benefit: 'за 2 хвилини', audience: '', tone: 'дружній', promo: '', ...extra,
})

describe.each(TONES)('тон «%s»', (tone) => {
  it('має щонайменше 10 різних шаблонів', async () => {
    expect(TEMPLATES[tone].length).toBeGreaterThanOrEqual(10)
    const all = [...await generator.generate(request({ tone }), 0), ...await generator.generate(request({ tone }), 1)]
    expect(new Set(all.map((ad) => ad.title)).size).toBe(TEMPLATES[tone].length)
  })
  it('дає 10 варіантів, які вкладаються в ліміти й мають хоча б один на 100 балів', async () => {
    const ads = await generator.generate(request({ tone }), 0)
    expect(ads).toHaveLength(VARIANTS)
    for (const ad of ads) {
      expect(ad.title.length, ad.title).toBeLessThanOrEqual(TITLE_LIMIT)
      expect(ad.description.length, ad.description).toBeLessThanOrEqual(DESCRIPTION_LIMIT)
    }
    expect(Math.max(...ads.map((ad) => scoreAd(ad, 'за 2 хвилини').total))).toBe(100)
  })
  it('кожен опис містить заклик до дії', async () => {
    for (const round of [0, 1]) {
      for (const ad of await generator.generate(request({ tone }), round)) {
        expect(scoreAd(ad, '').rules.find((r) => r.id === 'action')?.passed, ad.description).toBe(true)
      }
    }
  })
})

it('не обрізає задовгий заголовок', async () => {
  const benefit = 'безкоштовна доставка по всій Україні за один день'
  const ads = await generator.generate(request({ benefit }), 0)
  expect(ads[0]!.title).toBe(`Кава: ${benefit}`)
  expect(ads[0]!.title.length).toBeGreaterThan(TITLE_LIMIT)
})

it('додає аудиторію й акцію без подвійних крапок', async () => {
  const [ad] = await generator.generate(request({ audience: 'студенти.', promo: '−20% до неділі!' }), 0)
  expect(ad!.description).toContain('Для кого: студенти. Акція: −20% до неділі. ')
})

it('другий набір починається з ще не показаних шаблонів', async () => {
  const first = (await generator.generate(request(), 0)).map((ad) => ad.title)
  const second = (await generator.generate(request(), 1)).map((ad) => ad.title)
  expect(second.slice(0, 5).some((title) => first.includes(title))).toBe(false)
})
