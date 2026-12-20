import { boolean, date, index, integer, pgTable, primaryKey, varchar, json, timestamp } from "drizzle-orm/pg-core";


export const usersTable = pgTable("users", {
  id: integer().primaryKey().generatedAlwaysAsIdentity(),
  name: varchar({ length: 255 }).notNull(),
  email: varchar({ length: 255 }).notNull().unique(),
  subscription: varchar(),
});

export const coursesTable = pgTable("courses", {
  id: integer().primaryKey().generatedAlwaysAsIdentity(),
   cid: varchar().notNull().unique(),
  course_name: varchar(),
  course_description: varchar(),
  chapters_number: integer().notNull(),
  include_videos: boolean().default(false),
  difficulty: varchar().default("semester"),
  category: varchar(),
  courseJson:json(),
  bannerImageUrl:varchar().default(''),
  courseContent:json().default({}),
  // Null while the course belongs to a guest; set when they sign in and claim it.
  userEmail: varchar("userEmail").references(() => usersTable.email),
  // Anonymous creator (see lib/owner.js). Cleared once the course is claimed.
  guestId: varchar("guestId"),
    isSemesterCourse: boolean().default(false),
}, (table) => [index("courses_guest_id_idx").on(table.guestId)]);


export const enrollCourseTable = pgTable("enrollCourse",{
  id:integer().primaryKey().generatedAlwaysAsIdentity(),
  courseId: integer("courseId").references(() => coursesTable.id),
  userEmail: varchar("userEmail").references(() => usersTable.email),
  completedChapters:json(),
})

// Generated quizzes, cached per course/chapter/topic so the same topic is not
// re-generated for every learner who opens it. Not user-scoped: the questions
// are about the material, so everyone studying that topic gets the same quiz.
export const quizTable = pgTable("quiz", {
  id: integer().primaryKey().generatedAlwaysAsIdentity(),
  courseCid: varchar("courseCid").notNull(),
  chapterIndex: integer("chapterIndex").notNull(),
  topicIndex: integer("topicIndex").notNull(),
  topicName: varchar("topicName"),
  chapterName: varchar("chapterName"),
  questions: json().notNull(),
  createdAt: timestamp("createdAt").defaultNow(),
});

// Videos a learner has saved to come back to, pinned to the exact course,
// chapter and topic they were studying when they saved it.
export const savedVideoTable = pgTable("savedVideo", {
  id: integer().primaryKey().generatedAlwaysAsIdentity(),
  userEmail: varchar("userEmail").references(() => usersTable.email).notNull(),
  courseCid: varchar("courseCid").notNull(),
  chapterIndex: integer("chapterIndex").notNull(),
  topicIndex: integer("topicIndex").notNull(),
  topicName: varchar("topicName"),
  videoId: varchar("videoId").notNull(),
  videoTitle: varchar("videoTitle"),
  channelTitle: varchar("channelTitle"),
  // Playback position in seconds, so "resume where I stopped" works.
  resumeSeconds: integer("resumeSeconds").default(0),
  note: varchar("note"),
  watched: boolean().default(false),
  createdAt: timestamp("createdAt").defaultNow(),
});

// One row per finished quiz, for the scores on the profile page.
export const quizAttemptTable = pgTable("quizAttempt", {
  id: integer().primaryKey().generatedAlwaysAsIdentity(),
  userEmail: varchar("userEmail").references(() => usersTable.email, { onDelete: "cascade" }).notNull(),
  courseCid: varchar("courseCid").notNull(),
  chapterIndex: integer("chapterIndex").notNull(),
  topicIndex: integer("topicIndex").notNull(),
  topicName: varchar("topicName"),
  score: integer().notNull(),
  total: integer().notNull(),
  createdAt: timestamp("createdAt").defaultNow(),
}, (table) => [index("quiz_attempt_user_idx").on(table.userEmail)]);

// One row per day a learner finished a chapter or a quiz, for streaks. `day` is
// in the learner's own time zone (see lib/streak.js).
export const activityTable = pgTable("activity", {
  userEmail: varchar("userEmail").references(() => usersTable.email, { onDelete: "cascade" }).notNull(),
  day: date({ mode: "string" }).notNull(),
  count: integer().notNull().default(1),
}, (table) => [primaryKey({ columns: [table.userEmail, table.day] })]);

// Used to fill in the create-course form and shape new courses.
export const learningPreferenceTable = pgTable("learningPreference", {
  userEmail: varchar("userEmail").primaryKey().references(() => usersTable.email, { onDelete: "cascade" }),
  goal: varchar(),
  level: varchar(),
  language: varchar(),
  updatedAt: timestamp("updatedAt").defaultNow(),
});
