import { useState } from "react";
import { getVision, getGoals, getAreaProof, parseDate } from "../store";
import { VISION_AREAS as AREAS } from "../areas";
import { AreaBadge, Icon, ScreenHeader, Segmented } from "../ui";
import useSwipe from "../useSwipe";
import GoalsPane from "./GoalsPane";

// Vision | Goals, on one slider (tap or swipe)
export default function VisionScreen({ theme:S, onOpenSettings, pane, setPane }) {
  const [visions] = useState(getVision);
  const [goals, setGoals] = useState(getGoals);
  const [expandedId, setExpandedId] = useState(null);
  const swipe = useSwipe(() => setPane("goals"), () => setPane("vision"));

  const completed = AREAS.filter(a => visions[a.id]?.length > 5).length;
  const totalGoals = Object.values(goals).reduce((s, a) => s + Object.values(a).reduce((s2, arr) => s2 + arr.length, 0), 0);
  const onGoals = pane === "goals";

  return (
    <div {...swipe} style={{ minHeight:"80vh" }}>
      <ScreenHeader theme={S} title={onGoals ? "My Goals" : "My Vision"} sub={onGoals ? "The steps toward your 4-year vision" : "Who do you want to be in 4 years?"}
        right={<button onClick={onOpenSettings} aria-label="Settings" style={{ width:32, height:32, borderRadius:"50%", background:S.surface, border:`0.5px solid ${S.borderMed}`, display:"flex", alignItems:"center", justifyContent:"center", cursor:"pointer", color:S.textSecondary, padding:0 }}><Icon name="gear"/></button>}/>

      <Segmented theme={S} value={pane} onChange={setPane} options={[["vision", `Vision ${completed}/6`], ["goals", totalGoals ? `Goals · ${totalGoals}` : "Goals"]]} style={{ margin:"14px 16px 14px" }}/>

      {onGoals ? (
        <GoalsPane theme={S} goals={goals} setGoals={setGoals} visions={visions} totalGoals={totalGoals}/>
      ) : (<>
        {AREAS.map(area => {
          const text = visions[area.id];
          const isExpanded = expandedId === area.id;
          const hasVision = text && text.length > 5;
          const proof = getAreaProof(area.id);
          const since = parseDate(proof.since).toLocaleDateString("en-US", { month:"short", day:"numeric" });
          return (
            <div key={area.id} style={{ background:S.card, border:`0.5px solid ${hasVision?S.borderMed:S.border}`, borderRadius:12, margin:"0 16px 10px", overflow:"hidden" }}>
              <div onClick={() => hasVision ? setExpandedId(isExpanded ? null : area.id) : onOpenSettings()} style={{ display:"flex", alignItems:"center", gap:12, padding:"13px 14px", cursor:"pointer", userSelect:"none" }}>
                <AreaBadge area={area}/>
                <div style={{ flex:1, minWidth:0 }}>
                  <div style={{ fontSize:14, fontWeight:500, color:S.textPrimary }}>{area.title}</div>
                  <div style={{ fontSize:12, color:hasVision?S.textSecondary:S.textHint, marginTop:1, overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap", fontStyle:hasVision?"normal":"italic" }}>
                    {hasVision ? (isExpanded ? "Tap to collapse" : text) : "Not set yet. Tap to write it in Settings"}
                  </div>
                  {hasVision && proof.total > 0 && <div style={{ fontSize:11, color:S.accent, marginTop:4 }}>{proof.total} thing{proof.total === 1 ? "" : "s"} done toward this</div>}
                </div>
                <span style={{ color:S.textHint, transform:isExpanded?"rotate(180deg)":"none", transition:"transform 0.22s", flexShrink:0 }}><Icon name={hasVision ? "down" : "right"}/></span>
              </div>
              {isExpanded && hasVision && (
                <div style={{ padding:"0 14px 14px", borderTop:`0.5px solid ${S.border}` }}>
                  <div style={{ marginTop:12, padding:"11px 13px", background:S.surface, borderRadius:8, fontSize:14, color:S.textPrimary, lineHeight:1.65, whiteSpace:"pre-wrap" }}>{text}</div>
                  <div style={{ fontSize:11, fontWeight:500, letterSpacing:"0.08em", textTransform:"uppercase", color:S.textHint, margin:"14px 0 6px" }}>Proof so far</div>
                  {proof.total === 0
                    ? <div style={{ fontSize:13, color:S.textSecondary, lineHeight:1.5 }}>Nothing yet. Every habit you tick in this area counts here.</div>
                    : <div style={{ fontSize:13, color:S.textPrimary, lineHeight:1.7 }}>
                        <div style={{ color:S.textSecondary }}>Since {since}:</div>
                        {proof.items.map(x => <div key={x.name}>{x.name}: {x.count} time{x.count === 1 ? "" : "s"}</div>)}
                        {proof.tasks > 0 && <div>{proof.tasks} task{proof.tasks === 1 ? "" : "s"} finished</div>}
                      </div>}
                </div>
              )}
            </div>
          );
        })}
        <button onClick={onOpenSettings} style={{ display:"block", margin:"4px auto 0", padding:10, fontSize:13, fontWeight:500, color:S.accent, background:"none", border:"none", cursor:"pointer" }}>Edit my vision in Settings →</button>
      </>)}
      <div style={{ height:16 }}/>
    </div>
  );
}
