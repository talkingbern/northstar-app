// WeekRecap.jsx — the last 7 days on one card. On Progress, and in the Sunday check-in.
import { getWeekRecap, getVisionOfTheDay, parseDate } from "./store";
import { VISION_AREAS } from "./areas";
import { Icon } from "./ui";

const short = d => parseDate(d).toLocaleDateString("en-US", { month:"short", day:"numeric" });

export default function WeekRecap({ theme:S }) {
  const r = getWeekRecap(), vision = getVisionOfTheDay(VISION_AREAS.map(a => a.id));
  const tile = (num, label) => (
    <div style={{ flex:1, background:S.surface, borderRadius:10, padding:"10px 12px", minWidth:0 }}>
      <div style={{ fontSize:22, fontWeight:600, color:S.textPrimary }}>{num}</div>
      <div style={{ fontSize:11, color:S.textSecondary, marginTop:1 }}>{label}</div>
    </div>
  );
  return (
    <div>
      <div style={{ fontSize:12, color:S.textHint, marginBottom:10 }}>{short(r.start)} – {short(r.end)}</div>
      {r.showedUp === 0 ? (
        <div style={{ fontSize:14, color:S.textSecondary, lineHeight:1.6, marginBottom:12 }}>A quiet week. Nothing to catch up on: this week is a fresh start.</div>
      ) : (<>
        <div style={{ display:"flex", gap:8, marginBottom:12 }}>
          {tile(`${r.showedUp}/7`, "days you showed up")}
          {tile(r.habitTimes, "habits done")}
          {tile(r.tasksDone, "tasks finished")}
        </div>
        {r.best && <div style={{ display:"flex", gap:8, alignItems:"center", fontSize:13, color:S.textPrimary, marginBottom:8 }}><Icon name="check" size={14} color={S.accent} width={3}/>Most often: {r.best.name}, {r.best.times} time{r.best.times === 1 ? "" : "s"}</div>}
        {r.goalsMoved.length > 0 && (
          <div style={{ fontSize:13, color:S.textPrimary, marginBottom:12 }}>
            <div style={{ color:S.textSecondary, marginBottom:4 }}>Goals you worked on:</div>
            {r.goalsMoved.map(g => <div key={g} style={{ display:"flex", gap:8, alignItems:"flex-start", marginBottom:3 }}><span style={{ color:S.accent }}><Icon name="right" size={14}/></span><span style={{ lineHeight:1.4 }}>{g}</span></div>)}
          </div>
        )}
      </>)}
      {vision && <div style={{ fontSize:13, color:S.textSecondary, fontStyle:"italic", lineHeight:1.5, borderLeft:`2px solid ${S.accent}`, paddingLeft:10 }}>"{vision.text}"</div>}
    </div>
  );
}
