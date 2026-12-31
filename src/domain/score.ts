/** Оцінка рекламного тексту за правилами (0–100). Чисті функції без React. */

export interface AdText {
  title: string
  description: string
}

export interface RuleResult {
  id: 'length' | 'digit' | 'benefit' | 'address' | 'action' | 'calm'
  label: string
  passed: boolean
  points: number
  /** Чому правило не виконано або що саме знайдено. */
  detail: string
}

export interface Score {
  total: number
  rules: RuleResult[]
}

export const TITLE_LIMIT = 40
export const DESCRIPTION_LIMIT = 125

// Перші слова кожного списку взято з ТЗ, «твоє», «ваше», «купуйте», «замовте» додано як пропущені форми.
const ADDRESS_WORDS = new Set(
  'ти тебе тобі твій твоя твої ви вас вам ваш ваша ваші твоє ваше'.split(' '),
)
const ACTION_WORDS = new Set(
  'замовляй замов спробуй купуй дізнайся запишись замовляйте спробуйте запишіться дізнайтеся купуйте замовте'.split(' '),
)

/**
 * Ділить текст на цілі слова. `\b` у JavaScript не знає кирилиці, тому слово тут:
 * літери `\p{L}`, між якими може стояти апостроф («кав'ярня» є одним словом).
 */
export function words(text: string): string[] {
  return text.match(/\p{L}+(?:['’ʼ]\p{L}+)*/gu) ?? []
}

const findWord = (text: string, dictionary: Set<string>) =>
  words(text).find((word) => dictionary.has(word.toLowerCase()))

const isShouting = (word: string) =>
  (word.match(/\p{L}/gu) ?? []).length >= 3 && word === word.toUpperCase() && word !== word.toLowerCase()

export function scoreAd(ad: AdText, benefit: string): Score {
  const all = `${ad.title} ${ad.description}`
  const cleanBenefit = benefit.trim().toLowerCase()
  const address = findWord(all, ADDRESS_WORDS)
  const action = findWord(ad.description, ACTION_WORDS)
  const shouted = words(all).find(isShouting)
  const exclamations = (all.match(/!/g) ?? []).length
  const hasBenefit = cleanBenefit !== '' && ad.title.toLowerCase().includes(cleanBenefit)
  const hasDigit = /\d/.test(ad.title)

  const rule = (
    id: RuleResult['id'],
    label: string,
    maxPoints: number,
    passed: boolean,
    detail: string,
  ): RuleResult => ({ id, label, passed, points: passed ? maxPoints : 0, detail })

  const rules = [
    rule('length', `Заголовок до ${TITLE_LIMIT} символів`, 20, ad.title.length <= TITLE_LIMIT,
      `Зараз ${ad.title.length}`),
    rule('digit', 'У заголовку є цифра', 15, hasDigit,
      hasDigit ? 'Цифра є' : 'Додайте число у вигоду, якщо воно правдиве'),
    rule('benefit', 'Заголовок містить вигоду', 20, hasBenefit,
      hasBenefit ? 'Вигода на місці' : 'Вигоди в заголовку немає'),
    rule('address', 'Є звертання до читача', 15, address !== undefined,
      address ? `Знайдено «${address}»` : 'Немає слів «ти», «вам», «ваш» тощо'),
    rule('action', 'Опис закликає до дії', 20, action !== undefined,
      action ? `Знайдено «${action}»` : 'Немає слів «замовляй», «спробуйте» тощо'),
    rule('calm', 'Без крику', 10, exclamations <= 1 && !shouted,
      shouted
        ? `Слово великими літерами: «${shouted}»`
        : exclamations > 1
          ? `Знаків оклику: ${exclamations}, а можна один`
          : 'Не більше одного «!», немає слів великими літерами'),
  ]

  return { total: rules.reduce((sum, r) => sum + r.points, 0), rules }
}
