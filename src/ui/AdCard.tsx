import { useState } from 'react'
import type { Tone } from '../domain/generator'
import { DESCRIPTION_LIMIT, scoreAd, TITLE_LIMIT, type AdText } from '../domain/score'

interface Props {
  ad: AdText
  benefit: string
  tone: Tone
  favorite?: boolean
  onToggleFavorite?: () => void
}

const TONE_CLASS: Record<Tone, string> = { дружній: 'friendly', діловий: 'business', сміливий: 'bold' }

export function AdCard({ ad, benefit, tone, favorite = false, onToggleFavorite }: Props) {
  const [copyState, setCopyState] = useState<'idle' | 'done' | 'failed'>('idle')
  const score = scoreAd(ad, benefit)
  const tooLong = [
    ad.title.length > TITLE_LIMIT && `Заголовок задовгий: ${ad.title.length} із ${TITLE_LIMIT} символів`,
    ad.description.length > DESCRIPTION_LIMIT && `Опис задовгий: ${ad.description.length} із ${DESCRIPTION_LIMIT} символів`,
  ].filter((text) => text !== false)

  async function copy() {
    try {
      await navigator.clipboard.writeText(`${ad.title}\n${ad.description}`)
      setCopyState('done')
    } catch {
      setCopyState('failed')
    }
    setTimeout(() => setCopyState('idle'), 2000)
  }

  return (
    <li className={`ad ${TONE_CLASS[tone]}`}>
      <div className="poster">
        <h3>{ad.title}</h3>
        <p>{ad.description}</p>
      </div>
      {tooLong.map((text) => <p key={text} className="too-long">{text}</p>)}
      <div className="stub">
        <p className="score"><strong>{score.total}</strong> зі 100</p>
        <p className="disclaimer">Перевірка за правилами, а не прогноз результату реклами</p>
        <ul className="rules">
          {score.rules.map((rule) => (
            <li key={rule.id} className={rule.passed ? 'pass' : 'fail'}>
              <span className="mark" role="img" aria-label={rule.passed ? 'Виконано' : 'Не виконано'}>{rule.passed ? '✓' : '✕'}</span>
              <span>{rule.label}<small>{rule.detail}</small></span>
              <span className="points">+{rule.points}</span>
            </li>
          ))}
        </ul>
        <div className="actions">
          <button type="button" onClick={copy}>
            {{ idle: 'Копіювати', done: 'Скопійовано', failed: 'Не вдалося скопіювати' }[copyState]}
          </button>
          {onToggleFavorite && (
            <button type="button" onClick={onToggleFavorite}>
              {favorite ? 'Прибрати з обраного' : 'В обране'}
            </button>
          )}
        </div>
      </div>
    </li>
  )
}
