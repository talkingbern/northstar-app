import { useState, useEffect, useRef } from "react";
import {
  getHabits, getTasks, addTask, deleteTask, completeTask, uncompleteTask, postponeTask,
  toggleHabitForDay, getHabitLog, today, addDays, parseDate, isHabitScheduled, getDayStats, getStreak, streakText, checkAndAddCelebration,
  getVisionOfTheDay, hideVisionCardToday, addTick, removeTick, getPeriodStatus, timesText, getGoals, getHabitGoal,
  getStreakInfo, getYesterdayMissed, hideYesterday, setHabitDone, checkDayComplete, getDaysShowedUp, getAreaProof,
  updateTask, getOverallStreak, getTickDays, shouldNudgeVision, hideVisionNudge, getSetupSteps
} from "../store";
import HabitSetup from "../HabitSetup";
import NorthstarLogo from "../NorthstarLogo";
import { VISION_AREAS, areaColor as colorOf, areaLabel } from "../areas";
import { AreaPicker, Icon, IconButton, Segmented } from "../ui";
import useSwipe from "../useSwipe";

// Habits take about two months to form, so the big line waits until day 60
function milestoneText(days) {
  if (days >= 60) return "That's not a habit anymore — that's who you are.";
  if (days >= 30) return "You're well on your way.";
  return days >= 14 ? "It's adding up." : "That's a good start.";
}

export default function HabitsScreen({ theme, onOpenSettings, onOpenVision, onStartTour, pane, setPane }) {
  const [habits, setHabits]           = useState(getHabits);
  const [tasks, setTasks]             = useState(getTasks);
  const [habitLog, setHabitLog]       = useState(getHabitLog);
  const [showTaskForm, setShowTaskForm] = useState(false);
  const [taskName, setTaskName]       = useState("");
  const [taskArea, setTaskArea]       = useState("health");
  const [taskDue, setTaskDue]         = useState("today");
  const [taskDate, setTaskDate]       = useState("");
  const [postponeId, setPostponeId]   = useState(null);
  const [showUpcoming, setShowUpcoming] = useState(true);
  const [openRepeat, setOpenRepeat] = useState(null); // habit id whose checkboxes are showing
  const [celebration, setCelebration] = useState(null);
  const [shareVisible, setShareVisible] = useState(false);
  const [dayDone, setDayDone] = useState(null); // vision line shown when all of today's habits are done
  const [toast, setToast] = useState(null);
  const [yList, setYList] = useState(getYesterdayMissed); // yesterday's unticked habits, kept while being fixed
  const [showYesterday, setShowYesterday] = useState(false);
  const shownFor = useRef(today()); // the day yList belongs to
  const [editingTask, setEditingTask] = useState(null); // id of the task being changed
  const [showSetup, setShowSetup] = useState(false);
  const [nudge, setNudge] = useState(shouldNudgeVision);

  const [todayStr, setTodayStr] = useState(today);
  const dateObj = parseDate(todayStr);
  const dayName = dateObj.toLocaleDateString("en-US", { weekday:"long" });
  const dateLabel = dateObj.toLocaleDateString("en-US", { month:"long", day:"numeric" });

  const [vision, setVision] = useState(() => getVisionOfTheDay(VISION_AREAS.map(a => a.id)));
  function reload() {
    setTodayStr(today()); setNudge(shouldNudgeVision()); setVision(getVisionOfTheDay(VISION_AREAS.map(a => a.id))); setHabits(getHabits()); setTasks(getTasks()); setHabitLog(getHabitLog());
    if (shownFor.current !== today()) { shownFor.current = today(); setYList(getYesterdayMissed()); setShowYesterday(false); }
  }
  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(null), 4500); return () => clearTimeout(t); }, [toast]);
  // Refresh when the app is reopened, so a new day starts fresh
  useEffect(() => {
    const onShow = () => { if (!document.hidden) reload(); };
    document.addEventListener("visibilitychange", onShow);
    return () => document.removeEventListener("visibilitychange", onShow);
  }, []);
  // ...and when it's left open past midnight
  useEffect(() => {
    const timer = setInterval(() => { if (today() !== todayStr) reload(); }, 20000);
    return () => clearInterval(timer);
  }, [todayStr]);

  const areaColor = id => colorOf(id, theme);
  function isHabitDone(id) { return !!(habitLog[todayStr]&&habitLog[todayStr][id]); }
  function niceDate(d) {
    if (d === todayStr) return "Today";
    if (d < todayStr && d > addDays(todayStr, -7)) return parseDate(d).toLocaleDateString("en-US", { weekday:"short" });
    if (d === addDays(todayStr, 1)) return "Tomorrow";
    return parseDate(d).toLocaleDateString("en-US", { month:"short", day:"numeric" });
  }

  function handleToggleHabit(id) {
    const wasDone = isHabitDone(id);
    const before = getStreakInfo(habits.find(h => h.id === id) || { id });
    toggleHabitForDay(id, todayStr, !wasDone);
    reload();
    if (wasDone) return;
    const updated = getHabits().find(h=>h.id===id);
    if (!updated) return;
    const milestone = checkAndAddCelebration(id, getStreak(updated));
    const finished = checkDayComplete();
    if (milestone) setCelebration({ habit:updated.name, streak:milestone });
    else if (finished) setDayDone(getVisionOfTheDay(VISION_AREAS.map(a => a.id)));
    else if (before.paused) setToast("You came back after a missed day. Your streak keeps going.");
    else if (!before.current && before.best >= 3) setToast("Day 1 again. Starting over is the hardest part, and you just did it.");
  }
  function handleYesterday(id, done) { setHabitDone(id, addDays(todayStr, -1), done); reload(); }
  function handleCompleteTask(id) { completeTask(id); reload(); }
  function handleUncompleteTask(id) { uncompleteTask(id); reload(); }
  function handleDeleteTask(id) { deleteTask(id); reload(); }
  function handlePostpone(id, to) { if (!to) return; postponeTask(id, to); setPostponeId(null); reload(); }

  const canAddTask = taskName.trim() && (taskDue !== "date" || taskDate);
  function clearTaskForm() { setTaskName(""); setTaskArea("health"); setTaskDue("today"); setTaskDate(""); }
  function handleAddTask() {
    if (!canAddTask) return;
    let due = todayStr;
    if (taskDue === "tomorrow") due = addDays(todayStr, 1);
    if (taskDue === "week") due = addDays(todayStr, (7 - dateObj.getDay()) % 7);
    if (taskDue === "date" && taskDate) due = taskDate;
    if (editingTask) updateTask(editingTask, { name:taskName.trim(), area:taskArea, due });
    else addTask({ name:taskName.trim(), area:taskArea, due });
    clearTaskForm(); setShowTaskForm(false); setEditingTask(null);
    reload();
  }
  function startEditTask(t) {
    setShowTaskForm(false); setPostponeId(null); setEditingTask(t.id);
    setTaskName(t.name); setTaskArea(t.area); setTaskDue("date"); setTaskDate(t.due);
  }
  function cancelTaskForm() { clearTaskForm(); setShowTaskForm(false); setEditingTask(null); }

  const swipe = useSwipe(() => setPane("tasks"), () => setPane("habits"));

  const todayHabits   = habits.filter(h => isHabitScheduled(h, todayStr));
  // The setup task never turns "overdue": it just stays with today's tasks
  const overdue       = tasks.filter(t => !t.done && t.due < todayStr && !t.setup);
  const dueToday      = tasks.filter(t => !t.done && (t.due === todayStr || (t.setup && t.due < todayStr)));
  const upcoming      = tasks.filter(t => !t.done && t.due > todayStr).sort((a,b)=>a.due.localeCompare(b.due));
  const completedToday = tasks.filter(t => t.done && t.completedAt === todayStr);
  // "N times per period" habits, unfinished ones first
  const repeating     = habits.filter(h => h.freq === "count").map(h => ({ ...h, ...getPeriodStatus(h) })).sort((a,b) => a.complete - b.complete);
  const openNow       = overdue.length + dueToday.length + repeating.filter(h => !h.complete).length;
  const stats = getDayStats(todayStr); // same numbers as the Progress screen
  const { total, done } = stats, pct = stats.pct ?? 0;
  const S = theme;

  const goals = getGoals();
  const showedUp = getDaysShowedUp(), overall = getOverallStreak(), setup = getSetupSteps();
  const proof = vision ? getAreaProof(vision.areaId) : null;
  const yesterday = addDays(todayStr, -1), yLog = habitLog[yesterday] || {};
  const yLeft = yList.filter(h => !yLog[h.id]).length;
  function goalLine(h) { // the "why" under a habit
    const goal = getHabitGoal(h, goals);
    return goal && <div style={{ fontSize:12, color:S.textSecondary, marginTop:2, overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>For: {goal}</div>;
  }

  // The add form, also used to change a task in place
  function taskForm() {
    return (
      <div key="task-form" style={{ background:S.card, border:`0.5px solid ${S.borderMed}`, borderRadius:10, margin:"0 16px 10px", padding:"13px 14px" }}>
        <input value={taskName} onChange={e=>setTaskName(e.target.value)} aria-label="Task name" placeholder="Task name..." onKeyDown={e=>e.key==="Enter"&&handleAddTask()} autoFocus style={{ width:"100%", background:S.surface, border:`0.5px solid ${S.borderMed}`, borderRadius:8, padding:"10px 11px", fontSize:14, fontFamily:"inherit", color:S.textPrimary, marginBottom:8 }}/>
        <div style={{ fontSize:11, color:S.textHint, marginBottom:6 }}>Life area</div>
        <AreaPicker theme={S} value={taskArea} onChange={setTaskArea}/>
        <div style={{ fontSize:11, color:S.textHint, margin:"12px 0 6px" }}>Due</div>
        <div style={{ display:"flex", gap:6, marginBottom:10, flexWrap:"wrap" }}>
          {[["today","Today"],["tomorrow","Tomorrow"],["week","End of week"],["date","Pick date"]].map(([val,lbl])=>(
            <div key={val} onClick={()=>setTaskDue(val)} style={{ padding:"5px 11px", borderRadius:20, fontSize:12, border:`1px solid ${taskDue===val?S.blue:S.borderMed}`, color:taskDue===val?S.blue:S.textSecondary, background:taskDue===val?S.blueBg:S.surface, cursor:"pointer", userSelect:"none" }}>{lbl}</div>
          ))}
        </div>
        {taskDue==="date" && <input type="date" aria-label="Due date" min={editingTask ? undefined : todayStr} value={taskDate} onChange={e=>setTaskDate(e.target.value)} style={{ width:"100%", background:S.surface, border:`0.5px solid ${S.borderMed}`, borderRadius:8, padding:"9px 11px", fontSize:13, fontFamily:"inherit", color:S.textPrimary, marginBottom:10 }}/>}
        <div style={{ display:"flex", gap:8 }}>
          {editingTask && <button onClick={cancelTaskForm} style={{ padding:"10px 14px", background:"none", border:`0.5px solid ${S.borderMed}`, borderRadius:8, fontSize:13, color:S.textSecondary, cursor:"pointer", fontFamily:"inherit" }}>Cancel</button>}
          <button onClick={handleAddTask} disabled={!canAddTask} style={{ flex:1, padding:10, background:canAddTask?S.blue:S.surface, color:canAddTask?S.blueBg:S.textHint, border:"none", borderRadius:8, fontSize:13, fontWeight:500, cursor:"pointer", fontFamily:"inherit" }}>{editingTask ? "Save changes" : "Add task"}</button>
        </div>
      </div>
    );
  }

  function setupSteps() {
    const step = (done, doneText, todo, onClick) => done
      ? <span key={doneText} style={{ display:"inline-flex", alignItems:"center", gap:4, color:S.textHint }}><Icon name="check" size={11} color={S.accent} width={3}/>{doneText}</span>
      : <button key={todo} onClick={onClick} style={{ padding:"4px 10px", borderRadius:20, border:`1px solid ${S.blue}`, background:S.blueBg, color:S.blue, fontSize:12, cursor:"pointer", fontFamily:"inherit" }}>{todo}</button>;
    return (
      <div style={{ display:"flex", gap:8, flexWrap:"wrap", alignItems:"center", marginTop:6, fontSize:12 }}>
        {step(setup.tour, "Tour taken", "Take the tour", onStartTour)}
        {step(setup.vision, "Vision written", "Write your vision", () => onOpenSettings("career"))}
      </div>
    );
  }

  function taskRow(t, kind) {
    if (editingTask === t.id) return taskForm();
    const color = areaColor(t.area);
    const isOver = kind === "overdue";
    return (
      <div key={t.id} style={{ background:S.card, border:`0.5px solid ${S.border}`, borderLeft:`3px solid ${isOver?S.amber:color}`, borderRadius:10, margin:"0 16px 7px" }}>
        <div style={{ display:"flex", alignItems:"flex-start", gap:11, padding:"11px 13px" }}>
          <div onClick={()=>handleCompleteTask(t.id)} style={{ width:20, height:20, borderRadius:5, border:`1.5px solid ${S.borderMed}`, cursor:"pointer", flexShrink:0, marginTop:1 }}/>
          <div style={{ flex:1, minWidth:0 }}>
            <button onClick={()=>startEditTask(t)} aria-label={`Change ${t.name}`} style={{ display:"block", width:"100%", textAlign:"left", background:"none", border:"none", padding:0, cursor:"pointer", fontFamily:"inherit", fontSize:14, color:S.textPrimary, overflowWrap:"anywhere" }}>{t.name}</button>
            {t.setup && setupSteps()}
            <div style={{ fontSize:11, marginTop:3, display:"flex", gap:6, alignItems:"center", flexWrap:"wrap" }}>
              {!t.setup && <span style={{ color:isOver?S.amber:S.textHint, fontWeight:isOver?500:400 }}>{isOver?`Overdue · ${niceDate(t.due)}`:`Due ${niceDate(t.due)}`}</span>}
              <span style={{ fontSize:10, padding:"1px 6px", borderRadius:20, background:S.surface, color:S.textSecondary }}>{areaLabel(t.area)}</span>
              {t.postponed>0 && <span style={{ color:S.textHint }}>moved {t.postponed}x</span>}
            </div>
          </div>
          {!t.setup && <button onClick={()=>setPostponeId(postponeId===t.id?null:t.id)} style={{ background:"none", border:"none", cursor:"pointer", color:S.textSecondary, fontSize:12, fontFamily:"inherit", padding:"2px 4px" }}>Postpone</button>}
          <IconButton icon="x" label="Delete task" size={14} color={S.textHint} onClick={()=>handleDeleteTask(t.id)}/>
        </div>
        {postponeId===t.id && (
          <div style={{ display:"flex", gap:6, padding:"0 13px 11px 44px", flexWrap:"wrap", alignItems:"center" }}>
            {[["Tomorrow",addDays(todayStr,1)],["In 3 days",addDays(todayStr,3)],["Next week",addDays(todayStr,7)]].map(([l,d])=>(
              <div key={l} onClick={()=>handlePostpone(t.id,d)} style={{ padding:"5px 11px", borderRadius:20, fontSize:12, border:`1px solid ${S.borderMed}`, color:S.textSecondary, background:S.surface, cursor:"pointer" }}>{l}</div>
            ))}
            <input type="date" min={todayStr} onChange={e=>handlePostpone(t.id,e.target.value)} style={{ background:S.surface, border:`0.5px solid ${S.borderMed}`, borderRadius:8, padding:"4px 8px", fontSize:12, color:S.textPrimary, fontFamily:"inherit" }}/>
          </div>
        )}
      </div>
    );
  }

  function repeatRow(h) {
    const color = areaColor(h.area), isOpen = openRepeat === h.id, streak = streakText(h);
    const boxes = Array.from({ length:Math.max(h.count, h.ticks.length) }, (_, i) => h.ticks[i]);
    return (
      <div key={h.id} style={{ background:S.card, border:`0.5px solid ${S.border}`, borderLeft:`3px solid ${color}`, borderRadius:10, margin:"0 16px 7px" }}>
        <button onClick={()=>setOpenRepeat(isOpen?null:h.id)} aria-expanded={isOpen} style={{ width:"100%", display:"flex", alignItems:"center", gap:11, padding:"11px 13px", background:"none", border:"none", cursor:"pointer", textAlign:"left" }}>
          <Icon name={h.complete?"check":"repeat"} size={19} color={color} width={h.complete?3:2}/>
          <div style={{ flex:1, minWidth:0 }}>
            <div style={{ fontSize:14, color:h.complete?S.textHint:S.textPrimary, textDecoration:h.complete?"line-through":"none" }}>{h.name}, {timesText(h)}</div>
            {goalLine(h)}
            <div style={{ fontSize:11, marginTop:3, display:"flex", gap:6, alignItems:"center", flexWrap:"wrap", color:S.textHint }}>
              <span style={{ fontSize:10, padding:"1px 6px", borderRadius:20, background:S.surface, color:S.textSecondary }}>{areaLabel(h.area)}</span>
              {streak && <span>{streak}</span>}
            </div>
          </div>
          <span style={{ fontSize:13, fontWeight:500, color:h.complete?color:S.textSecondary }}>{h.ticks.length}/{h.count}</span>
          <span style={{ color:S.textHint, transform:isOpen?"rotate(180deg)":"none", transition:"transform 0.2s" }}><Icon name="down"/></span>
        </button>
        {isOpen && (
          <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fill, minmax(92px, 1fr))", gap:7, padding:"2px 13px 13px" }}>
            {boxes.map((date, i) => (
              <button key={i} role="checkbox" aria-checked={!!date} aria-label={`${h.name} ${i+1}`} onClick={()=>{ if (date) removeTick(h.id, date); else addTick(h.id); reload(); }} style={{ display:"flex", alignItems:"center", gap:8, minHeight:42, padding:"0 10px", borderRadius:9, border:`1px solid ${date?color:S.borderMed}`, background:date?`${color}26`:S.surface, cursor:"pointer", fontSize:12, color:date?S.textPrimary:S.textHint, whiteSpace:"nowrap" }}>
                <span style={{ width:18, height:18, borderRadius:5, border:`1.5px solid ${date?color:S.borderMed}`, background:date?color:"transparent", display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0 }}>{date && <Icon name="check" size={12} color={S.card} width={3.5}/>}</span>
                {date ? niceDate(date) : i+1}
              </button>
            ))}
            {getTickDays(h).length > 0 && (
              <div style={{ gridColumn:"1 / -1", display:"flex", alignItems:"center", gap:6, flexWrap:"wrap", fontSize:12, color:S.textHint, marginTop:2 }}>
                <span>Did it on an earlier day?</span>
                {getTickDays(h).map(d => (
                  <button key={d} onClick={()=>{ addTick(h.id, d); reload(); }} aria-label={`${h.name}, add one for ${parseDate(d).toLocaleDateString("en-US", { weekday:"long" })}`} style={{ padding:"5px 11px", borderRadius:20, border:`1px solid ${S.borderMed}`, background:S.surface, color:S.textSecondary, fontSize:12, cursor:"pointer", fontFamily:"inherit" }}>+ {niceDate(d)}</button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    );
  }

  const label = (text, right) => (
    <div style={{ fontSize:11, fontWeight:500, letterSpacing:"0.1em", color:S.textHint, textTransform:"uppercase", padding:"14px 20px 7px", display:"flex", justifyContent:"space-between", alignItems:"center" }}>
      <span>{text}</span>{right}
    </div>
  );

  return (
    <div {...swipe} style={{ minHeight:"70vh" }}>
      {/* Milestone celebration */}
      {celebration && (
        <div style={{ position:"fixed", inset:0, background:"rgba(0,0,0,0.7)", zIndex:200, display:"flex", alignItems:"center", justifyContent:"center", padding:24 }}>
          <div style={{ background:S.card, borderRadius:16, padding:28, textAlign:"center", maxWidth:320, width:"100%" }}>
            <NorthstarLogo size={52} isDark={S.isDark}/>
            <h2 style={{ fontSize:22, fontWeight:600, color:S.textPrimary, margin:"12px 0 8px" }}>{celebration.streak} day streak!</h2>
            <p style={{ fontSize:14, color:S.textSecondary, lineHeight:1.6, marginBottom:20 }}>
              You've done <strong>{celebration.habit}</strong> on {celebration.streak} days and kept it going. {milestoneText(celebration.streak)}
            </p>
            <button onClick={() => setCelebration(null)} style={{ width:"100%", padding:12, background:S.accent, color:S.accentBg, border:"none", borderRadius:10, fontSize:14, fontWeight:600, cursor:"pointer", fontFamily:"inherit" }}>Keep going →</button>
          </div>
        </div>
      )}

      {/* All of today's habits done */}
      {dayDone !== null && !celebration && (
        <div onClick={() => setDayDone(null)} style={{ position:"fixed", inset:0, background:"rgba(0,0,0,0.7)", zIndex:200, display:"flex", alignItems:"center", justifyContent:"center", padding:24 }}>
          <div role="dialog" aria-label="Today's habits are done" onClick={e => e.stopPropagation()} style={{ background:S.card, borderRadius:16, padding:28, textAlign:"center", maxWidth:320, width:"100%", animation:"ns-pop 0.35s ease-out" }}>
            <div style={{ display:"inline-block", animation:"ns-spin 0.9s ease-out" }}><NorthstarLogo size={56} isDark={S.isDark}/></div>
            <h2 style={{ fontSize:22, fontWeight:600, color:S.textPrimary, margin:"12px 0 8px" }}>Today's habits are done</h2>
            {dayDone?.text && <p style={{ fontSize:14, color:S.textSecondary, lineHeight:1.6, fontStyle:"italic", marginBottom:12 }}>"{dayDone.text}"</p>}
            <p style={{ fontSize:13, color:S.textHint, marginBottom:20 }}>That's one more day closer. You've shown up on {getDaysShowedUp()} day{getDaysShowedUp() === 1 ? "" : "s"} so far.</p>
            <button onClick={() => setDayDone(null)} style={{ width:"100%", padding:12, background:S.accent, color:S.accentBg, border:"none", borderRadius:10, fontSize:14, fontWeight:600, cursor:"pointer", fontFamily:"inherit" }}>Nice</button>
          </div>
          <style>{"@keyframes ns-pop{from{transform:scale(0.85);opacity:0}to{transform:scale(1);opacity:1}}@keyframes ns-spin{from{transform:rotate(-90deg) scale(0.4)}to{transform:rotate(0) scale(1)}}"}</style>
        </div>
      )}
      {toast && (
        <div role="status" onClick={() => setToast(null)} style={{ position:"fixed", left:16, right:16, bottom:84, zIndex:120, background:S.textPrimary, color:S.card, borderRadius:12, padding:"12px 14px", fontSize:13, lineHeight:1.5, boxShadow:"0 6px 24px rgba(0,0,0,0.3)" }}>{toast}</div>
      )}

      {/* Share overlay */}
      {shareVisible && (
        <div style={{ position:"fixed", inset:0, background:"rgba(0,0,0,0.7)", zIndex:200, display:"flex", alignItems:"center", justifyContent:"center", padding:24 }}>
          <div style={{ background:S.card, borderRadius:16, padding:24, maxWidth:320, width:"100%", maxHeight:"85vh", overflowY:"auto" }}>
            <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:16 }}>
              <NorthstarLogo size={20} isDark={S.isDark}/>
              <span style={{ fontSize:11, fontWeight:500, textTransform:"uppercase", letterSpacing:"0.1em", color:S.accent }}>Today's progress</span>
            </div>
            <div style={{ background:S.surface, borderRadius:12, padding:16, marginBottom:16 }}>
              <div style={{ fontSize:28, fontWeight:600, color:S.textPrimary, marginBottom:4 }}>{pct}% complete</div>
              <div style={{ fontSize:13, color:S.textSecondary, marginBottom:12 }}>{dayName}</div>
              {todayHabits.filter(h=>isHabitDone(h.id)).map(h => (
                <div key={h.id} style={{ display:"flex", alignItems:"center", gap:8, marginBottom:5 }}>
                  <Icon name="check" size={13} color={S.accent} width={3}/>
                  <span style={{ fontSize:13, color:S.textPrimary }}>{h.name}</span>
                  <span style={{ fontSize:11, color:S.textHint, marginLeft:"auto" }}>{getStreak(h)}d streak</span>
                </div>
              ))}
              <div style={{ marginTop:12, fontSize:11, color:S.textHint, textAlign:"center", fontStyle:"italic" }}>Northstar</div>
            </div>
            <p style={{ fontSize:12, color:S.textHint, marginBottom:16, textAlign:"center" }}>Screenshot this to share!</p>
            <button onClick={() => setShareVisible(false)} style={{ width:"100%", padding:10, background:S.surface, border:`0.5px solid ${S.borderMed}`, borderRadius:8, fontSize:13, color:S.textPrimary, cursor:"pointer", fontFamily:"inherit" }}>Close</button>
          </div>
        </div>
      )}

      {/* Header */}
      <div style={{ background:S.card, borderBottom:`0.5px solid ${S.border}`, padding:"14px 20px 14px" }}>
        <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:6 }}>
          <div style={{ display:"flex", alignItems:"center", gap:8 }}>
            <NorthstarLogo size={18} isDark={S.isDark}/>
            <span style={{ fontSize:11, fontWeight:500, letterSpacing:"0.12em", color:S.textHint, textTransform:"uppercase" }}>Northstar</span>
          </div>
          <div style={{ display:"flex", gap:8, alignItems:"center" }}>
            <button onClick={() => setShareVisible(true)} aria-label="Share progress" style={{ background:"none", border:"none", cursor:"pointer", padding:0, display:"flex", alignItems:"center" }}>
              <svg width="20" height="20" viewBox="0 0 100 100" fill="none">
                <path d="M50 10 L50 65" stroke={S.textHint} strokeWidth="8" strokeLinecap="round"/>
                <path d="M30 30 L50 10 L70 30" stroke={S.textHint} strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" fill="none"/>
                <path d="M20 55 L20 82 Q20 88 26 88 L74 88 Q80 88 80 82 L80 55" stroke={S.textHint} strokeWidth="8" strokeLinecap="round" fill="none"/>
              </svg>
            </button>
            <button onClick={S.toggleTheme} style={{ display:"flex", alignItems:"center", gap:6, background:"transparent", border:`1.5px solid ${S.themeBtnBorder}`, borderRadius:20, padding:"5px 12px", fontSize:12, fontWeight:500, color:S.themeBtnText, cursor:"pointer" }}>
              {S.isDark?"Light":"Dark"}
            </button>
          </div>
        </div>
        <h1 style={{ fontSize:26, fontWeight:500, color:S.textPrimary, fontFamily:"'DM Serif Display',serif" }}>Today</h1>
        <p style={{ fontSize:13, color:S.textSecondary, marginTop:1 }}>{dayName}, {dateLabel}</p>

        <div style={{ display:"flex", justifyContent:"space-between", fontSize:12, color:S.textSecondary, margin:"14px 0 5px" }}>
          <span>{done} of {total} complete</span><span style={{ color:S.accent, fontWeight:500 }}>{pct}%</span>
        </div>
        <div style={{ height:7, background:S.border, borderRadius:4 }}>
          <div style={{ height:7, borderRadius:4, background:S.accent, width:`${pct}%`, transition:"width 0.35s" }}/>
        </div>
        {showedUp > 0 && (
          <div style={{ display:"flex", alignItems:"center", gap:6, fontSize:12, color:S.textHint, marginTop:8, flexWrap:"wrap" }}>
            {overall.current > 0 && <span style={{ color:S.accent, fontWeight:500 }}>{overall.current} day{overall.current === 1 ? "" : "s"} in a row{overall.paused ? " (paused)" : ""}</span>}
            {overall.current > 0 && <span aria-hidden="true">·</span>}
            <span>You've shown up on {showedUp} day{showedUp === 1 ? "" : "s"}</span>
          </div>
        )}
      </div>

      {/* One vision statement a day */}
      {vision && (
        <div style={{ display:"flex", alignItems:"flex-start", margin:"14px 16px 0", background:S.card, border:`0.5px solid ${S.borderMed}`, borderRadius:12 }}>
          <button onClick={onOpenVision} style={{ flex:1, minWidth:0, textAlign:"left", background:"none", border:"none", cursor:"pointer", padding:"12px 0 13px 14px" }}>
            <div style={{ display:"flex", alignItems:"center", gap:6, fontSize:11, fontWeight:500, color:areaColor(vision.areaId), marginBottom:5 }}><Icon name={vision.areaId} size={14}/>Your 4-year vision: {areaLabel(vision.areaId)}</div>
            <div style={{ fontSize:14, color:S.textPrimary, lineHeight:1.5, display:"-webkit-box", WebkitLineClamp:3, WebkitBoxOrient:"vertical", overflow:"hidden" }}>{vision.text}</div>
            {proof?.total > 0 && <div style={{ fontSize:12, color:S.textSecondary, marginTop:6 }}>Done toward this so far: {proof.total} time{proof.total === 1 ? "" : "s"}</div>}
          </button>
          <IconButton icon="x" label="Hide for today" size={14} color={S.textHint} onClick={()=>{ hideVisionCardToday(); setVision(null); }}/>
        </div>
      )}

      {/* Nudge to write a vision, from the day after setting up */}
      {nudge && (
        <div style={{ display:"flex", alignItems:"flex-start", margin:"14px 16px 0", background:S.card, border:`0.5px solid ${S.accent}`, borderRadius:12 }}>
          <div style={{ flex:1, minWidth:0, padding:"12px 0 13px 14px" }}>
            <div style={{ fontSize:14, fontWeight:500, color:S.textPrimary, marginBottom:4 }}>Where do you want to be in 4 years?</div>
            <div style={{ fontSize:13, color:S.textSecondary, lineHeight:1.5 }}>Your vision is what your habits are for. One sentence for one area is enough to start.</div>
            <button onClick={() => onOpenSettings("career")} style={{ marginTop:10, padding:"7px 14px", background:S.accent, color:S.accentBg, border:"none", borderRadius:8, fontSize:13, fontWeight:600, cursor:"pointer", fontFamily:"inherit" }}>Write my vision</button>
          </div>
          <IconButton icon="x" label="Not now" size={14} color={S.textHint} onClick={() => { hideVisionNudge(); setNudge(false); }}/>
        </div>
      )}

      {/* Forgot to tick something yesterday? */}
      {yList.length > 0 && (
        <div style={{ margin:"12px 16px 0", background:S.card, border:`0.5px solid ${S.borderMed}`, borderRadius:12 }}>
          <div style={{ display:"flex", alignItems:"center" }}>
            <button onClick={() => setShowYesterday(v => !v)} aria-expanded={showYesterday} style={{ flex:1, display:"flex", alignItems:"center", gap:8, textAlign:"left", background:"none", border:"none", cursor:"pointer", padding:"11px 0 11px 14px", fontSize:13, color:S.textSecondary }}>
              <Icon name="left" size={14} color={S.amber}/>
              <span style={{ flex:1 }}>{yLeft ? `Yesterday: ${yLeft} not ticked. Did you do ${yLeft === 1 ? "it" : "any"}?` : "Yesterday is up to date."}</span>
              <span style={{ color:S.textHint, transform:showYesterday?"rotate(180deg)":"none" }}><Icon name="down" size={14}/></span>
            </button>
            <IconButton icon="x" label="Hide yesterday" size={14} color={S.textHint} onClick={() => { hideYesterday(); setYList([]); }}/>
          </div>
          {showYesterday && (
            <div style={{ padding:"0 14px 12px" }}>
              {yList.map(h => {
                const on = !!yLog[h.id], c = areaColor(h.area);
                return (
                  <button key={h.id} role="checkbox" aria-checked={on} aria-label={`${h.name}, yesterday`} onClick={() => handleYesterday(h.id, !on)} style={{ width:"100%", display:"flex", alignItems:"center", gap:10, padding:"8px 0", background:"none", border:"none", borderTop:`0.5px solid ${S.border}`, cursor:"pointer", textAlign:"left" }}>
                    <span style={{ width:20, height:20, borderRadius:"50%", border:`1.5px solid ${on?c:S.borderMed}`, background:on?c:"transparent", display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0 }}>{on && <Icon name="check" size={12} color={S.card} width={3}/>}</span>
                    <span style={{ fontSize:13, color:S.textPrimary }}>{h.name}</span>
                  </button>
                );
              })}
              <div style={{ fontSize:11, color:S.textHint, marginTop:6 }}>Only tick what you really did. You can also fix the last 2 days in Progress.</div>
            </div>
          )}
        </div>
      )}

      {/* Habits / Tasks switch (also swipeable) */}
      <Segmented theme={S} value={pane} onChange={setPane} style={{ margin:"14px 16px 2px" }} options={[
        ["habits", `Habits ${todayHabits.filter(h=>isHabitDone(h.id)).length}/${todayHabits.length}`],
        ["tasks", `Tasks${openNow?` · ${openNow} open`:""}`],
      ]}/>

      {pane==="habits" && (<>
        {label("My Habits", habits.length > 0 && <button onClick={() => onOpenSettings()} style={{ fontSize:12, color:S.accent, background:"none", border:"none", cursor:"pointer", fontFamily:"inherit", fontWeight:500 }}>Edit in Settings →</button>)}
        {habits.length === 0 && (
          <div style={{ margin:"0 16px 8px", background:S.card, border:`0.5px solid ${S.border}`, borderRadius:12, padding:"16px" }}>
            <div style={{ fontSize:14, fontWeight:500, color:S.textPrimary }}>Habits aren't set up yet</div>
            <div style={{ fontSize:13, color:S.textSecondary, lineHeight:1.5, marginTop:4 }}>Pick one or two things you want to do regularly. You can change them any time.</div>
            <button onClick={() => setShowSetup(true)} style={{ marginTop:12, padding:"9px 16px", background:S.accent, color:S.accentBg, border:"none", borderRadius:8, fontSize:13, fontWeight:600, cursor:"pointer", fontFamily:"inherit" }}>Set up habits</button>
          </div>
        )}
        {showSetup && <HabitSetup theme={S} onClose={added => { setShowSetup(false); if (added) reload(); }}/>}
        {habits.length > 0 && todayHabits.length === 0 && (
          <div style={{ margin:"0 16px 8px", background:S.surface, borderRadius:10, padding:"14px 16px", fontSize:13, color:S.textSecondary }}>{habits.every(h=>h.freq==="count")?"Your habits are all a few times a week or month. Find them under Tasks.":"Nothing scheduled today. Rest day."}</div>
        )}
        {todayHabits.map(h => {
          const color = areaColor(h.area);
          const isDone = isHabitDone(h.id), streak = streakText(h);
          return (
            <div key={h.id} onClick={() => handleToggleHabit(h.id)} style={{ background:S.card, border:`0.5px solid ${S.border}`, borderLeft:`3px solid ${color}`, borderRadius:10, margin:"0 16px 7px", cursor:"pointer" }}>
              <div style={{ display:"flex", alignItems:"center", gap:12, padding:"12px 13px" }}>
                <div style={{ width:26, height:26, borderRadius:"50%", border:`1.5px solid ${isDone?color:S.borderMed}`, background:isDone?color:"transparent", display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0, transition:"all 0.15s" }}>
                  {isDone && <Icon name="check" size={15} color={S.card} width={3}/>}
                </div>
                <div style={{ flex:1, minWidth:0 }}>
                  <div style={{ fontSize:14, fontWeight:500, color:isDone?S.textHint:S.textPrimary, textDecoration:isDone?"line-through":"none" }}>{h.name}</div>
                  {goalLine(h)}
                  <div style={{ display:"flex", gap:8, marginTop:3, alignItems:"center" }}>
                    <span style={{ fontSize:10, padding:"2px 7px", borderRadius:20, background:S.surface, color:S.textSecondary }}>{areaLabel(h.area)}</span>
                    {streak && <span style={{ fontSize:11, color:S.textHint }}>{streak}</span>}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </>)}

      {pane==="tasks" && (<>
        {label("Tasks", <button onClick={() => { const open = !showTaskForm; cancelTaskForm(); setShowTaskForm(open); }} style={{ fontSize:12, color:S.accent, background:"none", border:"none", cursor:"pointer", fontFamily:"inherit", fontWeight:500 }}>{showTaskForm?"Cancel":"+ Add task"}</button>)}

        {showTaskForm && taskForm()}

        {openNow===0 && !showTaskForm && (
          <div style={{ margin:"0 16px 8px", background:S.surface, borderRadius:10, padding:"12px 14px", borderLeft:`3px solid ${S.blue}` }}>
            <div style={{ fontSize:13, color:S.textSecondary }}>Nothing due. What's one thing that would move you closer to a goal?</div>
          </div>
        )}

        {overdue.length>0 && (<>{label("Overdue")}{overdue.map(t=>taskRow(t,"overdue"))}</>)}
        {dueToday.length>0 && (<>{overdue.length>0 && label("Due today")}{dueToday.map(t=>taskRow(t,"today"))}</>)}

        {repeating.length>0 && (<>{label("Repeating")}{repeating.map(repeatRow)}</>)}

        {upcoming.length>0 && (<>
          {label(`Upcoming (${upcoming.length})`, <button onClick={()=>setShowUpcoming(v=>!v)} style={{ fontSize:12, color:S.textSecondary, background:"none", border:"none", cursor:"pointer", fontFamily:"inherit" }}>{showUpcoming?"Hide":"Show"}</button>)}
          {showUpcoming && upcoming.map(t=>taskRow(t,"upcoming"))}
        </>)}

        {completedToday.length > 0 && (<>
          {label("Completed today")}
          {completedToday.map(t => (
            <div key={t.id} style={{ background:S.card, border:`0.5px solid ${S.border}`, borderRadius:10, margin:"0 16px 7px", opacity:0.6 }}>
              <div style={{ display:"flex", alignItems:"center", gap:11, padding:"10px 13px" }}>
                <div onClick={()=>handleUncompleteTask(t.id)} style={{ width:20, height:20, borderRadius:5, background:S.blue, border:`1.5px solid ${S.blue}`, display:"flex", alignItems:"center", justifyContent:"center", cursor:"pointer", flexShrink:0 }}>
                  <Icon name="check" size={13} color={S.card} width={3}/>
                </div>
                <div style={{ flex:1, fontSize:13, color:S.textHint, textDecoration:"line-through" }}>{t.name}</div>
              </div>
            </div>
          ))}
        </>)}
      </>)}
      <div style={{ height:20 }}/>
    </div>
  );
}
