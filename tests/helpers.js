import { test as base, expect } from '@playwright/test'
export { expect }
export const ago = n => { const d = new Date(2026, 11, 18 - n); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` }
// Someone who has used the app since v7
export function sampleData() {
  const log = {}; for (let i = 1; i < 120; i++) log[ago(i)] = { 1: i < 6 || (i % 3 > 0 && i !== 7), 2: i % 2 === 0 }
  return {
    ns_onboarded: true, ns_onboarded_at: ago(120), ns_user: { name: 'Sam' }, ns_tutorial_done: true, ns_tutorial_v8: true, ns_tutorial_v84: true, ns_tutorial_v85: true, ns_tutorial_v86: true, ns_next_id: 50,
    ns_vision: { career: 'I run a company that builds useful things.', health: 'I am strong and can run a half-marathon.' },
    ns_goals: { career: { '1yr': [{ text: 'Reach 100 users', label: '1 year' }] } },
    ns_habits: [{ id: 1, name: 'Exercise', area: 'health', createdAt: ago(120) }, { id: 2, name: 'Read', area: 'hobbies', createdAt: ago(120), days: [1, 3, 5] }, { id: 3, name: 'Gym', area: 'health', freq: 'count', count: 3, period: 'week', createdAt: ago(60) }],
    ns_habit_log: log,
    ns_tasks: [{ id: 10, name: 'Call dentist', area: 'health', due: ago(2), done: false, createdAt: ago(4) }, { id: 11, name: 'Essay', area: 'career', due: ago(-3), done: false, createdAt: ago(4) }],
    ns_notes: [{ id: 20, text: 'A good day', ts: '', date: ago(8) }],
  }
}
// open(data) starts the app on Friday 18 December 2026. Any error in the app fails the test.
export const test = base.extend({
  open: async ({ page }, run) => {
    const errors = []
    page.on('pageerror', e => errors.push(String(e)))
    page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|_vercel/.test(m.text())) errors.push(m.text()) })
    await page.route(/youtube|_vercel/, r => r.abort())
    await run(async (data = sampleData(), now = new Date(2026, 11, 18, 10)) => {
      await page.clock.install({ time: now })
      await page.addInitScript(d => { if (!localStorage.getItem('seeded')) { localStorage.setItem('seeded', '1'); for (const k in d) localStorage.setItem(k, JSON.stringify(d[k])) } }, data)
      await page.goto('/')
      return page
    })
    expect(errors).toEqual([])
  },
})
export const button = (page, name, exact = true) => page.getByRole('button', { name, exact })
export const saved = (page, key) => page.evaluate(k => JSON.parse(localStorage.getItem(k)), key)
export const fits = async page => expect(await page.evaluate(() => [...document.querySelectorAll('#root *')].filter(e => { const r = e.getBoundingClientRect(); return r.width && r.right > 391 && !e.closest('[style*="overflow-x"]') && !e.closest('svg') }).map(e => e.outerHTML.slice(0, 160)))).toEqual([])
export const tab = (page, name) => button(page, name).last().click()
