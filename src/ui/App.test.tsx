// @vitest-environment jsdom
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { FAVORITES_KEY } from '../storage/library'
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

describe('збережене', () => {
  it('обране не зникає після перезавантаження', async () => {
    const first = render(<App />)
    const user = await fillAndSubmit()
    const title = titles()[0]
    await user.click(screen.getAllByRole('button', { name: 'В обране' })[0]!)
    first.unmount()

    render(<App />)
    await user.click(screen.getByRole('tab', { name: 'Обране 1' }))
    expect(titles()).toEqual([title])
    await user.click(screen.getByRole('button', { name: 'Прибрати з обраного' }))
    expect(screen.getByText('Обраних текстів ще немає')).toBeTruthy()
  })

  it('історія повторює запит, заповнює форму й очищається', async () => {
    const first = render(<App />)
    const user = await fillAndSubmit()
    first.unmount()

    render(<App />)
    await user.click(screen.getByRole('tab', { name: 'Історія' }))
    await user.click(screen.getByRole('button', { name: /кава/ }))
    await screen.findByRole('region', { name: 'Варіанти' })
    expect(screen.getByLabelText<HTMLInputElement>('Товар').value).toBe('кава')
    await user.click(screen.getByRole('tab', { name: 'Історія' }))
    await user.click(screen.getByRole('button', { name: 'Очистити історію' }))
    expect(screen.getByText('Історія порожня')).toBeTruthy()
  })

  it('не губить введене під час переходу між вкладками', async () => {
    render(<App />)
    const user = userEvent.setup()
    await user.type(screen.getByLabelText('Товар'), 'чай')
    await user.click(screen.getByRole('tab', { name: 'Історія' }))
    await user.click(screen.getByRole('tab', { name: 'Генератор' }))
    expect(screen.getByLabelText<HTMLInputElement>('Товар').value).toBe('чай')
  })

  it('про пошкоджене обране повідомляє й дає завантажити копію', () => {
    localStorage.setItem(FAVORITES_KEY, '{зламано')
    render(<App />)
    expect(screen.getByRole('alert').textContent).toContain('Збережені дані пошкоджено')
    expect(screen.getByRole('link', { name: 'Завантажити копію' }).getAttribute('href')).toContain(encodeURIComponent('{зламано'))
  })
})
