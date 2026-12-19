import { useState } from "react";
import { makeBackup, readBackup, restoreBackup, saveBackupFile } from "../backup";
import { parseDate } from "../store";
import { Sheet } from "../ui";
import { isAndroidApp } from "../widget";

export default function BackupCard({ theme:S }) {
  const [message, setMessage] = useState("");
  const [restoring, setRestoring] = useState(false);
  const [pasted, setPasted] = useState("");
  const [found, setFound] = useState(null); // a checked backup, waiting for confirmation
  const [error, setError] = useState("");

  function check(text) {
    setError(""); setFound(null);
    try { setFound(readBackup(text)); } catch (e) { setError(e.message); }
  }
  async function pickFile(e) {
    const file = e.target.files[0]; e.target.value = "";
    if (file) check(await file.text());
  }
  async function copy() {
    try { await navigator.clipboard.writeText(makeBackup()); setMessage("Copied. Paste it somewhere safe, like a note or an email to yourself."); }
    catch { setMessage(isAndroidApp() ? "Copying didn't work. Please try again." : "Copying didn't work here. Use Save backup instead."); }
  }
  function restore() {
    try { restoreBackup(found); window.location.reload(); } catch (e) { setError(e.message); setFound(null); }
  }
  function close() { setRestoring(false); setFound(null); setError(""); setPasted(""); }

  const plain = { padding:"10px 14px", background:S.surface, border:`0.5px solid ${S.borderMed}`, borderRadius:8, fontSize:13, color:S.textPrimary, cursor:"pointer" };
  const main = { ...plain, background:S.accent, color:S.accentBg, border:"none", fontWeight:600 };
  const c = found?.counts;

  return (
    <div style={{ background:S.card, border:`0.5px solid ${S.border}`, borderRadius:12, margin:"0 16px", padding:14 }}>
      <div style={{ fontSize:12, color:S.textSecondary, lineHeight:1.5, marginBottom:12 }}>Your data lives only on this phone. Save a backup now and then, and before you change phones.</div>
      <div style={{ display:"flex", gap:8, flexWrap:"wrap" }}>
        {/* Saving a file doesn't work inside the Android app, so it only offers copying */}
        {!isAndroidApp() && <button onClick={async () => { if (await saveBackupFile()) setMessage("Backup saved."); }} style={{ ...main, flex:"1 1 130px" }}>Save backup</button>}
        <button onClick={copy} style={plain}>Copy as text</button>
        <button onClick={() => { setRestoring(true); setMessage(""); }} style={plain}>Restore</button>
      </div>
      {message && <div role="status" style={{ fontSize:12, color:S.accent, marginTop:10, lineHeight:1.5 }}>{message}</div>}

      {restoring && (
        <Sheet theme={S} title="Restore a backup" onClose={close}>
          {found ? (<>
            <div style={{ fontSize:14, color:S.textPrimary, lineHeight:1.6, marginBottom:6 }}>
              Backup{found.savedOn ? ` from ${parseDate(found.savedOn).toLocaleDateString("en-US", { month:"long", day:"numeric", year:"numeric" })}` : ""}: {c.habits} habit{c.habits === 1 ? "" : "s"}, {c.tasks} task{c.tasks === 1 ? "" : "s"}, {c.notes} note{c.notes === 1 ? "" : "s"}.
            </div>
            <div style={{ fontSize:13, color:S.danger, lineHeight:1.5, marginBottom:14 }}>This replaces everything on this phone now.</div>
            <div style={{ display:"flex", gap:8 }}>
              <button onClick={close} style={plain}>Cancel</button>
              <button onClick={restore} style={{ ...main, flex:1 }}>Replace and restore</button>
            </div>
          </>) : (<>
            <label style={{ ...main, display:"block", textAlign:"center" }}>Choose backup file
              <input type="file" accept=".json,application/json,text/plain" onChange={pickFile} style={{ position:"absolute", width:1, height:1, opacity:0 }}/>
            </label>
            <div style={{ fontSize:12, color:S.textSecondary, margin:"14px 0 6px" }}>Or paste a copied backup</div>
            <textarea value={pasted} onChange={e => setPasted(e.target.value)} aria-label="Pasted backup" style={{ width:"100%", minHeight:80, background:S.surface, border:`0.5px solid ${S.borderMed}`, borderRadius:8, padding:10, fontSize:16, color:S.textPrimary }}/>
            <button onClick={() => check(pasted)} disabled={!pasted.trim()} style={{ ...plain, width:"100%", marginTop:8, opacity:pasted.trim() ? 1 : 0.5 }}>Check pasted backup</button>
          </>)}
          {error && <div role="alert" style={{ fontSize:13, color:S.danger, marginTop:10 }}>{error}</div>}
        </Sheet>
      )}
    </div>
  );
}
