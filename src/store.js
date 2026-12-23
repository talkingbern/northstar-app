// store.js — central persistent data layer

export const KEYS = {
  user:           'ns_user',
  vision:         'ns_vision',
  goals:          'ns_goals',
  habits:         'ns_habits',
  tasks:          'ns_tasks',
  habitLog:       'ns_habit_log',
  countLog:       'ns_count_log',
  taskLog:        'ns_task_log',
  notes:          'ns_notes',
  onboarded:      'ns_onboarded',
  onboardedAt:    'ns_onboarded_at',
  theme:          'ns_theme',
  nextId:         'ns_next_id',
  futureMessages: 'ns_future_messages',
  weeklyCheckin:  'ns_weekly_checkin',
  milestones:     'ns_milestones',
  tutorialDone:   'ns_tutorial_done',
  tutorialV8:     'ns_tutorial_v8',
  videoSeen:      'ns_video_seen',
  visionCardHidden: 'ns_vision_card_hidden',
  tutorialV84:    'ns_tutorial_v84',
  reminder:       'ns_reminder',
  tutorialV85:    'ns_tutorial_v85',
  tourOffered:    'ns_tour_offered',
  widgetShow:     'ns_widget_show',
  tutorialV86:    'ns_tutorial_v86',
};

function load(key, fallback) {
  try { const r = localStorage.getItem(key); return (r === null ? null : JSON.parse(r)) ?? fallback; }
  catch { return fallback; }
}
const onSave = []; // told about every save, so the Android widget and reminders stay up to date
export function addOnSave(fn) { onSave.push(fn); }
function save(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch(e) { console.warn('Storage error:', e); }
  onSave.forEach(fn => fn());
}
function getNextId() { const c = load(KEYS.nextId, 1); save(KEYS.nextId, c + 1); return c; }

// ─── User ─────────────────────────────────────────────────────────────────────
export function getUser() { return load(KEYS.user, { name: '' }); }
export function setUser(u) { save(KEYS.user, u); }

// ─── Onboarding ───────────────────────────────────────────────────────────────
export function isOnboarded() { return load(KEYS.onboarded, false); }
export function setOnboarded(v) {
  save(KEYS.onboarded, v);
  if (v && !load(KEYS.onboardedAt, null)) save(KEYS.onboardedAt, today());
}
export function getOnboardedAt() { return load(KEYS.onboardedAt, null); }

// ─── Time away ────────────────────────────────────────────────────────────────
// Kept out of KEYS so restoring an old backup doesn't look like a long absence.
const LAST_OPENED = 'ns_last_opened';
export function markOpened() { save(LAST_OPENED, today()); }
// True after at least 3 full days without opening the app
export function hasBeenAway() {
  const last = load(LAST_OPENED, null);
  return !!last && isOnboarded() && dayNumber(today()) - dayNumber(last) > 3;
}
// Ask the browser not to clear our data when the phone runs low on space. It may say no.
export async function protectStorage() {
  try { if (!(await navigator.storage.persisted())) await navigator.storage.persist(); } catch { /* not supported here */ }
}

// ─── Video ────────────────────────────────────────────────────────────────────
export function hasSeenVideo() { return load(KEYS.videoSeen, false); }
export function markVideoSeen() { save(KEYS.videoSeen, true); }

// ─── Tutorial ─────────────────────────────────────────────────────────────────
export function isTutorialDone() { return load(KEYS.tutorialDone, false); }
export function isWhatsNewDone() { return load(KEYS.tutorialV86, false); } // the short tour of what's new, for existing users
// Marks the current "what's new" as seen. Finishing the full tour also counts as having taken it.
export function setWhatsNewDone() { save(KEYS.tutorialV8, true); save(KEYS.tutorialV84, true); save(KEYS.tutorialV85, true); save(KEYS.tutorialV86, true); }
export function setTutorialDone() { save(KEYS.tutorialDone, true); setWhatsNewDone(); checkSetupTask(); }
// New users are asked once whether they want the tour
export function isTourOffered() { return load(KEYS.tourOffered, false) || isTutorialDone(); }
export function setTourOffered() { save(KEYS.tourOffered, true); setWhatsNewDone(); }

// ─── Theme ────────────────────────────────────────────────────────────────────
export function getThemePref() { return load(KEYS.theme, true); } // default dark
export function setThemePref(v) { save(KEYS.theme, v); }

// ─── Vision ───────────────────────────────────────────────────────────────────
export function getVision() { return load(KEYS.vision, {}); }
export function saveVision(areaId, text) { const v = getVision(); v[areaId] = text; save(KEYS.vision, v); checkSetupTask(); }
export function hasVision() { return Object.values(getVision()).some(v => v?.trim()); }

// One vision statement per day, rotating through the areas that have one. null if hidden for today.
export function getVisionOfTheDay(areaIds) {
  if (load(KEYS.visionCardHidden, null) === today()) return null;
  const vision = getVision();
  const written = areaIds.filter(id => vision[id]?.trim());
  if (!written.length) return null;
  const areaId = written[dayNumber(today()) % written.length];
  return { areaId, text: vision[areaId] };
}
export function hideVisionCardToday() { save(KEYS.visionCardHidden, today()); }

// ─── Goals ────────────────────────────────────────────────────────────────────
export function getGoals() { return load(KEYS.goals, {}); }
export function saveGoals(goals) { save(KEYS.goals, goals); }
export function getAreaGoals(area, goals = getGoals()) { return [...new Set(Object.values(goals[area] || {}).flat().map(g => g.text))]; }
// The goal a habit serves: the one picked for it, or the area's only goal if none was picked.
// habit.goal is the goal's text, or '' for "no goal". A deleted goal simply stops showing.
export function getHabitGoal(habit, goals = getGoals()) {
  const options = getAreaGoals(habit.area, goals);
  if (habit.goal === undefined) return options.length === 1 ? options[0] : '';
  return options.includes(habit.goal) ? habit.goal : '';
}

// ─── Habits ───────────────────────────────────────────────────────────────────
// A habit has a schedule, one of:
//   { freq:'daily' }
//   { freq:'days', days:[0-6] }                        (0 = Sunday)
//   { freq:'count', count:N, period:'week'|'month' }   (N times per period, shown under Tasks)
// When a schedule is edited, the old one is kept in h.history as { ...schedule, until:date },
// so past days keep the percentages they had.
function cleanSchedule(s) {
  if (s.freq === 'count') return { freq: 'count', count: Math.min(31, Math.max(1, Math.round(s.count) || 1)), period: s.period === 'month' ? 'month' : 'week' };
  const days = [...new Set(s.days || [])].sort();
  if (s.freq !== 'daily' && days.length > 0 && days.length < 7) return { freq: 'days', days };
  return { freq: 'daily' };
}
function setSchedule(habit, schedule) {
  delete habit.days; delete habit.count; delete habit.period;
  return Object.assign(habit, schedule);
}
export function getHabits() {
  const habits = load(KEYS.habits, []);
  let changed = false;
  habits.forEach(h => { if (!h.freq) { setSchedule(h, cleanSchedule(h)); changed = true; } }); // habits from before v8
  if (changed) save(KEYS.habits, habits);
  return habits;
}
export function addHabit({ name, area, goal, ...schedule }) {
  const habits = getHabits();
  const n = { name, area, goal, ...cleanSchedule(schedule), id: getNextId(), createdAt: today() };
  habits.push(n); save(KEYS.habits, habits); return n;
}
export function updateHabit(id, { name, area, goal, ...schedule }) {
  const habits = getHabits();
  const h = habits.find(x => x.id === id);
  if (!h) return;
  h.name = name; h.area = area; h.goal = goal;
  const prev = cleanSchedule(h), next = cleanSchedule(schedule);
  if (JSON.stringify(prev) !== JSON.stringify(next)) {
    const yesterday = addDays(today(), -1);
    const history = h.history || [];
    const existedYesterday = !h.createdAt || h.createdAt <= yesterday;
    if (existedYesterday && !history.some(x => x.until === yesterday)) h.history = [...history, { ...prev, until: yesterday }];
    setSchedule(h, next);
    // Keep today's tick when a habit moves between the Habits list and Tasks
    const ticks = getCountLog()[id] || [], log = getHabitLog();
    if (prev.freq !== 'count' && next.freq === 'count' && log[today()]?.[id] && !ticks.includes(today())) addTick(id);
    if (prev.freq === 'count' && next.freq !== 'count') toggleHabitForDay(id, today(), ticks.includes(today()));
  }
  save(KEYS.habits, habits);
}
export function deleteHabit(id) {
  save(KEYS.habits, getHabits().filter(h => h.id !== id));
  const log = getCountLog(); delete log[id]; save(KEYS.countLog, log);
}

// The schedule a habit had on a given date
function scheduleOn(h, date) { return (h.history || []).find(x => x.until >= date) || h; }

export function timesText(h) { return `${h.count === 1 ? 'once' : `${h.count} times`} ${h.period === 'month' ? 'this month' : 'this week'}`; }
export function describeSchedule(h) {
  if (h.freq === 'count') return `${h.count === 1 ? 'Once' : `${h.count} times`} a ${h.period}`;
  if (h.freq === 'days') return h.days.map(d => ['Su','Mo','Tu','We','Th','Fr','Sa'][d]).join(' ');
  return 'Every day';
}

// ─── Tasks ────────────────────────────────────────────────────────────────────
// due is always a real date "YYYY-MM-DD". Old text values are converted once.
function normalizeDue(t) {
  if (/^\d{4}-\d{2}-\d{2}$/.test(t.due || '')) return t.due;
  const base = parseDate(t.createdAt || today());
  if (t.due === 'this week') { base.setDate(base.getDate() + ((7 - base.getDay()) % 7)); return formatDate(base); }
  if (t.due === 'end of month') return formatDate(new Date(base.getFullYear(), base.getMonth() + 1, 0));
  return formatDate(base);
}
export function getTasks() {
  const tasks = load(KEYS.tasks, []);
  let changed = false;
  tasks.forEach(t => { const d = normalizeDue(t); if (d !== t.due) { t.due = d; changed = true; } });
  if (changed) save(KEYS.tasks, tasks);
  return tasks;
}
export function addTask(task) {
  const tasks = getTasks();
  const n = { ...task, id: getNextId(), done: false, createdAt: today() };
  n.due = normalizeDue(n);
  tasks.push(n); save(KEYS.tasks, tasks); return n;
}
export function deleteTask(id) { save(KEYS.tasks, getTasks().filter(t => t.id !== id)); }
export function updateTask(id, { name, area, due }) {
  const tasks = getTasks(), t = tasks.find(x => x.id === id);
  if (!t) return;
  Object.assign(t, { name, area, due });
  save(KEYS.tasks, tasks);
}

// ─── The "Set up Northstar" task ──────────────────────────────────────────────
// Added for new users. It ticks itself once the tour is done and some vision is written.
export function addSetupTask() { return addTask({ name: 'Set up Northstar', area: 'hobbies', due: today(), setup: true }); }
export function getSetupSteps() { return { tour: isTutorialDone(), vision: hasVision() }; }
function checkSetupTask() {
  const t = load(KEYS.tasks, []).find(x => x.setup && !x.done), s = getSetupSteps();
  if (t && s.tour && s.vision) completeTask(t.id);
}
export function postponeTask(id, toDate) {
  const tasks = getTasks();
  const t = tasks.find(x => x.id === id);
  if (!t) return;
  t.due = toDate; t.postponed = (t.postponed || 0) + 1;
  save(KEYS.tasks, tasks);
}
export function completeTask(id) {
  const tasks = getTasks();
  const t = tasks.find(x => x.id === id);
  if (!t) return;
  t.done = true; t.completedAt = today();
  save(KEYS.tasks, tasks);
  const log = load(KEYS.taskLog, {});
  const d = today();
  if (!log[d]) log[d] = [];
  log[d].push({ name: t.name, area: t.area });
  save(KEYS.taskLog, log);
}
export function uncompleteTask(id) {
  const tasks = getTasks();
  const t = tasks.find(x => x.id === id);
  if (!t) return;
  t.done = false; delete t.completedAt;
  save(KEYS.tasks, tasks);
}

// ─── Habit Log ────────────────────────────────────────────────────────────────
export function getHabitLog() { return load(KEYS.habitLog, {}); }
export function toggleHabitForDay(habitId, date, value) {
  const log = getHabitLog();
  if (!log[date]) log[date] = {};
  log[date][habitId] = value;
  save(KEYS.habitLog, log);
}
// A streak counts the scheduled days a habit was done. One missed day pauses it, two in a row end it.
// Rest days never matter, and today isn't a miss until it's over.
// For "N times per period" habits it counts completed weeks or months in a row instead.
export function getStreakInfo(habit) {
  if (habit.freq === 'count') { const n = getPeriodStreak(habit); return { current: n, best: n, paused: false }; }
  const log = getHabitLog(), t = today();
  let current = 0, best = 0, missed = 0;
  for (let d = habit.createdAt ? weekStart(habit.createdAt) : Object.keys(log).sort()[0] || t; d <= t; d = addDays(d, 1)) {
    if (isEarlyDay(habit, d) ? !(onSchedule(habit, d) && log[d]?.[habit.id]) : !isHabitScheduled(habit, d)) continue;
    if (log[d]?.[habit.id]) { current++; missed = 0; best = Math.max(best, current); }
    else if (d < t && ++missed >= 2) current = 0;
  }
  return { current, best, paused: current > 0 && missed === 1 };
}
export function getStreak(habit) { return getStreakInfo(habit).current; }

export function streakText(habit) {
  const { current: n, best, paused } = getStreakInfo(habit);
  if (!n) return best > 1 ? `Best streak: ${best} days` : '';
  if (habit.freq === 'count') return `${n} ${habit.period}${n === 1 ? '' : 's'} in a row`;
  return `${n} day streak${paused ? ' (paused)' : ''}`;
}

// ─── "N times per period" habits ──────────────────────────────────────────────
// The log is { habitId: [dates] }, one date per ticked checkbox, sorted.
export function getCountLog() { return load(KEYS.countLog, {}); }
export function addTick(id, date = today()) {
  const log = getCountLog();
  log[id] = [...(log[id] || []), date].sort();
  save(KEYS.countLog, log);
}
export function removeTick(id, date) {
  const log = getCountLog(), i = (log[id] || []).lastIndexOf(date);
  if (i < 0) return;
  log[id].splice(i, 1);
  save(KEYS.countLog, log);
}
// Sunday–Saturday week, or calendar month, containing `date`
export function getPeriod(period, date) {
  const d = parseDate(date);
  if (period === 'month') return { start: formatDate(new Date(d.getFullYear(), d.getMonth(), 1)), end: formatDate(new Date(d.getFullYear(), d.getMonth() + 1, 0)) };
  const start = addDays(date, -d.getDay());
  return { start, end: addDays(start, 6) };
}
function ticksBetween(id, start, end, log = getCountLog()) { return (log[id] || []).filter(d => d >= start && d <= end); }
// This period's ticks for a habit
export function getPeriodStatus(habit) {
  const { start, end } = getPeriod(habit.period, today());
  const ticks = ticksBetween(habit.id, start, end);
  return { start, end, ticks, complete: ticks.length >= habit.count };
}
function getPeriodStreak(habit) {
  const now = getPeriodStatus(habit);
  let streak = now.complete ? 1 : 0, d = addDays(now.start, -1);
  while (!habit.createdAt || d >= habit.createdAt) {
    const s = scheduleOn(habit, d);
    if (s.freq !== 'count' || s.period !== habit.period) break;
    const p = getPeriod(s.period, d);
    if (ticksBetween(habit.id, p.start, p.end).length < s.count) break;
    streak++; d = addDays(p.start, -1);
  }
  return streak;
}
// The day this habit started being a "count" habit, for the stretch that includes `date`
function countingSince(h, date) {
  const past = (h.history || []).filter(x => x.until < date).reverse(); // newest first
  const lastOther = past.find(x => x.freq !== 'count');
  return lastOther ? addDays(lastOther.until, 1) : h.createdAt || '';
}
// What a count habit adds to one day's stats: ticks made that day, plus, on the last day of a
// finished period, whatever was left unticked. A period the habit joined halfway has no misses.
function getCountItems(h, date, countLog) {
  const none = { habit: h, done: 0, missed: 0 };
  const s = scheduleOn(h, date);
  if (s.freq !== 'count' || (h.createdAt && date < weekStart(h.createdAt))) return none;
  const done = ticksBetween(h.id, date, date, countLog).length;
  const p = getPeriod(s.period, date);
  if (date !== p.end || date >= today() || countingSince(h, date) > p.start) return { ...none, done, period: s.period };
  return { habit: h, done, missed: Math.max(0, s.count - ticksBetween(h.id, p.start, p.end, countLog).length), period: s.period };
}

// ─── Task Log ─────────────────────────────────────────────────────────────────
export function getTaskLog() { return load(KEYS.taskLog, {}); }

// ─── Notes ────────────────────────────────────────────────────────────────────
export function getNotes() { return load(KEYS.notes, []); }
export function addNote(text, date = today()) {
  const notes = getNotes();
  const n = { id: getNextId(), text, ts: new Date().toLocaleString(), date };
  notes.unshift(n); save(KEYS.notes, notes); return n;
}
export function deleteNote(id) { save(KEYS.notes, getNotes().filter(n => n.id !== id)); }

// ─── Future Messages ──────────────────────────────────────────────────────────
export function getFutureMessages() { return load(KEYS.futureMessages, []); }
export function addFutureMessage(msg) {
  const msgs = getFutureMessages();
  msgs.push({ ...msg, id: getNextId(), createdAt: today() });
  save(KEYS.futureMessages, msgs);
}
export function getDueMessages() {
  const t = today();
  return getFutureMessages().filter(m => !m.read && m.deliverOn <= t);
}
export function markMessageRead(id) {
  const msgs = getFutureMessages();
  const m = msgs.find(x => x.id === id);
  if (m) { m.read = true; save(KEYS.futureMessages, msgs); }
}

// ─── Weekly Check-in ─────────────────────────────────────────────────────────
export function getWeeklyCheckins() { return load(KEYS.weeklyCheckin, []); }
export function addWeeklyCheckin(entry) {
  const c = getWeeklyCheckins();
  c.unshift({ ...entry, id: getNextId(), date: today() });
  save(KEYS.weeklyCheckin, c);
}
export function shouldShowWeeklyCheckin() {
  const checkins = getWeeklyCheckins();
  const onboardedAt = getOnboardedAt();
  if (!onboardedAt) return false;
  const diff = (new Date(today()) - new Date(onboardedAt)) / 86400000;
  if (!checkins.length) return new Date().getDay() === 0 && diff >= 6;
  const daysSince = (new Date(today()) - new Date(checkins[0].date)) / 86400000;
  return new Date().getDay() === 0 && daysSince >= 6;
}

// ─── Milestone Celebrations ───────────────────────────────────────────────────
export function getCelebrations() { return load(KEYS.milestones, []); }
export function checkAndAddCelebration(habitId, streak) {
  const milestones = [7, 14, 30, 60, 100, 200, 365];
  if (!milestones.includes(streak)) return null;
  const existing = getCelebrations();
  const key = `${habitId}-${streak}`;
  if (existing.includes(key)) return null;
  existing.push(key);
  save(KEYS.milestones, existing);
  return streak;
}

// How many life areas have at least one habit or open task
export function getAreasInProgress() {
  return new Set([...getHabits(), ...getTasks().filter(t => !t.done)].map(x => x.area)).size;
}

// ─── Onboarding completion score ──────────────────────────────────────────────
export function getOnboardingScore() {
  const vision = getVision(), goals = getGoals(), habits = getHabits();
  let score = 0, total = 13;
  score += Object.values(vision).filter(v => v && v.length > 10).length; // max 6
  score += Object.keys(goals).filter(k => Object.values(goals[k] || {}).some(a => a.length > 0)).length; // max 6
  if (habits.length >= 3) score += 1;
  return Math.round((score / total) * 100);
}

// ─── Date helpers ─────────────────────────────────────────────────────────────
export function today() { return formatDate(new Date()); }
export function formatDate(d) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
export function parseDate(str) { const [y, m, d] = str.split('-').map(Number); return new Date(y, m - 1, d); }
// Days since a fixed date. Used to rotate daily content.
export function dayNumber(str) { const [y, m, d] = str.split('-').map(Number); return Math.round(Date.UTC(y, m - 1, d) / 86400000); }
export function addDays(str, n) { const d = parseDate(str); d.setDate(d.getDate() + n); return formatDate(d); }
export function getDaysInRange(startDate, endDate) {
  const days = [], d = parseDate(startDate), end = parseDate(endDate);
  while (d <= end) { days.push(formatDate(d)); d.setDate(d.getDate() + 1); }
  return days;
}
export function subtractDays(n) { const d = new Date(); d.setDate(d.getDate() - n); return formatDate(d); }

// Whether the schedule includes this day, ignoring when the habit was added
function onSchedule(h, date) {
  const s = scheduleOn(h, date);
  if (s.freq === 'count') return false; // "N times" habits have no fixed days
  return s.freq === 'days' ? s.days.includes(parseDate(date).getDay()) : true;
}
export function isHabitScheduled(h, date) {
  if (h.createdAt && date < h.createdAt) return false;
  return onSchedule(h, date);
}
// Sunday of the week containing `date`
export function weekStart(date) { return addDays(date, -parseDate(date).getDay()); }
// Days earlier in the week a habit was added, before it was added. It can be ticked there
// (you did it Monday, added it Friday). A tick counts; a blank isn't a miss.
function isEarlyDay(h, date) { return !!h.createdAt && date < h.createdAt && date >= weekStart(h.createdAt); }

// Everything that counts on a given day, and whether it was done.
// A task counts on its due date, and on the day it was completed.
// Pass `saved` when asking about many days, so storage is only read once.
function readSaved() { return { habitLog: getHabitLog(), countLog: getCountLog(), habits: getHabits(), tasks: getTasks() }; }
export function getStatsForDays(dates) { const saved = readSaved(); return dates.map(d => getDayStats(d, saved)); }
export function getDayStats(date, saved = readSaved()) {
  const log = saved.habitLog[date] || {};
  const allHabits = saved.habits;
  const habits = allHabits.filter(h => isHabitScheduled(h, date) || (isEarlyDay(h, date) && onSchedule(h, date)))
    .map(h => ({ ...h, done: !!log[h.id], early: isEarlyDay(h, date) }));
  const counted = habits.filter(h => !h.early || h.done);
  const tasks = saved.tasks
    .filter(t => t.due === date || t.completedAt === date || (date === today() && !t.done && t.due < date)) // today also shows overdue tasks
    .map(t => ({ ...t, done: !!t.completedAt && t.completedAt <= date }));
  // "N times per period" habits: every checkbox is its own item
  const repeats = allHabits.map(h => getCountItems(h, date, saved.countLog)).filter(r => r.done + r.missed > 0);
  const ticked = repeats.reduce((s, r) => s + r.done, 0), missed = repeats.reduce((s, r) => s + r.missed, 0);
  const total = counted.length + tasks.length + ticked + missed;
  const done = counted.filter(h => h.done).length + tasks.filter(t => t.done).length + ticked;
  return { date, habits, tasks, repeats, total, done, pct: total ? Math.round((done / total) * 100) : null };
}
export function getCompletionForDay(date) { return getDayStats(date).pct ?? 0; }

// Completion for the Sun–Sat week containing `date` (future days ignored).
export function getWeekStats(date) {
  const start = addDays(date, -parseDate(date).getDay());
  const end = addDays(start, 6);
  let done = 0, total = 0;
  getStatsForDays(getDaysInRange(start, end).filter(d => d <= today())).forEach(s => { done += s.done; total += s.total; });
  return { start, end, done, total, pct: total ? Math.round((done / total) * 100) : null };
}
// Where Progress starts. Never later than this Sunday, so a new user can fill in the start of the week.
export function getFirstActiveDate() {
  const dates = [getOnboardedAt(), ...getHabits().map(h => h.createdAt), ...getTasks().map(t => t.createdAt)].filter(Boolean).sort();
  const first = dates[0] || today(), sunday = weekStart(today());
  return first < sunday ? first : sunday;
}
export function getNotesForDay(date) { return getNotes().filter(n => n.date === date); }
export function getBestWorstHabitInRange(startDate, endDate) {
  const habits = getHabits(), log = getHabitLog(), days = getDaysInRange(startDate, endDate);
  if (!habits.length || !days.length) return { best: null, worst: null };
  const scores = habits.map(h => ({ habit: h, pct: Math.round((days.filter(d => log[d] && log[d][h.id]).length / days.length) * 100) }));
  scores.sort((a, b) => b.pct - a.pct);
  return { best: scores[0], worst: scores[scores.length - 1] };
}
export function getBestWorstDayInRange(startDate, endDate) {
  const days = getDaysInRange(startDate, endDate);
  const scored = days.map(d => ({ date: d, pct: getCompletionForDay(d) })).sort((a, b) => b.pct - a.pct);
  return { best: scored[0], worst: scored[scored.length - 1] };
}

// ─── Changing earlier days ────────────────────────────────────────────────────
// Any day of this Sunday–Saturday week, up to today, can be changed in Progress. Older weeks stay.
export function canEditDay(date) { const t = today(); return date <= t && date >= weekStart(t); }
export function setHabitDone(habitId, date, value) {
  if (!canEditDay(date)) return false;
  toggleHabitForDay(habitId, date, value);
  return true;
}
// "N times" habits that can be ticked on a day, with that day's ticks and the period's total
export function getCountHabitsOn(date) {
  const log = getCountLog();
  return getHabits().filter(h => scheduleOn(h, date).freq === 'count' && !(h.createdAt && date < weekStart(h.createdAt))).map(h => {
    const s = scheduleOn(h, date), p = getPeriod(s.period, date);
    return { habit: h, count: s.count, period: s.period, ticks: ticksBetween(h.id, date, date, log).length, periodTicks: ticksBetween(h.id, p.start, p.end, log).length };
  });
}
export function setCountTick(id, date, on) {
  if (!canEditDay(date)) return false;
  const has = (getCountLog()[id] || []).includes(date);
  if (on && !has) addTick(id, date);
  if (!on && has) removeTick(id, date);
  return true;
}

// ─── Showing up ───────────────────────────────────────────────────────────────
// Days with at least one habit or task done. A total that never resets.
function activeDays() {
  const days = new Set();
  Object.entries(getHabitLog()).forEach(([d, l]) => { if (Object.values(l).some(Boolean)) days.add(d); });
  Object.values(getCountLog()).forEach(list => list.forEach(d => days.add(d)));
  getTasks().forEach(t => { if (t.done && t.completedAt) days.add(t.completedAt); });
  return days;
}
export function getDaysShowedUp() { return activeDays().size; }
// Days in a row with something done. Like a habit streak: one empty day pauses it, two end it,
// and today doesn't count against it until it's over.
export function getOverallStreak() {
  const days = activeDays(), t = today(), first = [...days].sort()[0];
  let current = 0, best = 0, missed = 0;
  if (first) for (let d = first; d <= t; d = addDays(d, 1)) {
    if (days.has(d)) { current++; missed = 0; best = Math.max(best, current); }
    else if (d < t && ++missed >= 2) current = 0;
  }
  return { current, best, paused: current > 0 && missed === 1 };
}
// ─── Widget ───────────────────────────────────────────────────────────────────
export function getWidgetShow() { return load(KEYS.widgetShow, 'both'); } // both | tasks
export function setWidgetShow(v) { save(KEYS.widgetShow, v); }

// ─── Reminder to write a vision ───────────────────────────────────────────────
// From the day after setting up, until some vision is written. Hiding it waits 3 days.
const VISION_NUDGE_HIDDEN = 'ns_vision_nudge_hidden';
export function shouldNudgeVision() {
  if (hasVision()) return false;
  const since = getOnboardedAt(), hidden = load(VISION_NUDGE_HIDDEN, null), t = today();
  if (!since || since >= t) return false;
  return !hidden || dayNumber(t) - dayNumber(hidden) >= 3;
}
export function hideVisionNudge() { save(VISION_NUDGE_HIDDEN, today()); }

// Today's scheduled habits are all ticked, and that hasn't been celebrated yet today
const DAY_DONE = 'ns_day_done';
export function checkDayComplete() {
  const habits = getDayStats(today()).habits;
  if (!habits.length || habits.some(h => !h.done) || load(DAY_DONE, null) === today()) return false;
  save(DAY_DONE, today());
  return true;
}

// ─── Proof: how far each life area has come ───────────────────────────────────
// Every tick and finished task in an area, with the habits done most often first.
export function getAreaProof(areaId) {
  const habits = getHabits().filter(h => h.area === areaId), log = getHabitLog(), counts = getCountLog();
  const items = habits.map(h => ({
    name: h.name,
    count: Object.values(log).filter(l => l[h.id]).length + (counts[h.id] || []).length,
  })).filter(x => x.count > 0).sort((a, b) => b.count - a.count);
  const tasks = getTasks().filter(t => t.area === areaId && t.done).length;
  const dates = [...habits.map(h => h.createdAt), getOnboardedAt()].filter(Boolean).sort();
  return { items, tasks, total: items.reduce((n, x) => n + x.count, 0) + tasks, since: dates[0] || today() };
}

// ─── Goals ────────────────────────────────────────────────────────────────────
// Goals are { area: { tier: [{ text, label, achieved? }] } }. achieved is the date it was marked.
export function setGoalAchieved(areaId, tier, index, achieved) {
  const goals = getGoals(), g = goals[areaId]?.[tier]?.[index];
  if (!g) return goals;
  if (achieved) g.achieved = today(); else delete g.achieved;
  saveGoals(goals);
  return goals;
}
export function getGoalHabits(areaId, text, goals = getGoals()) {
  return getHabits().filter(h => h.area === areaId && getHabitGoal(h, goals) === text);
}
// How often a habit was done when it was due, over the last `days` days before today. null = nothing due yet.
export function getConsistency(habit, days = 30) {
  const t = today(), start = addDays(t, -days), log = getHabitLog();
  if (habit.freq === 'count') {
    const from = habit.createdAt && habit.createdAt > start ? habit.createdAt : start;
    const span = dayNumber(t) - dayNumber(from);
    if (span < 1) return null;
    const ticks = ticksBetween(habit.id, from, addDays(t, -1)).length;
    const expected = habit.count * span / (habit.period === 'month' ? 30 : 7);
    return Math.min(100, Math.round(ticks / expected * 100));
  }
  let due = 0, done = 0;
  for (let d = start; d < t; d = addDays(d, 1)) if (isHabitScheduled(habit, d)) { due++; if (log[d]?.[habit.id]) done++; }
  return due ? Math.round(done / due * 100) : null;
}

// ─── Weekly recap ─────────────────────────────────────────────────────────────
// The 7 days before today
export function getWeekRecap() {
  const end = addDays(today(), -1), start = addDays(end, -6), days = getDaysInRange(start, end);
  const stats = getStatsForDays(days), active = activeDays(), log = getHabitLog(), counts = getCountLog();
  const habits = getHabits(), goals = getGoals();
  const timesDone = h => days.filter(d => log[d]?.[h.id]).length + ticksBetween(h.id, start, end, counts).length;
  const ranked = habits.map(h => ({ name: h.name, times: timesDone(h) })).filter(x => x.times).sort((a, b) => b.times - a.times);
  const goalsMoved = [...new Set(habits.filter(h => timesDone(h) > 0).map(h => getHabitGoal(h, goals)).filter(Boolean))];
  const done = stats.reduce((n, x) => n + x.done, 0), total = stats.reduce((n, x) => n + x.total, 0);
  return {
    start, end,
    showedUp: days.filter(d => active.has(d)).length,
    habitTimes: ranked.reduce((n, x) => n + x.times, 0),
    tasksDone: getTasks().filter(t => t.done && t.completedAt >= start && t.completedAt <= end).length,
    best: ranked[0] || null,
    goalsMoved,
    pct: total ? Math.round(done / total * 100) : null,
  };
}

// ─── Daily reminder (Android app only) ────────────────────────────────────────
export function getReminder() { return load(KEYS.reminder, { on: false, time: '20:00' }); }
export function setReminder(r) { save(KEYS.reminder, r); }

// ─── Goal progress calculation ────────────────────────────────────────────────
export function calcGoalProgress(areaId, rangeDays) {
  const habits = getHabits(), log = getHabitLog(), tasks = getTasks();
  const onboardedAt = getOnboardedAt() || today();
  const daysSinceOnboard = Math.max(1, (parseDate(today()) - parseDate(onboardedAt)) / 86400000);

  // Habits contribution
  const areaHabits = habits.filter(h => h.area === areaId);
  const habitsDone = areaHabits.reduce((s, h) => s + rangeDays.filter(d => log[d] && log[d][h.id]).length, 0);
  const habitsTotal = areaHabits.reduce((s, h) => s + rangeDays.filter(d => isHabitScheduled(h, d)).length, 0);
  const habitRate = habitsTotal > 0 ? habitsDone / habitsTotal : 0;

  // Tasks contribution — completed tasks in this area / projected annual
  const completedAreaTasks = tasks.filter(t => t.done && t.area === areaId).length;
  const avgTasksPerDay = completedAreaTasks / daysSinceOnboard;
  const projectedAnnualTasks = avgTasksPerDay * 365;
  const annualTaskTarget = Math.max(projectedAnnualTasks * 1.2, 1); // target 20% more than current rate
  const taskRate = Math.min(completedAreaTasks / annualTaskTarget, 1);

  // Weight: habits 70%, tasks 30%
  const combined = (habitRate * 0.7) + (taskRate * 0.3);
  return Math.min(100, Math.round(combined * 100));
}
