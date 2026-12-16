// What Milo says about the thing you just finished, when its name tells him what it was: Fajr gets the early
// start, the gym gets the gains, a book gets the bookworm. Playful about the task, warm to you. Nothing
// matched: celebrate.jsx's usual lines.

// most specific first
const TOPICS = [
  {
    words: /\bfajr\b/,
    lines: ["Up for Fajr. That's discipline. 🌅", "Fajr done while the world slept.", "Fajr before the sun? Legend."],
  },
  {
    words: /\b(dhuhr|zuhr|asr|maghrib|isha|pray|prayer|prayers|salah|salat|namaz)\b/,
    lines: ["Prayer done. Peace unlocked. 🤲", "That one's for the soul.", "Showing up for what matters most."],
  },
  {
    words: /\b(quran|qur'an|koran|surah|juz)\b/,
    lines: ["Quran time. Your heart says thanks. 📖", "Another page closer.", "Words that stay with you. Beautiful."],
  },
  {
    words: /\b(deep work|focus|coding|code|build|design)\b/,
    lines: ["Deep work done. Absolute focus machine. 🎯", "That was locked-in work.", "Flow state: visited."],
  },
  {
    words: /\b(read|reading|book|books|chapter|pages)\b/,
    lines: ["Bookworm mode: on. 📚", "Another chapter in the bag.", "Your brain just got new furniture."],
  },
  {
    words: /\b(run|running|jog|jogging|5k|10k)\b/,
    lines: ["Miles in the legs. 🏃", "Ran it. Literally.", "Your heart's doing a happy dance."],
  },
  {
    words: /\b(gym|workout|work out|lift|lifting|exercise|push ?ups|pull ?ups|squats|yoga|pilates|swim|swimming|cardio|walk|walking|stretch|stretching)\b/,
    lines: ["Done. Future you is flexing. 💪", "Sweat now, glow later.", "Muscles: informed. Gains: incoming."],
  },
  {
    words: /\b(study|studying|revise|revision|homework|assignment|exam|lecture|class|course|learn|learning|practice|practise)\b/,
    lines: ["Brain: upgraded. 🧠", "Big brain energy.", "Knowledge acquired. Respect."],
  },
  {
    words: /\b(meditate|meditation|breathe|breathing|mindful|mindfulness)\b/,
    lines: ["Calm: achieved. 🧘", "Breathed in, stressed out.", "Inner peace, one breath at a time."],
  },
  {
    words: /\b(journal|journaling|diary|write|writing|reflect)\b/,
    lines: ["Thoughts out of your head and onto the page. ✍️", "Words written. Mind lighter.", "Future you will love reading that."],
  },
  {
    words: /\b(water|hydrate|drink)\b/,
    lines: ["Hydrated and thriving. 💧", "Your cells are cheering."],
  },
  {
    words: /\b(sleep|nap|bed|rest)\b/,
    lines: ["Rest is productive too. 😴", "Recharged. Good call."],
  },
  {
    words: /\b(clean|tidy|laundry|dishes|vacuum|declutter|organise|organize)\b/,
    lines: ["Clean space, clear mind. ✨", "Chores: defeated.", "It sparkles now. So do you."],
  },
  {
    words: /\b(cook|cooking|meal|dinner|lunch|breakfast|bake|baking)\b/,
    lines: ["Chef Milo approves. 🍳", "Cooked it. Nailed it."],
  },
  {
    words: /\b(email|emails|inbox|admin|bills|taxes)\b/,
    lines: ["Inbox: tamed. 📬", "Boring stuff done. That's the hard part.", "Adulting level: high."],
  },
  {
    words: /\b(call|mom|mum|dad|family|friend|friends|grandma|grandpa)\b/,
    lines: ["People are the point. ❤️", "Somebody's day just got better."],
  },
];

// which of these a name is about, null when none: how alike two tasks are (lib/next)
export function topicOf(title) {
  const t = (title ?? "").toLowerCase();
  const i = t ? TOPICS.findIndex((x) => x.words.test(t)) : -1;
  return i < 0 ? null : i;
}

let last = null;

export function lineFor(title) {
  const t = (title ?? "").toLowerCase();
  if (!t) return null;
  const topic = TOPICS.find((x) => x.words.test(t));
  if (!topic) return null;
  const options = topic.lines.length > 1 ? topic.lines.filter((l) => l !== last) : topic.lines;
  last = options[Math.floor(Math.random() * options.length)];
  return last;
}
