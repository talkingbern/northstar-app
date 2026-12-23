import { useState, useEffect, useMemo, useRef } from "react";
import {
  getDayStats, getStatsForDays, getWeekStats, getNotesForDay, getFirstActiveDate,
  addNote, getDaysInRange, addDays, parseDate, formatDate, today, canEditDay, setHabitDone, getCountHabitsOn, setCountTick
} from "../store";
import { Icon, ScreenHeader, Segmented, Sheet } from "../ui";
import WeekRecap from "../WeekRecap";

const SCALES = [["all","All time"],["year","Year"],["month","Month"],["week","Week"]];
const W = 340, H = 210, PAD = { t: 14, r: 14, b: 26, l: 30 };
const GW = W - PAD.l - PAD.r, GH = H - PAD.t - PAD.b;

const MONTHS = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
function short(d) { const x = parseDate(d); return `${MONTHS[x.getMonth()]} ${x.getDate()}`; }

// start/end of the period shown for a scale, around an anchor date
function periodRange(scale, anchor, first, todayStr) {
  const a = parseDate(anchor);
  if (scale === "all") return { start: first, end: todayStr };
  if (scale === "year") return { start: `${a.getFullYear()}-01-01`, end: `${a.getFullYear()}-12-31` };
  if (scale === "month") return { start: formatDate(new Date(a.getFullYear(), a.getMonth(), 1)), end: formatDate(new Date(a.getFullYear(), a.getMonth() + 1, 0)) };
  const start = addDays(anchor, -a.getDay());
  return { start, end: addDays(start, 6) };
}
function periodLabel(scale, r) {
  if (scale === "all") return "All time";
  if (scale === "year") return r.start.slice(0, 4);
  if (scale === "month") return parseDate(r.start).toLocaleDateString("en-US", { month: "long", year: "numeric" });
  return `${short(r.start)} – ${short(r.end)}`;
}
function shiftAnchor(scale, anchor, dir) {
  const a = parseDate(anchor);
  if (scale === "week") return addDays(anchor, 7 * dir);
  if (scale === "month") return formatDate(new Date(a.getFullYear(), a.getMonth() + dir, 1));
  if (scale === "year") return formatDate(new Date(a.getFullYear() + dir, 0, 1));
  return anchor;
}

export default function ProgressScreen({ theme, onOpenSettings }) {
  const S = theme;
  const todayStr = today();
  const [tick, setTick] = useState(0);
  const [scale, setScale] = useState("all");
  const [anchor, setAnchor] = useState(todayStr);
  const [selected, setSelected] = useState(null); // null = today
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState(0); // 0..1 position of the visible window start (fraction of the free space)
  const [pickerYear, setPickerYear] = useState(null); // year shown in the jump-to picker, null = closed
  const [noteFor, setNoteFor] = useState(null); // day whose note form is open
  const [noteText, setNoteText] = useState("");
  const [showRecap, setShowRecap] = useState(false);
  const gesture = useRef(null);
  const svgRef = useRef(null);

  useEffect(() => {
    const bump = () => setTick(t => t + 1);
    window.addEventListener("focus", bump);
    document.addEventListener("visibilitychange", bump);
    return () => { window.removeEventListener("focus", bump); document.removeEventListener("visibilitychange", bump); };
  }, []);

  const first = useMemo(() => getFirstActiveDate(), [tick]);
  const range = periodRange(scale, anchor, first, todayStr);
  const days = useMemo(() => getDaysInRange(range.start, range.end), [range.start, range.end]);
  const n = days.length;

  // one point per day that has something scheduled (and is within the app's life, up to today)
  const points = useMemo(() => {
    const live = days.map((date, i) => ({ date, i })).filter(d => d.date >= first && d.date <= todayStr);
    const stats = getStatsForDays(live.map(d => d.date));
    return live.map((d, k) => ({ ...d, pct: stats[k].pct })).filter(d => d.pct !== null);
  }, [days, tick, first, todayStr]);

  // visible window (in day indexes) after zoom/pan
  const span = Math.max(1, n - 1);
  const visSpan = span / zoom;
  const v0 = pan * (span - visSpan);
  const v1 = v0 + visSpan;
  const px = i => PAD.l + ((i - v0) / (v1 - v0 || 1)) * GW;
  const py = v => PAD.t + GH - (v / 100) * GH;

  const selDate = selected || todayStr;
  const dayStats = useMemo(() => getDayStats(selDate), [selDate, tick]);
  const weekStats = useMemo(() => getWeekStats(selDate), [selDate, tick]);
  const dayNotes = useMemo(() => getNotesForDay(selDate), [selDate, tick]);
  const canEdit = canEditDay(selDate);
  const countHabits = useMemo(() => canEdit ? getCountHabitsOn(selDate) : [], [selDate, tick, canEdit]);
  const weekBars = useMemo(() => getStatsForDays(getDaysInRange(weekStats.start, weekStats.end)).map(d => ({ date: d.date, pct: d.date > todayStr ? null : d.pct })), [weekStats.start, tick]);

  function resetView() { setZoom(1); setPan(0); }
  function changeScale(s) { setScale(s); resetView(); setAnchor(selected || todayStr); setPickerYear(null); }
  // jump to a month (stays on weeks if you were browsing weeks) or a whole year
  function jumpTo(newScale, date) {
    setScale(newScale); resetView(); setPickerYear(null);
    setAnchor(date < first ? first : date > todayStr ? todayStr : date);
  }
  function saveNote() {
    if (!noteText.trim()) return;
    addNote(noteText.trim(), selDate);
    setNoteText(""); setNoteFor(null); setTick(t => t + 1);
  }
  const canNext = scale !== "all" && range.end < todayStr;
  const canPrev = scale !== "all" && range.start > first;
  function go(dir) { if ((dir > 0 && !canNext) || (dir < 0 && !canPrev)) return; setAnchor(shiftAnchor(scale, anchor, dir)); resetView(); setPickerYear(null); }

  // ── gestures: pinch to zoom, drag to pan when zoomed, swipe to change period when not zoomed, tap to select
  function dist(t) { return Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY); }
  function onTouchStart(e) {
    if (e.touches.length === 2) gesture.current = { type: "pinch", d: dist(e.touches), z: zoom };
    else gesture.current = { type: "drag", x: e.touches[0].clientX, y: e.touches[0].clientY, pan, moved: false };
  }
  function onTouchMove(e) {
    const g = gesture.current; if (!g) return;
    if (g.type === "pinch" && e.touches.length === 2) {
      const z = Math.min(Math.max(1, g.z * (dist(e.touches) / g.d)), Math.max(1, n / 5));
      setZoom(z); if (z === 1) setPan(0);
    } else if (g.type === "drag" && e.touches.length === 1) {
      const dx = e.touches[0].clientX - g.x;
      if (Math.abs(dx) > 8) g.moved = true;
      if (zoom > 1 && svgRef.current) {
        const w = svgRef.current.getBoundingClientRect().width;
        const free = Math.max(1e-6, span - visSpan);
        const dDays = -(dx / w) * (W / GW) * visSpan;
        setPan(Math.min(1, Math.max(0, g.pan + dDays / free)));
      }
    }
  }
  function onTouchEnd(e) {
    const g = gesture.current; gesture.current = null;
    if (!g || g.type !== "drag") return;
    const t = e.changedTouches[0];
    const dx = t.clientX - g.x, dy = t.clientY - g.y;
    if (!g.moved && Math.abs(dy) < 10) { selectAt(t.clientX); return; }
    if (zoom === 1 && Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) go(dx < 0 ? 1 : -1); // swipe left = later
  }
  function onWheel(e) {
    const z = Math.min(Math.max(1, zoom * (e.deltaY < 0 ? 1.15 : 1 / 1.15)), Math.max(1, n / 5));
    setZoom(z); if (z === 1) setPan(0);
  }
  function onClick(e) { if (!("ontouchstart" in window)) selectAt(e.clientX); }

  function selectAt(clientX) {
    if (!svgRef.current) return;
    const r = svgRef.current.getBoundingClientRect();
    const x = ((clientX - r.left) / r.width) * W;
    const idx = Math.round(v0 + ((x - PAD.l) / GW) * (v1 - v0));
    const clamped = Math.min(Math.max(idx, 0), n - 1);
    const d = days[clamped];
    if (!d || d > todayStr || d < first) return;
    setSelected(d === todayStr ? null : d);
  }

  const accent = S.accent, today_c = S.amber;
  const line = points.map((p, k) => `${k ? "L" : "M"}${px(p.i).toFixed(1)},${py(p.pct).toFixed(1)}`).join(" ");
  const showDots = (v1 - v0) <= 62;
  const selIdx = days.indexOf(selDate);
  const labelEvery = (() => { const vis = v1 - v0; return vis <= 8 ? 1 : vis <= 20 ? 3 : vis <= 45 ? 7 : vis <= 120 ? 30 : 91; })();
  const xLabels = [];
  for (let i = Math.ceil(v0); i <= Math.floor(v1); i++) {
    const d = days[i]; if (!d) continue;
    const x = parseDate(d);
    let txt = null;
    if (scale === "week" || (v1 - v0) <= 8) txt = x.toLocaleDateString("en-US", { weekday: "short" });
    else if (labelEvery === 3 || labelEvery === 7) { if ((i - Math.ceil(v0)) % labelEvery === 0) txt = `${x.getMonth() + 1}/${x.getDate()}`; }
    else if (x.getDate() === 1) txt = MONTHS[x.getMonth()];
    if (txt) xLabels.push({ x: px(i), txt });
  }

  const dayPct = dayStats.pct, weekPct = weekStats.pct;
  const selLabel = selDate === todayStr ? "Today" : parseDate(selDate).toLocaleDateString("en-US", { weekday: "long", month: "short", day: "numeric" });
  const isEmptyApp = points.length === 0;

  const chip = (label, value, sub) => (
    <div style={{ flex: 1, background: S.surface, borderRadius: 10, padding: "10px 12px" }}>
      <div style={{ fontSize: 11, color: S.textSecondary }}>{label}</div>
      <div style={{ fontSize: 22, fontWeight: 500, color: S.textPrimary, marginTop: 2 }}>{value === null ? "–" : `${value}%`}</div>
      {sub && <div style={{ fontSize: 10, color: S.textHint, marginTop: 1 }}>{sub}</div>}
    </div>
  );
  const row = (done, text, sub) => (
    <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "8px 0", borderBottom: `0.5px solid ${S.border}` }}>
      <div style={{ width: 18, height: 18, borderRadius: "50%", flexShrink: 0, border: `1.5px solid ${done ? accent : S.borderMed}`, background: done ? accent : "transparent", display: "flex", alignItems: "center", justifyContent: "center" }}>
        {done && <Icon name="check" size={11} color={S.card} width={3.5} />}
      </div>
      <span style={{ fontSize: 13, color: done ? S.textPrimary : S.textSecondary, flex: 1 }}>{text}</span>
      {sub && <span style={{ fontSize: 10, color: S.textHint }}>{sub}</span>}
    </div>
  );
  const firstYear = parseDate(first).getFullYear(), thisYear = parseDate(todayStr).getFullYear();
  const navButton = (dir, ok) => (
    <button onClick={() => go(dir)} disabled={!ok} aria-label={`${dir < 0 ? "Previous" : "Next"} ${scale}`} style={{ minWidth: 78, minHeight: 44, display: "flex", alignItems: "center", justifyContent: "center", gap: 4, background: S.card, border: `1px solid ${S.borderMed}`, borderRadius: 10, fontSize: 13, fontWeight: 500, color: S.textPrimary, opacity: ok ? 1 : 0.35, cursor: ok ? "pointer" : "default", padding: "0 8px" }}>
      {dir < 0 && <Icon name="left" />}{dir < 0 ? "Prev" : "Next"}{dir > 0 && <Icon name="right" />}
    </button>
  );
  const yearButton = (dir, ok) => (
    <button onClick={() => setPickerYear(y => y + dir)} disabled={!ok} aria-label={dir < 0 ? "Earlier year" : "Later year"} style={{ width: 44, height: 40, display: "flex", alignItems: "center", justifyContent: "center", background: "none", border: "none", color: S.textPrimary, opacity: ok ? 1 : 0.25, cursor: ok ? "pointer" : "default" }}><Icon name={dir < 0 ? "left" : "right"} size={18} /></button>
  );
  const sectionLabel = t => <div style={{ fontSize: 11, fontWeight: 500, letterSpacing: "0.1em", color: S.textHint, textTransform: "uppercase", margin: "16px 0 4px" }}>{t}</div>;

  return (
    <div style={{ paddingBottom: 24 }}>
      <ScreenHeader theme={S} title="Progress" sub="Daily completion over time" onSettings={onOpenSettings}/>

      <div style={{ padding: "14px 16px 0" }}>
        {/* scale tabs */}
        <Segmented theme={S} options={SCALES} value={scale} onChange={changeScale} />

        {/* period header: arrows + tappable label */}
        <div style={{ display: "flex", alignItems: "stretch", gap: 8, margin: "10px 0" }}>
          {scale !== "all" && navButton(-1, canPrev)}
          <button onClick={() => setPickerYear(pickerYear === null ? parseDate(range.end > todayStr ? todayStr : range.end).getFullYear() : null)} aria-expanded={pickerYear !== null} style={{ flex: 1, minHeight: 44, display: "flex", alignItems: "center", justifyContent: "center", gap: 6, background: "none", border: "none", fontSize: 15, fontWeight: 500, color: S.textPrimary, cursor: "pointer", padding: 0 }}>
            {periodLabel(scale, range)}
            <span style={{ color: S.accent, transform: pickerYear !== null ? "rotate(180deg)" : "none", transition: "transform 0.2s" }}><Icon name="down" /></span>
          </button>
          {scale !== "all" && navButton(1, canNext)}
        </div>

        {/* jump to a month or year */}
        {pickerYear !== null && (
          <div style={{ background: S.card, border: `0.5px solid ${S.borderMed}`, borderRadius: 14, padding: 12, marginBottom: 10 }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 8 }}>
              {yearButton(-1, pickerYear > firstYear)}
              <button onClick={() => jumpTo("year", `${pickerYear}-12-31`)} style={{ background: S.surface, border: "none", borderRadius: 8, padding: "9px 14px", fontSize: 13, fontWeight: 500, color: S.accent, cursor: "pointer" }}>Show all of {pickerYear}</button>
              {yearButton(1, pickerYear < thisYear)}
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 6 }}>
              {MONTHS.map((m, i) => {
                const start = formatDate(new Date(pickerYear, i, 1)), end = formatDate(new Date(pickerYear, i + 1, 0));
                const ok = end >= first && start <= todayStr;
                const on = (scale === "month" || scale === "week") && anchor.slice(0, 7) === start.slice(0, 7);
                return <button key={m} disabled={!ok} onClick={() => jumpTo(scale === "week" ? "week" : "month", start)} style={{ padding: "11px 0", borderRadius: 8, fontSize: 13, fontWeight: 500, border: `1px solid ${on ? S.accent : "transparent"}`, background: on ? S.accentBg : S.surface, color: on ? S.accent : S.textPrimary, opacity: ok ? 1 : 0.3, cursor: ok ? "pointer" : "default" }}>{m}</button>;
              })}
            </div>
          </div>
        )}

        <button onClick={() => setShowRecap(true)} style={{ width:"100%", display:"flex", alignItems:"center", justifyContent:"space-between", padding:"12px 14px", marginBottom:12, background:S.card, border:`0.5px solid ${S.borderMed}`, borderRadius:12, cursor:"pointer", color:S.textPrimary, fontSize:14, fontWeight:500 }}>
          Your last 7 days <span style={{ color:S.accent }}><Icon name="right"/></span>
        </button>
        {showRecap && <Sheet theme={S} title="Your last 7 days" onClose={() => setShowRecap(false)}><WeekRecap theme={S}/></Sheet>}

        {/* graph */}
        <div style={{ background: S.card, border: `0.5px solid ${S.border}`, borderRadius: 14, padding: "10px 6px 4px", position: "relative", touchAction: zoom > 1 ? "none" : "pan-y" }}
          onTouchStart={onTouchStart} onTouchMove={onTouchMove} onTouchEnd={onTouchEnd} onWheel={onWheel} onClick={onClick}>
          <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} style={{ width: "100%", height: "auto", display: "block", userSelect: "none" }}>
            <defs><clipPath id="plot"><rect x={PAD.l} y={0} width={GW} height={H} /></clipPath></defs>
            {[0, 25, 50, 75, 100].map(v => (
              <g key={v}>
                <line x1={PAD.l} y1={py(v)} x2={W - PAD.r} y2={py(v)} stroke={S.border} strokeWidth="0.6" />
                <text x={PAD.l - 5} y={py(v)} fontSize="8.5" fill={S.textHint} textAnchor="end" dominantBaseline="central">{v}</text>
              </g>
            ))}
            <g clipPath="url(#plot)">
              {selIdx >= 0 && <line x1={px(selIdx)} y1={PAD.t} x2={px(selIdx)} y2={PAD.t + GH} stroke={S.textHint} strokeWidth="1" strokeDasharray="3 3" />}
              {points.length > 1 && <path d={line} fill="none" stroke={accent} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />}
              {points.map(p => {
                const isToday = p.date === todayStr, isSel = p.date === selDate;
                if (!showDots && !isToday && !isSel) return null;
                return <circle key={p.date} cx={px(p.i)} cy={py(p.pct)} r={isSel ? 5.5 : 3.6}
                  fill={isToday ? S.card : accent} stroke={isToday ? today_c : isSel ? S.textPrimary : accent} strokeWidth={isToday ? 2.2 : isSel ? 2 : 0} />;
              })}
            </g>
            {xLabels.map((l, k) => <text key={k} x={l.x} y={H - 8} fontSize="8.5" fill={S.textHint} textAnchor="middle">{l.txt}</text>)}
          </svg>
          {isEmptyApp && <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 13, color: S.textSecondary, padding: 30, textAlign: "center" }}>Check off a habit or task and your line starts here.</div>}
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 11, color: S.textHint, margin: "6px 4px 0" }}>
          <span style={{ display: "flex", alignItems: "center", gap: 5 }}>
            <svg width="10" height="10"><circle cx="5" cy="5" r="3.6" fill="none" stroke={today_c} strokeWidth="2" /></svg>today (still in progress)
          </span>
          {zoom > 1
            ? <span onClick={resetView} style={{ color: S.accent, cursor: "pointer" }}>Reset zoom</span>
            : <span>Pinch to zoom · tap a day{scale !== "all" ? " · swipe for more" : ""}</span>}
        </div>

        {/* selected day */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", margin: "18px 2px 8px" }}>
          <div style={{ fontSize: 17, fontWeight: 500, color: S.textPrimary, fontFamily: "'DM Serif Display',serif" }}>{selLabel}</div>
          {selected && <span onClick={() => setSelected(null)} style={{ fontSize: 12, color: S.accent, cursor: "pointer" }}>Back to today</span>}
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          {chip("Day", dayPct, selDate === todayStr ? "so far" : `${dayStats.done} of ${dayStats.total}`)}
          {chip("Week", weekPct, `${short(weekStats.start)} – ${short(weekStats.end)}`)}
        </div>

        {/* mini week graph */}
        <div style={{ display: "flex", gap: 6, alignItems: "flex-end", height: 62, margin: "12px 2px 0" }}>
          {weekBars.map(b => {
            const isSel = b.date === selDate;
            const h = b.pct === null ? 3 : Math.max(3, (b.pct / 100) * 40);
            return (
              <div key={b.date} onClick={() => b.date <= todayStr && b.date >= first && setSelected(b.date === todayStr ? null : b.date)} style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 4, cursor: "pointer" }}>
                <div style={{ width: "100%", height: h, borderRadius: 3, background: b.pct === null ? S.border : b.date === todayStr ? today_c : accent, opacity: b.date > todayStr ? 0.4 : 1, outline: isSel ? `1.5px solid ${S.textPrimary}` : "none", outlineOffset: 1 }} />
                <span style={{ fontSize: 10, color: isSel ? S.textPrimary : S.textHint }}>{parseDate(b.date).toLocaleDateString("en-US", { weekday: "narrow" })}</span>
              </div>
            );
          })}
        </div>
        <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
          {[["week", "View this week"], ["month", "View this month"]].map(([s, l]) => (
            <div key={s} onClick={() => { setScale(s); setAnchor(selDate); resetView(); setPickerYear(null); }} style={{ flex: 1, textAlign: "center", padding: "8px 0", borderRadius: 8, fontSize: 12, color: S.textSecondary, border: `0.5px solid ${S.borderMed}`, cursor: "pointer" }}>{l}</div>
          ))}
        </div>

        {/* habits + tasks for the day */}
        {/* Any day this week can be changed: daily habits, and "N times" habits ticked on that day */}
        {sectionLabel("Habits")}
        {dayStats.habits.length + countHabits.length + (canEdit ? 0 : dayStats.repeats.length) === 0 && <div style={{ fontSize: 13, color: S.textHint, padding: "6px 0" }}>No habits scheduled this day.</div>}
        {dayStats.habits.map(h => canEdit
          ? <button key={h.id} role="checkbox" aria-checked={h.done} aria-label={`${h.name}, ${selLabel}`} onClick={() => { setHabitDone(h.id, selDate, !h.done); setTick(t => t + 1); }} style={{ display:"block", width:"100%", background:"none", border:"none", padding:0, textAlign:"left", cursor:"pointer" }}>{row(h.done, h.name)}</button>
          : <div key={h.id}>{row(h.done, h.name)}</div>)}
        {countHabits.map(c => (
          <button key={c.habit.id} role="checkbox" aria-checked={c.ticks > 0} aria-label={`${c.habit.name}, ${selLabel}`} onClick={() => { setCountTick(c.habit.id, selDate, c.ticks === 0); setTick(t => t + 1); }} style={{ display:"block", width:"100%", background:"none", border:"none", padding:0, textAlign:"left", cursor:"pointer" }}>
            {row(c.ticks > 0, c.habit.name, `${c.periodTicks} of ${c.count} this ${c.period}`)}
          </button>
        ))}
        {!canEdit && dayStats.repeats.map(({ habit, done, missed, period }) => Array.from({ length: done + missed }, (_, i) => (
          <div key={`${habit.id}-${i}`}>{row(i < done, habit.name, i < done ? `${period}ly habit` : `missed that ${period}`)}</div>
        )))}
        {selDate !== todayStr && <div style={{ fontSize: 11, color: S.textHint, marginTop: 6 }}>{canEdit ? "Tap a habit to tick it for this day. You can change any day this week." : "Only days in this week can be changed."}</div>}

        {sectionLabel("Tasks")}
        {dayStats.tasks.length === 0 && <div style={{ fontSize: 13, color: S.textHint, padding: "6px 0" }}>No tasks due this day.</div>}
        {dayStats.tasks.map(t => <div key={t.id}>{row(t.done, t.name, t.done && t.completedAt !== selDate ? "done early" : !t.done && selDate < todayStr ? "missed" : "")}</div>)}

        {sectionLabel("Notes")}
        {dayNotes.map(nt => (
          <div key={nt.id} style={{ background: S.surface, borderRadius: 10, padding: "10px 12px", marginBottom: 6, fontSize: 13, color: S.textPrimary, lineHeight: 1.55, whiteSpace: "pre-wrap" }}>{nt.text}</div>
        ))}
        {noteFor === selDate ? (
          <div style={{ marginTop: 6 }}>
            <textarea autoFocus value={noteText} onChange={e => setNoteText(e.target.value)} placeholder="What happened this day?" aria-label={`Note for ${selLabel}`} style={{ width: "100%", minHeight: 84, background: S.surface, border: `0.5px solid ${S.borderMed}`, borderRadius: 10, padding: "10px 12px", fontSize: 16, color: S.textPrimary, lineHeight: 1.5, resize: "vertical" }} />
            <div style={{ display: "flex", gap: 8, marginTop: 6 }}>
              <button onClick={() => setNoteFor(null)} style={{ padding: "10px 16px", background: "none", border: `0.5px solid ${S.borderMed}`, borderRadius: 8, fontSize: 13, color: S.textSecondary, cursor: "pointer" }}>Cancel</button>
              <button onClick={saveNote} disabled={!noteText.trim()} style={{ flex: 1, padding: 10, background: noteText.trim() ? S.accent : S.surface, color: noteText.trim() ? S.accentBg : S.textHint, border: "none", borderRadius: 8, fontSize: 13, fontWeight: 600, cursor: "pointer" }}>Save note</button>
            </div>
          </div>
        ) : (
          <button onClick={() => { setNoteFor(selDate); setNoteText(""); }} style={{ width: "100%", marginTop: 4, padding: 11, display: "flex", alignItems: "center", justifyContent: "center", gap: 6, background: "none", border: `1px dashed ${S.borderMed}`, borderRadius: 10, fontSize: 13, fontWeight: 500, color: S.accent, cursor: "pointer" }}>
            <Icon name="plus" size={14} />{dayNotes.length ? "Add another note" : "Add a note"}
          </button>
        )}
      </div>
    </div>
  );
}
