import { relations } from 'drizzle-orm';
import {
  boolean,
  date,
  doublePrecision,
  index,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';
import { bytea } from './custom-types';

// 1. users
export const users = pgTable('users', {
  id: uuid('id').defaultRandom().primaryKey(),
  email: text('email').notNull().unique(),
  passwordHash: text('password_hash').notNull(),
  role: text('role', { enum: ['teacher', 'parent'] }).notNull(),
  displayName: text('display_name').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

// 2. students (declared before sessions so sessions can reference students.id cleanly)
export const students = pgTable('students', {
  id: uuid('id').defaultRandom().primaryKey(),
  displayName: text('display_name').notNull(),
  studentCode: text('student_code').notNull().unique(),
  pinHash: text('pin_hash').notNull(),
  avatarConfigJson: jsonb('avatar_config_json').$type<Record<string, unknown>>().default({}).notNull(),
  roomConfigJson: jsonb('room_config_json').$type<Record<string, unknown>>().default({}).notNull(),
  starsBalance: integer('stars_balance').default(0).notNull(),
  totalStarsEarned: integer('total_stars_earned').default(0).notNull(),
  xp: integer('xp').default(0).notNull(),
  streakDays: integer('streak_days').default(0).notNull(),
  streakFreezeAvailable: boolean('streak_freeze_available').default(true).notNull(),
  streakFreezeRefreshedAt: timestamp('streak_freeze_refreshed_at', { withTimezone: true }),
  lastActiveDate: date('last_active_date'),
  turkishHelpDefault: boolean('turkish_help_default').default(true).notNull(),
  preferredVoice: text('preferred_voice', { enum: ['female', 'male'] }).default('female').notNull(),
  preferredRate: doublePrecision('preferred_rate').default(0.9).notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

// 3. sessions
export const sessions = pgTable(
  'sessions',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    tokenHash: text('token_hash').notNull().unique(),
    userId: uuid('user_id').references(() => users.id, { onDelete: 'cascade' }),
    studentId: uuid('student_id').references(() => students.id, { onDelete: 'cascade' }),
    actorType: text('actor_type', { enum: ['adult', 'student'] }).notNull(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index('sessions_user_id_idx').on(table.userId),
    index('sessions_student_id_idx').on(table.studentId),
    index('sessions_expires_at_idx').on(table.expiresAt),
  ],
);

// 4. student_guardians
export const studentGuardians = pgTable(
  'student_guardians',
  {
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    studentId: uuid('student_id')
      .notNull()
      .references(() => students.id, { onDelete: 'cascade' }),
    relationship: text('relationship', { enum: ['teacher', 'parent'] }).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [primaryKey({ columns: [table.userId, table.studentId] })],
);

export const studentCourseEnrollments = pgTable(
  'student_course_enrollments',
  {
    studentId: uuid('student_id').notNull().references(() => students.id, { onDelete: 'cascade' }),
    courseId: text('course_id').notNull(),
    enrolledByUserId: uuid('enrolled_by_user_id').references(() => users.id, { onDelete: 'set null' }),
    enrolledAt: timestamp('enrolled_at', { withTimezone: true }).defaultNow().notNull(),
  },
  table => [primaryKey({ columns: [table.studentId, table.courseId] })],
);

// 5. invite_codes
export const inviteCodes = pgTable('invite_codes', {
  code: text('code').primaryKey(),
  createdByUserId: uuid('created_by_user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  studentId: uuid('student_id').references(() => students.id, { onDelete: 'set null' }),
  role: text('role', { enum: ['parent', 'teacher'] }).notNull(),
  expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
  usedAt: timestamp('used_at', { withTimezone: true }),
});

// 6. device_pairing_tokens
export const devicePairingTokens = pgTable('device_pairing_tokens', {
  tokenHash: text('token_hash').primaryKey(),
  studentId: uuid('student_id')
    .notNull()
    .references(() => students.id, { onDelete: 'cascade' }),
  createdByUserId: uuid('created_by_user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
  usedAt: timestamp('used_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

// 7. topic_progress
export const topicProgress = pgTable(
  'topic_progress',
  {
    studentId: uuid('student_id')
      .notNull()
      .references(() => students.id, { onDelete: 'cascade' }),
    courseId: text('course_id').default('luna-a1-a2').notNull(),
    topicType: text('topic_type').notNull(),
    topicId: text('topic_id').notNull(),
    status: text('status', { enum: ['not_started', 'in_progress', 'completed'] })
      .default('not_started')
      .notNull(),
    crowns: integer('crowns').default(0).notNull(),
    bestScore: integer('best_score').default(0).notNull(),
    attempts: integer('attempts').default(0).notNull(),
    completedAt: timestamp('completed_at', { withTimezone: true }),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [primaryKey({ columns: [table.studentId, table.courseId, table.topicType, table.topicId] })],
);

// 8. attempt_events
export const attemptEvents = pgTable(
  'attempt_events',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    studentId: uuid('student_id')
      .notNull()
      .references(() => students.id, { onDelete: 'cascade' }),
    courseId: text('course_id').default('luna-a1-a2').notNull(),
    clientEventId: text('client_event_id').notNull(),
    topicType: text('topic_type').notNull(),
    topicId: text('topic_id').notNull(),
    questionId: text('question_id').notNull(),
    promptText: text('prompt_text').notNull(),
    expectedAnswer: text('expected_answer').notNull(),
    chosenAnswer: text('chosen_answer').notNull(),
    wasCorrect: boolean('was_correct').notNull(),
    answeredAt: timestamp('answered_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex('attempt_events_student_client_event_idx').on(
      table.studentId,
      table.courseId,
      table.clientEventId,
    ),
    index('attempt_events_student_answered_idx').on(table.studentId, table.answeredAt),
  ],
);

// 9. vocab_srs
export const vocabSrs = pgTable(
  'vocab_srs',
  {
    studentId: uuid('student_id')
      .notNull()
      .references(() => students.id, { onDelete: 'cascade' }),
    courseId: text('course_id').default('luna-a1-a2').notNull(),
    wordId: text('word_id').notNull(),
    box: integer('box').default(1).notNull(),
    correctCount: integer('correct_count').default(0).notNull(),
    wrongCount: integer('wrong_count').default(0).notNull(),
    nextReviewAt: timestamp('next_review_at', { withTimezone: true }).defaultNow().notNull(),
    lastReviewedAt: timestamp('last_reviewed_at', { withTimezone: true }),
  },
  (table) => [primaryKey({ columns: [table.studentId, table.courseId, table.wordId] })],
);

// 10. speaking_recordings
export const speakingRecordings = pgTable(
  'speaking_recordings',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    studentId: uuid('student_id')
      .notNull()
      .references(() => students.id, { onDelete: 'cascade' }),
    courseId: text('course_id').default('luna-a1-a2').notNull(),
    clientRecordingId: text('client_recording_id'),
    ladderId: text('ladder_id').notNull(),
    rungIndex: integer('rung_index').notNull(),
    promptText: text('prompt_text').notNull(),
    mimeType: text('mime_type').notNull(),
    durationMs: integer('duration_ms').notNull(),
    sizeBytes: integer('size_bytes').notNull(),
    transcriptPreview: text('transcript_preview'),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    audioDeletedAt: timestamp('audio_deleted_at', { withTimezone: true }),
    adultFeedbackNote: text('adult_feedback_note'),
    adultSticker: text('adult_sticker'),
    bonusStarsAwarded: integer('bonus_stars_awarded').default(0).notNull(),
    feedbackSeenByStudent: boolean('feedback_seen_by_student').default(false).notNull(),
    reviewedByUserId: uuid('reviewed_by_user_id').references(() => users.id, {
      onDelete: 'set null',
    }),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    reviewedAt: timestamp('reviewed_at', { withTimezone: true }),
  },
  (table) => [
    index('speaking_recordings_student_created_idx').on(table.studentId, table.createdAt),
    index('speaking_recordings_expires_at_idx').on(table.expiresAt),
    uniqueIndex('speaking_recordings_client_id_idx').on(table.studentId, table.courseId, table.clientRecordingId),
  ],
);

// 11. speaking_audio_blobs
export const speakingAudioBlobs = pgTable('speaking_audio_blobs', {
  recordingId: uuid('recording_id')
    .primaryKey()
    .references(() => speakingRecordings.id, { onDelete: 'cascade' }),
  audioData: bytea('audio_data').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

// 12. reading_reflections
export const readingReflections = pgTable(
  'reading_reflections',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    studentId: uuid('student_id')
      .notNull()
      .references(() => students.id, { onDelete: 'cascade' }),
    courseId: text('course_id').default('luna-a1-a2').notNull(),
    passageId: text('passage_id').notNull(),
    responseText: text('response_text').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index('reading_reflections_student_idx').on(table.studentId)],
);

// 13. student_unlocks
export const studentUnlocks = pgTable(
  'student_unlocks',
  {
    studentId: uuid('student_id')
      .notNull()
      .references(() => students.id, { onDelete: 'cascade' }),
    itemType: text('item_type', { enum: ['sticker', 'shop_item'] }).notNull(),
    itemId: text('item_id').notNull(),
    unlockedAt: timestamp('unlocked_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [primaryKey({ columns: [table.studentId, table.itemType, table.itemId] })],
);

// 14. assignments
export const assignments = pgTable(
  'assignments',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    studentId: uuid('student_id')
      .notNull()
      .references(() => students.id, { onDelete: 'cascade' }),
    courseId: text('course_id').default('luna-a1-a2').notNull(),
    assignedByUserId: uuid('assigned_by_user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    topicType: text('topic_type').notNull(),
    topicId: text('topic_id').notNull(),
    note: text('note'),
    dueDate: timestamp('due_date', { withTimezone: true }),
    completedAt: timestamp('completed_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index('assignments_student_idx').on(table.studentId)],
);

// 15. reward_milestones
export const rewardMilestones = pgTable(
  'reward_milestones',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    studentId: uuid('student_id')
      .notNull()
      .references(() => students.id, { onDelete: 'cascade' }),
    createdByUserId: uuid('created_by_user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    title: text('title').notNull(),
    targetStars: integer('target_stars').notNull(),
    claimedAt: timestamp('claimed_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index('reward_milestones_student_idx').on(table.studentId)],
);

// ── Drizzle Relations ──

export const usersRelations = relations(users, ({ many }) => ({
  sessions: many(sessions),
  guardianships: many(studentGuardians),
  createdInvites: many(inviteCodes),
  createdPairingTokens: many(devicePairingTokens),
  reviewedRecordings: many(speakingRecordings),
  assignedTopics: many(assignments),
  createdMilestones: many(rewardMilestones),
}));

export const studentsRelations = relations(students, ({ many }) => ({
  sessions: many(sessions),
  guardians: many(studentGuardians),
  pairingTokens: many(devicePairingTokens),
  topicProgress: many(topicProgress),
  attemptEvents: many(attemptEvents),
  vocabSrs: many(vocabSrs),
  speakingRecordings: many(speakingRecordings),
  readingReflections: many(readingReflections),
  unlocks: many(studentUnlocks),
  assignments: many(assignments),
  rewardMilestones: many(rewardMilestones),
}));

export const sessionsRelations = relations(sessions, ({ one }) => ({
  user: one(users, {
    fields: [sessions.userId],
    references: [users.id],
  }),
  student: one(students, {
    fields: [sessions.studentId],
    references: [students.id],
  }),
}));

export const studentGuardiansRelations = relations(studentGuardians, ({ one }) => ({
  user: one(users, {
    fields: [studentGuardians.userId],
    references: [users.id],
  }),
  student: one(students, {
    fields: [studentGuardians.studentId],
    references: [students.id],
  }),
}));

export const speakingRecordingsRelations = relations(speakingRecordings, ({ one }) => ({
  student: one(students, {
    fields: [speakingRecordings.studentId],
    references: [students.id],
  }),
  reviewer: one(users, {
    fields: [speakingRecordings.reviewedByUserId],
    references: [users.id],
  }),
  audioBlob: one(speakingAudioBlobs, {
    fields: [speakingRecordings.id],
    references: [speakingAudioBlobs.recordingId],
  }),
}));

export const speakingAudioBlobsRelations = relations(speakingAudioBlobs, ({ one }) => ({
  recording: one(speakingRecordings, {
    fields: [speakingAudioBlobs.recordingId],
    references: [speakingRecordings.id],
  }),
}));
