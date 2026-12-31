import { describe, expect, it } from 'vitest'
import { scoreAd, words } from './score'

const benefit = 'за 2 хвилини'
const passed = (title: string, description: string, b = benefit) =>
  scoreAd({ title, description }, b).rules.filter((r) => r.passed).map((r) => r.id)

describe('контрольні приклади з ТЗ', () => {
  it('ідеальний текст отримує 100', () => {
    expect(scoreAd({ title: 'Кава за 2 хвилини для вас', description: 'Свіжа кава біля офісу. Замовляй зараз.' }, benefit).total).toBe(100)
  })
  it('крикливий текст отримує 20', () => {
    expect(scoreAd({ title: 'НАЙКРАЩА КАВА У МІСТІ!!!', description: 'Приходьте до нас.' }, benefit).total).toBe(20)
  })
})

describe('слова', () => {
  it('ділить кирилицю на цілі слова й не розриває апостроф', () => {
    expect(words("Кав'ярня, твоя! 2 хв")).toEqual(["Кав'ярня", 'твоя', 'хв'])
  })
  it('не бачить «ви» всередині іншого слова', () => {
    expect(passed('Вишнева кава', 'Швидко')).not.toContain('address')
  })
  it('не рахує заклик, якщо він лише в заголовку', () => {
    expect(passed('Замовляй каву', 'Смачна')).not.toContain('action')
  })
})

describe('межі правил', () => {
  it('40 символів дозволено, 41 вже ні', () => {
    expect(passed('а'.repeat(40), '')).toContain('length')
    expect(passed('а'.repeat(41), '')).not.toContain('length')
  })
  it('регістр вигоди не важливий', () => {
    expect(passed('Кава ЗА 2 Хвилини', '')).toContain('benefit')
  })
  it('порожня вигода не дає балів', () => {
    expect(passed('Кава', '', '  ')).not.toContain('benefit')
  })
  it('рахує «!» разом у заголовку й описі', () => {
    expect(passed('Кава!', 'Смачна')).toContain('calm')
    expect(passed('Кава!', 'Смачна!')).not.toContain('calm')
  })
  it('дві великі літери ще не крик, три вже так, і слово названо', () => {
    expect(passed('Кава UA', '')).toContain('calm')
    const calm = scoreAd({ title: 'Кава США', description: '' }, benefit).rules.find((r) => r.id === 'calm')
    expect(calm).toMatchObject({ passed: false, detail: 'Слово великими літерами: «США»' })
  })
})
