// widget.js — hands today's habits and tasks to the Android home screen widget. Does nothing in a browser.
import { getHabits, getHabitLog, getPeriodStatus, getTasks, getThemePref, getWidgetShow, addOnSave, today } from "./store";
import { areaColor } from "./areas";

export const isAndroidApp = () => window.Capacitor?.isNativePlatform?.() === true;

// Sends dates and weekdays along with everything, so the widget can move on to a new day without
// the app being opened. Same split as the Today screen: "X times a week" habits are under Tasks.
export function widgetData() {
  const date = today(), log = getHabitLog()[date] || {}, dark = getThemePref(), all = getHabits();
  const color = x => areaColor(x.area, { isDark: dark, accent: dark ? "#97C459" : "#3B6D11" });
  const habits = all.filter(h => h.freq !== "count")
    .map(h => ({ name: h.name, color: color(h), days: h.freq === "days" ? h.days : [0, 1, 2, 3, 4, 5, 6], done: !!log[h.id] }));
  const tasks = getTasks().filter(t => !t.done || t.completedAt === date).sort((a, b) => a.due.localeCompare(b.due))
    .map(t => ({ name: t.name, color: color(t), due: t.due, done: !!t.done }));
  const repeats = all.filter(h => h.freq === "count").map(h => {
    const { end, ticks } = getPeriodStatus(h);
    return { name: h.name, color: color(h), count: h.count, ticks: ticks.length, end };
  });
  return { date, dark, show: getWidgetShow(), habits, tasks, repeats }; // show: both | tasks
}

export function startWidget() {
  if (!isAndroidApp()) return;
  let waiting = false;
  const send = () => {
    if (waiting) return; // several saves in a row become one update
    waiting = true;
    setTimeout(() => {
      waiting = false;
      window.Capacitor.nativePromise("Widget", "update", { data: JSON.stringify(widgetData()) }).catch(e => console.warn("Widget:", e));
    }, 0);
  };
  addOnSave(send);
  send();
}
