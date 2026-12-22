import { useState } from "react";
import { setUser, setOnboarded, addSetupTask } from "./store";
import NorthstarLogo from "./NorthstarLogo";

export default function Onboarding({ onComplete }) {
  const [username, setUsername] = useState("");

  // Only the name is asked. Habits, vision and goals are set up later, in the app.
  function finish() {
    if (!username.trim()) return;
    setUser({ name: username.trim() });
    setOnboarded(true);
    addSetupTask();
    onComplete();
  }

  const wrap = children => (
    <div style={{ minHeight:"100vh", background:"#181816", display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", padding:"24px 20px" }}>
      <div style={{ width:"100%", maxWidth:480 }}>{children}</div>
    </div>
  );

  return wrap(<>
    <div style={{ textAlign:"center", marginBottom:28 }}>
      {/* Logo at top */}
      <div style={{ display:"flex", alignItems:"center", justifyContent:"center", gap:12, marginBottom:20 }}>
        <NorthstarLogo size={36} isDark={true}/>
        <span style={{ fontSize:28, fontWeight:600, color:"#EEEDE8", fontFamily:"'DM Serif Display',serif", letterSpacing:"-0.02em" }}>Northstar</span>
      </div>

      <div style={{ display:"flex", flexDirection:"column", gap:10, marginBottom:24, textAlign:"left" }}>
        {[
          { icon:null, isLogo:true, label:"Define your vision",       sub:"Who do you want to be in 4 years, across every area of life" },
          { icon:null, isGoal:true, label:"Set real goals",           sub:"Break your vision into milestones you can actually reach" },
          { icon:null, isCheck:true,label:"Build daily discipline",   sub:"Habits and tasks that move you forward, tracked every day" },
        ].map((item, i) => (
          <div key={item.label} style={{ display:"flex", gap:12, alignItems:"flex-start", background:"rgba(255,255,255,0.05)", border:"0.5px solid rgba(255,255,255,0.08)", borderRadius:10, padding:"12px 14px" }}>
            <div style={{ flexShrink:0, marginTop:1 }}>
              {i === 0 && <svg width="20" height="20" viewBox="0 0 100 100" fill="none"><path d="M50 4 L54 44 L90 50 L54 56 L50 92 L46 56 L10 50 L46 44 Z" fill="#97C459"/></svg>}
              {i === 1 && <svg width="20" height="20" viewBox="0 0 100 100" fill="none"><circle cx="50" cy="50" r="42" stroke="#97C459" strokeWidth="8" fill="none"/><circle cx="50" cy="50" r="26" stroke="#97C459" strokeWidth="8" fill="none"/><circle cx="50" cy="50" r="8" fill="#97C459"/></svg>}
              {i === 2 && <svg width="20" height="20" viewBox="0 0 100 100" fill="none"><rect x="12" y="12" width="76" height="76" rx="10" stroke="#97C459" strokeWidth="8" fill="none"/><path d="M30 50 L44 64 L70 36" stroke="#97C459" strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" fill="none"/></svg>}
            </div>
            <div>
              <div style={{ fontSize:14, fontWeight:500, color:"#EEEDE8" }}>{item.label}</div>
              <div style={{ fontSize:12, color:"#A8A7A2", marginTop:2 }}>{item.sub}</div>
            </div>
          </div>
        ))}
      </div>
    </div>

    <div style={{ marginBottom:14 }}>
      <div style={{ fontSize:13, fontWeight:500, color:"#A8A7A2", marginBottom:6 }}>What should we call you?</div>
      <input
        value={username}
        onChange={e => setUsername(e.target.value)}
        placeholder="Your first name"
        autoFocus
        onKeyDown={e => e.key === "Enter" && finish()}
        style={{ width:"100%", background:"rgba(255,255,255,0.07)", border:"1px solid rgba(255,255,255,0.15)", borderRadius:10, padding:"12px 14px", fontSize:16, color:"#EEEDE8", fontFamily:"inherit" }}
      />
    </div>
    <button onClick={finish} disabled={!username.trim()} style={{ width:"100%", padding:14, background:username.trim()?"#97C459":"rgba(255,255,255,0.08)", color:username.trim()?"#1E3A08":"#6A6A66", border:"none", borderRadius:10, fontSize:15, fontWeight:600, cursor:username.trim()?"pointer":"default", fontFamily:"inherit", transition:"all 0.2s" }}>
      Let's begin →
    </button>
  </>);
}
