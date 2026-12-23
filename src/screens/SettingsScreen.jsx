import { useState, useEffect, useRef } from "react";
import { getHabits, addHabit, updateHabit, deleteHabit, streakText, describeSchedule, getUser, setUser, getVision, saveVision, getReminder, setReminder, getWidgetShow, setWidgetShow } from "../store";
import { isAndroidApp } from "../widget";
import { askPermission } from "../reminders";
import NorthstarLogo from "../NorthstarLogo";
import { VISION_AREAS as AREAS, areaColor, areaLabel } from "../areas";
import BackupCard from "./BackupCard";
import { AreaBadge, HabitForm, Icon, IconButton, Segmented } from "../ui";

export default function SettingsScreen({ theme, onBack, openArea, onStartTour }) {
  const [habits, setHabits]             = useState(getHabits);
  const [username, setUsername]         = useState(() => getUser().name || "");
  const [visions, setVisions]           = useState(getVision);
  const [visionDrafts, setVisionDrafts] = useState(getVision);
  // openArea: a vision area to write, "vision", or "habits". That section starts open and in view.
  const isArea = AREAS.some(a => a.id === openArea);
  const [openVisionArea, setOpenVisionArea] = useState(isArea ? openArea : null);
  const [open, setOpen] = useState(() => ({ vision: isArea || openArea === "vision", habits: openArea === "habits" }));
  const [widgetShow, setWidgetShowState] = useState(getWidgetShow);
  const visionRef = useRef(null), habitsRef = useRef(null);
  useEffect(() => {
    const el = openArea === "habits" ? habitsRef.current : openArea ? visionRef.current : null;
    if (el) el.scrollIntoView({ block:"start" }); else window.scrollTo(0, 0);
  }, [openArea]);
  const toggle = id => setOpen(o => ({ ...o, [id]: !o[id] }));
  const [showAddHabit, setShowAddHabit] = useState(false);
  const [editingId, setEditingId]       = useState(null);
  const [deleteConfirm, setDeleteConfirm] = useState(null);
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const [savedFeedback, setSavedFeedback] = useState(null);
  const [reminder, setReminderState]    = useState(getReminder);
  const [reminderMsg, setReminderMsg]   = useState("");
  const S = theme;

  function saveReminder(r) { setReminder(r); setReminderState(r); }
  async function toggleReminder() {
    if (reminder.on) { saveReminder({ ...reminder, on:false }); setReminderMsg(""); return; }
    if (await askPermission()) { saveReminder({ ...reminder, on:true }); setReminderMsg(""); }
    else setReminderMsg("Android didn't allow notifications. Turn them on for Northstar in your phone's settings, then try again.");
  }

  function handleAddHabit(h) { addHabit(h); setHabits(getHabits()); setShowAddHabit(false); }
  function handleEditHabit(h) { updateHabit(editingId, h); setHabits(getHabits()); setEditingId(null); }
  function handleDeleteHabit(id) { deleteHabit(id); setHabits(getHabits()); setDeleteConfirm(null); }
  function handleSaveUsername() {
    setUser({ name:username.trim() });
    setSavedFeedback("username");
    setTimeout(()=>setSavedFeedback(null), 2000);
  }
  function handleSaveVision(areaId) {
    const text = (visionDrafts[areaId]||"").trim();
    saveVision(areaId, text);
    setVisions(v=>({...v,[areaId]:text}));
    setSavedFeedback(areaId);
    setTimeout(()=>setSavedFeedback(null), 2000);
    setOpenVisionArea(null);
  }
  function handleReset() { localStorage.clear(); window.location.reload(); }

  // A section title you tap to open or close, with a one-line summary
  function sectionHead(id, title, summary) {
    return (
      <button onClick={() => toggle(id)} aria-expanded={!!open[id]} style={{ display:"flex", alignItems:"center", gap:10, width:"calc(100% - 32px)", margin:"14px 16px 8px", padding:"13px 14px", background:S.card, border:`0.5px solid ${S.border}`, borderRadius:12, cursor:"pointer", textAlign:"left", fontFamily:"inherit" }}>
        <span style={{ flex:1, minWidth:0 }}>
          <span style={{ display:"block", fontSize:14, fontWeight:500, color:S.textPrimary }}>{title}</span>
          <span style={{ display:"block", fontSize:12, color:S.textSecondary, marginTop:2 }}>{summary}</span>
        </span>
        <span style={{ color:S.textHint, transform:open[id]?"rotate(180deg)":"none", transition:"transform 0.2s" }}><Icon name="down"/></span>
      </button>
    );
  }

  return (
    <div style={{ background:S.bg, minHeight:"100vh", paddingBottom:40 }}>
      {/* Stays at the top while scrolling, so Back is always in reach */}
      <div style={{ position:"sticky", top:0, zIndex:30, background:S.card, borderBottom:`0.5px solid ${S.border}`, padding:"8px 16px 8px 8px" }}>
        <div style={{ display:"flex", alignItems:"center", gap:8 }}>
          <button onClick={onBack} aria-label="Back" style={{ width:40, height:40, display:"flex", alignItems:"center", justifyContent:"center", background:"none", border:"none", cursor:"pointer", color:S.textPrimary, padding:0 }}><Icon name="left" size={22}/></button>
          <NorthstarLogo size={18} isDark={S.isDark}/>
          <h1 style={{ fontSize:20, fontWeight:500, color:S.textPrimary }}>Settings</h1>
        </div>
      </div>

      {/* Profile */}
      <div style={{ fontSize:11, fontWeight:500, letterSpacing:"0.1em", color:S.textHint, textTransform:"uppercase", padding:"14px 20px 6px" }}>Profile</div>
      <div style={{ background:S.card, border:`0.5px solid ${S.border}`, borderRadius:12, margin:"0 16px", padding:14 }}>
        <div style={{ fontSize:12, color:S.textSecondary, marginBottom:6 }}>Your name</div>
        <div style={{ display:"flex", gap:8 }}>
          <input value={username} onChange={e=>setUsername(e.target.value)} placeholder="Your first name" style={{ flex:1, background:S.surface, border:`0.5px solid ${S.borderMed}`, borderRadius:8, padding:"9px 11px", fontSize:13, fontFamily:"inherit", color:S.textPrimary }}/>
          <button onClick={handleSaveUsername} style={{ padding:"9px 14px", background:S.accent, color:S.accentBg, border:"none", borderRadius:8, fontSize:13, fontWeight:500, cursor:"pointer", fontFamily:"inherit" }}>
            {savedFeedback==="username"?"Saved":"Save"}
          </button>
        </div>
      </div>

      {/* Theme */}
      <div style={{ fontSize:11, fontWeight:500, letterSpacing:"0.1em", color:S.textHint, textTransform:"uppercase", padding:"14px 20px 6px" }}>Appearance</div>
      <div style={{ background:S.card, border:`0.5px solid ${S.border}`, borderRadius:12, margin:"0 16px", padding:14 }}>
        <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between" }}>
          <div>
            <div style={{ fontSize:14, fontWeight:500, color:S.textPrimary }}>Dark mode</div>
            <div style={{ fontSize:12, color:S.textSecondary, marginTop:2 }}>Currently {S.isDark?"on":"off"}</div>
          </div>
          <div onClick={S.toggleTheme} style={{ width:44, height:26, borderRadius:13, background:S.isDark?S.accent:S.surface, border:`1px solid ${S.borderMed}`, position:"relative", cursor:"pointer", transition:"background 0.2s" }}>
            <div style={{ position:"absolute", top:3, left:S.isDark?21:3, width:18, height:18, borderRadius:"50%", background:S.isDark?S.accentBg:S.card, border:`0.5px solid ${S.borderMed}`, transition:"left 0.2s", boxShadow:"0 1px 3px rgba(0,0,0,0.2)" }}/>
          </div>
        </div>
      </div>

      {/* Tour */}
      {onStartTour && (
        <div style={{ background:S.card, border:`0.5px solid ${S.border}`, borderRadius:12, margin:"10px 16px 0", padding:14, display:"flex", alignItems:"center", gap:12 }}>
          <div style={{ flex:1, minWidth:0 }}>
            <div style={{ fontSize:14, fontWeight:500, color:S.textPrimary }}>Tour of the app</div>
            <div style={{ fontSize:12, color:S.textSecondary, marginTop:2 }}>About a minute: Today, Vision, Progress and more.</div>
          </div>
          <button onClick={onStartTour} style={{ padding:"8px 14px", background:"none", border:`1px solid ${S.accent}`, borderRadius:8, fontSize:13, color:S.accent, cursor:"pointer", fontFamily:"inherit", flexShrink:0 }}>Take the tour</button>
        </div>
      )}

      {/* Vision editing */}
      <div ref={visionRef} style={{ scrollMarginTop:64 }}>{sectionHead("vision", "My vision", `${AREAS.filter(x => visions[x.id]?.trim()).length} of ${AREAS.length} areas written`)}</div>
      {open.vision && <div style={{ background:S.card, border:`0.5px solid ${S.border}`, borderRadius:12, margin:"0 16px", overflow:"hidden" }}>
        {AREAS.map((area,i) => {
          const isOpen = openVisionArea===area.id;
          const text = visions[area.id];
          const hasVision = text&&text.length>5;
          return (
            <div key={area.id} style={{ borderBottom:i<AREAS.length-1?`0.5px solid ${S.border}`:"none" }}>
              <div onClick={()=>setOpenVisionArea(isOpen?null:area.id)} style={{ display:"flex", alignItems:"center", gap:11, padding:"12px 14px", cursor:"pointer", userSelect:"none" }}>
                <AreaBadge area={area} size={30}/>
                <div style={{ flex:1, minWidth:0 }}>
                  <div style={{ fontSize:13, fontWeight:500, color:S.textPrimary }}>{area.title}</div>
                  <div style={{ fontSize:11, color:hasVision?S.textSecondary:S.textHint, marginTop:1, overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap", fontStyle:hasVision?"normal":"italic" }}>
                    {hasVision?text.slice(0,50)+(text.length>50?"…":""):"Not set yet"}
                  </div>
                </div>
                <span style={{ color:S.textHint, transform:isOpen?"rotate(180deg)":"none", transition:"transform 0.2s", flexShrink:0 }}><Icon name="down"/></span>
              </div>
              {isOpen&&(
                <div style={{ padding:"0 14px 14px" }}>
                  <div style={{ padding:"8px 10px", background:S.surface, marginBottom:8, borderLeft:`2px solid ${S.accent}`, borderRadius:"0 6px 6px 0" }}>
                    <p style={{ fontSize:12, color:S.textSecondary, lineHeight:1.5 }}>{area.prompt}</p>
                  </div>
                  <textarea
                    value={visionDrafts[area.id]||""}
                    onChange={e=>setVisionDrafts(d=>({...d,[area.id]:e.target.value}))}
                    placeholder={area.placeholder}
                    aria-label={`Vision for ${area.title}`}
                    autoFocus={openArea === area.id}
                    style={{ width:"100%", minHeight:80, background:S.card, border:`0.5px solid ${S.borderMed}`, borderRadius:8, padding:"9px 11px", fontSize:13, fontFamily:"inherit", color:S.textPrimary, lineHeight:1.55, resize:"vertical", marginBottom:8 }}
                  />
                  <button onClick={()=>handleSaveVision(area.id)} style={{ padding:"9px 16px", background:savedFeedback===area.id?S.surface:S.accent, color:savedFeedback===area.id?S.accent:S.accentBg, border:`1px solid ${S.accent}`, borderRadius:8, fontSize:13, fontWeight:500, cursor:"pointer", fontFamily:"inherit", transition:"all 0.2s" }}>
                    {savedFeedback===area.id?"Saved":"Save"}
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>}

      {/* Home screen widget, Android app only */}
      {isAndroidApp() && (<>
        <div style={{ fontSize:11, fontWeight:500, letterSpacing:"0.1em", color:S.textHint, textTransform:"uppercase", padding:"14px 20px 6px" }}>Home screen widget</div>
        <div style={{ background:S.card, border:`0.5px solid ${S.border}`, borderRadius:12, margin:"0 16px", padding:14 }}>
          <div style={{ fontSize:12, color:S.textSecondary, lineHeight:1.5, marginBottom:10 }}>What the widget shows</div>
          <Segmented theme={S} value={widgetShow} onChange={v => { setWidgetShow(v); setWidgetShowState(v); }} options={[["both","Habits and tasks"],["tasks","Tasks only"]]}/>
        </div>
      </>)}

      {/* Daily reminder, Android app only */}
      {isAndroidApp() && (<>
        <div style={{ fontSize:11, fontWeight:500, letterSpacing:"0.1em", color:S.textHint, textTransform:"uppercase", padding:"14px 20px 6px" }}>Daily reminder</div>
        <div style={{ background:S.card, border:`0.5px solid ${S.border}`, borderRadius:12, margin:"0 16px", padding:14 }}>
          <div style={{ display:"flex", alignItems:"center", gap:12 }}>
            <div style={{ flex:1, fontSize:12, color:S.textSecondary, lineHeight:1.5 }}>One reminder a day, only if habits are left. It shows the goal they're for.</div>
            <button role="switch" aria-checked={reminder.on} aria-label="Daily reminder" onClick={toggleReminder} style={{ width:48, height:28, borderRadius:14, border:"none", background:reminder.on ? S.accent : S.borderMed, position:"relative", cursor:"pointer", flexShrink:0 }}>
              <span style={{ position:"absolute", top:3, left:reminder.on ? 23 : 3, width:22, height:22, borderRadius:"50%", background:S.card, transition:"left 0.15s" }}/>
            </button>
          </div>
          {reminder.on && (
            <label style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginTop:12, fontSize:13, color:S.textPrimary }}>At
              <input type="time" value={reminder.time} onChange={e => e.target.value && saveReminder({ ...reminder, time:e.target.value })} style={{ background:S.surface, border:`0.5px solid ${S.borderMed}`, borderRadius:8, padding:"7px 10px", fontSize:14, color:S.textPrimary, fontFamily:"inherit" }}/>
            </label>
          )}
          {reminderMsg && <div role="alert" style={{ fontSize:12, color:S.amber, marginTop:10, lineHeight:1.5 }}>{reminderMsg}</div>}
        </div>
      </>)}

      {/* Habits */}
      <div ref={habitsRef} style={{ scrollMarginTop:64 }}>{sectionHead("habits", "My habits", habits.length ? `${habits.length} habit${habits.length === 1 ? "" : "s"}` : "None yet")}</div>
      {open.habits && (<>
      <div style={{ display:"flex", justifyContent:"flex-end", margin:"-2px 16px 8px" }}>
        <button onClick={()=>{ setShowAddHabit(v=>!v); setEditingId(null); }} style={{ fontSize:13, color:S.accent, background:"none", border:"none", cursor:"pointer", fontFamily:"inherit", fontWeight:500, padding:"4px 2px" }}>
          {showAddHabit?"Cancel":"+ Add habit"}
        </button>
      </div>

      {showAddHabit&&(
        <div style={{ background:S.card, border:`0.5px solid ${S.borderMed}`, borderRadius:12, margin:"0 16px 10px", padding:"13px 14px" }}>
          <HabitForm theme={S} submitLabel="Add habit" onSubmit={handleAddHabit} onCancel={()=>setShowAddHabit(false)}/>
        </div>
      )}

      <div style={{ background:S.card, border:`0.5px solid ${S.border}`, borderRadius:12, margin:"0 16px", overflow:"hidden" }}>
        <div style={{ padding:"10px 14px", background:S.surface, borderBottom:`0.5px solid ${S.border}` }}>
          <p style={{ fontSize:12, color:S.textSecondary, lineHeight:1.5, display:"flex", gap:8 }}><Icon name="warning" color={S.amber}/>Editing a habit keeps its history. Deleting it removes its history for good.</p>
        </div>
        {habits.length===0&&<div style={{ padding:"16px 14px", fontSize:13, color:S.textHint, textAlign:"center" }}>No habits yet — add your first one.</div>}
        {habits.map((h,i) => {
          const isEditing = editingId===h.id, streak = streakText(h);
          return (
            <div key={h.id} style={{ padding:"9px 8px 9px 14px", borderBottom:i<habits.length-1?`0.5px solid ${S.border}`:"none" }}>
              <div style={{ display:"flex", alignItems:"center", gap:12 }}>
                <div style={{ width:8, height:8, borderRadius:"50%", background:areaColor(h.area, S), flexShrink:0 }}/>
                <div style={{ flex:1, minWidth:0 }}>
                  <div style={{ fontSize:14, fontWeight:500, color:S.textPrimary }}>{h.name}</div>
                  <div style={{ fontSize:11, color:S.textHint, marginTop:1 }}>{areaLabel(h.area)} · {describeSchedule(h)}{streak && ` · ${streak}`}</div>
                </div>
                <div style={{ display:"flex" }}>
                  <IconButton icon={isEditing?"x":"pencil"} label={isEditing?"Stop editing":`Edit ${h.name}`} color={S.textSecondary} onClick={()=>{ setEditingId(isEditing?null:h.id); setShowAddHabit(false); }}/>
                  <IconButton icon="trash" label={`Delete ${h.name}`} color={S.textHint} onClick={()=>setDeleteConfirm(h.id)}/>
                </div>
              </div>
              {isEditing&&<div style={{ padding:"8px 6px 8px 0" }}><HabitForm theme={S} initial={h} submitLabel="Save changes" onSubmit={handleEditHabit} onCancel={()=>setEditingId(null)}/></div>}
            </div>
          );
        })}
      </div>
      </>)}

      {/* Backup */}
      <div style={{ fontSize:11, fontWeight:500, letterSpacing:"0.1em", color:S.textHint, textTransform:"uppercase", padding:"14px 20px 6px" }}>Backup</div>
      <BackupCard theme={S}/>

      {/* Danger zone */}
      <div style={{ fontSize:11, fontWeight:500, letterSpacing:"0.1em", color:S.textHint, textTransform:"uppercase", padding:"14px 20px 6px" }}>Danger zone</div>
      <div style={{ background:S.card, border:`0.5px solid ${S.border}`, borderRadius:12, margin:"0 16px", padding:14 }}>
        <div style={{ fontSize:14, fontWeight:500, color:"#C0392B", marginBottom:4 }}>Reset all data</div>
        <div style={{ fontSize:12, color:S.textSecondary, marginBottom:12 }}>Clears everything — vision, goals, habits, history, notes. You'll go back to onboarding.</div>
        <button onClick={()=>setShowResetConfirm(true)} style={{ padding:"9px 16px", background:"none", border:`1px solid #C0392B`, borderRadius:8, fontSize:13, color:"#C0392B", cursor:"pointer", fontFamily:"inherit" }}>Reset app</button>
      </div>

      {/* Delete habit modal */}
      {deleteConfirm&&(
        <div style={{ position:"fixed", inset:0, background:"rgba(0,0,0,0.45)", zIndex:50, display:"flex", alignItems:"flex-end" }}>
          <div style={{ background:S.card, borderRadius:"16px 16px 0 0", padding:20, width:"100%" }}>
            <div style={{ fontSize:16, fontWeight:500, color:S.textPrimary, marginBottom:6 }}>Delete this habit?</div>
            <div style={{ fontSize:13, color:S.textSecondary, lineHeight:1.5, marginBottom:16 }}>This removes the habit and all its streak history permanently.</div>
            <div style={{ display:"flex", gap:8 }}>
              <button onClick={()=>setDeleteConfirm(null)} style={{ flex:1, padding:10, background:S.surface, border:`0.5px solid ${S.borderMed}`, borderRadius:8, fontSize:13, color:S.textPrimary, cursor:"pointer", fontFamily:"inherit" }}>Keep it</button>
              <button onClick={()=>handleDeleteHabit(deleteConfirm)} style={{ flex:1, padding:10, background:"#C0392B", color:"white", border:"none", borderRadius:8, fontSize:13, fontWeight:500, cursor:"pointer", fontFamily:"inherit" }}>Delete anyway</button>
            </div>
          </div>
        </div>
      )}

      {/* Reset confirm modal */}
      {showResetConfirm&&(
        <div style={{ position:"fixed", inset:0, background:"rgba(0,0,0,0.45)", zIndex:50, display:"flex", alignItems:"flex-end" }}>
          <div style={{ background:S.card, borderRadius:"16px 16px 0 0", padding:20, width:"100%" }}>
            <div style={{ fontSize:16, fontWeight:500, color:"#C0392B", marginBottom:6 }}>Reset everything?</div>
            <div style={{ fontSize:13, color:S.textSecondary, lineHeight:1.5, marginBottom:16 }}>This deletes your vision, goals, habits, history, notes — everything. You'll go back to onboarding.</div>
            <div style={{ display:"flex", gap:8 }}>
              <button onClick={()=>setShowResetConfirm(false)} style={{ flex:1, padding:10, background:S.surface, border:`0.5px solid ${S.borderMed}`, borderRadius:8, fontSize:13, color:S.textPrimary, cursor:"pointer", fontFamily:"inherit" }}>Cancel</button>
              <button onClick={handleReset} style={{ flex:1, padding:10, background:"#C0392B", color:"white", border:"none", borderRadius:8, fontSize:13, fontWeight:500, cursor:"pointer", fontFamily:"inherit" }}>Yes, reset</button>
            </div>
          </div>
        </div>
      )}
      <div style={{ height:24 }}/>
    </div>
  );
}
