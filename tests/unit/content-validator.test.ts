import { describe, it, expect } from 'vitest';
import {
  GrammarUnitSchema,
  ExerciseItemSchema,
  VocabSetSchema,
  VocabWordSchema,
  ReadingPassageSchema,
  SpeakingLadderSchema,
  StickerItemSchema,
  ShopItemSchema,
  BrainBreakActivitySchema,
  ExplorerRankSchema,
  READING_THEMES,
  SPEAKING_RUNG_SEQUENCE,
  SPEAKING_RUNG_LEVELS,
  SHOP_SLOTS,
  countPassageWords,
  validateGrammarCatalog,
  validateVocabCatalog,
  validateReadingCatalog,
  validateSpeakingCatalog,
  validateGamificationCatalog,
  type GrammarUnit,
  type GrammarWorld,
  type ExerciseItem,
  type VocabSet,
  type VocabWord,
  type ReadingPassage,
  type SpeakingLadder,
  type SpeakingRung,
  type GamificationCatalog,
  type StickerItem,
  type ShopItem,
  type BrainBreakActivity,
  type ExplorerRank,
} from '@/content/types';

// ── Test Fixture Builders ────────────────────────────────────────────────────

function makeMcq(id: string): ExerciseItem {
  return {
    id,
    kind: 'mcq',
    promptEn: 'Choose the right word: She ___ happy.',
    promptTr: 'Doğru kelimeyi seç.',
    options: ['am', 'is', 'are'],
    correctIndex: 1,
    hintTr: 'She ile is kullanılır.',
  };
}

function makeFill(id: string): ExerciseItem {
  return {
    id,
    kind: 'fill',
    promptEn: 'Complete the sentence.',
    sentenceWithBlank: 'They ___ my friends.',
    acceptedAnswers: ['are', "'re"],
    hintTr: 'Çoğul özne ile are kullanılır.',
  };
}

function makeBuilder(id: string): ExerciseItem {
  return {
    id,
    kind: 'builder',
    promptEn: 'Put the words in order.',
    correctOrder: ['I', 'am', 'ten', 'years', 'old.'],
    distractors: ['is'],
    hintTr: 'Özne + am/is/are sırasını kullan.',
  };
}

function makeSpotMistake(id: string): ExerciseItem {
  return {
    id,
    kind: 'spot_mistake',
    promptEn: 'Tap the wrong word and fix it.',
    sentenceTokens: ['She', 'are', 'a', 'student.'],
    mistakeIndex: 1,
    correctionOptions: ['am', 'is', 'be'],
    correctReplacement: 'is',
    hintTr: 'She ile is gelir.',
  };
}

function makeSort(id: string): ExerciseItem {
  return {
    id,
    kind: 'sort',
    promptEn: 'Sort the subjects into the right group.',
    categories: [
      { id: 'is', labelEn: 'Use is', labelTr: 'is ile' },
      { id: 'are', labelEn: 'Use are', labelTr: 'are ile' },
    ],
    items: [
      { id: 's1', text: 'he', categoryId: 'is' },
      { id: 's2', text: 'they', categoryId: 'are' },
      { id: 's3', text: 'she', categoryId: 'is' },
      { id: 's4', text: 'we', categoryId: 'are' },
    ],
  };
}

function makeGrammarUnit(order: number): GrammarUnit {
  const isA1 = order <= 24;
  const world = isA1
    ? Math.ceil(order / 6)
    : order <= 28
      ? 5
      : order <= 33
        ? 6
        : 7;

  return {
    id: `g-${String(order).padStart(2, '0')}`,
    slug: `unit-${String(order).padStart(2, '0')}`,
    level: isA1 ? 'A1' : 'A2',
    order,
    world,
    titleEn: `Grammar Unit ${order}`,
    titleTr: `Dilbilgisi Ünitesi ${order}`,
    emoji: '📘',
    estimatedMinutes: 6,
    trExplanation: `Ünite ${order} için anlaşılır Türkçe açıklama.`,
    trTrap: {
      mistakeEn: 'She happy today.',
      correctEn: 'She is happy today.',
      explanationTr: 'Türkçede ek fiil gizlidir ama İngilizcede is mutlaka yazılır.',
    },
    ruleCards: [
      {
        titleEn: 'Core Rule',
        titleTr: 'Temel Kural',
        formula: 'Subject + verb + complement',
        explanationEn: 'Use the right verb form for the subject.',
        explanationTr: 'Özneye göre doğru fiil biçimini kullan.',
        examples: [
          { en: 'Luna is a clever cat.', tr: 'Luna akıllı bir kedidir.' },
        ],
      },
      {
        titleEn: 'Questions',
        titleTr: 'Soru Cümlesi',
        formula: 'Verb + subject + ...?',
        explanationEn: 'Move the helper verb to the front for questions.',
        explanationTr: 'Soru yapmak için yardımcı fiili başa al.',
        examples: [
          { en: 'Is Luna hungry?', tr: 'Luna aç mı?' },
        ],
      },
    ],
    guidedPractice: [
      makeMcq(`u${order}-gp1`),
      makeMcq(`u${order}-gp2`),
      makeFill(`u${order}-gp3`),
      makeFill(`u${order}-gp4`),
      makeBuilder(`u${order}-gp5`),
      makeSpotMistake(`u${order}-gp6`),
    ],
    mixAndPlay: [
      makeMcq(`u${order}-mp1`),
      makeFill(`u${order}-mp2`),
      makeBuilder(`u${order}-mp3`),
      makeSpotMistake(`u${order}-mp4`),
      makeSort(`u${order}-mp5`),
      makeMcq(`u${order}-mp6`),
    ],
    bossChallenge: [
      makeMcq(`u${order}-b1`),
      makeFill(`u${order}-b2`),
      makeBuilder(`u${order}-b3`),
      makeSpotMistake(`u${order}-b4`),
      makeSort(`u${order}-b5`),
    ],
    miniGameMode: 'scramble',
  };
}

function makeFullGrammarCatalog(): GrammarUnit[] {
  return Array.from({ length: 40 }, (_, i) => makeGrammarUnit(i + 1));
}

function makeFullGrammarWorlds(): GrammarWorld[] {
  return Array.from({ length: 7 }, (_, i) => ({
    world: i + 1,
    level: i < 4 ? 'A1' : 'A2',
    titleEn: `World ${i + 1}`,
    titleTr: `Dünya ${i + 1}`,
    emoji: '🌟',
    accentColor: '#7C3AED',
  }));
}

function makeFullVocabCatalog(): { sets: VocabSet[]; words: VocabWord[] } {
  const sets: VocabSet[] = Array.from({ length: 25 }, (_, i) => ({
    id: `set-${String(i + 1).padStart(2, '0')}`,
    order: i + 1,
    titleEn: `Topic Set ${i + 1}`,
    titleTr: `Konu Seti ${i + 1}`,
    emoji: '🌱',
  }));

  const words: VocabWord[] = [];
  for (let s = 0; s < 25; s += 1) {
    const setId = sets[s]!.id;
    for (let w = 0; w < 20; w += 1) {
      const idx = s * 20 + w + 1;
      words.push({
        id: `w-${String(idx).padStart(3, '0')}`,
        setId,
        word: `word${idx}`,
        turkish: `kelime ${idx}`,
        emoji: '✨',
        cefr: idx <= 300 ? 'A1' : 'A2',
        partOfSpeech: w % 3 === 0 ? 'noun' : w % 3 === 1 ? 'verb' : 'adjective',
        exampleEn: `I practice word${idx} every morning.`,
        exampleTr: `Her sabah kelime ${idx} çalışırım.`,
      });
    }
  }
  return { sets, words };
}

function makeReadingSentences(targetWords: number): string[] {
  // First sentence embeds 5 glossary words cleanly: kitten, basket, sunny, garden, gentle
  const intro = 'Mochi is a gentle kitten who sleeps in a warm basket near our sunny garden.'; // 15 words
  const filler = 'Every morning she watches little birds hop across the green grass.'; // 11 words
  const sentences: string[] = [intro];
  let count = countPassageWords(sentences);

  while (count + 11 <= targetWords) {
    sentences.push(filler);
    count += 11;
  }

  const remaining = targetWords - count;
  if (remaining > 0) {
    const tailWords = Array.from({ length: remaining }, (_, i) => (i === 0 ? 'Luna' : 'smiles'));
    sentences.push(`${tailWords.join(' ')}.`);
  }
  return sentences;
}

function makeReadingPassage(index: number): ReadingPassage {
  const isA1 = index < 12;
  const theme = READING_THEMES[index % READING_THEMES.length]!;
  const sentences = makeReadingSentences(isA1 ? 80 : 140);

  return {
    id: `r-${String(index + 1).padStart(2, '0')}`,
    slug: `story-${String(index + 1).padStart(2, '0')}`,
    level: isA1 ? 'A1' : 'A2',
    theme,
    emoji: '📖',
    titleEn: `Story ${index + 1}`,
    titleTr: `Hikaye ${index + 1}`,
    sentences,
    glossary: [
      { word: 'kitten', turkish: 'yavru kedi' },
      { word: 'basket', turkish: 'sepet' },
      { word: 'sunny', turkish: 'güneşli' },
      { word: 'garden', turkish: 'bahçe' },
      { word: 'gentle', turkish: 'nazik, uysal' },
    ],
    questions: [
      {
        id: `r${index + 1}-q1`,
        type: 'main_idea',
        promptEn: 'What is this story mainly about?',
        options: ['A gentle kitten', 'A big ship', 'A winter storm'],
        correctIndex: 0,
      },
      {
        id: `r${index + 1}-q2`,
        type: 'detail',
        promptEn: 'Where does Mochi sleep?',
        options: ['In a warm basket', 'Under a car', 'On a roof'],
        correctIndex: 0,
      },
      {
        id: `r${index + 1}-q3`,
        type: 'true_false',
        promptEn: 'Mochi watches birds in the morning.',
        options: ['True', 'False'],
        correctIndex: 0,
      },
      {
        id: `r${index + 1}-q4`,
        type: 'vocab_in_context',
        promptEn: 'What does "gentle" mean here?',
        options: ['Kind and soft', 'Loud and angry', 'Very fast'],
        correctIndex: 0,
      },
      {
        id: `r${index + 1}-q5`,
        type: 'sequence',
        promptEn: 'What happens first?',
        options: ['Mochi sleeps in her basket', 'It snows all night', 'They fly to Mars'],
        correctIndex: 0,
      },
    ],
    reflectionPromptEn: 'Would you like a pet kitten like Mochi? Why?',
    reflectionPromptTr: 'Mochi gibi bir yavru kedin olmasını ister miydin? Neden?',
  };
}

function makeFullReadingCatalog(): ReadingPassage[] {
  return Array.from({ length: 24 }, (_, i) => makeReadingPassage(i));
}

function makeSpeakingLadder(order: number): SpeakingLadder {
  const rungs = SPEAKING_RUNG_SEQUENCE.map((questionType, idx): SpeakingRung => ({
    rungIndex: (idx + 1) as 1 | 2 | 3 | 4 | 5,
    level: SPEAKING_RUNG_LEVELS[idx]!,
    questionType,
    promptEn: `Ladder ${order} rung ${idx + 1} question?`,
    promptTr: `Merdiven ${order} basamak ${idx + 1} sorusu?`,
    starters: ['I really like...', 'My favourite is...'],
    modelAnswerEn: 'I really like drawing colourful cats in my notebook.',
    modelAnswerTr: 'Defterime renkli kediler çizmeyi çok seviyorum.',
  })) as [SpeakingRung, SpeakingRung, SpeakingRung, SpeakingRung, SpeakingRung];

  return {
    id: `spk-${String(order).padStart(2, '0')}`,
    slug: `ladder-${String(order).padStart(2, '0')}`,
    order,
    titleEn: `Speaking Theme ${order}`,
    titleTr: `Konuşma Teması ${order}`,
    emoji: '🎤',
    rungs,
  };
}

function makeFullSpeakingCatalog(): SpeakingLadder[] {
  return Array.from({ length: 20 }, (_, i) => makeSpeakingLadder(i + 1));
}

function makeFullGamificationCatalog(): GamificationCatalog {
  const stickers: StickerItem[] = Array.from({ length: 48 }, (_, i) => ({
    id: `stk-${String(i + 1).padStart(2, '0')}`,
    nameEn: `Sticker ${i + 1}`,
    nameTr: `Çıkartma ${i + 1}`,
    emoji: '⭐',
    category: i % 2 === 0 ? 'grammar' : 'vocabulary',
    unlockRule:
      i % 2 === 0
        ? { type: 'grammar_units_completed', count: (i % 10) + 1 }
        : { type: 'vocab_mastered', count: ((i % 10) + 1) * 10 },
  }));

  const shopItems: ShopItem[] = SHOP_SLOTS.flatMap((slot, sIdx) =>
    [1, 2].map((n) => ({
      id: `shop-${slot}-${n}`,
      slot,
      nameEn: `${slot} item ${n}`,
      nameTr: `${slot} eşyası ${n}`,
      priceStars: (sIdx + 1) * 10 + n * 5,
      svgKey: `${slot}_${n}`,
    })),
  );

  const brainBreaks: BrainBreakActivity[] = Array.from({ length: 24 }, (_, i) => ({
    id: `bb-${String(i + 1).padStart(2, '0')}`,
    emoji: '🧘',
    textEn: `Stretch your arms high like a cat (${i + 1})!`,
    textTr: `Bir kedi gibi kollarını yukarı uzat (${i + 1})!`,
    seconds: i % 2 === 0 ? 20 : 30,
  }));

  const ranks: ExplorerRank[] = [
    { level: 1, id: 'seedling', titleEn: 'Seedling', titleTr: 'Fide', emoji: '🌱', minXp: 0 },
    { level: 2, id: 'sprout', titleEn: 'Sprout', titleTr: 'Filiz', emoji: '🌿', minXp: 150 },
    { level: 3, id: 'explorer', titleEn: 'Explorer', titleTr: 'Kaşif', emoji: '🧭', minXp: 400 },
    { level: 4, id: 'star_reader', titleEn: 'Star Reader', titleTr: 'Yıldız Okur', emoji: '🌟', minXp: 850 },
    { level: 5, id: 'a1_champion', titleEn: 'A1 Champion', titleTr: 'A1 Şampiyonu', emoji: '🏆', minXp: 1500 },
    { level: 6, id: 'a2_master', titleEn: 'A2 Master', titleTr: 'A2 Ustası', emoji: '👑', minXp: 2500 },
  ];

  return { stickers, shopItems, brainBreaks, ranks };
}

// ── Tests ────────────────────────────────────────────────────────────────────

describe('Grammar catalog validator', () => {
  it('passes for a complete 40-unit A1-A2 catalog (24 A1 + 16 A2) and 7 worlds', () => {
    const units = makeFullGrammarCatalog();
    const worlds = makeFullGrammarWorlds();
    const report = validateGrammarCatalog(units, worlds);

    expect(report.ok).toBe(true);
    expect(report.errors).toEqual([]);
    expect(report.stats.totalUnits).toBe(40);
    expect(report.stats.a1Units).toBe(24);
    expect(report.stats.a2Units).toBe(16);
    expect(report.stats.worldsCovered).toBe(7);
    expect(() => GrammarUnitSchema.parse(units[0])).not.toThrow();
  });

  it('fails when unit count != 40 or A1/A2 split is wrong', () => {
    const units = makeFullGrammarCatalog().slice(0, 39);
    const report = validateGrammarCatalog(units);
    expect(report.ok).toBe(false);
    expect(report.errors.some((e) => /40/.test(e))).toBe(true);
    expect(report.errors.some((e) => /A2/.test(e))).toBe(true);

    const wrongSplit = makeFullGrammarCatalog();
    wrongSplit[24] = { ...wrongSplit[24]!, level: 'A1' };
    const splitReport = validateGrammarCatalog(wrongSplit);
    expect(splitReport.ok).toBe(false);
    expect(splitReport.errors.some((e) => /24.*A1|A1.*24/i.test(e))).toBe(true);
    expect(splitReport.errors.some((e) => /16.*A2|A2.*16/i.test(e))).toBe(true);
  });

  it('fails when an MCQ correctIndex is out of range', () => {
    const units = makeFullGrammarCatalog();
    units[0] = {
      ...units[0]!,
      guidedPractice: [
        {
          id: 'bad-mcq',
          kind: 'mcq',
          promptEn: 'Pick one',
          options: ['am', 'is'],
          correctIndex: 3,
        },
        ...units[0]!.guidedPractice.slice(1),
      ],
    };

    expect(ExerciseItemSchema.safeParse(units[0]!.guidedPractice[0]).success).toBe(false);
    const report = validateGrammarCatalog(units);
    expect(report.ok).toBe(false);
    expect(report.errors.some((e) => /correctIndex/i.test(e))).toBe(true);
  });

  it('fails when a unit has <14 exercises or <3 distinct exercise kinds', () => {
    const units = makeFullGrammarCatalog();
    units[1] = {
      ...units[1]!,
      guidedPractice: [makeMcq('a1'), makeMcq('a2'), makeMcq('a3')],
      mixAndPlay: [makeMcq('b1'), makeMcq('b2'), makeMcq('b3')],
      bossChallenge: [makeMcq('c1'), makeMcq('c2'), makeMcq('c3'), makeMcq('c4'), makeMcq('c5')],
    };

    const report = validateGrammarCatalog(units);
    expect(report.ok).toBe(false);
    expect(report.errors.some((e) => /14/.test(e))).toBe(true);
    expect(report.errors.some((e) => /3.*kind|distinct exercise/i.test(e))).toBe(true);
  });

  it('fails when Turkish trap fields or trExplanation are blank', () => {
    const units = makeFullGrammarCatalog();
    units[2] = {
      ...units[2]!,
      trExplanation: '   ',
      trTrap: {
        mistakeEn: '',
        correctEn: 'She is happy.',
        explanationTr: '   ',
      },
    };

    const report = validateGrammarCatalog(units);
    expect(report.ok).toBe(false);
    expect(report.errors.some((e) => /trTrap|mistakeEn/i.test(e))).toBe(true);
    expect(report.errors.some((e) => /explanationTr/i.test(e))).toBe(true);
    expect(report.errors.some((e) => /trExplanation/i.test(e))).toBe(true);
  });

  it('fails on duplicate slugs, invalid spot_mistake index, and unknown sort categoryId', () => {
    const units = makeFullGrammarCatalog();
    units[1] = { ...units[1]!, slug: units[0]!.slug };
    units[3] = {
      ...units[3]!,
      bossChallenge: [
        {
          id: 'bad-spot',
          kind: 'spot_mistake',
          promptEn: 'Fix it',
          sentenceTokens: ['He', 'run'],
          mistakeIndex: 5,
          correctReplacement: 'runs',
        },
        {
          id: 'bad-sort',
          kind: 'sort',
          promptEn: 'Sort it',
          categories: [
            { id: 'cat-a', labelEn: 'A' },
            { id: 'cat-b', labelEn: 'B' },
          ],
          items: [
            { id: 'i1', text: 'x', categoryId: 'cat-missing' },
            { id: 'i2', text: 'y', categoryId: 'cat-a' },
          ],
        },
        ...units[3]!.bossChallenge.slice(2),
      ],
    };

    const report = validateGrammarCatalog(units);
    expect(report.ok).toBe(false);
    expect(report.errors.some((e) => /duplicate.*slug/i.test(e))).toBe(true);
    expect(report.errors.some((e) => /mistakeIndex/i.test(e))).toBe(true);
    expect(report.errors.some((e) => /categoryId/i.test(e))).toBe(true);
  });
});

describe('Vocabulary catalog validator', () => {
  it('passes for 25 sets x 20 unique words = 500 words', () => {
    const { sets, words } = makeFullVocabCatalog();
    const report = validateVocabCatalog(sets, words);

    expect(report.ok).toBe(true);
    expect(report.errors).toEqual([]);
    expect(report.stats.totalSets).toBe(25);
    expect(report.stats.totalWords).toBe(500);
    expect(report.stats.uniqueWords).toBe(500);
    expect(() => VocabSetSchema.parse(sets[0])).not.toThrow();
    expect(() => VocabWordSchema.parse(words[0])).not.toThrow();
  });

  it('fails when set count != 25, word count != 500, or a set has != 20 words', () => {
    const { sets, words } = makeFullVocabCatalog();
    const report = validateVocabCatalog(sets.slice(0, 24), words.slice(0, 499));

    expect(report.ok).toBe(false);
    expect(report.errors.some((e) => /25/.test(e))).toBe(true);
    expect(report.errors.some((e) => /500/.test(e))).toBe(true);
    expect(report.errors.some((e) => /unknown setId/i.test(e))).toBe(true);

    // 25 sets & 500 words, but set-01 has 19 words and set-02 has 21 words
    const unbalanced = makeFullVocabCatalog();
    unbalanced.words[0] = { ...unbalanced.words[0]!, setId: unbalanced.sets[1]!.id };
    const unbalancedReport = validateVocabCatalog(unbalanced.sets, unbalanced.words);
    expect(unbalancedReport.ok).toBe(false);
    expect(unbalancedReport.errors.some((e) => /set-01.*20 words.*19/i.test(e))).toBe(true);
    expect(unbalancedReport.errors.some((e) => /set-02.*20 words.*21/i.test(e))).toBe(true);
  });

  it('fails when duplicate normalized English words exist across sets', () => {
    const { sets, words } = makeFullVocabCatalog();
    words[45] = { ...words[45]!, word: '  WORD1  ' };

    const report = validateVocabCatalog(sets, words);
    expect(report.ok).toBe(false);
    expect(report.errors.some((e) => /duplicate.*word/i.test(e))).toBe(true);
  });

  it('fails when Turkish meaning or example sentences are empty', () => {
    const { sets, words } = makeFullVocabCatalog();
    words[10] = {
      ...words[10]!,
      turkish: '  ',
      exampleEn: '',
      exampleTr: ' ',
    };

    const report = validateVocabCatalog(sets, words);
    expect(report.ok).toBe(false);
    expect(report.errors.some((e) => /turkish/i.test(e))).toBe(true);
    expect(report.errors.some((e) => /exampleEn/i.test(e))).toBe(true);
    expect(report.errors.some((e) => /exampleTr/i.test(e))).toBe(true);
  });
});

describe('Reading catalog validator', () => {
  it('passes for 24 passages (12 A1: 60-110 words, 12 A2: 110-180 words) across 6 themes', () => {
    const passages = makeFullReadingCatalog();
    const report = validateReadingCatalog(passages);

    expect(report.ok).toBe(true);
    expect(report.errors).toEqual([]);
    expect(report.stats.totalPassages).toBe(24);
    expect(report.stats.a1Passages).toBe(12);
    expect(report.stats.a2Passages).toBe(12);
    expect(report.stats.themesCovered).toBe(6);
    expect(() => ReadingPassageSchema.parse(passages[0])).not.toThrow();
  });

  it('fails when passage count != 24 or A1/A2 word counts are out of band', () => {
    const passages = makeFullReadingCatalog();
    // Too short for A1 (< 60 words)
    passages[0] = {
      ...passages[0]!,
      sentences: [
        'Mochi is a gentle kitten in a sunny garden.',
        'She sleeps in a warm basket.',
        'Luna loves Mochi.',
      ],
    };
    // Too long for A2 (> 180 words)
    passages[12] = {
      ...passages[12]!,
      sentences: makeReadingSentences(195),
    };

    const report = validateReadingCatalog(passages);
    expect(report.ok).toBe(false);
    expect(report.errors.some((e) => /60.*110|word count/i.test(e))).toBe(true);
    expect(report.errors.some((e) => /110.*180|word count/i.test(e))).toBe(true);

    const shortReport = validateReadingCatalog(passages.slice(0, 23));
    expect(shortReport.ok).toBe(false);
    expect(shortReport.errors.some((e) => /24/.test(e))).toBe(true);
  });

  it('fails when glossary word is missing from passage text or question correctIndex is out of bounds', () => {
    const passages = makeFullReadingCatalog();
    passages[2] = {
      ...passages[2]!,
      glossary: [
        { word: 'astronaut', turkish: 'astronot' },
        ...passages[2]!.glossary.slice(1),
      ],
      questions: [
        {
          ...passages[2]!.questions[0]!,
          correctIndex: 9,
        },
        ...passages[2]!.questions.slice(1),
      ],
    };

    const report = validateReadingCatalog(passages);
    expect(report.ok).toBe(false);
    expect(report.errors.some((e) => /astronaut/i.test(e))).toBe(true);
    expect(report.errors.some((e) => /correctIndex/i.test(e))).toBe(true);
  });
});

describe('Speaking catalog validator', () => {
  it('passes for 20 progressive speaking ladders (100 rungs)', () => {
    const ladders = makeFullSpeakingCatalog();
    const report = validateSpeakingCatalog(ladders);

    expect(report.ok).toBe(true);
    expect(report.errors).toEqual([]);
    expect(report.stats.totalLadders).toBe(20);
    expect(report.stats.totalRungs).toBe(100);
    expect(() => SpeakingLadderSchema.parse(ladders[0])).not.toThrow();
  });

  it('fails when ladder count != 20 or rung escalation sequence / levels are broken', () => {
    const ladders = makeFullSpeakingCatalog();
    // Break rung 2 questionType & rung 4 level
    const brokenRungs = [...ladders[0]!.rungs] as [
      SpeakingRung,
      SpeakingRung,
      SpeakingRung,
      SpeakingRung,
      SpeakingRung,
    ];
    brokenRungs[1] = { ...brokenRungs[1], questionType: 'why_how' };
    brokenRungs[3] = { ...brokenRungs[3], level: 'A1' };
    ladders[0] = { ...ladders[0]!, rungs: brokenRungs };

    const report = validateSpeakingCatalog(ladders);
    expect(report.ok).toBe(false);
    expect(report.errors.some((e) => /what_which/i.test(e))).toBe(true);
    expect(report.errors.some((e) => /A2/i.test(e))).toBe(true);

    const shortReport = validateSpeakingCatalog(ladders.slice(0, 19));
    expect(shortReport.ok).toBe(false);
    expect(shortReport.errors.some((e) => /20/.test(e))).toBe(true);
  });
});

describe('Gamification catalog validator', () => {
  it('passes for >=48 stickers, all 6 shop slots, 24 brain breaks, and 6 increasing ranks', () => {
    const catalog = makeFullGamificationCatalog();
    const report = validateGamificationCatalog(catalog);

    expect(report.ok).toBe(true);
    expect(report.errors).toEqual([]);
    expect(report.stats.stickers).toBe(48);
    expect(report.stats.brainBreaks).toBe(24);
    expect(report.stats.ranks).toBe(6);
    expect(() => StickerItemSchema.parse(catalog.stickers[0])).not.toThrow();
    expect(() => ShopItemSchema.parse(catalog.shopItems[0])).not.toThrow();
    expect(() => BrainBreakActivitySchema.parse(catalog.brainBreaks[0])).not.toThrow();
    expect(() => ExplorerRankSchema.parse(catalog.ranks[0])).not.toThrow();
  });

  it('fails when stickers < 48, brain breaks != 24, shop price <= 0, or rank minXp is not strictly increasing', () => {
    const catalog = makeFullGamificationCatalog();
    const broken: GamificationCatalog = {
      stickers: catalog.stickers.slice(0, 40),
      shopItems: [
        { ...catalog.shopItems[0]!, priceStars: 0 },
        ...catalog.shopItems.slice(1).filter((item) => item.slot !== 'pet'),
      ],
      brainBreaks: [
        { ...catalog.brainBreaks[0]!, seconds: 5 },
        ...catalog.brainBreaks.slice(1, 20),
      ],
      ranks: catalog.ranks.map((r, i) => (i === 3 ? { ...r, minXp: 200 } : r)),
    };

    const report = validateGamificationCatalog(broken);
    expect(report.ok).toBe(false);
    expect(report.errors.some((e) => /48/.test(e))).toBe(true);
    expect(report.errors.some((e) => /priceStars/i.test(e))).toBe(true);
    expect(report.errors.some((e) => /pet/i.test(e))).toBe(true);
    expect(report.errors.some((e) => /24/.test(e))).toBe(true);
    expect(report.errors.some((e) => /minXp/i.test(e))).toBe(true);
  });
});
