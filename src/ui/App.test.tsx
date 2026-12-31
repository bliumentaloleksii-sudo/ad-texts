// @vitest-environment jsdom
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { App } from './App'

async function fillAndSubmit(benefit = 'за 2 хвилини') {
  const user = userEvent.setup()
  await user.type(screen.getByLabelText('Товар'), 'кава')
  await user.type(screen.getByLabelText('Головна вигода'), benefit)
  await user.click(screen.getByRole('button', { name: 'Скласти тексти' }))
  await screen.findByRole('region', { name: 'Варіанти' })
  return user
}
const titles = () => screen.getAllByRole('heading', { level: 3 }).map((h) => h.textContent)

describe('генератор', () => {
  it('з порожніми полями пояснює, що заповнити, і нічого не складає', async () => {
    render(<App />)
    await userEvent.click(screen.getByRole('button', { name: 'Скласти тексти' }))
    expect(screen.getByText('Напишіть, що рекламуємо')).toBeTruthy()
    expect(screen.getByText('Напишіть, чим товар корисний покупцеві')).toBeTruthy()
    expect(document.activeElement).toBe(screen.getByLabelText('Товар'))
    expect(screen.queryByRole('region', { name: 'Варіанти' })).toBeNull()
  })

  it('показує 10 карток за спаданням оцінки', async () => {
    render(<App />)
    await fillAndSubmit()
    const scores = [...document.querySelectorAll('.score strong')].map((el) => Number(el.textContent))
    expect(scores).toHaveLength(10)
    expect(scores).toEqual([...scores].sort((a, b) => b - a))
  })

  it('позначає задовгий заголовок, але не обрізає його', async () => {
    render(<App />)
    await fillAndSubmit('безкоштовна доставка по всій Україні за один день')
    expect(screen.getAllByText(/Заголовок задовгий/).length).toBeGreaterThan(0)
    expect(titles()).toContain('Кава: безкоштовна доставка по всій Україні за один день')
  })

  it('копіює заголовок і опис', async () => {
    render(<App />)
    const user = await fillAndSubmit()
    const card = screen.getAllByRole('listitem').find((li) => li.className.startsWith('ad '))!
    await user.click(within(card).getByRole('button', { name: 'Копіювати' }))
    expect(await within(card).findByText('Скопійовано')).toBeTruthy()
    expect(await navigator.clipboard.readText()).toBe(
      `${card.querySelector('h3')!.textContent}\n${card.querySelector('.poster p')!.textContent}`)
  })

  it('«Інші варіанти» дає нові тексти', async () => {
    render(<App />)
    const user = await fillAndSubmit()
    const before = titles()
    await user.click(screen.getByRole('button', { name: 'Інші варіанти' }))
    await expect.poll(() => titles().filter((t) => !before.includes(t)).length).toBe(5)
  })
})
