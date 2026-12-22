import { useState, useEffect } from "react";
import Onboarding from "./Onboarding";
import VisionScreen from "./screens/VisionScreen";
import HabitsScreen from "./screens/HabitsScreen";
import ProgressScreen from "./screens/ProgressScreen";
import InspirationScreen from "./screens/InspirationScreen";
import SettingsScreen from "./screens/SettingsScreen";
import NorthstarLogo from "./NorthstarLogo";
import { makeTheme } from "./theme";
import { Sheet } from "./ui";
import WeekRecap from "./WeekRecap";
import { isAndroidApp } from "./widget";
import {
  isOnboarded, getThemePref, setThemePref, 
  getDueMessages, markMessageRead, shouldShowWeeklyCheckin,
  addWeeklyCheckin, getOnboardingScore,
  isTutorialDone, isWhatsNewDone, setTutorialDone,
  hasBeenAway, markOpened, protectStorage
} from "./store";

const NAV = [
  { id:"vision",   label:"Vision",   icon:"vision"   },
  { id:"habits",   label:"Today",    icon:"today"    },
  { id:"progress", label:"Progress", icon:"progress" },
  { id:"inspire",  label:"Inspire",  icon:"inspire"  },
];

// Full tour for new users. `pane` picks the side of the slider on Vision and Today.
const TUTORIAL_STEPS = [
  { screen:"habits",   pane:"habits", title:"Check off your habits",     body:"Tap a habit when you've done it. Keep it up and your streak grows. Rest days don't break it, and one missed day only pauses it." },
  { screen:"habits",   pane:"tasks",  title:"Swipe to your tasks",       body:"Swipe left or tap the slider to switch between Habits and Tasks. Add one-off things here with a due date." },
  { screen:"habits",   pane:"tasks",  title:"A few times a week",        body:"For habits like gym 3 times a week, choose 'X times' when you add one in Settings. It shows here with a checkbox for each time." },
  { screen:"vision",   pane:"vision", title:"Your vision",               body:"Who you want to be in 4 years, across six areas of life. One of them shows up on Today each day." },
  { screen:"vision",   pane:"goals",  title:"Your goals",                body:"Swipe left for Goals. Open a life area to add the steps that lead to your vision." },
  { screen:"progress",                title:"Look back at any day",      body:"Tap a day on the graph to see what you did, and add a note to it. Tap the month or year above the graph to jump around." },
  { screen:"inspire",                 title:"When you need a push",      body:"A new quote and new videos every day, plus your notes and messages to your future self." },
];
// Short tour of what's new, shown once to people who used the app before 8.4
const WHATS_NEW_STEPS = [
  { screen:"habits",   pane:"habits", title:"Forgot to tick something?", body:"You can now fix yesterday and the day before. Look for the Yesterday card here, or tap a recent day in Progress." },
  { screen:"vision",   pane:"vision", title:"Proof you're getting there", body:"Open a life area to see everything you've done toward that part of your vision." },
  { screen:"vision",   pane:"goals",  title:"Goals that do something",  body:"Open a life area to see the habits behind each goal, how consistent you've been, and mark a goal achieved." },
  { screen:"progress",                title:"Your last 7 days",          body:"A short recap of your week, any time. It also comes with the Sunday check-in." },
  ...(isAndroidApp() ? [{ screen:"habits", pane:"habits", title:"A daily reminder, if you want one", body:"Turn it on in Settings and pick a time. One a day at most, and none once today's habits are done." }] : []),
];

// Weekly check-in faces, 1 (rough) to 5 (great)
function Face({ rating, color }) {
  const bend = (rating - 3) * 3;
  return (
    <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
      <circle cx="12" cy="12" r="9.5"/><path d="M8.7 9.3v.4M15.3 9.3v.4" strokeWidth="2.4"/><path d={`M8 ${15.2 - bend / 4}Q12 ${15.2 + bend} 16 ${15.2 - bend / 4}`}/>
    </svg>
  );
}

function NavIcon({ id, color }) {
  const icons = {
    vision:   <svg width="22" height="22" viewBox="0 0 100 100" fill="none"><ellipse cx="50" cy="50" rx="44" ry="28" stroke={color} strokeWidth="7" fill="none"/><circle cx="50" cy="50" r="14" fill={color} opacity="0.9"/></svg>,
    today:    <svg width="22" height="22" viewBox="0 0 100 100" fill="none"><rect x="12" y="12" width="76" height="76" rx="10" stroke={color} strokeWidth="7" fill="none"/><path d="M30 50 L44 64 L70 36" stroke={color} strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" fill="none"/></svg>,
    progress: <svg width="22" height="22" viewBox="0 0 100 100" fill="none"><path d="M10 80 L10 20" stroke={color} strokeWidth="7" strokeLinecap="round"/><path d="M10 80 L90 80" stroke={color} strokeWidth="7" strokeLinecap="round"/><path d="M20 65 L38 38 L56 52 L74 22 L88 28" stroke={color} strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" fill="none"/></svg>,
    inspire:  <svg width="22" height="22" viewBox="0 0 100 100" fill="none"><path d="M50 8 L54 44 L90 50 L54 56 L50 92 L46 56 L10 50 L46 44 Z" fill={color}/></svg>,
  };
  return icons[id] || null;
}

// What to show when the app opens
function firstTour() {
  if (!isOnboarded()) return null;
  if (!isTutorialDone()) return TUTORIAL_STEPS;
  return isWhatsNewDone() ? null : WHATS_NEW_STEPS;
}

export default function App() {
  const [onboarded, setOnboarded]         = useState(isOnboarded);
  const [tour, setTour]                   = useState(firstTour); // list of steps, null = not showing
  const [tourStep, setTourStep]           = useState(0);
  const [screen, setScreen]               = useState("habits");
  const [visionPane, setVisionPane]       = useState("vision"); // vision | goals
  const [todayPane, setTodayPane]         = useState(tour ? tour[0].pane : "habits"); // habits | tasks
  const [isDark, setIsDark]               = useState(getThemePref);
  const [showSettings, setShowSettings]   = useState(false);
  const [dueMessage, setDueMessage]       = useState(() => (isOnboarded() && getDueMessages()[0]) || null);
  const [showCheckin, setShowCheckin]     = useState(() => isOnboarded() && !getDueMessages().length && !hasBeenAway() && shouldShowWeeklyCheckin());
  const [welcomeBack, setWelcomeBack]     = useState(() => !tour && hasBeenAway());
  const [checkinRating, setCheckinRating] = useState(null);
  const [checkinNote, setCheckinNote]     = useState("");

  // Notice a long absence, also when the phone brings the app back without reloading it
  useEffect(() => {
    markOpened();
    const onChange = () => {
      if (!document.hidden && hasBeenAway()) { setWelcomeBack(true); setShowCheckin(false); }
      markOpened();
    };
    document.addEventListener("visibilitychange", onChange);
    return () => document.removeEventListener("visibilitychange", onChange);
  }, []);
  useEffect(() => { if (onboarded) protectStorage(); }, [onboarded]);

  function closeWelcome(openSettings) { setWelcomeBack(false); setShowSettings(openSettings); setScreen("habits"); setTodayPane("habits"); }

  function toggleTheme() { const n = !isDark; setIsDark(n); setThemePref(n); }

  function showStep(steps, i) {
    const { screen: s, pane } = steps[i];
    setTourStep(i); setScreen(s);
    if (s === "vision") setVisionPane(pane);
    if (s === "habits") setTodayPane(pane);
  }
  function endTour() { setTutorialDone(); setTour(null); setScreen("habits"); setTodayPane("habits"); setVisionPane("vision"); }
  function nextStep() { if (tourStep + 1 < tour.length) showStep(tour, tourStep + 1); else endTour(); }

  const T = makeTheme(isDark, toggleTheme);

  if (!onboarded) return (
    <>
      <link href="https://fonts.googleapis.com/css2?family=DM+Sans:ital,wght@0,300;0,400;0,500;0,600;1,400&family=DM+Serif+Display:ital@0;1&display=swap" rel="stylesheet"/>
      <Onboarding onComplete={() => {
        setOnboarded(true);
        setScreen("habits");
        if (!isTutorialDone()) { setTour(TUTORIAL_STEPS); showStep(TUTORIAL_STEPS, 0); }
      }}/>
    </>
  );

  const SCREENS = {
    vision:   <VisionScreen   theme={T} pane={visionPane} setPane={setVisionPane} onOpenSettings={() => setShowSettings(true)}/>,
    habits:   <HabitsScreen   theme={T} pane={todayPane} setPane={setTodayPane} onOpenVision={() => { setVisionPane("vision"); setScreen("vision"); }} onOpenSettings={() => setShowSettings(true)}/>,
    progress: <ProgressScreen theme={T} navigate={setScreen}/>,
    inspire:  <InspirationScreen theme={T} navigate={setScreen}/>,
  };

  const score = getOnboardingScore();
  const currentStep = tour?.[tourStep];

  return (
    <div style={{ background: T.bg, minHeight:"100vh", fontFamily:"'DM Sans',sans-serif", transition:"background 0.2s" }}>
      <link href="https://fonts.googleapis.com/css2?family=DM+Sans:ital,wght@0,300;0,400;0,500;0,600;1,400&family=DM+Serif+Display:ital@0;1&display=swap" rel="stylesheet"/>

      {/* Future message overlay */}
      {dueMessage && (
        <div style={{ position:"fixed", inset:0, background:"rgba(0,0,0,0.75)", zIndex:200, display:"flex", alignItems:"center", justifyContent:"center", padding:24 }}>
          <div style={{ background:T.card, borderRadius:16, padding:24, maxWidth:400, width:"100%", maxHeight:"85vh", overflowY:"auto" }}>
            <div style={{ fontSize:11, fontWeight:500, textTransform:"uppercase", letterSpacing:"0.1em", color:T.accent, marginBottom:8 }}>A message from your past self</div>
            <div style={{ fontSize:12, color:T.textHint, marginBottom:12 }}>Written on {dueMessage.createdAt}</div>
            <div style={{ fontSize:16, color:T.textPrimary, lineHeight:1.65, fontStyle:"italic", marginBottom:20 }}>"{dueMessage.message}"</div>
            <button onClick={() => { markMessageRead(dueMessage.id); setDueMessage(null); }} style={{ width:"100%", padding:12, background:T.accent, color:T.accentBg, border:"none", borderRadius:10, fontSize:14, fontWeight:600, cursor:"pointer", fontFamily:"inherit" }}>
              Continue →
            </button>
          </div>
        </div>
      )}

      {/* Welcome back, after a few days away */}
      {welcomeBack && !dueMessage && !tour && (
        <Sheet theme={T} title="Welcome back" onClose={() => setWelcomeBack(false)}>
          <div style={{ fontSize:14, color:T.textSecondary, lineHeight:1.6, marginBottom:18 }}>
            There's nothing to catch up on. Pick one habit and start there. If some of them don't fit your life anymore, change them.
          </div>
          <div style={{ display:"flex", gap:8 }}>
            <button onClick={() => closeWelcome(true)} style={{ padding:"11px 16px", background:"none", border:`0.5px solid ${T.borderMed}`, borderRadius:8, fontSize:13, color:T.textSecondary, cursor:"pointer", fontFamily:"inherit" }}>Change my habits</button>
            <button onClick={() => closeWelcome(false)} style={{ flex:1, padding:11, background:T.accent, color:T.accentBg, border:"none", borderRadius:8, fontSize:13, fontWeight:600, cursor:"pointer", fontFamily:"inherit" }}>Go to today</button>
          </div>
        </Sheet>
      )}

      {/* Weekly check-in */}
      {showCheckin && !dueMessage && (
        <div style={{ position:"fixed", inset:0, background:"rgba(0,0,0,0.6)", zIndex:200, display:"flex", alignItems:"flex-end", justifyContent:"center" }}>
          <div style={{ background:T.card, borderRadius:"16px 16px 0 0", padding:24, width:"100%", maxWidth:480, maxHeight:"90vh", overflowY:"auto" }}>
            <div style={{ fontSize:18, fontWeight:600, color:T.textPrimary, marginBottom:4, display:"flex", alignItems:"center", gap:10 }}>
              <NorthstarLogo size={22} isDark={T.isDark}/> Weekly check-in
            </div>
            <div style={{ margin:"4px 0 16px" }}><WeekRecap theme={T}/></div>
            <div style={{ fontSize:13, color:T.textSecondary, marginBottom:20 }}>How was your week overall?</div>
            <div style={{ display:"flex", gap:10, marginBottom:16, justifyContent:"center" }}>
              {[1,2,3,4,5].map(r => (
                <div key={r} role="button" aria-label={`${r} out of 5`} onClick={() => setCheckinRating(r)} style={{ width:48, height:48, borderRadius:12, display:"flex", alignItems:"center", justifyContent:"center", cursor:"pointer", background:checkinRating===r?T.accent:T.surface, border:`1px solid ${checkinRating===r?T.accent:T.border}`, transition:"all 0.15s" }}>
                  <Face rating={r} color={checkinRating===r?T.accentBg:T.textSecondary}/>
                </div>
              ))}
            </div>
            <textarea value={checkinNote} onChange={e => setCheckinNote(e.target.value)} placeholder="Any thoughts on the week? (optional)" style={{ width:"100%", background:T.surface, border:`0.5px solid ${T.borderMed}`, borderRadius:8, padding:"10px 12px", fontSize:13, fontFamily:"inherit", color:T.textPrimary, minHeight:70, resize:"vertical", marginBottom:12 }}/>
            <div style={{ display:"flex", gap:8 }}>
              <button onClick={() => setShowCheckin(false)} style={{ padding:"10px 16px", background:"none", border:`0.5px solid ${T.borderMed}`, borderRadius:8, fontSize:13, color:T.textSecondary, cursor:"pointer", fontFamily:"inherit" }}>Skip</button>
              <button onClick={() => { if(checkinRating){ addWeeklyCheckin({rating:checkinRating,note:checkinNote}); setShowCheckin(false); }}} style={{ flex:1, padding:10, background:T.accent, color:T.accentBg, border:"none", borderRadius:8, fontSize:13, fontWeight:500, cursor:"pointer", fontFamily:"inherit" }}>Save check-in</button>
            </div>
          </div>
        </div>
      )}

      {/* Onboarding score bar */}
      {score < 100 && !showSettings && (
        <div onClick={() => setShowSettings(true)} style={{ background:T.isDark?"#1E3A08":"#EAF3DE", padding:"8px 16px", display:"flex", alignItems:"center", gap:10, cursor:"pointer", borderBottom:`0.5px solid ${T.border}` }}>
          <div style={{ flex:1, height:4, background:T.border, borderRadius:2 }}>
            <div style={{ height:4, borderRadius:2, background:T.accent, width:`${score}%`, transition:"width 0.4s" }}/>
          </div>
          <span style={{ fontSize:12, color:T.accent, fontWeight:500, whiteSpace:"nowrap" }}>{score}% set up</span>
        </div>
      )}

      {showSettings ? (
        <SettingsScreen theme={T} onBack={() => setShowSettings(false)}/>
      ) : (
        <div style={{ paddingBottom:72 }}>{SCREENS[screen]}</div>
      )}

      {/* Bottom nav */}
      {!showSettings && (
        <div style={{ position:"fixed", bottom:0, left:0, right:0, background:T.navBg, borderTop:`0.5px solid ${T.border}`, display:"flex", justifyContent:"space-around", padding:"8px 0 16px", zIndex:100, transition:"background 0.2s" }}>
          {NAV.map(item => (
            <button key={item.id} onClick={() => setScreen(item.id)} style={{ display:"flex", flexDirection:"column", alignItems:"center", gap:3, background:"none", border:"none", cursor:"pointer", padding:"4px 10px" }}>
              <div style={{ opacity: screen === item.id ? 1 : 0.35, transition:"opacity 0.15s" }}>
                <NavIcon id={item.icon} color={screen === item.id ? T.accent : T.textHint}/>
              </div>
              <span style={{ fontSize:10, fontWeight:500, color:screen===item.id?T.accent:T.textHint }}>{item.label}</span>
            </button>
          ))}
        </div>
      )}

      {/* Tutorial overlay */}
      {currentStep && (
        <div style={{ position:"fixed", inset:0, zIndex:150, pointerEvents:"none" }}>
          {/* Dark overlay with hole effect */}
          <div style={{ position:"absolute", inset:0, background:"rgba(0,0,0,0.55)", pointerEvents:"all" }} onClick={nextStep}/>
          {/* Tooltip card */}
          <div style={{ position:"absolute", bottom:100, left:16, right:16, background:T.card, borderRadius:14, padding:"18px 18px 14px", boxShadow:"0 8px 32px rgba(0,0,0,0.4)", pointerEvents:"all", border:`1px solid ${T.accent}` }}>
            <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:8 }}>
              <NorthstarLogo size={18} isDark={T.isDark}/>
              <div style={{ fontSize:11, color:T.accent, fontWeight:500, textTransform:"uppercase", letterSpacing:"0.08em" }}>{tour === WHATS_NEW_STEPS ? "What's new" : "Tutorial"} {tourStep + 1} of {tour.length}</div>
            </div>
            <div style={{ fontSize:15, fontWeight:600, color:T.textPrimary, marginBottom:6 }}>{currentStep.title}</div>
            <div style={{ fontSize:13, color:T.textSecondary, lineHeight:1.55, marginBottom:14 }}>{currentStep.body}</div>
            <div style={{ display:"flex", gap:8 }}>
              <button onClick={endTour} style={{ padding:"9px 14px", background:"none", border:`0.5px solid ${T.borderMed}`, borderRadius:8, fontSize:13, color:T.textSecondary, cursor:"pointer", fontFamily:"inherit" }}>Skip</button>
              <button onClick={nextStep} style={{ flex:1, padding:9, background:T.accent, color:T.accentBg, border:"none", borderRadius:8, fontSize:13, fontWeight:600, cursor:"pointer", fontFamily:"inherit" }}>
                {tourStep === tour.length - 1 ? "Done" : "Next →"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
