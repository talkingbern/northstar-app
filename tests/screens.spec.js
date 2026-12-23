// Uses the app like a person would, at phone size. Run with: npm run test:screens
import { test, expect, button, saved, fits, tab, ago, sampleData } from './helpers.js'

test('new users give their name, land on Today, and can explore on their own', async ({ open }) => {
  const p = await open({})
  await p.getByPlaceholder('Your first name').fill('Sam'); await button(p, /begin/).click()
  const ask = p.getByRole('dialog', { name: 'Take the tour?' }); await expect(ask).toContainText('Welcome, Sam'); await fits(p)
  await expect(p.getByText("Habits aren't set up yet")).toBeVisible(); await button(p, "I'll explore").click(); await expect(ask).toHaveCount(0)
  await p.reload(); await expect(button(p, 'Today')).toBeVisible(); await expect(ask).toHaveCount(0); await expect(p.getByText(/^Tutorial/)).toHaveCount(0)
  // pick habits without being forced to
  await button(p, 'Set up habits').click(); await p.getByRole('checkbox', { name: /Meditate/ }).click(); await button(p, /Every day · Change/).click()
  await button(p, 'Certain days').first().click(); await expect(button(p, 'Add 1 habit')).toBeDisabled(); await button(p, 'Tuesday').click(); await button(p, 'Done').click()
  await p.getByLabel('Habit name').fill('Gym'); await button(p, 'X times').click(); await button(p, 'More times').click(); await button(p, 'Add to list').click(); await fits(p)
  await button(p, 'Add 2 habits').click()
  expect((await saved(p, 'ns_habits')).map(h => [h.name, h.freq, h.days, h.count])).toEqual([['Meditate', 'days', [2], undefined], ['Gym', 'count', undefined, 4]])
  await expect(p.getByText("Habits aren't set up yet")).toHaveCount(0)
})

test('the setup task ticks itself after the tour and a vision', async ({ open }) => {
  const p = await open({}); await p.getByPlaceholder('Your first name').fill('Sam'); await button(p, /begin/).click()
  await button(p, 'Show me around').click(); await expect(p.getByText('Tutorial 1 of 8')).toBeVisible(); await button(p, 'Skip').click() // skipping doesn't count
  await button(p, /^Tasks/).click(); await expect(p.getByText('Set up Northstar')).toBeVisible(); await expect(button(p, 'Take the tour')).toBeVisible(); await fits(p)
  await button(p, 'Take the tour').click()
  for (let i = 1; i <= 8; i++) { await expect(p.getByText(`Tutorial ${i} of 8`)).toBeVisible(); await fits(p); await button(p, i < 8 ? 'Next →' : 'Done').click() }
  await button(p, /^Tasks/).click(); await expect(p.getByText('Tour taken')).toBeVisible(); await button(p, 'Write your vision').click()
  await p.getByLabel('Vision for Career & Finance').fill('I build things people use.'); await button(p, 'Save').nth(1).click(); await button(p, 'Back').click()
  await button(p, /^Tasks/).click(); await expect(p.getByText('Completed today')).toBeVisible(); expect((await saved(p, 'ns_tasks'))[0]).toMatchObject({ name: 'Set up Northstar', done: true })
})

test('without a vision, Today asks for one from the next day, and Not now waits 3 days', async ({ open }) => {
  const d = sampleData(); d.ns_vision = {}; const p = await open(d)
  await expect(p.getByText('Where do you want to be in 4 years?')).toBeVisible(); await fits(p); await button(p, 'Not now').click()
  await p.clock.setSystemTime(new Date(2026, 11, 20, 10)); await p.reload(); await expect(button(p, 'Today')).toBeVisible(); await expect(p.getByText('Where do you want to be in 4 years?')).toHaveCount(0)
  await p.clock.setSystemTime(new Date(2026, 11, 21, 10)); await p.reload(); await button(p, 'Write my vision').click(); await expect(p.getByLabel('Vision for Career & Finance')).toBeFocused()
  const q = await open({ ...sampleData(), ns_vision: {}, ns_onboarded_at: ago(0) }); await expect(button(q, 'Today')).toBeVisible(); await expect(q.getByText('Where do you want to be in 4 years?')).toHaveCount(0)
})

test('existing users see what is new once', async ({ open }) => {
  const d = sampleData(); delete d.ns_tutorial_v86; const p = await open(d)
  for (let i = 1; i <= 3; i++) { await expect(p.getByText(`What's new ${i} of 3`)).toBeVisible(); await button(p, i < 3 ? 'Next →' : 'Done').click() }
  await p.reload(); await expect(button(p, 'Today')).toBeVisible(); await expect(p.getByText(/^What's new/)).toHaveCount(0)
  expect(await saved(p, 'ns_tasks')).toHaveLength(2) // no setup task for people who already use the app
})

test('a task can be changed in place', async ({ open }) => {
  const p = await open(); await button(p, /^Tasks/).click(); await button(p, 'Change Call dentist').click()
  await p.getByLabel('Task name').fill('Call the dentist'); await button(p, 'Career & Finance').click(); await p.getByLabel('Due date').fill('2026-12-22'); await fits(p); await button(p, 'Save changes').click()
  expect((await saved(p, 'ns_tasks'))[0]).toMatchObject({ id: 10, name: 'Call the dentist', area: 'career', due: '2026-12-22', done: false })
  await expect(p.getByText('Overdue')).toHaveCount(0); await button(p, 'Change Essay').click(); await button(p, 'Cancel').first().click(); expect((await saved(p, 'ns_tasks'))[1].name).toBe('Essay')
})

test('a weekly habit sits with the habits, and can be ticked for an earlier day in Progress', async ({ open }) => {
  const p = await open(); await expect(p.getByText(/^\d+ days in a row/)).toBeVisible(); await expect(button(p, /^Gym, 3 times this week/, false)).toBeVisible()
  await button(p, /^Tasks/).click(); await expect(button(p, /3 times this week/, false)).toHaveCount(0)
  await tab(p, 'Progress'); await button(p, 'Week').click(); await p.locator('span', { hasText: /^[SMTWF]$/ }).nth(3).click() // Wednesday Dec 16
  await p.getByRole('checkbox', { name: /^Gym, Wednesday/ }).click(); await expect(p.getByText('1 of 3 this week')).toBeVisible(); await fits(p)
  expect((await saved(p, 'ns_count_log'))[3]).toEqual(['2026-12-16'])
  await p.getByRole('checkbox', { name: /^Gym, Wednesday/ }).click(); expect((await saved(p, 'ns_count_log'))[3]).toEqual([])
})

test('a new user can fill in the start of the week they joined', async ({ open }) => {
  const p = await open({}); await p.getByPlaceholder('Your first name').fill('Sam'); await button(p, /begin/).click(); await button(p, "I'll explore").click() // Friday
  await button(p, 'Set up habits').click(); await p.getByLabel('Habit name').fill('Gym'); await button(p, 'X times').click(); await button(p, 'Add to list').click()
  await p.getByLabel('Habit name').fill('Stretch'); await button(p, 'Add to list').click(); await button(p, 'Add 2 habits').click()
  await tab(p, 'Progress'); await button(p, 'Week').click(); const bars = p.locator('span', { hasText: /^[SMTWF]$/ })
  await bars.nth(1).click(); await p.getByRole('checkbox', { name: /^Gym, Monday/ }).click(); await p.getByRole('checkbox', { name: /^Stretch, Monday/ }).click()
  await bars.nth(3).click(); await p.getByRole('checkbox', { name: /^Gym, Wednesday/ }).click(); await expect(p.getByText('2 of 3 this week')).toBeVisible()
  await bars.nth(2).click(); await expect(p.getByRole('checkbox', { name: /^Stretch, Tuesday/ })).toHaveAttribute('aria-checked', 'false'); await expect(p.getByText(/^\d+%$/).first()).toBeVisible()
  const [gym, stretch] = await saved(p, 'ns_habits'); expect((await saved(p, 'ns_count_log'))[gym.id]).toEqual(['2026-12-14', '2026-12-16'])
  expect((await saved(p, 'ns_habit_log'))['2026-12-14']).toEqual({ [stretch.id]: true })
  await tab(p, 'Today'); await expect(button(p, /^Gym, 3 times this week.*2\/3/, false)).toBeVisible()
})

test('today: habits, tasks and the checkboxes of a weekly habit', async ({ open }) => {
  const p = await open(); await expect(p.getByText('5 day streak')).toBeVisible(); await expect(p.getByText('0 of 3 complete')).toBeVisible()
  await p.getByText('Exercise').click(); await expect(p.getByText('1 of 3 complete')).toBeVisible(); await expect(p.getByText('6 day streak')).toBeVisible()
  await button(p, /^Gym/).click(); for (let i = 0; i < 3; i++) await p.getByRole('checkbox').nth(i).click()
  await expect(p.getByText('4 of 6 complete')).toBeVisible(); await p.getByRole('checkbox').first().click(); await expect(button(p, /Gym.*2\/3/)).toBeVisible()
  await button(p, /^Tasks/).click(); await expect(p.getByText('Essay')).toBeVisible()
  await button(p, '+ Add task').click(); await p.getByPlaceholder('Task name').fill('New task'); await button(p, 'Lifestyle').click(); await button(p, 'Add task').click()
  expect((await saved(p, 'ns_tasks')).at(-1)).toMatchObject({ name: 'New task', area: 'lifestyle', due: ago(0) })
})

test('a missed day pauses a streak, and the big milestone line waits for day 60', async ({ open }) => {
  const d = sampleData(), log = d.ns_habit_log = {}; for (let i = 2; i < 8; i++) log[ago(i)] = { 1: true }
  const p = await open(d); await expect(p.getByText('6 day streak (paused)')).toBeVisible(); await p.getByText('Exercise').click()
  await expect(p.getByText('7 day streak!')).toBeVisible(); await expect(p.getByText(/good start/)).toBeVisible(); await expect(p.getByText(/who you are/)).toHaveCount(0)
})
test('day 60 gets the big line', async ({ open }) => {
  const d = sampleData(), log = d.ns_habit_log = {}; for (let i = 1; i < 60; i++) log[ago(i)] = { 1: true }
  const p = await open(d); await p.getByText('Exercise').click(); await expect(p.getByText('60 day streak!')).toBeVisible(); await expect(p.getByText(/who you are/)).toBeVisible()
})

test('welcome back shows once after days away, never on a normal day', async ({ open }) => {
  const d = sampleData(); d.ns_last_opened = ago(6); const p = await open(d), title = p.getByRole('dialog', { name: 'Welcome back' })
  await expect(title).toBeVisible(); await fits(p); await button(p, 'Change my habits').click(); await expect(button(p, 'Edit Exercise')).toBeVisible()
  await p.reload(); await expect(button(p, 'Today')).toBeVisible(); await expect(title).toHaveCount(0)
})
test('welcome back also shows when the phone reopens the app without reloading', async ({ open }) => {
  const p = await open(), title = p.getByRole('dialog', { name: 'Welcome back' }); await expect(button(p, 'Today')).toBeVisible(); await expect(title).toHaveCount(0)
  const show = () => p.evaluate(() => document.dispatchEvent(new Event('visibilitychange')))
  await p.clock.setSystemTime(new Date(2026, 11, 20, 10)); await show(); await expect(title).toHaveCount(0)
  await p.clock.setSystemTime(new Date(2026, 11, 27, 10)); await show(); await expect(title).toBeVisible(); await expect(p.getByText('Weekly check-in')).toHaveCount(0)
  await button(p, 'Go to today').click(); await expect(title).toHaveCount(0); await expect(p.getByText('Sunday, December 27')).toBeVisible()
})
test('asks the browser to protect saved data', async ({ open, page }) => {
  await page.addInitScript(() => { window.asked = 0; Object.defineProperty(navigator, 'storage', { value: { persisted: async () => false, persist: async () => { window.asked++; return true } } }) })
  const p = await open(); await expect.poll(() => p.evaluate(() => window.asked)).toBeGreaterThan(0)
})

test('a task cannot be added with "Pick date" and no date', async ({ open }) => {
  const p = await open(); await button(p, /^Tasks/).click(); await button(p, '+ Add task').click()
  await p.getByPlaceholder('Task name').fill('Someday'); await p.getByText('Pick date').click(); await expect(button(p, 'Add task')).toBeDisabled()
})

test('the app moves on to the new day if it stays open past midnight', async ({ open }) => {
  const p = await open(sampleData(), new Date(2026, 11, 18, 23, 59)); await expect(p.getByText('Friday, December 18')).toBeVisible()
  await p.clock.runFor(120000); await expect(p.getByText('Saturday, December 19')).toBeVisible()
})

test('vision card hides for the day, and goals live next to vision', async ({ open }) => {
  const p = await open(); await button(p, 'Hide for today').click(); await p.reload(); await expect(button(p, 'Today')).toBeVisible(); await expect(p.getByText(/Your 4-year vision/)).toHaveCount(0)
  await p.clock.setSystemTime(new Date(2026, 11, 19, 10)); await p.reload(); await expect(p.getByText(/Your 4-year vision/)).toBeVisible()
  await tab(p, 'Vision'); await button(p, /^Goals/).click(); await p.getByText('Career & Finance').click(); await expect(p.getByText('Reach 100 users')).toBeVisible()
})

test('settings: edit a habit in place', async ({ open }) => {
  const p = await open(); await button(p, /Edit in Settings/).click(); await button(p, 'Edit Exercise').click()
  await p.getByLabel('Habit name').fill('Run'); await button(p, 'Certain days').click(); await button(p, 'Monday').click(); await button(p, 'Save changes').click()
  expect((await saved(p, 'ns_habits'))[0]).toMatchObject({ id: 1, name: 'Run', freq: 'days', days: [1] })
})

test('a habit shows the goal it is for, daily and weekly', async ({ open }) => {
  const d = sampleData(); d.ns_goals.health = { '1yr': [{ text: 'Run a half-marathon', label: '1 year' }], '6mo': [{ text: 'Run 5 km', label: '6 months' }] }
  const p = await open(d); await expect(p.getByText(/^For:/)).toHaveCount(0); await button(p, /Edit in Settings/).click()
  for (const [name, goal] of [['Exercise', 'Run 5 km'], ['Gym', 'Run a half-marathon']]) { await button(p, `Edit ${name}`).click(); await button(p, goal).click(); await fits(p); await button(p, 'Save changes').click() }
  await button(p, 'Back').click(); await expect(p.getByText('For: Run 5 km')).toBeVisible(); await expect(p.getByText('For: Run a half-marathon')).toBeVisible()
})

test('inside the Android app, every change reaches the widget', async ({ open, page }) => {
  await page.addInitScript(() => { window.sent = []; window.androidBridge = { postMessage() {} }; window.Capacitor = { nativePromise: async (...a) => { if (a[0] === 'Widget') window.sent.push(a) } } })
  const p = await open(), last = () => p.evaluate(() => { const [plugin, method, o] = window.sent.at(-1) || []; return o && [plugin, method, JSON.parse(o.data).habits.map(h => h.done)] })
  await expect.poll(last).toEqual(['Widget', 'update', [false, false]]); await p.getByText('Exercise').click(); await expect.poll(last).toEqual(['Widget', 'update', [true, false]])
  await button(p, /Edit in Settings/).click(); await expect(button(p, 'Save backup')).toHaveCount(0); await expect(button(p, 'Copy as text')).toBeVisible()
})

test('settings: save a backup, lose everything, restore it', async ({ open }) => {
  const p = await open(); await p.evaluate(() => { navigator.canShare = () => false }); await button(p, /Edit in Settings/).click()
  const [file] = await Promise.all([p.waitForEvent('download'), button(p, 'Save backup').click()]); expect(file.suggestedFilename()).toBe(`northstar-backup-${ago(0)}.json`)
  const path = await file.path(); await button(p, 'Delete Read').click(); await button(p, 'Delete anyway').click(); expect(await saved(p, 'ns_habits')).toHaveLength(2)
  await button(p, 'Restore').click(); await p.getByLabel('Pasted backup').fill('nonsense'); await button(p, 'Check pasted backup').click(); await expect(p.getByRole('alert')).toContainText("isn't a Northstar backup")
  await p.locator('input[type=file]').setInputFiles(path); await expect(p.getByText(/3 habits, 2 tasks, 1 note\./)).toBeVisible(); await button(p, 'Replace and restore').click()
  await expect(p.getByText('5 day streak')).toBeVisible(); expect(await saved(p, 'ns_habits')).toHaveLength(3)
})

test('progress: move between periods and add a note to a past day', async ({ open }) => {
  const p = await open(); await tab(p, 'Progress'); await button(p, 'Month').click(); await button(p, 'Previous month').click(); await button(p, /November 2026/).click(); await button(p, 'Sep').click()
  await expect(p.getByText('September 2026')).toBeVisible(); await p.getByText('View this month').click(); await expect(button(p, 'Next month')).toBeDisabled()
  const g = await p.locator('svg[viewBox="0 0 340 210"]').boundingBox(); await p.touchscreen.tap(g.x + g.width * (30 + 296 * 2 / 30) / 340, g.y + 80)
  await button(p, 'Add a note').click(); await p.getByLabel(/^Note for/).fill('Late note'); await button(p, 'Save note').click(); expect((await saved(p, 'ns_notes'))[0].date).toBe('2026-12-03')
})

test('inspire: notes, future message and quotes by theme', async ({ open }) => {
  const p = await open(); await tab(p, 'Inspire'); await button(p, /^Notes/).click(); await p.getByLabel('New note').fill('Idea'); await button(p, 'Save note').click(); await button(p, 'Close').click()
  await button(p, /Message to your future self/).click(); await p.getByLabel('Message', { exact: true }).fill('Hi'); await p.getByLabel('Deliver on').fill('2026-12-25'); await button(p, 'Send to future self').click(); await button(p, 'Close').click()
  expect((await saved(p, 'ns_future_messages'))[0].deliverOn).toBe('2026-12-25'); await button(p, 'Focus').click(); await expect(p.getByText(/^1 of/)).toBeVisible()
  await button(p, 'Next quote').click(); await expect(p.getByText(/^2 of/)).toBeVisible()
})

for (const dark of [true, false]) test(`very long text fits every screen, ${dark ? 'dark' : 'light'}`, async ({ open }) => {
  const long = 'Supercalifragilistic'.repeat(8), d = sampleData(); d.ns_theme = dark; d.ns_habits.forEach(h => { h.name = long }); d.ns_tasks.forEach(t => { t.name = long }); d.ns_notes.push({ id: 21, text: long, ts: '', date: ago(0) })
  d.ns_vision = { career: long, health: long }; d.ns_goals.career['1yr'][0].text = long; d.ns_goals.health = { '1yr': [{ text: long, label: '1 year' }] }; d.ns_future_messages = [{ id: 30, message: long, deliverOn: ago(-9), createdAt: ago(0) }]
  const p = await open(d); await fits(p); await button(p, /3 times this week/, false).click(); await fits(p); await button(p, /^Tasks/).click(); await fits(p)
  await tab(p, 'Progress'); await fits(p); await tab(p, 'Inspire'); await fits(p); await button(p, /^Notes/).click(); await fits(p); await button(p, 'Close').click(); await button(p, /^Message/).click(); await fits(p); await button(p, 'Close').click()
  await tab(p, 'Vision'); await p.getByText('Career & Finance').click(); await fits(p); await button(p, /^Goals/).click(); await p.getByText('Career & Finance').click(); await fits(p); await button(p, 'Settings').click(); await fits(p)
})

test('a message from the past with long text can be closed', async ({ open }) => {
  const d = sampleData(); d.ns_future_messages = [{ id: 30, message: 'word '.repeat(900), deliverOn: ago(0), createdAt: ago(30) }]; const p = await open(d)
  await button(p, /Continue/).click(); await expect(p.getByText(/past self/)).toHaveCount(0)
})

const visitAll = async p => {
  await fits(p); await button(p, /^Tasks/).click(); await fits(p); await tab(p, 'Progress')
  for (const s of ['Week', 'Month', 'Year', 'All time']) { await button(p, s).click(); await fits(p) }
  await button(p, /^All time/).last().click(); await fits(p); await tab(p, 'Inspire'); await fits(p); await tab(p, 'Vision'); await fits(p); await button(p, /^Goals/).click(); await fits(p); await button(p, 'Settings').click(); await fits(p)
}
test('every screen works with nothing in it', async ({ open }) => {
  const p = await open({ ns_onboarded: true, ns_onboarded_at: ago(0), ns_tutorial_done: true, ns_tutorial_v8: true, ns_tutorial_v84: true, ns_tutorial_v85: true, ns_tutorial_v86: true }); await expect(p.getByText("Habits aren't set up yet")).toBeVisible(); await visitAll(p)
})
test('every screen works if the phone clock was set back', async ({ open }) => { await visitAll(await open(sampleData(), new Date(2026, 5, 1, 10))) })

// ─── 8.4 ──────────────────────────────────────────────────────────────────────
test('earlier days: any day this week can be fixed in Progress, older weeks cannot', async ({ open }) => {
  const d = sampleData(); d.ns_habit_log[ago(1)] = {}; const p = await open(d); await expect(p.getByText(/^Yesterday/)).toHaveCount(0)
  await tab(p, 'Progress'); await button(p, 'Week').click(); const bars = p.locator('span', { hasText: /^[SMTWF]$/ })
  await bars.nth(4).click(); await p.getByRole('checkbox', { name: /^Exercise, Thursday/ }).click() // yesterday
  expect((await saved(p, 'ns_habit_log'))[ago(1)]).toEqual({ 1: true }); await expect(p.getByText(/You can change any day this week/)).toBeVisible()
  await bars.nth(1).click(); await expect(p.getByRole('checkbox', { name: /^Exercise, Monday/ })).toBeVisible() // 4 days back, same week
  await button(p, 'Previous week').click(); const g = await p.locator('svg[viewBox="0 0 340 210"]').boundingBox(); await p.touchscreen.tap(g.x + g.width * 326 / 340, g.y + 80); await expect(p.getByText(/^Saturday, Dec 12/)).toBeVisible(); await expect(p.getByText('Only days in this week can be changed.')).toBeVisible(); await expect(p.getByRole('checkbox', { name: /Saturday/ })).toHaveCount(0)
  await tab(p, 'Today'); await expect(p.getByText('5 day streak', { exact: true })).toBeVisible()
})

test('settings: gear on every screen, sticky header, sections open and close', async ({ open }) => {
  const p = await open(); await expect(button(p, 'Share progress')).toHaveCount(0); await expect(button(p, 'Light')).toHaveCount(0)
  for (const t of ['Progress', 'Inspire', 'Vision', 'Today']) { await tab(p, t); await expect(button(p, 'Settings')).toBeVisible() }
  await button(p, 'Settings').click(); await expect(button(p, /^My vision/)).toHaveAttribute('aria-expanded', 'false'); await expect(button(p, 'Edit Exercise')).toHaveCount(0)
  await button(p, /^My habits/).click(); await expect(button(p, 'Edit Exercise')).toBeVisible(); await fits(p)
  await p.mouse.wheel(0, 5000); await expect(button(p, 'Back')).toBeInViewport(); await button(p, 'Back').click(); await expect(button(p, 'Today')).toBeVisible()
  await button(p, /Edit in Settings/).click(); await expect(button(p, 'Edit Exercise')).toBeInViewport()
})

test('finishing the day celebrates once, and coming back after a miss says so', async ({ open }) => {
  const d = sampleData(); d.ns_habit_log[ago(1)] = {}; const p = await open(d)
  await p.getByText('Exercise').click(); await expect(p.getByRole('status')).toContainText('You came back'); await fits(p)
  await p.getByText('Read', { exact: true }).click(); const done = p.getByRole('dialog', { name: "Today's habits are done" })
  await expect(done).toBeVisible(); await expect(done).toContainText(/shown up on \d+ days/); await fits(p); await button(p, 'Nice').click()
  await p.getByText('Read', { exact: true }).click(); await p.getByText('Read', { exact: true }).click(); await expect(done).toHaveCount(0)
  await expect(p.getByText(/You've shown up on \d+ days/)).toBeVisible()
})

test('goals show their habits, can be achieved and undone; vision shows proof', async ({ open }) => {
  const d = sampleData(); d.ns_goals.health = { '1yr': [{ text: 'Run a half-marathon', label: '1 year' }] }; const p = await open(d)
  await tab(p, 'Vision'); await p.getByText('Health & Fitness').click(); await expect(p.getByText('Proof so far')).toBeVisible(); await expect(p.getByText(/^Exercise: \d+ times$/)).toBeVisible(); await fits(p)
  await button(p, /^Goals/).click(); await p.getByText('Health & Fitness').click()
  await expect(p.getByText(/^\d+% in the last 30 days$/).first()).toBeVisible(); await expect(p.getByText('Exercise', { exact: true })).toBeVisible(); await fits(p)
  await button(p, 'Mark achieved').first().click(); await expect(p.getByText(/^Achieved Dec 18, 2026$/)).toBeVisible(); await expect(p.getByText(/real step toward/)).toBeVisible()
  expect((await saved(p, 'ns_goals')).health['1yr'][0].achieved).toBe(ago(0)); await expect(p.getByText('Achieved', { exact: true })).toBeVisible()
  await button(p, 'Undo').click(); expect((await saved(p, 'ns_goals')).health['1yr'][0].achieved).toBeUndefined()
  await p.getByText('Career & Finance').click(); await expect(p.getByText(/No habits for this goal yet/)).toBeVisible()
})

test('the last 7 days recap, on Progress and in the Sunday check-in', async ({ open }) => {
  const p = await open(); await tab(p, 'Progress'); await button(p, 'Your last 7 days').click()
  const sheet = p.getByRole('dialog', { name: 'Your last 7 days' }); await expect(sheet).toContainText('Dec 11 – Dec 17'); await expect(sheet).toContainText('days you showed up'); await expect(sheet).toContainText('Most often: Exercise'); await fits(p)
  const d = sampleData(); d.ns_weekly_checkin = []; const q = await open(d, new Date(2026, 11, 20, 10)); await expect(q.getByText('Weekly check-in')).toBeVisible(); await expect(q.getByText('days you showed up')).toBeVisible(); await fits(q)
})

// A pretend Android: records what Northstar asks the notification plugin to do
const fakeAndroid = allow => {
  window.calls = []; window.androidBridge = { postMessage() {} }
  const methods = ['checkPermissions', 'requestPermissions', 'schedule', 'cancel'].map(name => ({ name, rtype: 'promise' }))
  window.Capacitor = { PluginHeaders: [{ name: 'LocalNotifications', methods }], nativePromise: async (plugin, method, o) => {
    if (plugin !== 'LocalNotifications') return
    window.calls.push([method, o]); if (method.endsWith('Permissions')) return { display: window.allow ? 'granted' : 'denied' }
    return {}
  } }
  window.allow = allow
}
test('reminder: Android only, asks permission, then plans reminders at the chosen time', async ({ open, page }) => {
  await page.addInitScript(fakeAndroid, false)
  const p = await open(); await button(p, /Edit in Settings/).click(); const sw = p.getByRole('switch', { name: 'Daily reminder' }); await fits(p)
  await sw.click(); await expect(p.getByRole('alert')).toContainText("didn't allow"); await expect(sw).toHaveAttribute('aria-checked', 'false')
  await p.evaluate(() => { window.allow = true }); await sw.click(); await expect(sw).toHaveAttribute('aria-checked', 'true')
  await p.locator('input[type=time]').fill('07:30'); expect(await saved(p, 'ns_reminder')).toEqual({ on: true, time: '07:30' })
  const planned = () => p.evaluate(() => (window.calls.filter(c => c[0] === 'schedule').at(-1)?.[1].notifications || []).map(n => [n.title, new Date(n.schedule.at).getHours(), new Date(n.schedule.at).getMinutes()]))
  await expect.poll(async () => (await planned())[0]).toEqual(['Today: Exercise', 7, 30]) // 7:30 today has passed, so the first is tomorrow, a Saturday without Read
  await sw.click(); await expect.poll(async () => p.evaluate(() => window.calls.at(-1)[0])).toBe('cancel')
})
test('no reminder setting on the website', async ({ open }) => {
  const p = await open(); await button(p, /Edit in Settings/).click(); await expect(p.getByText('Your name')).toBeVisible(); await expect(p.getByText('Daily reminder', { exact: true })).toHaveCount(0)
})
