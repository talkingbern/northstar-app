// ui.jsx — shared building blocks (icons, pickers, habit form, slider)
import { useState } from "react";
import { AREAS, areaColor } from "./areas";
import { getAreaGoals, getHabitGoal } from "./store";
import NorthstarLogo from "./NorthstarLogo";

const ICONS = {
  check:    <path d="M5 12.5l4.5 4.5L19 7.5"/>,
  x:        <path d="M6 6l12 12M18 6L6 18"/>,
  plus:     <path d="M12 5v14M5 12h14"/>,
  minus:    <path d="M5 12h14"/>,
  down:     <path d="M6 9l6 6 6-6"/>,
  left:     <path d="M15 5l-7 7 7 7"/>,
  right:    <path d="M9 5l7 7-7 7"/>,
  pencil:   <path d="M4 20l1-4.5L16.5 4 20 7.5 8.5 19 4 20zM14 6.5L17.5 10"/>,
  trash:    <path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5"/>,
  gear:     <><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 11-2.83 2.83l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 11-4 0v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 11-2.83-2.83l.06-.06A1.65 1.65 0 004.68 15a1.65 1.65 0 00-1.51-1H3a2 2 0 110-4h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 112.83-2.83l.06.06A1.65 1.65 0 009 4.68a1.65 1.65 0 001-1.51V3a2 2 0 114 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 112.83 2.83l-.06.06A1.65 1.65 0 0019.4 9a1.65 1.65 0 001.51 1H21a2 2 0 110 4h-.09a1.65 1.65 0 00-1.51 1z"/></>,
  warning:  <path d="M12 4L2.5 20h19L12 4zM12 10v5M12 17.5v.2"/>,
  bulb:     <path d="M9 18h6M10 21h4M8.5 15a6 6 0 117 0c-.6.5-1 1.2-1 2h-5c0-.8-.4-1.5-1-2z"/>,
  repeat:   <path d="M17 3l3 3-3 3M4 11V9a3 3 0 013-3h13M7 21l-3-3 3-3M20 13v2a3 3 0 01-3 3H4"/>,
  note:     <path d="M5 4h14v11l-5 5H5zM14 20v-5h5M8.5 9h7M8.5 12.5h4"/>,
  mail:     <path d="M3 6h18v12H3zM3 7l9 7 9-7"/>,
  play:     <path d="M8 5l11 7-11 7z" fill="currentColor"/>,
  // life areas
  career:        <path d="M3 8h18v11H3zM9 8V5h6v3M3 13h18"/>,
  relationships: <path d="M12 20S3.5 15 3.5 9A4.5 4.5 0 0112 7a4.5 4.5 0 018.5 2c0 6-8.5 11-8.5 11z"/>,
  health:        <path d="M3 12h4l3-7 4 14 3-7h4"/>,
  family:        <><circle cx="9" cy="8.5" r="3.2"/><path d="M3 19c0-3.3 2.7-5.5 6-5.5s6 2.2 6 5.5M15.5 5.6a3.2 3.2 0 010 5.8M17.5 14c2.1.7 3.5 2.6 3.5 5"/></>,
  hobbies:       <><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/></>,
  lifestyle:     <path d="M3 11.5L12 4l9 7.5M5.5 10v10h13V10M10 20v-6h4v6"/>,
};

export function Icon({ name, size = 16, color = "currentColor", width = 2 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ display:"block", flexShrink:0, color }}>
      {ICONS[name]}
    </svg>
  );
}

export function AreaBadge({ area, size = 34 }) {
  return (
    <div style={{ width:size, height:size, borderRadius:size * 0.24, background:area.bg, display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0 }}>
      <Icon name={area.id} size={size * 0.55} color={area.darkColor}/>
    </div>
  );
}

export function IconButton({ icon, label, onClick, color, size = 16 }) {
  return (
    <button onClick={onClick} aria-label={label} style={{ background:"none", border:"none", cursor:"pointer", color, width:34, height:34, display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0, padding:0 }}>
      <Icon name={icon} size={size}/>
    </button>
  );
}

// The Settings button at the top right of every main screen
export function SettingsButton({ theme:S, onClick }) {
  return (
    <button onClick={onClick} aria-label="Settings" style={{ width:36, height:36, borderRadius:"50%", background:S.surface, border:`0.5px solid ${S.borderMed}`, display:"flex", alignItems:"center", justifyContent:"center", cursor:"pointer", color:S.textSecondary, padding:0 }}><Icon name="gear" size={18}/></button>
  );
}

// Top of each main screen
export function ScreenHeader({ theme:S, title, sub, right, onSettings, children }) {
  return (
    <div style={{ background:S.card, borderBottom:`0.5px solid ${S.border}`, padding:"14px 20px 14px" }}>
      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:6, minHeight:32 }}>
        <div style={{ display:"flex", alignItems:"center", gap:8 }}>
          <NorthstarLogo size={18} isDark={S.isDark}/>
          <span style={{ fontSize:11, fontWeight:500, letterSpacing:"0.12em", color:S.textHint, textTransform:"uppercase" }}>Northstar</span>
        </div>
        <div style={{ display:"flex", gap:8, alignItems:"center" }}>
          {right}
          {onSettings && <SettingsButton theme={S} onClick={() => onSettings()}/>}
        </div>
      </div>
      <h1 style={{ fontSize:26, fontWeight:500, color:S.textPrimary, fontFamily:"'DM Serif Display',serif" }}>{title}</h1>
      <p style={{ fontSize:13, color:S.textSecondary, marginTop:1 }}>{sub}</p>
      {children}
    </div>
  );
}

// Two-or-more-way slider, e.g. Habits | Tasks
export function Segmented({ theme:S, options, value, onChange, style }) {
  return (
    <div style={{ display:"flex", background:S.surface, borderRadius:10, padding:3, ...style }}>
      {options.map(([id, label]) => (
        <button key={id} onClick={() => onChange(id)} aria-pressed={value === id} style={{ flex:1, textAlign:"center", padding:"8px 2px", border:"none", borderRadius:8, fontSize:13, fontWeight:500, cursor:"pointer", background:value === id ? S.card : "transparent", color:value === id ? S.textPrimary : S.textSecondary, transition:"all 0.15s" }}>{label}</button>
      ))}
    </div>
  );
}

// Life area picker: coloured chips
export function AreaPicker({ theme:S, value, onChange }) {
  return (
    <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:6 }}>
      {AREAS.map(a => {
        const on = a.id === value, c = areaColor(a.id, S);
        return (
          <button key={a.id} type="button" onClick={() => onChange(a.id)} aria-pressed={on} style={{ display:"flex", alignItems:"center", gap:7, padding:"9px 10px", borderRadius:10, border:`1px solid ${on ? c : S.borderMed}`, background:on ? `${c}26` : S.surface, color:on ? S.textPrimary : S.textSecondary, fontSize:12, fontWeight:500, cursor:"pointer", textAlign:"left", minWidth:0 }}>
            <Icon name={a.id} size={15} color={c}/>
            <span style={{ whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis" }}>{a.label}</span>
          </button>
        );
      })}
    </div>
  );
}

// How often a habit applies. value = { freq, days, count, period }
export function SchedulePicker({ theme:S, value, onChange }) {
  const days = value.days || [], count = value.count || 3, period = value.period || "week";
  const step = (dir, icon) => (
    <button type="button" aria-label={dir < 0 ? "Fewer times" : "More times"} disabled={count + dir < 1 || count + dir > 31} onClick={() => onChange({ ...value, count:count + dir, period })} style={{ width:40, height:40, borderRadius:8, border:`1px solid ${S.borderMed}`, background:S.surface, color:S.textPrimary, display:"flex", alignItems:"center", justifyContent:"center", cursor:"pointer", opacity:count + dir < 1 || count + dir > 31 ? 0.35 : 1 }}><Icon name={icon}/></button>
  );
  return (
    <div>
      <Segmented theme={S} value={value.freq} onChange={freq => onChange({ ...value, freq, count, period })} options={[["daily","Every day"],["days","Certain days"],["count","X times"]]}/>
      {value.freq === "days" && (
        <div style={{ display:"flex", gap:5, marginTop:8 }}>
          {["S","M","T","W","T","F","S"].map((l, i) => {
            const on = days.includes(i);
            return <button key={i} type="button" aria-pressed={on} aria-label={["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"][i]} onClick={() => onChange({ ...value, days:on ? days.filter(x => x !== i) : [...days, i].sort() })} style={{ flex:1, padding:"9px 0", borderRadius:8, fontSize:12, fontWeight:500, cursor:"pointer", border:`1px solid ${on ? S.accent : S.borderMed}`, color:on ? S.accent : S.textSecondary, background:on ? S.accentBg : S.surface }}>{l}</button>;
          })}
        </div>
      )}
      {value.freq === "count" && (<>
        <div style={{ display:"flex", alignItems:"center", gap:8, marginTop:8 }}>
          {step(-1, "minus")}
          <div style={{ minWidth:26, textAlign:"center", fontSize:18, fontWeight:600, color:S.textPrimary }}>{count}</div>
          {step(1, "plus")}
          <Segmented theme={S} value={period} onChange={p => onChange({ ...value, count, period:p })} options={[["week","a week"],["month","a month"]]} style={{ flex:1 }}/>
        </div>
        <div style={{ fontSize:12, color:S.textSecondary, marginTop:8, lineHeight:1.5 }}>Any days you like. It shows under Tasks with {count === 1 ? "one checkbox" : `${count} checkboxes`}, and starts fresh {period === "week" ? "every Sunday" : "on the 1st"}.</div>
      </>)}
    </div>
  );
}

// Add / edit a habit. Used in Settings and Onboarding. onSubmit gets { name, area, goal, ...schedule }
export function HabitForm({ theme:S, initial, submitLabel, onSubmit, onCancel }) {
  const [name, setName] = useState(initial?.name || "");
  const [area, setArea] = useState(initial?.area || "health");
  const [schedule, setSchedule] = useState({ freq:initial?.freq || "daily", days:initial?.days || [], count:initial?.count || 3, period:initial?.period || "week" });
  const [goal, setGoal] = useState(initial?.goal); // undefined = not picked
  const goals = getAreaGoals(area), chosenGoal = getHabitGoal({ area, goal });
  const noDays = schedule.freq === "days" && schedule.days.length === 0;
  const ready = name.trim() && !noDays;

  function submit() {
    if (!ready) return;
    onSubmit({ name:name.trim(), area, goal, ...schedule });
    if (!initial) { setName(""); setGoal(undefined); setSchedule({ freq:"daily", days:[], count:3, period:"week" }); }
  }
  const label = t => <div style={{ fontSize:11, color:S.textSecondary, margin:"12px 0 6px" }}>{t}</div>;

  return (
    <div>
      <input value={name} onChange={e => setName(e.target.value)} onKeyDown={e => e.key === "Enter" && submit()} placeholder="e.g. Practice guitar" aria-label="Habit name" style={{ width:"100%", background:S.surface, border:`0.5px solid ${S.borderMed}`, borderRadius:8, padding:"10px 11px", fontSize:16, color:S.textPrimary }}/>
      {label("Life area")}
      <AreaPicker theme={S} value={area} onChange={a => { if (a !== area) { setArea(a); setGoal(undefined); } }}/>
      {goals.length > 0 && (<>
        {label("Which goal is it for? (optional)")}
        <div style={{ display:"flex", flexDirection:"column", gap:6 }}>
          {[...goals, ""].map(g => {
            const on = g === chosenGoal;
            return <button key={g} type="button" aria-pressed={on} onClick={() => setGoal(g)} style={{ padding:"9px 11px", borderRadius:8, border:`1px solid ${on ? S.accent : S.borderMed}`, background:on ? S.accentBg : S.surface, color:on ? S.accent : S.textSecondary, fontSize:12, lineHeight:1.4, textAlign:"left", cursor:"pointer", overflowWrap:"anywhere" }}>{g || "No goal"}</button>;
          })}
        </div>
      </>)}
      {label("How often")}
      <SchedulePicker theme={S} value={schedule} onChange={setSchedule}/>
      {noDays && <div style={{ fontSize:12, color:S.amber, marginTop:8 }}>Pick at least one day.</div>}
      <div style={{ display:"flex", gap:8, marginTop:14 }}>
        {onCancel && <button onClick={onCancel} style={{ padding:"10px 16px", background:"none", border:`0.5px solid ${S.borderMed}`, borderRadius:8, fontSize:13, color:S.textSecondary, cursor:"pointer" }}>Cancel</button>}
        <button onClick={submit} disabled={!ready} style={{ flex:1, padding:10, background:ready ? S.accent : S.surface, color:ready ? S.accentBg : S.textHint, border:"none", borderRadius:8, fontSize:13, fontWeight:600, cursor:ready ? "pointer" : "default" }}>{submitLabel}</button>
      </div>
    </div>
  );
}

// Panel that slides over the bottom of the screen
export function Sheet({ theme:S, title, onClose, children }) {
  return (
    <div onClick={onClose} style={{ position:"fixed", inset:0, background:"rgba(0,0,0,0.6)", zIndex:200, display:"flex", alignItems:"flex-end", justifyContent:"center" }}>
      <div role="dialog" aria-label={title} onClick={e => e.stopPropagation()} style={{ background:S.card, borderRadius:"16px 16px 0 0", padding:"14px 18px 28px", width:"100%", maxWidth:480, maxHeight:"85vh", overflowY:"auto" }}>
        <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:10 }}>
          <div style={{ fontSize:18, fontWeight:500, color:S.textPrimary, fontFamily:"'DM Serif Display',serif" }}>{title}</div>
          <IconButton icon="x" label="Close" color={S.textSecondary} onClick={onClose}/>
        </div>
        {children}
      </div>
    </div>
  );
}
