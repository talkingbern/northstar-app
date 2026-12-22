// HabitSetup.jsx — pick a few suggested habits, or add your own. Opened from Today when there are none.
import { useState } from "react";
import { addHabit, describeSchedule } from "./store";
import { areaLabel } from "./areas";
import { HabitForm, Icon, IconButton, SchedulePicker, Sheet } from "./ui";

const HABIT_SUGGESTIONS = [
  { name:"Wake up by 8:00 am",         area:"health" },
  { name:"Read for 30 mins",            area:"hobbies" },
  { name:"Exercise",                    area:"health" },
  { name:"Journal",                     area:"hobbies" },
  { name:"Limit screen time to 1 hr",   area:"lifestyle" },
  { name:"Eat well",                    area:"health" },
  { name:"Meditate",                    area:"health" },
  { name:"Cold shower",                 area:"health" },
  { name:"Study / learn something new", area:"hobbies" },
  { name:"Connect with a friend",       area:"family" },
];

export default function HabitSetup({ theme:S, onClose }) {
  const [picked, setPicked]           = useState({});   // suggestion name -> schedule
  const [editingName, setEditingName] = useState(null); // suggestion whose schedule is open
  const [custom, setCustom]           = useState([]);
  const count = Object.keys(picked).length + custom.length;
  const ready = count > 0 && HABIT_SUGGESTIONS.every(h => picked[h.name]?.freq !== "days" || picked[h.name].days?.length);

  function save() {
    if (!ready) return;
    HABIT_SUGGESTIONS.filter(h => picked[h.name]).forEach(h => addHabit({ ...h, ...picked[h.name] }));
    custom.forEach(h => addHabit(h));
    onClose(true);
  }
  function toggle(name) {
    setPicked(p => { const n = { ...p }; if (n[name]) delete n[name]; else n[name] = { freq:"daily", days:[], count:3, period:"week" }; return n; });
  }

  return (
    <Sheet theme={S} title="Set up your habits" onClose={() => onClose(false)}>
      <p style={{ fontSize:13, color:S.textSecondary, lineHeight:1.5, marginBottom:4 }}>Every day, on certain days, or a few times a week. Start small: a few you keep beat ten you drop.</p>
      <p style={{ fontSize:12, color:S.accent, fontWeight:500, marginBottom:12 }}>{count} selected</p>
      {HABIT_SUGGESTIONS.map(h => {
        const schedule = picked[h.name], isOpen = schedule && editingName === h.name;
        return (
          <div key={h.name} style={{ background:schedule?`${S.accent}1F`:S.surface, border:`1px solid ${schedule?S.accent:S.border}`, borderRadius:10, marginBottom:8 }}>
            <div style={{ display:"flex", alignItems:"center", paddingRight:12 }}>
              <button role="checkbox" aria-checked={!!schedule} onClick={() => toggle(h.name)} style={{ flex:1, minWidth:0, display:"flex", alignItems:"center", gap:12, padding:"11px 14px", background:"none", border:"none", cursor:"pointer", textAlign:"left" }}>
                <span style={{ width:22, height:22, borderRadius:"50%", border:`2px solid ${schedule?S.accent:S.borderMed}`, background:schedule?S.accent:"transparent", display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0 }}>
                  {schedule && <Icon name="check" size={13} color={S.accentBg} width={3}/>}
                </span>
                <span style={{ minWidth:0 }}>
                  <span style={{ display:"block", fontSize:14, fontWeight:500, color:S.textPrimary }}>{h.name}</span>
                  <span style={{ display:"block", fontSize:11, color:S.textHint, marginTop:1 }}>{areaLabel(h.area)}</span>
                </span>
              </button>
              {schedule && <button onClick={() => setEditingName(isOpen ? null : h.name)} style={{ background:"none", border:"none", padding:"8px 0", fontSize:12, fontWeight:500, color:S.accent, cursor:"pointer", textAlign:"right" }}>{isOpen ? "Done" : `${schedule.freq === "days" && !schedule.days.length ? "Pick days" : describeSchedule(schedule)} · Change`}</button>}
            </div>
            {isOpen && <div style={{ padding:"0 12px 12px" }}><SchedulePicker theme={S} value={schedule} onChange={v => setPicked(p => ({ ...p, [h.name]:v }))}/></div>}
          </div>
        );
      })}
      {custom.map((h, i) => (
        <div key={i} style={{ display:"flex", alignItems:"center", gap:12, background:`${S.accent}1F`, border:`1px solid ${S.accent}`, borderRadius:10, padding:"8px 8px 8px 14px", marginBottom:8 }}>
          <Icon name="check" size={14} color={S.accent} width={3}/>
          <div style={{ flex:1, minWidth:0 }}>
            <div style={{ fontSize:14, fontWeight:500, color:S.textPrimary, overflowWrap:"anywhere" }}>{h.name}</div>
            <div style={{ fontSize:11, color:S.textHint, marginTop:1 }}>{areaLabel(h.area)} · {describeSchedule(h)}</div>
          </div>
          <IconButton icon="x" label={`Remove ${h.name}`} color={S.textHint} size={14} onClick={() => setCustom(c => c.filter((_, j) => j !== i))}/>
        </div>
      ))}
      <div style={{ background:S.surface, border:`0.5px solid ${S.border}`, borderRadius:10, padding:"12px 14px", margin:"4px 0 14px" }}>
        <div style={{ fontSize:12, color:S.textSecondary, marginBottom:8 }}>Add your own habit</div>
        <HabitForm theme={S} submitLabel="Add to list" onSubmit={h => setCustom(c => [...c, h])}/>
      </div>
      <button onClick={save} disabled={!ready} style={{ width:"100%", padding:13, background:ready?S.accent:S.surface, color:ready?S.accentBg:S.textHint, border:"none", borderRadius:10, fontSize:14, fontWeight:600, cursor:ready?"pointer":"default", fontFamily:"inherit" }}>
        {count ? `Add ${count} habit${count === 1 ? "" : "s"}` : "Pick at least one"}
      </button>
    </Sheet>
  );
}
