import { useState } from "react";
import { getNotes, addNote, deleteNote, addFutureMessage, getFutureMessages, today, addDays, parseDate } from "../store";
import { THEMES, quoteForDay, quotesForTheme, videosForDay } from "../quotes";
import { Icon, IconButton, ScreenHeader, Sheet } from "../ui";
import useSwipe from "../useSwipe";

const gradient = tag => `linear-gradient(135deg, ${THEMES[tag][0]}, ${THEMES[tag][1]})`;
const niceDate = d => parseDate(d).toLocaleDateString("en-US", { month:"short", day:"numeric", year:"numeric" });

function QuoteText({ quote, size }) {
  const fontSize = quote.text.length > 130 ? size - 5 : quote.text.length > 75 ? size - 2 : size;
  return (<>
    <div style={{ fontSize, color:"white", lineHeight:1.35, fontFamily:"'DM Serif Display',serif" }}>{quote.text}</div>
    <div style={{ marginTop:18 }}>
      <div style={{ fontSize:14, fontWeight:500, color:"white" }}>{quote.author}</div>
      <div style={{ fontSize:12, color:"rgba(255,255,255,0.75)", marginTop:2 }}>{quote.source}</div>
    </div>
  </>);
}

// Full-screen deck of quotes on one theme: tap or swipe
function ThemeDeck({ tag, onClose }) {
  const quotes = quotesForTheme(tag);
  const [i, setI] = useState(0);
  const move = dir => setI(x => (x + dir + quotes.length) % quotes.length);
  const swipe = useSwipe(() => move(1), () => move(-1));
  return (
    <div {...swipe} role="dialog" aria-label={`${tag} quotes`} style={{ position:"fixed", inset:0, zIndex:200, background:gradient(tag), display:"flex", flexDirection:"column", padding:"20px 24px 32px" }}>
      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center" }}>
        <span style={{ fontSize:14, fontWeight:500, color:"white" }}>{tag}</span>
        <IconButton icon="x" label="Close" color="white" size={20} onClick={onClose}/>
      </div>
      <div onClick={() => move(1)} style={{ flex:1, display:"flex", flexDirection:"column", justifyContent:"center", cursor:"pointer", maxWidth:480, width:"100%", margin:"0 auto" }}>
        <QuoteText quote={quotes[i]} size={30}/>
      </div>
      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", color:"white" }}>
        <IconButton icon="left" label="Previous quote" color="white" size={22} onClick={() => move(-1)}/>
        <span style={{ fontSize:13 }}>{i + 1} of {quotes.length}</span>
        <IconButton icon="right" label="Next quote" color="white" size={22} onClick={() => move(1)}/>
      </div>
    </div>
  );
}

export default function InspirationScreen({ theme:S, onOpenSettings }) {
  const [deck, setDeck]         = useState(null); // theme name
  const [sheet, setSheet]       = useState(null); // notes | future
  const [notes, setNotes]       = useState(getNotes);
  const [noteText, setNoteText] = useState("");
  const [messages, setMessages] = useState(getFutureMessages);
  const [futureMsg, setFutureMsg]   = useState("");
  const [futureDate, setFutureDate] = useState("");

  const day = today();
  const quote = quoteForDay(day), videos = videosForDay(day);
  const scheduled = messages.filter(m => !m.read);
  const canSend = futureMsg.trim() && futureDate > day;

  function saveNote() {
    if (!noteText.trim()) return;
    addNote(noteText.trim()); setNotes(getNotes()); setNoteText("");
  }
  function sendMessage() {
    if (!canSend) return;
    addFutureMessage({ message:futureMsg.trim(), deliverOn:futureDate });
    setMessages(getFutureMessages()); setFutureMsg(""); setFutureDate("");
  }

  const heading = t => <div style={{ fontSize:17, color:S.textPrimary, fontFamily:"'DM Serif Display',serif", padding:"24px 16px 10px" }}>{t}</div>;
  const field = { width:"100%", background:S.surface, border:`0.5px solid ${S.borderMed}`, borderRadius:10, padding:"11px 12px", fontSize:16, color:S.textPrimary, lineHeight:1.5 };
  const mainButton = on => ({ width:"100%", marginTop:10, padding:12, background:on ? S.accent : S.surface, color:on ? S.accentBg : S.textHint, border:"none", borderRadius:10, fontSize:14, fontWeight:600, cursor:on ? "pointer" : "default" });
  const tile = (icon, title, sub, onClick) => (
    <button onClick={onClick} style={{ minWidth:0, textAlign:"left", background:S.card, border:`0.5px solid ${S.borderMed}`, borderRadius:14, padding:14, cursor:"pointer" }}>
      <Icon name={icon} size={20} color={S.accent}/>
      <div style={{ fontSize:14, fontWeight:500, color:S.textPrimary, marginTop:10 }}>{title}</div>
      <div style={{ fontSize:12, color:S.textSecondary, marginTop:3, lineHeight:1.4, display:"-webkit-box", WebkitLineClamp:2, WebkitBoxOrient:"vertical", overflow:"hidden" }}>{sub}</div>
    </button>
  );

  return (
    <div>
      <ScreenHeader theme={S} title="Inspire" sub="Fuel for the long road" onSettings={onOpenSettings}/>

      {/* Today's quote */}
      <div style={{ margin:"14px 16px 0", borderRadius:18, padding:"20px 22px 22px", background:gradient(quote.tag), minHeight:270, display:"flex", flexDirection:"column", justifyContent:"space-between" }}>
        <div style={{ fontSize:13, fontWeight:500, color:"rgba(255,255,255,0.8)", marginBottom:22 }}>Today's quote</div>
        <div><QuoteText quote={quote} size={28}/></div>
      </div>

      {/* Notes + future self */}
      <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:10, margin:"10px 16px 0" }}>
        {tile("note", notes.length ? `Notes (${notes.length})` : "Write a note", notes[0]?.text || "Ideas, mantras, things you read", () => setSheet("notes"))}
        {tile("mail", "Message to your future self", scheduled.length ? `${scheduled.length} on the way` : "Opens on a day you pick", () => setSheet("future"))}
      </div>

      {/* Videos */}
      {heading("Watch today")}
      <div style={{ display:"flex", gap:10, overflowX:"auto", padding:"0 16px", scrollPadding:"0 16px", scrollSnapType:"x mandatory", scrollbarWidth:"none" }}>
        {videos.map(v => (
          <a key={v.id} href={`https://www.youtube.com/watch?v=${v.id}`} target="_blank" rel="noreferrer" style={{ flex:"0 0 240px", scrollSnapAlign:"start", background:S.card, border:`0.5px solid ${S.border}`, borderRadius:14, overflow:"hidden" }}>
            <div style={{ position:"relative", height:135, background:"#111" }}>
              <img src={`https://img.youtube.com/vi/${v.id}/mqdefault.jpg`} alt="" loading="lazy" style={{ width:"100%", height:"100%", objectFit:"cover", display:"block" }} onError={e => { e.target.style.display = "none"; }}/>
              <div style={{ position:"absolute", left:10, bottom:10, width:34, height:34, borderRadius:"50%", background:"rgba(0,0,0,0.7)", display:"flex", alignItems:"center", justifyContent:"center" }}><Icon name="play" size={16} color="white"/></div>
            </div>
            <div style={{ padding:"10px 12px 12px" }}>
              <div style={{ fontSize:13, fontWeight:500, color:S.textPrimary, lineHeight:1.35 }}>{v.title}</div>
              <div style={{ fontSize:12, color:S.textSecondary, marginTop:3 }}>{v.sub}</div>
            </div>
          </a>
        ))}
      </div>

      {/* Browse by theme */}
      {heading("What do you need right now?")}
      <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:10, margin:"0 16px 20px" }}>
        {Object.keys(THEMES).map(tag => (
          <button key={tag} onClick={() => setDeck(tag)} style={{ height:78, borderRadius:14, border:"none", background:gradient(tag), color:"white", cursor:"pointer", textAlign:"left", padding:"0 14px", display:"flex", justifyContent:"space-between", alignItems:"center", fontSize:15, fontWeight:500 }}>
            {tag}<Icon name="right" size={16}/>
          </button>
        ))}
      </div>

      {deck && <ThemeDeck tag={deck} onClose={() => setDeck(null)}/>}

      {sheet === "notes" && (
        <Sheet theme={S} title="Notes" onClose={() => setSheet(null)}>
          <textarea value={noteText} onChange={e => setNoteText(e.target.value)} aria-label="New note" placeholder="An idea, a mantra, a thought worth keeping..." style={{ ...field, minHeight:90, resize:"vertical" }}/>
          <button onClick={saveNote} disabled={!noteText.trim()} style={mainButton(noteText.trim())}>Save note</button>
          {notes.map(n => (
            <div key={n.id} style={{ display:"flex", alignItems:"flex-start", gap:8, background:S.surface, borderRadius:10, padding:"10px 6px 10px 12px", marginTop:8 }}>
              <div style={{ flex:1, minWidth:0 }}>
                <div style={{ fontSize:14, color:S.textPrimary, lineHeight:1.5, whiteSpace:"pre-wrap", overflowWrap:"anywhere" }}>{n.text}</div>
                <div style={{ fontSize:11, color:S.textHint, marginTop:4 }}>{n.date ? niceDate(n.date) : n.ts}</div>
              </div>
              <IconButton icon="trash" label="Delete note" size={15} color={S.textHint} onClick={() => { deleteNote(n.id); setNotes(getNotes()); }}/>
            </div>
          ))}
        </Sheet>
      )}

      {sheet === "future" && (
        <Sheet theme={S} title="Message to your future self" onClose={() => setSheet(null)}>
          <div style={{ fontSize:13, color:S.textSecondary, marginBottom:10, lineHeight:1.5 }}>It appears when you open the app on the day you pick.</div>
          <textarea value={futureMsg} onChange={e => setFutureMsg(e.target.value)} aria-label="Message" placeholder="Dear future me, by now you should have..." style={{ ...field, minHeight:100, resize:"vertical" }}/>
          <div style={{ fontSize:12, color:S.textSecondary, margin:"8px 0 6px" }}>Deliver on</div>
          <input type="date" aria-label="Deliver on" min={addDays(day, 1)} value={futureDate} onChange={e => setFutureDate(e.target.value)} style={{ ...field, colorScheme:S.isDark ? "dark" : "light" }}/>
          <button onClick={sendMessage} disabled={!canSend} style={mainButton(canSend)}>Send to future self</button>
          {scheduled.map(m => (
            <div key={m.id} style={{ background:S.surface, borderRadius:10, padding:"10px 12px", marginTop:8 }}>
              <div style={{ fontSize:12, color:S.accent, fontWeight:500 }}>Arrives {niceDate(m.deliverOn)}</div>
              <div style={{ fontSize:13, color:S.textSecondary, marginTop:3 }}>{m.message.slice(0, 60)}{m.message.length > 60 ? "…" : ""}</div>
            </div>
          ))}
        </Sheet>
      )}
    </div>
  );
}
