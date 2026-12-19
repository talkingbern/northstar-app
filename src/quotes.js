// quotes.js — the quote library and the "one quote per day" rotation.
// Only quotes that can be traced to a named book, letter or speech. Please keep it that way when adding more.
import { dayNumber } from "./store";

const Q = (tag, author, source, text) => ({ tag, author, source, text });

export const QUOTES = [
  // Jordan Peterson
  Q("Vision",     "Jordan Peterson", "12 Rules for Life", "Pursue what is meaningful, not what is expedient."),
  Q("Growth",     "Jordan Peterson", "12 Rules for Life", "Compare yourself to who you were yesterday, not to who someone else is today."),
  Q("Growth",     "Jordan Peterson", "12 Rules for Life", "Treat yourself like someone you are responsible for helping."),
  Q("Discipline", "Jordan Peterson", "12 Rules for Life", "Set your house in perfect order before you criticize the world."),
  Q("Discipline", "Jordan Peterson", "12 Rules for Life", "Tell the truth, or at least don't lie."),
  Q("Growth",     "Jordan Peterson", "12 Rules for Life", "Assume that the person you are listening to might know something you don't."),
  Q("Vision",     "Jordan Peterson", "Beyond Order", "Imagine who you could be, and then aim single-mindedly at that."),
  Q("Meaning",    "Jordan Peterson", "Beyond Order", "Notice that opportunity lurks where responsibility has been abdicated."),
  Q("Resilience", "Jordan Peterson", "Beyond Order", "Be grateful in spite of your suffering."),
  // Stoics
  Q("Discipline", "Marcus Aurelius", "Meditations", "Waste no more time arguing about what a good man should be. Be one."),
  Q("Resilience", "Marcus Aurelius", "Meditations", "The impediment to action advances action. What stands in the way becomes the way."),
  Q("Focus",      "Marcus Aurelius", "Meditations", "Confine yourself to the present."),
  Q("Discipline", "Marcus Aurelius", "Meditations", "If it is not right, do not do it. If it is not true, do not say it."),
  Q("Growth",     "Marcus Aurelius", "Meditations", "The soul becomes dyed with the colour of its thoughts."),
  Q("Resilience", "Marcus Aurelius", "Meditations", "The best revenge is not to be like your enemy."),
  Q("Vision",     "Epictetus", "Discourses", "First say to yourself what you would be; and then do what you have to do."),
  Q("Growth",     "Epictetus", "Discourses", "No great thing is created suddenly, any more than a bunch of grapes or a fig."),
  Q("Discipline", "Epictetus", "Discourses", "If you wish to be a writer, write."),
  Q("Focus",      "Epictetus", "Enchiridion", "Some things are in our control and others not."),
  Q("Resilience", "Epictetus", "Enchiridion", "Men are disturbed not by things, but by the views which they take of them."),
  Q("Resilience", "Seneca", "Letters to Lucilius", "We suffer more often in imagination than in reality."),
  Q("Focus",      "Seneca", "On the Shortness of Life", "It is not that we have a short time to live, but that we waste a lot of it."),
  Q("Focus",      "Seneca", "Letters to Lucilius", "To be everywhere is to be nowhere."),
  Q("Discipline", "Seneca", "Letters to Lucilius", "While we are postponing, life speeds by."),
  Q("Vision",     "Seneca", "Letters to Lucilius", "If one does not know to which port one is sailing, no wind is favourable."),
  // Frankl
  Q("Resilience", "Viktor Frankl", "Man's Search for Meaning", "When we are no longer able to change a situation, we are challenged to change ourselves."),
  Q("Meaning",    "Viktor Frankl", "Man's Search for Meaning", "Everything can be taken from a man but one thing: the last of the human freedoms, to choose one's attitude in any given set of circumstances, to choose one's own way."),
  Q("Focus",      "Viktor Frankl", "Man's Search for Meaning", "Don't aim at success. The more you aim at it and make it a target, the more you are going to miss it."),
  Q("Meaning",    "Viktor Frankl", "Man's Search for Meaning", "Live as if you were living already for the second time and as if you had acted the first time as wrongly as you are about to act now."),
  Q("Vision",     "Viktor Frankl", "Man's Search for Meaning", "What man actually needs is not a tensionless state but rather the striving and struggling for a worthwhile goal, a freely chosen task."),
  // Russians
  Q("Resilience", "Fyodor Dostoevsky", "Crime and Punishment", "Pain and suffering are always inevitable for a large intelligence and a deep heart."),
  Q("Growth",     "Fyodor Dostoevsky", "Crime and Punishment", "Taking a new step, uttering a new word, is what they fear most."),
  Q("Meaning",    "Fyodor Dostoevsky", "The Brothers Karamazov", "The mystery of human existence lies not in just staying alive, but in finding something to live for."),
  Q("Meaning",    "Fyodor Dostoevsky", "The Brothers Karamazov", "What is hell? I maintain that it is the suffering of being unable to love."),
  Q("Discipline", "Fyodor Dostoevsky", "The Brothers Karamazov", "Above all, don't lie to yourself."),
  Q("Discipline", "Fyodor Dostoevsky", "The Brothers Karamazov", "Love in action is a harsh and dreadful thing compared with love in dreams."),
  Q("Growth",     "Leo Tolstoy", "Three Methods of Reform", "Everyone thinks of changing the world, but no one thinks of changing himself."),
  Q("Resilience", "Leo Tolstoy", "War and Peace", "The strongest of all warriors are these two: Time and Patience."),
  Q("Meaning",    "Aleksandr Solzhenitsyn", "The Gulag Archipelago", "The line separating good and evil passes not through states, nor between classes, but right through every human heart."),
  Q("Growth",     "Aleksandr Solzhenitsyn", "The Gulag Archipelago", "Own only what you can always carry with you: know languages, know countries, know people."),
  // Philosophers
  Q("Vision",     "Friedrich Nietzsche", "Twilight of the Idols", "If we have our own why of life, we shall get along with almost any how."),
  Q("Resilience", "Friedrich Nietzsche", "Twilight of the Idols", "What does not kill me makes me stronger."),
  Q("Vision",     "Friedrich Nietzsche", "Thus Spoke Zarathustra", "One must still have chaos in oneself to be able to give birth to a dancing star."),
  Q("Vision",     "Friedrich Nietzsche", "The Gay Science", "You shall become the person you are."),
  Q("Growth",     "Søren Kierkegaard", "The Concept of Anxiety", "Anxiety is the dizziness of freedom."),
  Q("Vision",     "Søren Kierkegaard", "Journals", "Life can only be understood backwards; but it must be lived forwards."),
  Q("Meaning",    "Søren Kierkegaard", "The Sickness Unto Death", "The greatest hazard of all, losing the self, can occur very quietly in the world, as if it were nothing at all."),
  Q("Focus",      "Blaise Pascal", "Pensées", "All the unhappiness of men arises from one single fact, that they cannot stay quietly in their own chamber."),
  Q("Meaning",    "Blaise Pascal", "Pensées", "The heart has its reasons, which reason does not know."),
  Q("Resilience", "Albert Camus", "Return to Tipasa", "In the middle of winter I at last discovered that there was in me an invincible summer."),
  Q("Meaning",    "Albert Camus", "The Myth of Sisyphus", "The struggle itself toward the heights is enough to fill a man's heart."),
  Q("Discipline", "Aristotle", "Nicomachean Ethics", "The things we have to learn before we can do them, we learn by doing them."),
  Q("Growth",     "Aristotle", "Nicomachean Ethics", "One swallow does not make a summer, nor does one day."),
  Q("Meaning",    "Plato", "Apology", "The unexamined life is not worth living."),
  Q("Discipline", "Plato", "Republic", "The beginning is the most important part of any work."),
  Q("Focus",      "William James", "The Principles of Psychology", "My experience is what I agree to attend to."),
  Q("Discipline", "Will Durant", "The Story of Philosophy", "We are what we repeatedly do. Excellence, then, is not an act but a habit."),
  Q("Vision",     "Lao Tzu", "Tao Te Ching", "A journey of a thousand miles begins with a single step."),
  Q("Discipline", "Lao Tzu", "Tao Te Ching", "He who conquers others is strong; he who conquers himself is mighty."),
  Q("Meaning",    "Carl Jung", "Memories, Dreams, Reflections", "As far as we can discern, the sole purpose of human existence is to kindle a light in the darkness of mere being."),
  // Faith
  Q("Meaning",    "St Augustine", "Confessions", "Our heart is restless until it rests in you."),
  Q("Discipline", "Thomas à Kempis", "The Imitation of Christ", "Many words do not satisfy the soul, but a good life refreshes the mind."),
  Q("Resilience", "C.S. Lewis", "The Screwtape Letters", "Courage is not simply one of the virtues, but the form of every virtue at the testing point."),
  Q("Vision",     "C.S. Lewis", "The Weight of Glory", "We are far too easily pleased."),
  Q("Resilience", "G.K. Chesterton", "On Running After One's Hat", "An adventure is only an inconvenience rightly considered."),
  Q("Growth",     "G.K. Chesterton", "What's Wrong with the World", "If a thing is worth doing, it is worth doing badly."),
  // Writers and doers
  Q("Focus",      "Henry David Thoreau", "Walden", "Our life is frittered away by detail. Simplify, simplify."),
  Q("Vision",     "Henry David Thoreau", "Walden", "If one advances confidently in the direction of his dreams, and endeavors to live the life which he has imagined, he will meet with a success unexpected in common hours."),
  Q("Growth",     "Ralph Waldo Emerson", "Circles", "Nothing great was ever achieved without enthusiasm."),
  Q("Vision",     "Ralph Waldo Emerson", "Self-Reliance", "Trust thyself: every heart vibrates to that iron string."),
  Q("Growth",     "Rainer Maria Rilke", "Letters to a Young Poet", "Be patient toward all that is unsolved in your heart and try to love the questions themselves."),
  Q("Vision",     "Rainer Maria Rilke", "Archaic Torso of Apollo", "You must change your life."),
  Q("Meaning",    "George Eliot", "Middlemarch", "The growing good of the world is partly dependent on unhistoric acts."),
  Q("Focus",      "Annie Dillard", "The Writing Life", "How we spend our days is, of course, how we spend our lives."),
  Q("Resilience", "Frederick Douglass", "West India Emancipation speech", "If there is no struggle, there is no progress."),
  Q("Resilience", "Theodore Roosevelt", "Citizenship in a Republic", "It is not the critic who counts. The credit belongs to the man who is actually in the arena."),
  Q("Discipline", "Jocko Willink", "Discipline Equals Freedom", "Discipline equals freedom."),
  Q("Discipline", "James Clear", "Atomic Habits", "You do not rise to the level of your goals. You fall to the level of your systems."),
  Q("Growth",     "James Clear", "Atomic Habits", "Every action you take is a vote for the type of person you wish to become."),
];

export const THEMES = {
  Discipline: ["#1a3a0a", "#2d5c14"],
  Vision:     ["#2a1450", "#4b2e8a"],
  Meaning:    ["#4a1212", "#7a2a22"],
  Resilience: ["#0a2a44", "#17527c"],
  Focus:      ["#4a2a06", "#7a4a10"],
  Growth:     ["#06332d", "#0f5e52"],
};

// Shuffle that gives the same order on every phone and every day (fixed seed)
function seededShuffle(list, seed) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    const j = Math.floor((seed / 4294967296) * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// Then place each quote so no author sits next to themselves, including last -> first when it loops
function spreadAuthors(list) {
  const out = [];
  list.forEach(q => {
    for (let i = out.length; i >= 0; i--) {
      const before = out[(i - 1 + out.length) % out.length], after = out[i % out.length];
      if (!out.length || (before.author !== q.author && after.author !== q.author)) { out.splice(i, 0, q); return; }
    }
    out.push(q);
  });
  return out;
}
const ROTATION = spreadAuthors(seededShuffle(QUOTES, 8));

export function quoteForDay(date) { return ROTATION[dayNumber(date) % ROTATION.length]; }
export function quotesForTheme(theme) { return ROTATION.filter(q => q.tag === theme); }

const VIDEOS = [
  { id:"BR5ysklCQVs", title:"Aim at a Star", sub:"Jordan Peterson, 12 Rules for Life lecture" },
  { id:"bIacYjZHcs4", title:"The Only Motivation You Will Ever Need", sub:"David Goggins with Rich Roll" },
  { id:"ljqra3BcqWM", title:"Extreme Ownership", sub:"Jocko Willink, TEDx" },
  { id:"pxBQLFLei70", title:"Make Your Bed", sub:"Admiral McRaven, University of Texas" },
  { id:"Auuk1y4DRgk", title:"Marcus Aurelius: The Stoic Ideal", sub:"Michael Sugrue lecture" },
  { id:"H14bBuluwB8", title:"Grit: Passion and Perseverance", sub:"Angela Duckworth, TED" },
  { id:"fD1512_XJEw", title:"Search for Meaning", sub:"Viktor Frankl" },
  { id:"arj7oStGLkU", title:"Inside the Mind of a Master Procrastinator", sub:"Tim Urban, TED" },
  { id:"UF8uR6Z6KLc", title:"Stanford Commencement Address", sub:"Steve Jobs" },
];
// Four videos a day. The first one moves on by one every day.
export function videosForDay(date) {
  const n = dayNumber(date);
  return [0, 1, 2, 3].map(i => VIDEOS[(n + i) % VIDEOS.length]);
}
