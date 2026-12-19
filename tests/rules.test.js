// The rules behind percentages, streaks, backups and daily content. Run with: npm test
import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest'
import * as s from '../src/store'
import { QUOTES, THEMES, quoteForDay, videosForDay } from '../src/quotes'
import { widgetData } from '../src/widget'
import { makeBackup, readBackup, restoreBackup } from '../src/backup'

const go = (date, hour = 10) => { const d = s.parseDate(date); d.setHours(hour); vi.setSystemTime(d) }
const score = date => { const d = s.getDayStats(date); return `${d.done}/${d.total}` }
const habit = id => s.getHabits().find(h => h.id === id)

beforeEach(() => {
  const m = new Map()
  vi.stubGlobal('localStorage', { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k) })
  vi.useFakeTimers()
})
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals() })

describe('daily and certain-day habits', () => {
  it('keeps a streak over rest days, pauses it after one miss and ends it after two', () => {
    go('2026-12-07'); const h = s.addHabit({ name: 'Run', area: 'health', freq: 'days', days: [1, 3] }) // Mon, Wed
    s.toggleHabitForDay(h.id, '2026-12-07', true)
    go('2026-12-09'); expect(s.getStreak(h)).toBe(1)
    s.toggleHabitForDay(h.id, '2026-12-09', true)
    go('2026-12-13'); expect(s.getStreak(h)).toBe(2)
    go('2026-12-15'); expect(s.streakText(h)).toBe('2 day streak (paused)')
    go('2026-12-16'); expect(s.streakText(h)).toBe('2 day streak (paused)')
    go('2026-12-17'); expect(s.getStreak(h)).toBe(0); expect(s.streakText(h)).toBe('Best streak: 2 days')
  })
  it('picks the streak back up, without counting the missed day', () => {
    go('2026-12-01'); const h = s.addHabit({ name: 'Read', area: 'health' })
    for (const d of ['01', '02', '04']) s.toggleHabitForDay(h.id, `2026-12-${d}`, true)
    go('2026-12-04'); expect(s.getStreakInfo(h)).toEqual({ current: 3, best: 3, paused: false })
    expect(score('2026-12-03')).toBe('0/1') // still a miss in the percentages
    go('2026-12-08'); s.toggleHabitForDay(h.id, '2026-12-08', true); expect(s.getStreakInfo(h)).toEqual({ current: 1, best: 3, paused: false })
  })
  it('reads habits saved before v8', () => {
    go('2026-12-18')
    localStorage.setItem('ns_habits', JSON.stringify([{ id: 1, name: 'A', area: 'health' }, { id: 2, name: 'B', area: 'health', days: [5] }, { id: 3, name: 'C', area: 'health', days: [0, 1, 2, 3, 4, 5, 6] }]))
    expect(s.getHabits().map(h => h.freq)).toEqual(['daily', 'days', 'daily'])
  })
  it('keeps past percentages when the schedule is edited', () => {
    go('2026-12-01'); const h = s.addHabit({ name: 'A', area: 'health' }); s.toggleHabitForDay(h.id, '2026-12-01', true)
    go('2026-12-03'); s.updateHabit(h.id, { name: 'B', area: 'career', freq: 'days', days: [1] })
    expect([score('2026-12-01'), score('2026-12-02'), score('2026-12-03')]).toEqual(['1/1', '0/1', '0/0'])
    expect(habit(h.id)).toMatchObject({ name: 'B', area: 'career' })
  })
})

describe('N times per period habits', () => {
  it('counts ticks on their day and misses on the last day, once the week is over', () => {
    go('2026-11-29'); const h = s.addHabit({ name: 'Gym', area: 'health', freq: 'count', count: 3, period: 'week' })
    expect(score('2026-11-29')).toBe('0/0')
    s.addTick(h.id); go('2026-12-02'); s.addTick(h.id); s.addTick(h.id); expect(score('2026-12-02')).toBe('2/2')
    s.removeTick(h.id, '2026-12-02'); expect(score('2026-12-02')).toBe('1/1')
    go('2026-12-05', 23); expect(score('2026-12-05')).toBe('0/0')
    go('2026-12-06', 0); expect(score('2026-12-05')).toBe('0/1')
    expect(s.getWeekStats('2026-12-05').pct).toBe(67)
    expect(s.getPeriodStatus(h).ticks).toEqual([])
  })
  it('counts completed periods in a row', () => {
    go('2026-11-29'); const h = s.addHabit({ name: 'Call', area: 'family', freq: 'count', count: 1, period: 'week' })
    s.addTick(h.id); go('2026-12-08'); s.addTick(h.id); expect(s.streakText(h)).toBe('2 weeks in a row')
    go('2026-12-14'); expect(s.getStreak(h)).toBe(2)
    go('2026-12-20'); expect(s.getStreak(h)).toBe(0)
  })
  it('handles months, and has no misses in a month joined halfway', () => {
    go('2027-01-30'); const h = s.addHabit({ name: 'Golf', area: 'hobbies', freq: 'count', count: 2, period: 'month' })
    go('2027-02-01'); expect(score('2027-01-31')).toBe('0/0'); s.addTick(h.id)
    go('2027-03-01'); expect(score('2027-02-28')).toBe('0/1')
  })
  it('uses the target that applied at the time', () => {
    go('2026-11-29'); const h = s.addHabit({ name: 'Gym', area: 'health', freq: 'count', count: 1, period: 'week' })
    go('2026-12-08'); s.updateHabit(h.id, { name: 'Gym', area: 'health', freq: 'count', count: 5, period: 'week' })
    go('2026-12-13'); expect([score('2026-12-05'), score('2026-12-12')]).toEqual(['0/1', '0/5'])
  })
  it('keeps today when a habit moves between types', () => {
    go('2026-12-18'); const h = s.addHabit({ name: 'A', area: 'health' }); s.toggleHabitForDay(h.id, '2026-12-18', true)
    s.updateHabit(h.id, { name: 'A', area: 'health', freq: 'count', count: 2, period: 'week' }); expect(score('2026-12-18')).toBe('1/1')
    s.updateHabit(h.id, { name: 'A', area: 'health', freq: 'daily' }); expect(score('2026-12-18')).toBe('1/1')
  })
})

describe('the goal behind a habit', () => {
  it('uses the only goal in the area until one is picked, and forgets deleted goals', () => {
    go('2026-12-18'); const h = s.addHabit({ name: 'Run', area: 'health' }), why = () => s.getHabitGoal(habit(h.id)), pick = goal => s.updateHabit(h.id, { name: 'Run', area: 'health', goal, freq: 'daily' })
    expect(why()).toBe(''); s.saveGoals({ health: { '1yr': [{ text: 'Half-marathon' }] }, career: { '1yr': [{ text: 'Job' }] } }); expect(why()).toBe('Half-marathon')
    pick(''); expect(why()).toBe('')
    s.saveGoals({ health: { '1yr': [{ text: 'Half-marathon' }], '6mo': [{ text: '5 km' }] } }); pick(undefined); expect(why()).toBe('')
    pick('5 km'); expect(why()).toBe('5 km'); s.saveGoals({ health: { '1yr': [{ text: 'Half-marathon' }] } }); expect(why()).toBe('')
  })
})

describe('Android widget', () => {
  it('gets habits, tasks and weekly-count habits, with the dates it needs to roll over by itself', () => {
    go('2026-12-18'); const a = s.addHabit({ name: 'Run', area: 'health' }); s.addHabit({ name: 'Read', area: 'hobbies', freq: 'days', days: [1, 3] }); const g = s.addHabit({ name: 'Gym', area: 'health', freq: 'count', count: 2, period: 'week' })
    s.toggleHabitForDay(a.id, '2026-12-18', true); s.addTick(g.id)
    s.addTask({ name: 'Later', area: 'career', due: '2026-12-20' }); const t = s.addTask({ name: 'Now', area: 'career', due: '2026-12-18' }); s.completeTask(t.id)
    const green = '#97C459', blue = '#7AAEDF'
    expect(widgetData()).toEqual({ date: '2026-12-18', dark: true,
      habits: [{ name: 'Run', color: green, days: [0, 1, 2, 3, 4, 5, 6], done: true }, { name: 'Read', color: '#EF9F27', days: [1, 3], done: false }],
      tasks: [{ name: 'Now', color: blue, due: '2026-12-18', done: true }, { name: 'Later', color: blue, due: '2026-12-20', done: false }],
      repeats: [{ name: 'Gym', color: green, count: 2, ticks: 1, end: '2026-12-19' }] })
    go('2026-12-19'); expect(widgetData().tasks.map(x => x.name)).toEqual(['Later'])
  })
})

describe('tasks and notes', () => {
  it('shows overdue tasks today and a miss on the day they were due', () => {
    go('2026-12-01'); const t = s.addTask({ name: 'Essay', area: 'career', due: '2026-12-01' })
    go('2026-12-03'); expect([score('2026-12-01'), score('2026-12-02'), score('2026-12-03')]).toEqual(['0/1', '0/0', '0/1'])
    s.completeTask(t.id); expect([score('2026-12-01'), score('2026-12-03')]).toEqual(['0/1', '1/1'])
    s.uncompleteTask(t.id); expect(score('2026-12-03')).toBe('0/1')
  })
  it('puts a note on the chosen day', () => { go('2026-12-18'); s.addNote('x', '2026-12-03'); expect(s.getNotesForDay('2026-12-03')).toHaveLength(1) })
})

describe('many days at once', () => {
  it('gives the same answers as one day at a time', () => {
    go('2026-11-29'); const h = s.addHabit({ name: 'A', area: 'health' }), g = s.addHabit({ name: 'B', area: 'health', freq: 'count', count: 2, period: 'week' })
    s.toggleHabitForDay(h.id, '2026-11-30', true); s.addTick(g.id); go('2026-12-18')
    const days = s.getDaysInRange('2026-11-29', '2026-12-18'); expect(s.getStatsForDays(days)).toEqual(days.map(d => s.getDayStats(d)))
  })
})

describe('dates', () => {
  it('never skips or repeats a day, including clock changes and leap years', () => {
    let d = '2027-01-01'
    for (let i = 0; i < 800; i++) { const n = s.addDays(d, 1); expect(s.dayNumber(n) - s.dayNumber(d)).toBe(1); d = n }
    expect(s.getDaysInRange('2027-01-01', '2028-12-31')).toHaveLength(731)
  })
})

describe('quotes and videos', () => {
  it('shows every quote before repeating, never the same author twice in a row', () => {
    const list = Array.from({ length: QUOTES.length * 2 + 1 }, (_, i) => quoteForDay(s.addDays('2026-12-18', i)))
    expect(new Set(list.slice(0, QUOTES.length)).size).toBe(QUOTES.length)
    list.slice(1).forEach((q, i) => expect(q.author).not.toBe(list[i].author))
    expect(QUOTES.every(q => THEMES[q.tag])).toBe(true)
    expect(QUOTES.filter(q => q.author === 'Jordan Peterson').length / QUOTES.length).toBeLessThanOrEqual(0.25)
  })
  it('starts with a different video each day', () => { for (let i = 0; i < 20; i++) expect(videosForDay(s.addDays('2026-12-18', i))[0].id).not.toBe(videosForDay(s.addDays('2026-12-18', i + 1))[0].id) })
})

describe('backup', () => {
  const fill = () => { go('2026-12-18'); s.setOnboarded(true); s.setUser({ name: 'Zoë' }); const h = s.addHabit({ name: 'Gym', area: 'health', freq: 'count', count: 3, period: 'week' }); s.addTick(h.id); s.addNote('"quotes" and ünïcode') }
  it('restores everything exactly, and drops what came after', () => {
    fill(); const text = makeBackup(); s.addHabit({ name: 'Later', area: 'health' }); s.addTask({ name: 'Later', area: 'health' })
    const b = readBackup(text); expect(b.counts).toEqual({ habits: 1, tasks: 0, notes: 1 })
    restoreBackup(b); expect(makeBackup()).toBe(text)
  })
  it('refuses files that are not a good backup', () => {
    fill(); const good = JSON.parse(makeBackup())
    for (const bad of ['', 'hello', 'null', '[]', '{"app":"other"}', JSON.stringify({ ...good, version: 2 }), JSON.stringify({ ...good, data: { ...good.data, ns_habits: 'x' } }), JSON.stringify({ ...good, data: { ...good.data, ns_habits: [null] } }), JSON.stringify({ ...good, data: {} })]) expect(() => readBackup(bad)).toThrow()
  })
  it('puts the old data back if storage fills up halfway', () => {
    fill(); const b = readBackup(makeBackup()); s.addNote('newer'); const before = makeBackup()
    const real = localStorage.setItem; let n = 0; localStorage.setItem = (k, v) => { if (++n === 3) throw new Error('full'); real(k, v) }
    expect(() => restoreBackup(b)).toThrow(/space/); expect(makeBackup()).toBe(before)
  })
})

describe('time away', () => {
  it('needs 3 full days without opening the app, and ignores new users', () => {
    go('2026-12-01'); expect(s.hasBeenAway()).toBe(false); s.markOpened(); go('2026-12-10'); expect(s.hasBeenAway()).toBe(false)
    s.setOnboarded(true); go('2026-12-04'); expect(s.hasBeenAway()).toBe(false); go('2026-12-05'); expect(s.hasBeenAway()).toBe(true)
    const text = makeBackup(); s.markOpened(); restoreBackup(readBackup(text)); expect(s.hasBeenAway()).toBe(false)
  })
})

describe('damaged storage', () => {
  it('falls back instead of crashing', () => {
    go('2026-12-18'); for (const k of ['ns_habits', 'ns_tasks', 'ns_notes', 'ns_vision', 'ns_habit_log', 'ns_goals']) localStorage.setItem(k, 'null')
    expect(score('2026-12-18')).toBe('0/0'); expect(s.getOnboardingScore()).toBe(0)
  })
})
