// How you're feeling today (the morning check-in), and what Milo says back. A good day gets him hyped; a
// tired or low one gets him gentle: he never pushes, he suggests one small thing. The day's feeling also
// softens his toasts (celebrate.jsx).

export const FEELINGS = [
  { id: "amazing", label: "Amazing", mood: "cheer" },
  { id: "good", label: "Good", mood: "happy" },
  { id: "okay", label: "Okay", mood: "content" },
  { id: "tired", label: "Tired", mood: "sleepy" },
  { id: "low", label: "Low", mood: "low" },
];

export const isFeeling = (s) => FEELINGS.some((f) => f.id === s);
export const feelingOf = (id) => FEELINGS.find((f) => f.id === id);
// a day Milo goes easy on you
export const gentle = (f) => f === "tired" || f === "low";

// what Milo says when you tell him: the line, and the nudge under it
const REPLIES = {
  amazing: [
    { line: "Let's gooo! 🎉", nudge: "Days like this are for the big stuff. Pick the hardest thing and crush it." },
    { line: "Ooh, I love this energy.", nudge: "Ride it. Start with the thing you've been putting off." },
    { line: "Main character day!", nudge: "Go make it count. I'll be cheering." },
  ],
  good: [
    { line: "Love that for you.", nudge: "A good day's a great day to keep the streak rolling." },
    { line: "Nice! Me too, now.", nudge: "Let's stack a few wins and make it even better." },
    { line: "Good is good!", nudge: "Start with something easy and let it snowball." },
  ],
  okay: [
    { line: "Okay is perfectly okay.", nudge: "No big plans needed. Just the next small thing." },
    { line: "A normal day. I like those.", nudge: "Let's tick one thing off and see how you feel." },
    { line: "Fair enough.", nudge: "One task, then decide. No pressure." },
  ],
  tired: [
    { line: "Oof. Rest counts too.", nudge: "Go easy today. One small thing keeps your streak, and that's plenty." },
    { line: "Sleepy days happen.", nudge: "Pick the smallest thing on your list. I'll celebrate it like it's huge." },
    { line: "Be gentle with yourself.", nudge: "Water, something small, then see. That's a win." },
  ],
  low: [
    { line: "I'm sorry it's a hard one.", nudge: "You don't have to do it all. Even one tiny thing counts today." },
    { line: "That's okay. I'm here.", nudge: "Let's just do one small thing together. That's enough." },
    { line: "Hard days are part of it.", nudge: "Be kind to yourself today. The smallest step still moves you." },
  ],
};

export const replyFor = (f) => {
  const list = REPLIES[f];
  return list[Math.floor(Math.random() * list.length)];
};

// the question, by time of day
export const askLine = (hour = new Date().getHours()) =>
  hour < 12 ? "Morning! How are you feeling today?" : hour < 18 ? "Hey! How are you feeling today?" : "Hey you. How's today been?";
