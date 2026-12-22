// reminders.js — one optional reminder a day, in the Android app only.
// It's planned on the phone for the next 7 days and re-planned after every change,
// so today's reminder disappears once everything is done.
import { LocalNotifications } from "@capacitor/local-notifications";
import { addDays, addOnSave, getDayStats, getHabitGoal, getGoals, getReminder, parseDate, today } from "./store";
import { isAndroidApp } from "./widget";

const IDS = [101, 102, 103, 104, 105, 106, 107];

// The reminders to plan, newest first. Exported so tests can check the wording.
export function planReminders(now = new Date()) {
  const { on, time } = getReminder();
  if (!on) return [];
  const [hh, mm] = time.split(":").map(Number), goals = getGoals(), t = today();
  return IDS.map((id, i) => {
    const date = addDays(t, i), at = parseDate(date);
    at.setHours(hh, mm, 0, 0);
    if (at <= now) return null;
    const habits = getDayStats(date).habits, left = i === 0 ? habits.filter(h => !h.done) : habits;
    if (!left.length) return null;
    const why = left.map(h => getHabitGoal(h, goals)).find(Boolean);
    const first = left.length === 1 ? left[0].name : `${left[0].name} and ${left.length - 1} more`;
    return { id, title: i === 0 ? `${left.length} left today: ${first}` : `Today: ${first}`, body: why ? `For: ${why}` : "A few minutes is enough.", schedule: { at, allowWhileIdle: true }, isExactNotification: false }; // "about this time": never sends people to the Alarms & reminders screen
  }).filter(Boolean);
}

let timer = null;
async function plan() {
  try {
    await LocalNotifications.cancel({ notifications: IDS.map(id => ({ id })) });
    const list = planReminders();
    // Only the switch in Settings asks for permission; planning never pops it up.
    if (list.length && (await LocalNotifications.checkPermissions()).display === "granted") await LocalNotifications.schedule({ notifications: list });
  } catch (e) { console.warn("Reminders:", e); }
}
export function replanSoon() { clearTimeout(timer); timer = setTimeout(plan, 800); }

export function startReminders() {
  if (!isAndroidApp()) return;
  addOnSave(replanSoon);
  replanSoon();
}

// Asks Android for permission to show notifications. Returns true if allowed.
export async function askPermission() {
  try {
    let { display } = await LocalNotifications.checkPermissions();
    if (display !== "granted") ({ display } = await LocalNotifications.requestPermissions());
    return display === "granted";
  } catch { return false; }
}
