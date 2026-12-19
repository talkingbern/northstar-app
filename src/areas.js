// areas.js — the six life areas, used by every screen
export const AREAS = [
  { id:"health",        title:"Health & Fitness",        label:"Health & Fitness", color:"#3B6D11", darkColor:"#97C459", bg:"#0A2A1A", prompt:"How do you feel in your body? What are you physically capable of?", placeholder:"e.g. I wake up with energy, run 3x per week, have completed a half-marathon..." },
  { id:"career",        title:"Career & Finance",        label:"Career & Finance", color:"#185FA5", darkColor:"#7AAEDF", bg:"#0A2440", prompt:"Picture your ideal professional life in 4 years.", placeholder:"e.g. I am working as a software engineer earning €60k+, doing work I find meaningful..." },
  { id:"hobbies",       title:"Hobbies & Growth",        label:"Hobbies & Growth", color:"#854F0B", darkColor:"#EF9F27", bg:"#2A1A05", prompt:"What skills have you built? What do you do for joy?", placeholder:"e.g. I speak conversational Spanish, play guitar, and read 20+ books a year..." },
  { id:"relationships", title:"Intimate Relationships",  label:"Relationships",    color:"#8B1A1A", darkColor:"#E57373", bg:"#3A0A1A", prompt:"Describe the relationship you want to be in.", placeholder:"e.g. I am in a committed relationship built on trust and shared goals..." },
  { id:"family",        title:"Family & Friends",        label:"Family & Friends", color:"#0D6B5E", darkColor:"#4DB6AC", bg:"#08302C", prompt:"What does your social world look like in 4 years?", placeholder:"e.g. I see family regularly and have a small group of close, reliable friends..." },
  { id:"lifestyle",     title:"Lifestyle & Environment", label:"Lifestyle",        color:"#4B2E8A", darkColor:"#B39DDB", bg:"#1A0A2A", prompt:"Where are you living? What does a typical day feel like?", placeholder:"e.g. I live in my own apartment, my mornings are calm and intentional..." },
];

// Order used for writing a vision (onboarding, Vision, Settings)
export const VISION_AREAS = ["career","relationships","health","family","hobbies","lifestyle"].map(id => AREAS.find(a => a.id === id));

export function areaLabel(id) { return AREAS.find(a => a.id === id)?.label || id; }
export function areaColor(id, theme) {
  const a = AREAS.find(x => x.id === id);
  return a ? (theme.isDark ? a.darkColor : a.color) : theme.accent;
}
