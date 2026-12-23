import { pgTable, serial, varchar, text, timestamp, integer, boolean, uniqueIndex } from "drizzle-orm/pg-core"

export const wordEntries = pgTable("word_entries", {
  id: serial("id").primaryKey(),
  profile: varchar("profile", { length: 20 }).notNull(),
  assignmentDate: varchar("assignment_date", { length: 20 }).notNull(),
  subject: varchar("subject", { length: 20 }).default("단어").notNull(),
  word: varchar("word", { length: 100 }).notNull(),
  meaning: varchar("meaning", { length: 200 }).notNull(),
  example: text("example"),
  wrongCount: integer("wrong_count").default(0).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
})

export type WordEntry = typeof wordEntries.$inferSelect
export type NewWordEntry = typeof wordEntries.$inferInsert

// 단어학습 문제 풀이 기록 (몬스터 디펜스 자격 조건: 오늘 10개 이상)
export const quizAttempts = pgTable("quiz_attempts", {
  id: serial("id").primaryKey(),
  profile: varchar("profile", { length: 20 }).notNull(),
  wordEntryId: integer("word_entry_id"),
  isCorrect: boolean("is_correct").notNull(),
  answeredAt: timestamp("answered_at").defaultNow().notNull(),
})

// 영단어 몬스터 디펜스 하루 판수 (최대 3판)
export const wordDefenseDailyPlays = pgTable("word_defense_daily_plays", {
  id: serial("id").primaryKey(),
  profile: varchar("profile", { length: 20 }).notNull(),
  playDate: varchar("play_date", { length: 10 }).notNull(),
  playsUsed: integer("plays_used").default(0).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
}, (table) => ({
  profileDateUnique: uniqueIndex("word_defense_daily_plays_profile_date_unique").on(table.profile, table.playDate),
}))
