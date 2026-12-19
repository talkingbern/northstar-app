// backup.js — save everything to a file, and restore it on any phone
import { KEYS, today } from "./store";

const LISTS = ["habits", "tasks", "notes", "futureMessages", "weeklyCheckin", "milestones"];
const OBJECTS = ["user", "vision", "goals", "habitLog", "countLog", "taskLog"];
const isObject = x => !!x && typeof x === "object" && !Array.isArray(x);

export function makeBackup() {
  const data = {};
  Object.values(KEYS).forEach(key => {
    const raw = localStorage.getItem(key);
    if (raw !== null) { try { data[key] = JSON.parse(raw); } catch { /* skip a damaged value */ } }
  });
  return JSON.stringify({ app: "northstar", version: 1, savedOn: today(), data });
}

// Checks a backup before anything is touched. Returns { data, savedOn, counts } or throws with a readable message.
export function readBackup(text) {
  let b;
  try { b = JSON.parse(text); } catch { throw new Error("That isn't a Northstar backup."); }
  if (!isObject(b) || b.app !== "northstar" || !isObject(b.data)) throw new Error("That isn't a Northstar backup.");
  if (b.version !== 1) throw new Error("This backup comes from a newer version of Northstar. Update the app first.");
  const get = name => b.data[KEYS[name]];
  const ok = get("onboarded") === true
    && LISTS.every(n => get(n) === undefined || Array.isArray(get(n)))
    && OBJECTS.every(n => get(n) === undefined || isObject(get(n)))
    && ["habits", "tasks"].every(n => (get(n) || []).every(x => isObject(x) && x.id !== undefined && typeof x.name === "string"));
  if (!ok) throw new Error("This backup is damaged, so nothing was changed.");
  const count = n => (get(n) || []).length;
  return { data: b.data, savedOn: b.savedOn, counts: { habits: count("habits"), tasks: count("tasks"), notes: count("notes") } };
}

// Replaces everything. If the phone runs out of space halfway, the old data is put back.
export function restoreBackup({ data }) {
  const keys = Object.values(KEYS);
  const before = keys.map(k => [k, localStorage.getItem(k)]);
  const write = pairs => {
    keys.forEach(k => localStorage.removeItem(k));
    pairs.forEach(([k, v]) => { if (v !== null && v !== undefined) localStorage.setItem(k, v); });
  };
  try { write(keys.map(k => [k, data[k] === undefined ? null : JSON.stringify(data[k])])); }
  catch { write(before); throw new Error("Not enough space on this phone, so nothing was changed."); }
}

// Opens the phone's share sheet when it can (save to Files, send to yourself), otherwise downloads the file
export async function saveBackupFile() {
  const name = `northstar-backup-${today()}.json`;
  const file = new File([makeBackup()], name, { type: "application/json" });
  if (navigator.maxTouchPoints > 0 && navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file] }); return true; }
    catch (e) { if (e.name === "AbortError") return false; }
  }
  const url = URL.createObjectURL(file);
  const a = document.createElement("a");
  a.href = url; a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
  return true;
}
