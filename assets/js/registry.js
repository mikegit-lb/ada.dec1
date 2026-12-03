// ============================================================
// registry.js — single source of truth for course topics
// Every topic that should appear in the course map, slide-in
// drawer, progress report and hero stats MUST be listed here.
// Fields: id (section id), mod (module 1–7), icon, title.
// ============================================================

const TOPICS = [
  // ── Module 1 · Me & Everyday English ──
  { id: 'day',       mod: 1, icon: '🌞', title: 'My Day' },
  { id: 'simple',    mod: 1, icon: '✅', title: 'Present Simple' },
  { id: 'continuous', mod: 1, icon: '▶️', title: 'Present Continuous' },
  { id: 'past',       mod: 1, icon: '⏪', title: 'Past Simple' },
  { id: 'adjectives', mod: 1, icon: '🎨', title: 'Adjectives' },
  { id: 'verbs',     mod: 1, icon: '🏃', title: 'Action Verbs' },

  // ── Module 2 · Home, School & Activities ──
  { id: 'school',    mod: 2, icon: '🎒', title: 'School Objects' },
  { id: 'house',     mod: 2, icon: '🏡', title: 'House Objects' },
  { id: 'rooms',     mod: 2, icon: '🚪', title: 'Rooms in the House' },
  { id: 'subjects',  mod: 2, icon: '🏫', title: 'School Subjects' },
  { id: 'sports',    mod: 2, icon: '⚽', title: 'Sports' },
  { id: 'musicart',  mod: 2, icon: '🎵', title: 'Music & Art' },

  // ── Module 3 · My World ──
  { id: 'countries',  mod: 3, icon: '🌍', title: 'Countries & Nationalities' },
  { id: 'hobbies',    mod: 3, icon: '⭐', title: 'Hobbies' },
  { id: 'food',       mod: 3, icon: '🍎', title: 'Food & Drink' },
  { id: 'animals',    mod: 3, icon: '🐶', title: 'Animals' },
  { id: 'family',     mod: 3, icon: '👨‍👩‍👧', title: 'Family & People' },
  { id: 'clothes',    mod: 3, icon: '👕', title: 'Clothes' },
  { id: 'weather',    mod: 3, icon: '🌦', title: 'Weather' },
  { id: 'transport',  mod: 3, icon: '🚗', title: 'Transport' },
  { id: 'places',     mod: 3, icon: '🏙', title: 'Town & Places' },
  { id: 'feelings',   mod: 3, icon: '😊', title: 'Feelings' },
  { id: 'travel',     mod: 3, icon: '🧳', title: 'Travel' },
  { id: 'nature',     mod: 3, icon: '🌿', title: 'Nature' },
  { id: 'shopping',   mod: 3, icon: '💰', title: 'Shopping' },
  { id: 'body',       mod: 3, icon: '🧍', title: 'Body' },
  { id: 'health',     mod: 3, icon: '🤒', title: 'Health & Ailments' },
  { id: 'festivals',  mod: 3, icon: '🎉', title: 'Festivals' },
  { id: 'technology', mod: 3, icon: '💻', title: 'Technology' },
  { id: 'shapes',     mod: 3, icon: '🔷', title: 'Shapes' },
  { id: 'jobs',       mod: 3, icon: '👷', title: 'Jobs' },
  { id: 'toys',       mod: 3, icon: '🎈', title: 'Toys & Play' },

  // ── Module 4 · Time, Letters & Classroom ──
  { id: 'numbers',   mod: 4, icon: '🔢', title: 'Numbers, Days & Time' },
  { id: 'ordinals',  mod: 4, icon: '1️⃣', title: 'Ordinal Numbers' },
  { id: 'months',    mod: 4, icon: '🗓️', title: 'Months' },
  { id: 'times',     mod: 4, icon: '🕐', title: 'Parts of the Day' },
  { id: 'alphabet',  mod: 4, icon: '🔤', title: 'The Alphabet' },
  { id: 'classroom', mod: 4, icon: '🏫', title: 'Classroom Language' },

  // ── Module 5 · Grammar Lab ──
  { id: 'g1',  mod: 5, icon: '🔢', title: 'Plural Nouns' },
  { id: 'g2',  mod: 5, icon: '🅰️', title: 'A / An / The' },
  { id: 'g3',  mod: 5, icon: '📍', title: 'There is / are' },
  { id: 'g4',  mod: 5, icon: '🎁', title: 'Have got' },
  { id: 'g5',  mod: 5, icon: '💪', title: 'Can / Can’t' },
  { id: 'g6',  mod: 5, icon: '👉', title: 'Possessive' },
  { id: 'g7',  mod: 5, icon: '📍', title: 'Prepositions' },
  { id: 'g8',  mod: 5, icon: '❓', title: 'Wh- Questions' },
  { id: 'g9',  mod: 5, icon: '❤️', title: 'Like + -ing' },
  { id: 'g10', mod: 5, icon: '👂', title: 'Imperatives' },
  { id: 'g11', mod: 5, icon: '🖐️', title: 'This / These / That / Those' },
  { id: 'g12', mod: 5, icon: '🔁', title: 'Adverbs of Frequency' },
  { id: 'g13', mod: 5, icon: '❓', title: 'Present Simple Questions' },
  { id: 'g14', mod: 5, icon: '🕐', title: 'Prepositions of Time' },
  { id: 'g15', mod: 5, icon: '📏', title: 'Comparatives' },
  { id: 'g16', mod: 5, icon: '🧺', title: 'Some / Any' },
  { id: 'g17', mod: 5, icon: '🙋', title: 'Object Pronouns' },
  { id: 'g18', mod: 5, icon: '👤', title: "Possessive 's" },
  { id: 'g19', mod: 5, icon: '🔗', title: 'And / But / Or' },
  { id: 'g20', mod: 5, icon: '🏆', title: 'Superlatives' },
  { id: 'g21', mod: 5, icon: '🚀', title: 'Going to' },
  { id: 'g22', mod: 5, icon: '👜', title: 'Whose?' },

  // ── Module 6 · Practice & Fun ──
  { id: 'reading',   mod: 6, icon: '📖', title: 'Reading' },
  { id: 'speaking',  mod: 6, icon: '🗣', title: 'Speaking' },
  { id: 'roleplays', mod: 6, icon: '🎭', title: 'Role Plays' },
  { id: 'games',     mod: 6, icon: '🎮', title: 'Game Zone' },
  { id: 'writing',   mod: 6, icon: '✍️', title: 'Writing' },
  { id: 'ideabank',  mod: 6, icon: '💡', title: 'Idea Bank' },

  // ── Module 7 · Finish & Celebrate ──
  { id: 'progress',  mod: 7, icon: '📊', title: 'My Progress' },
  { id: 'worksheet', mod: 7, icon: '🖨', title: 'Printable Worksheet' },
  { id: 'review',    mod: 7, icon: '🏆', title: 'Review & Certificate' }
];

const MODULE_META = [
  { no: 'Module 1', title: 'Me & Everyday English' },
  { no: 'Module 2', title: 'Home, School & Activities' },
  { no: 'Module 3', title: 'My World' },
  { no: 'Module 4', title: 'Time, Letters & Classroom' },
  { no: 'Module 5', title: 'Grammar Lab' },
  { no: 'Module 6', title: 'Practice & Fun' },
  { no: 'Module 7', title: 'Finish & Celebrate' }
];

// Build the module → topic-id map used by the app.
function buildModules() {
  return MODULE_META.map((meta, i) => ({
    no: meta.no,
    title: meta.title,
    ids: TOPICS.filter(t => t.mod === i + 1).map(t => t.id)
  }));
}
