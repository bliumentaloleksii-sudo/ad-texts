import { useRef, useState, type FormEvent } from 'react'
import { TONES, type AdRequest } from '../domain/generator'

const EMPTY: AdRequest = { product: '', benefit: '', audience: '', tone: 'дружній', promo: '' }

interface Props {
  initial?: AdRequest | undefined
  onSubmit(request: AdRequest): void
}

export function RequestForm({ initial, onSubmit }: Props) {
  const [request, setRequest] = useState(initial ?? EMPTY)
  const [submitted, setSubmitted] = useState(false)
  const productRef = useRef<HTMLInputElement>(null)
  const benefitRef = useRef<HTMLInputElement>(null)

  const missing = (key: 'product' | 'benefit') => request[key].trim() === ''
  const set = (patch: Partial<AdRequest>) => setRequest({ ...request, ...patch })

  function submit(event: FormEvent) {
    event.preventDefault()
    setSubmitted(true)
    if (missing('product')) return productRef.current?.focus()
    if (missing('benefit')) return benefitRef.current?.focus()
    onSubmit(request)
  }

  return (
    <form className="form" onSubmit={submit} noValidate>
      <div className="field">
        <label htmlFor="product">Товар</label>
        <input id="product" ref={productRef} value={request.product} placeholder="кава"
          required aria-invalid={submitted && missing('product')} aria-describedby="product-note"
          onChange={(e) => set({ product: e.target.value })} />
        {submitted && missing('product')
          ? <p id="product-note" className="error">Напишіть, що рекламуємо</p>
          : <p id="product-note" className="hint">Як у словнику: «кава», а не «каву»</p>}
      </div>
      <div className="field">
        <label htmlFor="benefit">Головна вигода</label>
        <input id="benefit" ref={benefitRef} value={request.benefit} placeholder="за 2 хвилини"
          required aria-invalid={submitted && missing('benefit')} aria-describedby="benefit-note"
          onChange={(e) => set({ benefit: e.target.value })} />
        {submitted && missing('benefit')
          ? <p id="benefit-note" className="error">Напишіть, чим товар корисний покупцеві</p>
          : <p id="benefit-note" className="hint">Коротко й бажано з правдивим числом</p>}
      </div>
      <div className="field">
        <label htmlFor="audience">Аудиторія <span className="optional">(необов'язково)</span></label>
        <input id="audience" value={request.audience} placeholder="студенти"
          onChange={(e) => set({ audience: e.target.value })} />
      </div>
      <div className="field">
        <label htmlFor="promo">Акція <span className="optional">(необов'язково)</span></label>
        <input id="promo" value={request.promo} placeholder="−20% до неділі"
          onChange={(e) => set({ promo: e.target.value })} />
      </div>
      <fieldset className="tones">
        <legend>Тон</legend>
        {TONES.map((tone) => (
          <label key={tone}>
            <input type="radio" name="tone" checked={request.tone === tone} onChange={() => set({ tone })} />
            <span>{tone}</span>
          </label>
        ))}
      </fieldset>
      <button className="primary" type="submit">Скласти тексти</button>
    </form>
  )
}
