// widget.js — hands today's habits to the Android home screen widget. Does nothing in a browser.
import { getHabits, getHabitLog, getThemePref, setOnSave, today } from "./store";
import { areaColor } from "./areas";

export const isAndroidApp = () => window.Capacitor?.isNativePlatform?.() === true;

// Sends each habit's days too, so the widget can move on to a new day without the app being opened.
// "X times a week" habits are left out, like on the Habits side of Today.
export function widgetData() {
  const date = today(), log = getHabitLog()[date] || {}, isDark = getThemePref();
  const habits = getHabits().filter(h => h.freq !== "count")
    .map(h => ({ name: h.name, color: areaColor(h.area, { isDark, accent: "#97C459" }), days: h.freq === "days" ? h.days : [0, 1, 2, 3, 4, 5, 6], done: !!log[h.id] }));
  return { date, dark: isDark, habits };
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
  setOnSave(send);
  send();
}
