import type { AdText } from './score'
import { TEMPLATES } from './templates'

export const TONES = ['дружній', 'діловий', 'сміливий'] as const
export type Tone = (typeof TONES)[number]

export interface AdRequest {
  product: string
  benefit: string
  audience: string
  tone: Tone
  promo: string
}

/**
 * Джерело текстів. Зараз це шаблони, пізніше тут може бути API:
 * достатньо іншої реалізації цього інтерфейсу, тому метод асинхронний.
 */
export interface TextGenerator {
  /** `round` більший за 0 просить інший набір варіантів для того самого запиту. */
  generate(request: AdRequest, round: number): Promise<AdText[]>
}

export const VARIANTS = 10

const upperFirst = (text: string) => text.charAt(0).toUpperCase() + text.slice(1)
const withoutEndMark = (text: string) => text.trim().replace(/[.!?…\s]+$/u, '')

export class TemplateGenerator implements TextGenerator {
  async generate(request: AdRequest, round: number): Promise<AdText[]> {
    const product = withoutEndMark(request.product)
    const benefit = withoutEndMark(request.benefit)
    const audience = withoutEndMark(request.audience)
    const promo = withoutEndMark(request.promo)
    const parts = { p: product, P: upperFirst(product), b: benefit, B: upperFirst(benefit) }
    const templates = TEMPLATES[request.tone]

    return Array.from({ length: VARIANTS }, (_, i) => {
      // Кожен раунд починає там, де закінчився попередній, тож спершу йдуть ще не показані шаблони.
      const template = templates[(round * VARIANTS + i) % templates.length]!
      const { title, lead, action } = template(parts)
      const description = [
        lead,
        audience && `Для кого: ${audience}.`,
        promo && `Акція: ${promo}.`,
        action,
      ].filter(Boolean).join(' ')
      return { title, description }
    })
  }
}
