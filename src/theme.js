// theme.js — all colours for light and dark mode
export function makeTheme(isDark, toggleTheme) {
  return {
    isDark, toggleTheme,
    bg:            isDark ? "#181816" : "#F4F3EF",
    card:          isDark ? "#222220" : "#FFFFFF",
    surface:       isDark ? "#2A2A28" : "#EEEDE8",
    border:        isDark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.09)",
    borderMed:     isDark ? "rgba(255,255,255,0.15)" : "rgba(0,0,0,0.16)",
    textPrimary:   isDark ? "#EEEDE8" : "#1C1C1A",
    textSecondary: isDark ? "#A8A7A2" : "#5F5E5A",
    textHint:      isDark ? "#8A8A85" : "#77756E",
    accent:        isDark ? "#97C459" : "#3B6D11",
    accentBg:      isDark ? "#1E3A08" : "#EAF3DE",
    accentTxt:     isDark ? "#C0DD97" : "#27500A",
    blue:          isDark ? "#7AAEDF" : "#185FA5",
    blueBg:        isDark ? "#0A2E50" : "#E6F1FB",
    amber:         isDark ? "#EF9F27" : "#854F0B",
    amberBg:       isDark ? "#3A2005" : "#FAEEDA",
    danger:        isDark ? "#E57368" : "#C0392B",
    themeBtnBorder:isDark ? "#97C459" : "rgba(0,0,0,0.22)",
    themeBtnText:  isDark ? "#97C459" : "#1C1C1A",
    navBg:         isDark ? "#222220" : "#FFFFFF",
  };
}
