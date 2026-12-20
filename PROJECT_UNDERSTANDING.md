# PromptEdu: Project Understanding

This file describes what the code does today. It was rewritten from the source in `app/`, `lib/`, `config/`, `contexts/`, `middleware.js` and `package.json`. Anything not confirmed in the code is marked **TODO: confirm**.

Live site: https://prompt-edu.vercel.app

---

## 1. Overview

PromptEdu turns a topic into a course. A signed-in user enters a course name, description, number of chapters, difficulty and category. A Groq-hosted LLM (through LangChain) writes the course layout: chapters and topics. A second step writes the lesson text for each chapter in Markdown, and attaches YouTube videos for each chapter. Users enroll in a course, read it chapter by chapter, mark chapters complete, take a 10-question quiz on any topic, and save YouTube videos with a resume time and a note.

## 2. Tech stack (from `package.json`)

| Area | Library / service | Where it is used |
|---|---|---|
| Framework | Next.js 15.3.6 (App Router, Turbopack), React 19.1.0 | whole app |
| Language | JavaScript / JSX; `jsconfig.json` gives the `@/` alias | whole app |
| Styling | Tailwind CSS 4, `tw-animate-css`, `class-variance-authority`, `tailwind-merge` | `app/globals.css`, `lib/utils.js` |
| UI primitives | Radix UI (shadcn layout in `components/ui/`), `lucide-react` icons, `sonner` toasts | `components/ui/*` |
| Auth | Clerk (`@clerk/nextjs`) | `middleware.js`, `app/(auth)/*`, all API routes |
| Database | Neon Postgres (`@neondatabase/serverless`) + Drizzle ORM | `config/db.jsx`, `config/schema.js`, `drizzle.config.js` |
| LLM | Groq through `@langchain/groq` (`ChatGroq`) | `lib/llm.js` |
| JSON repair | `jsonrepair` | `lib/llm.js` |
| Videos | YouTube Data API v3 (plain `fetch`), `react-youtube` player | `lib/courseGeneration.js`, `app/api/youtube-video`, `app/youtube/[topic]` |
| Banner images | Tavily search API (`include_images: true`) | `lib/bannerImage.js` |
| Lesson rendering | `react-markdown`, `remark-gfm`, `rehype-raw`, `react-syntax-highlighter` (PrismLight) | `app/course/_components/LessonContent.jsx` |
| IDs | `uuid` (v4) for course `cid` | `AddNewCourseDialog.jsx`, `SemesterCourseForm.jsx` |

Installed but **not imported anywhere** in app code: `@google/genai`, `openai`, `mime`. `next-themes` is imported only by `components/ui/sonner.jsx`, which is itself unused (`app/layout.js` imports `Toaster` from `sonner` directly). `dotenv` is used only by `scripts/backfill-banners.mjs`.

## 3. Environment variables (names only)

Read by the code:

| Name | Used in | Required |
|---|---|---|
| `DATABASE_URL` | `config/db.jsx`, `drizzle.config.js`, `scripts/backfill-banners.mjs` | yes |
| `GROQ_API_KEY` | `lib/llm.js` (`getApiKey()` trims quotes/whitespace and checks it starts with `gsk_`) | yes |
| `GROQ_MODEL` | `lib/llm.js`, overrides the first model in the chain | no (default `openai/gpt-oss-120b`) |
| `YOUTUBE_API_KEY` | `lib/courseGeneration.js`, `app/api/youtube-video/route.js` | yes for videos |
| `TAVILY_API_KEY` | `lib/bannerImage.js` | no (banner is skipped if missing) |
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY` | read by the Clerk SDK, not by app code | yes |
| `NEXT_PUBLIC_CLERK_SIGN_IN_URL`, `NEXT_PUBLIC_CLERK_SIGN_UP_URL`, `NEXT_PUBLIC_CLERK_SIGN_IN_FALLBACK_REDIRECT_URL`, `NEXT_PUBLIC_CLERK_SIGN_UP_FALLBACK_REDIRECT_URL` | read by the Clerk SDK | recommended |
| `OLLAMA_URL` | only inside commented-out code in `generate-course-layout/route.js` | no |

The local `.env` also defines `GEMINI_API_KEY`, `OPENAI_API_KEY` and `NEXT_PUBLIC_DATABASE_URL`. No code reads them. `NEXT_PUBLIC_DATABASE_URL` is risky: the `NEXT_PUBLIC_` prefix means Next.js would put it in the browser bundle if any client code ever referenced it. It should be deleted.

## 4. Folder structure

```
app/
  (auth)/sign-in, (auth)/sign-up   Clerk <SignIn/> and <SignUp/> pages
  _components/                     landing page parts: LandingNav, CourseBuilderDemo (animated mock), Reveal
  api/                             route handlers (section 6)
  course/[courseId]/               course reader, plus quiz/ and saved/ sub-pages
  course/_components/              ChapterContent, ChapterListSidebar, LessonContent, courseContent.js helpers
  workspace/                       signed-in dashboard (sidebar + header layout)
  youtube/[topic]/                 YouTube search page for one topic, with "save video"
  layout.js, page.js, globals.css  root layout and landing page
components/ui/                     shadcn/Radix primitives
config/                            db.jsx (Drizzle + Neon client), schema.js (tables)
contexts/                          UserContext, ThemeContext, SelectedChapterIndex
hooks/use-mobile.js                used by components/ui/sidebar.jsx
lib/                               llm.js, courseGeneration.js, bannerImage.js, formatTime.js, utils.js
scripts/backfill-banners.mjs       one-off script to replace old Pollinations banner URLs with Tavily images
middleware.js                      Clerk route protection
```

## 5. Pages

`middleware.js` makes `/`, `/sign-in(.*)`, `/sign-up(.*)` and the guest pages and APIs public (see section 9.7). **Everything else needs a Clerk session** (`auth.protect()`). The "Login" columns below describe the app before guest mode; section 9.7 lists what changed.

| Route | File | Login | What it does |
|---|---|---|---|
| `/` | `app/page.js` | no | Landing page: hero, animated `CourseBuilderDemo`, "how it works", features, CTA |
| `/sign-in`, `/sign-up` | `app/(auth)/...` | no | Clerk components |
| `/workspace` | `app/workspace/page.jsx` | yes | `WelcomeBanner`, "Continue learning" (`EnrollCourseList`), "Your courses" (`CourseList`) |
| `/workspace/my-learning` | `app/workspace/my-learning/page.jsx` | yes | Enrolled courses with progress |
| `/workspace/explore` | `app/workspace/explore/page.jsx` | yes | Every course in the database, with client-side search by name/description |
| `/workspace/edit-course/[courseId]` | `app/workspace/edit-course/[courseId]/page.jsx` | yes | Course info + chapter/topic timeline + "Generate Content" button |
| `/workspace/view-course/[courseId]` | `app/workspace/view-course/[courseId]/page.jsx` | yes | Same component as edit-course with `viewCourse=true`: shows "Continue Learning" instead of "Generate Content" |
| `/workspace/semester-course` | `app/workspace/semester-course/page.jsx` | yes | Semester course form. **Broken** (calls a missing API) and not linked in the sidebar |
| `/workspace/billings` | `app/workspace/billings/page.jsx` | yes | Clerk `<PricingTable/>`. TODO: confirm Clerk Billing is set up for this app |
| `/workspace/profile` | `app/workspace/profile/page.jsx` | yes | Stats, streak calendar, quiz topics, course progress, learning preferences, data download, account deletion (section 9.8) |
| `/course/[courseId]` | `app/course/[courseId]/page.jsx` | yes | Reader: chapter sidebar, lesson content, progress bar, theme toggle |
| `/course/[courseId]/quiz?chapter=&topic=&topicName=` | `app/course/[courseId]/quiz/page.jsx` (screens in `quiz/_components/`) | yes | 10-question quiz with timer, one progress segment per question, keyboard shortcuts (1–4 / A–D, Enter), a warning before leaving mid-quiz, score ring, review of mistakes, "Retake" and "New questions" |
| `/course/[courseId]/certificate` | `app/course/[courseId]/certificate/page.jsx` | yes | Printable certificate, shown once every chapter is complete |
| `/course/[courseId]/saved?chapter=&topic=&topicName=` | `app/course/[courseId]/saved/page.jsx` | yes | Saved videos for a course / chapter / topic: notes, watched flag, resume link, delete |
| `/youtube/[topic]?courseId=&chapter=&topic=` | `app/youtube/[topic]/page.jsx` | yes | 5 YouTube results with embedded players; "Save to this topic" stores the current playback time |

`[courseId]` in page URLs is always the course's `cid` (a UUID string), not the numeric `id`.

## 6. API routes

All routes are behind Clerk middleware. The "Route check" column says whether the handler also checks the user itself.

| Method + path | Input | Output | Route check |
|---|---|---|---|
| `GET /api/courses` | none | `{ success, data: Course[] }`: the current user's courses, newest first | uses `currentUser()` to filter |
| `GET /api/courses?courseId=<cid>` | query `courseId` | `{ success, data: Course }` | **none**: any signed-in user can read any course |
| `POST /api/generate-course-layout` | body: `{ courseId, course_name, course_description, chapters_number, include_videos, difficulty, category }` | `{ success, courseId }` or `{ success:false, error }` (500) | 401 if no user; in-memory rate limit of 1 request per 20 s per Clerk user id |
| `POST /api/generate-course-content` | body: `{ courseLayout, courseTitle, courseId }` | `{ success, CourseContent, courseName, generatedChapters, totalChapters, failedChapters }`; 400 no chapters; 502 all chapters failed | **none** (no `currentUser()` call, no owner check) |
| `POST /api/regenerate-chapters` | body: `{ courseId, chapterIndexes? }` | `{ success, regenerated, attempted, failed }`; 502 if none succeeded | 401 if no user; **no owner check** |
| `POST /api/suggest-description` | body: `{ courseName, difficulty?, category? }` | `{ success, suggestions: string[] }` (always 200, empty on error) | 401 if no user |
| `POST /api/generate-quiz` | body: `{ courseId, chapterIndex, topicIndex, refresh? }` | `{ success, cached, topic, chapterName, questions[] }`; 400/404/502 on errors | 401 if no user |
| `POST /api/enroll-course` | body: `{ courseId }` (numeric `courses.id`) | `{ success, data }` or `{ success:false, data:"Already enrolled" }` | uses current user's email |
| `GET /api/enroll-course` | none | `{ success, data: [{ courses, enrollCourse }] }` for current user | uses current user's email |
| `GET /api/enroll-course?courseId=<cid>` | query `courseId` | same shape, one course | uses current user's email |
| `PUT /api/enroll-course` | body: `{ courseId (numeric), completedChapters: number[], day? }` | `{ success, data }`; completing a chapter counts towards the streak | 401 if no email; scoped to user |
| `DELETE /api/enroll-course` | body: `{ id }` (enrollCourse.id) | `{ success }` | **none**: deletes any enrollment by id |
| `GET /api/saved-videos` | query `courseId?`, `chapter?`, `topic?` | `{ success, data: SavedVideo[] }` newest first | 401; scoped to user |
| `POST /api/saved-videos` | body: `{ courseId, chapterIndex, topicIndex, topicName, videoId, videoTitle, channelTitle, resumeSeconds?, note? }` | `{ success, data }` (upsert) | 401; scoped to user |
| `PATCH /api/saved-videos` | body: `{ id, note?, resumeSeconds?, watched? }` | `{ success, data }` | 401; `WHERE id AND userEmail` |
| `DELETE /api/saved-videos` | body: `{ id }` | `{ success }` | 401; `WHERE id AND userEmail` |
| `GET /api/youtube-video?topic=` | query `topic` | raw YouTube search JSON (5 results) | none (no user data) |
| `GET /api/get-all-courses` | none | `{ success, data: Course[] }`: card fields only, plus `isEnrolled` and `isStarted` for the logged-in user (`lib/enrollments.js`; `GET /api/courses` adds them too) | public |
| `POST /api/user` | none | `{ user, success }` (insert if new) | 401; name and email come from Clerk |
| `GET /api/profile?day=` | query `day` (learner's local date) | `{ success, data: { stats, courses, quiz, streak, activity, preferences } }` | 401; scoped to user |
| `DELETE /api/profile` | body: `{ confirm: "DELETE" }` | `{ success }`; deletes the data, then the Clerk user | 401; scoped to user |
| `GET /api/profile/export` | none | JSON file download | 401; scoped to user |
| `GET`, `PUT /api/profile/preferences` | body (PUT): `{ goal, level, language }` | `{ success, data }` | 401; scoped to user |
| `POST /api/quiz-attempts` | body: `{ courseId, chapterIndex, topicIndex, topicName, score, total, day }` | `{ success }`; 400/404 on bad input | 401; scoped to user |
| `POST /api/mark-topic-complete` | body: `{ enrollCourseId, chapterIndex, topicId }` | message | **Broken and unused** (section 10) |

**Missing route:** `POST /api/semester-course-layout` is called by `app/workspace/_components/SemesterCourseForm.jsx` but no `app/api/semester-course-layout/route.js` exists. It returns 404.

`maxDuration` (Vercel function timeout): 60 s for `generate-course-content`, `regenerate-chapters`, `generate-quiz`; 30 s for `suggest-description`; default for the rest.

## 7. Database (`config/schema.js`)

There is no migrations folder in the repo. Tables are created from the schema, most likely with `npx drizzle-kit push` (TODO: confirm how the production database was created).

### `users`
| Column | Type | Notes |
|---|---|---|
| `id` | integer identity | PK |
| `name` | varchar(255) | not null |
| `email` | varchar(255) | not null, **unique** |
| `subscription` | varchar | never read or written by code |

### `courses`
| Column | Type | Notes |
|---|---|---|
| `id` | integer identity | PK, used by `enrollCourse.courseId` |
| `cid` | varchar | not null, **unique**; UUID made in the browser; used in every URL |
| `course_name`, `course_description`, `category` | varchar | from the form |
| `chapters_number` | integer | not null |
| `include_videos` | boolean | default false; **stored but ignored** (videos are always fetched) |
| `difficulty` | varchar | default `"semester"` |
| `courseJson` | json | LLM layout: `{ course: { course_name, course_description, category, difficulty, include_videos, chapters_number, chapters: [{ chapterName, duration, topics: string[] }] } }` |
| `bannerImageUrl` | varchar | default `''`; Tavily image URL |
| `courseContent` | json | default `{}`; after generation an array, one entry per chapter: `{ YoutubeVideo: [{ videoId, title }], courseData: { chapterName, topics: [{ topic, content }] } }` |
| `userEmail` | varchar | not null, FK → `users.email` |
| `isSemesterCourse` | boolean | default false; only set by the missing semester route |

### `enrollCourse`
| Column | Type | Notes |
|---|---|---|
| `id` | integer identity | PK |
| `courseId` | integer | FK → `courses.id` |
| `userEmail` | varchar | FK → `users.email` |
| `completedChapters` | json | array of chapter indexes, e.g. `[0, 2]` |

### `quiz`
| Column | Type | Notes |
|---|---|---|
| `id` | integer identity | PK |
| `courseCid` | varchar | not null; matches `courses.cid` but **no FK** |
| `chapterIndex`, `topicIndex` | integer | not null |
| `topicName`, `chapterName` | varchar | |
| `questions` | json | `[{ question, options[4], correctIndex, explanation }]` |
| `createdAt` | timestamp | default now |

### `savedVideo`
| Column | Type | Notes |
|---|---|---|
| `id` | integer identity | PK |
| `userEmail` | varchar | not null, FK → `users.email` |
| `courseCid` | varchar | not null, no FK |
| `chapterIndex`, `topicIndex` | integer | not null |
| `topicName`, `videoId`, `videoTitle`, `channelTitle`, `note` | varchar | `videoId` not null |
| `resumeSeconds` | integer | default 0 |
| `watched` | boolean | default false |
| `createdAt` | timestamp | default now |

### `quizAttempt`, `activity`, `learningPreference`

Added for the profile page (`scripts/sql/profile.sql`). `quizAttempt` has one row per finished quiz. `activity` has one row per learner per day, with how many chapters and quizzes they finished. `learningPreference` has one row per learner: goal, level, language. All three are deleted with the `users` row.

### How they connect

```
users.email ──< courses.userEmail          (a user creates many courses)
users.email ──< enrollCourse.userEmail     (a user has many enrollments)
courses.id  ──< enrollCourse.courseId      (a course has many enrollments)
users.email ──< savedVideo.userEmail
courses.cid ─ ─< quiz.courseCid            (by value only, no FK)
courses.cid ─ ─< savedVideo.courseCid      (by value only, no FK)
```

Users are keyed by email, not by Clerk user id. `contexts/UserContext.jsx` calls `POST api/user` on every page load with a signed-in user to make sure a `users` row exists, because the `courses` FK needs it.

**Missing unique constraints:** `generate-quiz` uses `onConflictDoUpdate` on `(courseCid, chapterIndex, topicIndex)` and `saved-videos` POST uses it on `(userEmail, courseCid, chapterIndex, topicIndex, videoId)`. Postgres needs a unique index on exactly those columns for `ON CONFLICT` to work, and `config/schema.js` does not define either. If the database matches the schema, then (a) quiz caching fails silently (the error is caught and logged, so a new quiz is generated each time), and (b) saving a video returns 500. The comment in `saved-videos/route.js` says "The unique index means…", so the index may have been added by hand in the database. **TODO: confirm** in Neon whether these indexes exist; if they do, add them to `schema.js`.

## 8. Full flow: from typing a topic to reading the course

1. **Open the dialog.** "Create a course" (`WelcomeBanner.jsx`, `AppSidebar.jsx` or `CourseList.jsx`) opens `app/workspace/_components/AddNewCourseDialog.jsx`. The form state includes a new `courseId = uuidv4()`.
2. **Description suggestions.** After the user types a course name of 3+ characters and stops for 700 ms, the dialog calls `POST /api/suggest-description`. The route asks the LLM for `{ suggestions: [3 strings] }`. Earlier requests are cancelled with an `AbortController`. Clicking a suggestion fills the description.
3. **Generate the layout.** Submit sends the form to `POST /api/generate-course-layout` (`app/api/generate-course-layout/route.js`):
   - `currentUser()`; 401 if not signed in.
   - `rateLimit(user.id)`: a module-level `Map` rejects a second request within 20 s.
   - `invokeLlmJson(PROMPT + JSON.stringify(formData), { throwOnFailure: true })` from `lib/llm.js` returns the course layout JSON.
   - `findBannerImage({ courseName, category })` from `lib/bannerImage.js` asks Tavily and prefers a URL ending in `.jpg/.png/.webp/.avif`. It returns `null` on any problem.
   - Inserts one `courses` row: form fields + `courseJson` + `userEmail` + `cid` + `bannerImageUrl`.
4. **Review the layout.** The dialog closes and routes to `/workspace/edit-course/<cid>`. `edit-course/[courseId]/page.jsx` loads `GET /api/courses?courseId=<cid>` and shows `CourseInfo.jsx` (name, description, chapters, difficulty, banner) and `ChapterTopicList.jsx` (timeline of chapters and topics).
5. **Generate content.** "Generate Content" in `CourseInfo.jsx` sends `{ courseLayout: courseJson.course, courseTitle, courseId: cid }` to `POST /api/generate-course-content`:
   - `mapWithConcurrency(chapters, 3, …)` from `lib/courseGeneration.js` runs at most **3 chapters at a time**, keeping order.
   - For each chapter, `generateChapter(chapter)` starts `getYoutubeVideos(chapterName)` (4 results) and, at the same time, `invokeLlmJson(CHAPTER_CONTENT_PROMPT + JSON.stringify(chapter))`. The prompt asks for Markdown with five fixed `###` sections per topic: Overview, Key Concepts, How It Works, Example, Key Takeaways.
   - If the model returns no topics, `generateChapter` throws with `error.partial` set to the videos plus an empty placeholder chapter (`emptyChapter()`). The route records the chapter name in `failures` and keeps the placeholder, so chapter indexes stay aligned.
   - If every chapter failed it returns 502 and saves nothing. Otherwise it saves the array to `courses.courseContent` and returns counts. The UI shows a warning toast if some chapters failed, then goes to `/workspace`.
6. **Enroll.** On the dashboard, `CourseCard.jsx` now shows "Enroll" (only when `courseContent` is non-empty). It calls `POST /api/enroll-course` with the numeric `course.id`. The "Continue learning" list re-mounts and shows the course via `EnrolledCourseCard.jsx`.
7. **Read.** `/course/<cid>` (`app/course/[courseId]/page.jsx`) loads `GET /api/enroll-course?courseId=<cid>`. This only returns data if the user is enrolled; otherwise the page shows "No content yet". `courseContent.js` helpers normalise the content. `ChapterListSidebar.jsx` lists chapters and topics; `ChapterContent.jsx` shows the selected chapter (index held in `contexts/SelectedChapterIndex.jsx`). `LessonContent.jsx` renders each topic with `react-markdown` + `remark-gfm` + `rehype-raw` (so older HTML lessons still render) and highlights code with PrismLight in light or dark theme.
8. **Progress.** "Mark complete" / "Mark incomplete" send the full new array to `PUT /api/enroll-course`. After "Mark complete" the reader moves to the next chapter.
9. **Fix failed chapters.** If a chapter has no lesson text, `ChapterContent.jsx` shows "Generate this chapter" and, when several are empty, "Generate all N missing chapters". Both call `POST /api/regenerate-chapters` (section 9.3).
10. **Per topic:** "Videos" goes to `/youtube/<topic>?courseId=&chapter=&topic=`; "Quiz" (shown only if the topic has content) goes to `/course/<cid>/quiz?...`; "Saved (n)" appears when the user has saved videos for that topic.

```mermaid
sequenceDiagram
  participant U as Browser
  participant L as /api/generate-course-layout
  participant C as /api/generate-course-content
  participant G as Groq (lib/llm.js)
  participant T as Tavily
  participant Y as YouTube API
  participant DB as Neon Postgres
  U->>L: form data + cid
  L->>G: layout prompt
  G-->>L: course JSON
  L->>T: banner search
  L->>DB: insert courses row
  U->>C: courseLayout + cid
  loop each chapter, 3 at a time
    C->>Y: search chapterName
    C->>G: chapter prompt
  end
  C->>DB: update courseContent
  U->>DB: enroll, then read /course/cid
```

## 9. Engineering details

### 9.1 `lib/llm.js`

- **Client:** a new `ChatGroq` per call with `temperature: 0.7`, `maxTokens: 6000`, `modelKwargs: { reasoning_effort: "low" }`, and `maxRetries: 0` (LangChain's own retries are off so this file controls them). The comment says the models are reasoning models that returned empty content at the default 2048 token limit.
- **API key:** `getApiKey()` throws a clear error if `GROQ_API_KEY` is missing, strips surrounding quotes and whitespace, and rejects keys that do not start with `gsk_`.
- **Model chain**, best first:
  1. `process.env.GROQ_MODEL` or `openai/gpt-oss-120b`
  2. `openai/gpt-oss-20b`
  3. `qwen/qwen3.8-27b` (TODO: confirm this model id exists on Groq; if not, the 404 branch is hit and the error is thrown since it is the last model)

  The comment explains the reason for the chain: Groq's free tier limits tokens per minute **per model**, so moving to another model gives a fresh budget.
- **Empty output:** if the model returns empty text, `invokeLlm` throws `Model X returned empty content (finish_reason: …)`. That message matches the retry regex, so it is retried.
- **Which errors are retried** (`isRetryable`): status 429, 500, 502, 503, or a message matching `rate limit|quota|overload|unavailable|too many requests|timeout|ECONNRESET|returned empty content`.
- **Retry / fallback order** in `invokeLlm(prompt, { modelIndex, attempt })`:
  1. Model not found (404, "model not found", "decommissioned") and another model exists → next model, same `attempt`.
  2. Retryable and `attempt < 1` → wait about 1–1.4 s and retry the **same** model once.
  3. Still retryable and another model exists → next model with `attempt = 0`.
  4. Last model → exponential backoff `min(1000·2^attempt, 15000) + jitter(0–400ms)`, up to `MAX_RETRIES = 4`.
  5. Otherwise throw.

  Worst case for a constant 429: 2 calls on model 1, 2 on model 2, 5 on model 3 = **9 calls**, about 17 s of waiting plus request time.
- **JSON parsing** (`parseJsonResponse`): trim → remove a leading ```` ```json ```` / ```` ``` ```` and a trailing ```` ``` ```` → keep the text from the first `{` to the last `}` → `JSON.parse` → if that fails, `JSON.parse(jsonrepair(text))` → if that fails, log the raw text and return `{}` (or throw `"AI response was not valid JSON"` when `throwOnFailure` is set). Only `generate-course-layout` uses `throwOnFailure`.
- Bad JSON is **not** retried by `invokeLlm`: an empty `{}` goes back to the caller, which decides (chapter → counts as failed; quiz → 502 if fewer than 4 valid questions; suggestions → empty list).

### 9.2 Parallel chapter generation

`mapWithConcurrency(items, limit, worker)` in `lib/courseGeneration.js` starts `limit` async workers that share a `cursor` and write results by index, so output order matches chapter order. `generate-course-content` uses `limit = 3`; `regenerate-chapters` uses `2`. The comment in the route says firing all chapters at once hit the per-minute limit. The YouTube search for a chapter runs alongside its LLM call, and a YouTube failure returns `[]` and never fails the chapter.

### 9.3 Retrying failed chapters (`/api/regenerate-chapters`)

- Loads the course by `cid`. Uses `courseJson.course.chapters` (the layout) as the source of truth.
- Targets: the `chapterIndexes` from the body (filtered to valid integers in range), or, if none are given, every chapter where `isChapterEmpty()` is true.
- Regenerates with concurrency 2. On failure it keeps what was already saved.
- Merges: copies the existing array, pads it with placeholders up to the layout length, writes the new chapters at their indexes, and saves. Chapters it did not touch are not changed.
- Returns 502 only if none of the targets succeeded.

### 9.4 Quiz caching (`/api/generate-quiz`)

- Key: `(courseCid, chapterIndex, topicIndex)`. Not per user: everyone studying the same topic gets the same quiz.
- If `refresh` is false, read the `quiz` row for that key; if it has questions, return them with `cached: true` and **no LLM call**.
- Otherwise load the course, find `courseContent[chapter].courseData.topics[topic]`, strip HTML tags from its content (`stripHtml`), and refuse with 400 if fewer than 80 characters are left.
- Prompt asks for exactly 10 questions, 4 options each, varied `correctIndex`, a mix of 4 recall / 4 apply / 2 code or scenario questions.
- `sanitize()` drops any question without a string question, exactly 4 non-empty string options, and an integer `correctIndex` 0–3; keeps at most 10. Fewer than 4 left → 502.
- Write: `insert … onConflictDoUpdate` on the key; refresh overwrites the row. A write error is caught and logged so the user still gets the quiz. See the missing unique index note in section 7.
- UI (`quiz/page.jsx`): "Retake" resets state in the browser with the same questions (no request). "New questions" calls the route with `refresh: true`. Scores are **not stored** anywhere.

### 9.5 Saved videos

- Entry point: `/youtube/<topic>?courseId=<cid>&chapter=<i>&topic=<j>`, linked from each topic in `ChapterContent.jsx`. Saving is shown only when all three query values are present.
- The page fetches `GET /api/youtube-video?topic=` (5 results) and the user's saved videos for that topic.
- Each result is a `react-youtube` player. "Save to this topic" reads `player.getCurrentTime()` and sends it as `resumeSeconds` with the video id, title and channel to `POST /api/saved-videos`. Saving again ("Update time") is meant to update the same row through `onConflictDoUpdate` (see section 7). A saved video starts playing from `resumeSeconds` (`playerVars.start`).
- `/course/<cid>/saved` lists saved videos for the course, chapter or topic (from query params). Each card links to `youtube.com/watch?v=…&t=<seconds>s`, and allows editing a note and toggling "watched" (`PATCH`) and removing (`DELETE`). Both are limited to rows where `userEmail` is the current user.
- `ChapterContent.jsx` loads the user's saved videos for the current chapter to show a "Saved (n)" button on each topic.

### 9.6 Other details

- **Banner images:** `lib/bannerImage.js` (Tavily). Courses created before this change had `image.pollinations.ai` URLs; `scripts/backfill-banners.mjs` (dry run by default, `--apply` to write, `--all` for every course) replaces them. `next.config.mjs` allows any HTTPS image host but turns off SVG and adds a sandboxed CSP for optimised images.
- **Theme:** `contexts/ThemeContext.jsx` stores `promptedu-theme` in `localStorage`, falls back to the OS setting, and sets `light`/`dark` on `<html>`. The provider is mounted three times (root `app/layout.js`, `app/workspace/layout.jsx`, `app/course/[courseId]/page.jsx`); each one has its own state.
- **Content shape tolerance:** `app/course/_components/courseContent.js` accepts several older shapes of `courseContent` (string JSON, object, single inline topic) so old courses still open.

### 9.7 Guest mode (added 2026-12-20)

Visitors can use the product without an account, and log in only for extras.

**The flow:** landing page topic box (`app/_components/TopicBox.jsx`) → `/workspace?topic=…` opens the create form with the topic filled in (`WelcomeBanner.jsx`, `AddNewCourseDialog.jsx`) → `/workspace/edit-course/:id` → generate → straight to `/course/:id`.

| Free without login | Needs login |
|---|---|
| 2 courses, up to 5 chapters each | More or longer courses |
| Reading, and the videos inside chapters | Video search per topic, saved videos |
| Quizzes on their own courses | Quizzes on other courses, "New questions" |
| Browsing and reading Explore | Enrolling, My Learning, Billing, Profile |
| Completed chapters, in this browser | Progress saved to an account |

- **Limits:** `lib/guestLimits.js` (shared by the forms and the API; the API enforces them). In-memory limits (`lib/rateLimit.js`): 6 guest courses a day and 20 description suggestions per 10 minutes per IP, and 15 new quizzes an hour per guest. A guest gets one full content generation per course, then can only fill in empty chapters.
- **Identity:** `lib/owner.js` → `getOwner()` returns `{ email }` for a Clerk user, or `{ guestId }` from the httpOnly `pe_guest` cookie (a UUID, 30 days), issued when a guest first submits a course. `GET /api/guest-status` says how many free courses are left.
- **Private fields:** `toPublicCourse()` removes `userEmail` and `guestId` from every course sent to the browser and adds `isOwner`. `guestId` works like a password, so never return it.
- **Schema:** `courses.userEmail` is nullable, and there is a `courses.guestId` column with an index. The SQL is in `scripts/sql/guest-courses.sql`.
- **Public routes:** listed in `middleware.js`.
- **Asking for login:** `contexts/LoginPrompt.jsx` → `promptLogin()` explains why, then opens Clerk and returns to the same page. `components/GuestReminder.jsx` is the closable "saved only in this browser" bar.
- **Progress:** `lib/guestProgress.js` keeps completed chapters in `localStorage`.
- **After login:** `contexts/UserContext.jsx` calls `POST /api/claim-guest-courses` (`lib/claimGuest.js`), which moves the guest's courses to the account, enrolls them, merges their progress and deletes the cookie. It then fires a `guest-data-claimed` window event so open pages reload.
- **Owner checks for everyone:** only the creator can run `generate-course-content`. Any logged-in learner can fill in a chapter that is empty, but only the creator can replace one that has lessons.
- **Explore** (`/api/get-all-courses`) lists only courses that have lessons and belong to an account, without the lessons themselves.
- **Lesson HTML:** `LessonContent.jsx` drops tags such as `iframe`, `script` and `form`, because anyone can now create a course and share its link.

### 9.8 Profile page (added 2026-12-20)

- **Data:** `lib/profile.js` holds every query: `getProfile`, `exportProfile`, `deleteProfileData`, `recordActivity` and the preferences. The sections of the page are in `app/workspace/profile/_components/`.
- **Quiz scores:** the quiz page posts to `/api/quiz-attempts` when a logged-in learner finishes. The score comes from the browser, so it is for the learner's own use, not proof of anything. "Topics to review" are those under 70% on the latest try, "Strongest" are 80% or more.
- **Streak:** `lib/streak.js`. Completing a chapter or finishing a quiz marks the day, in the learner's own time zone. The server accepts only dates within a day of its own, so old days can't be filled in.
- **Preferences:** `lib/preferences.js` lists the levels and languages and writes the prompt rules. The level fills in the create form. Goal and language are applied by `generate-course-layout` and stored in `courses.courseJson.preferences`, so chapters generated later match. `toPublicCourse()` removes them before a course is sent to a browser. Guests always get English.
- **Certificate:** checks completed chapters and prints through the browser ("Save as PDF"). The date is the day it is opened.
- **Editing name, photo and password:** Clerk's own window. Its email and delete-account sections are hidden in `app/layout.js`, because all data is stored against the email.
- **Deleting an account:** the data goes first, in one transaction, then the Clerk user. Courses nobody else joined are deleted. Courses others have joined stay with no owner (`userEmail` is null) and without the goal.

## 10. Unused code, broken features, missing routes

### Broken
1. **Semester courses.** `SemesterCourseForm.jsx` posts to `/api/semester-course-layout`, which does not exist (404). `/workspace/semester-course` is also not linked from the sidebar.
2. **`POST /api/mark-topic-complete`** reads and writes `enrollCourse.chapterWiseTopicsCompleted`, a column that is not in the schema. Nothing in the UI calls it. Chapter completion goes through `PUT /api/enroll-course`.
3. **Quiz cache and saved-video upsert** depend on unique indexes that the schema does not define (section 7). TODO: confirm against the live database.
4. ~~**Profile page** is an empty stub.~~ Built (section 9.8).
5. **Landing page text is out of date:** `app/page.js` step 2 says "Gemini drafts the course"; the code uses Groq. Landing "Explore courses" buttons go to `/workspace/explore`, which needs a login, so signed-out visitors are sent to sign-in.

### Security and data issues (found while reading)
- ~~`GET /api/user` returns every user's name and email to any signed-in user.~~ Removed with the profile page.
- ~~`GET /api/get-all-courses` returns every column of every course, including the creator's `userEmail`.~~ Fixed with guest mode (section 9.7).
- ~~`POST /api/user` trusts the `email` in the request body instead of reading it from Clerk.~~ Fixed with the profile page.
- ~~`POST /api/generate-course-content` and `POST /api/regenerate-chapters` do not check that the caller owns the course.~~ Fixed with guest mode (section 9.7).
- `DELETE /api/enroll-course` deletes by `id` without checking the owner.
- `POST /api/enroll-course` lets a user enroll in any course, including other users' courses. This may be intended (Explore). TODO: confirm.
- The rate limit in `generate-course-layout` is an in-memory `Map`. On Vercel each function instance has its own copy and it resets on cold start, so it is weak protection.
- No input validation on `generate-course-layout`: `...formData` is spread straight into the insert. An empty `chapters_number` (`""`) will likely fail the `integer not null` column. TODO: confirm.

### Unused
- Dependencies: `@google/genai`, `openai`, `mime`, and `next-themes` (only used by the unused `components/ui/sonner.jsx`).
- Files: `app/workspace/edit-course/_components/anu.json` (sample API response with old HTML lessons); public images `fullstack_sioshn.png`, `images.webp`, `What-is-data-science-2.jpg`, `machine-learning.jpeg`, `next.svg`, `vercel.svg`, `file.svg`, `globe.svg`, `window.svg`; UI components `components/ui/avatar.jsx`, `badge.jsx`, `card.jsx`, `sonner.jsx`.
- Columns: `users.subscription`; `courses.include_videos` is saved but never read during generation.
- Commented-out Ollama + Pollinations implementation at the bottom of `app/api/generate-course-layout/route.js`.
- Many `console.log` calls in routes (`courses`, `enroll-course`, `mark-topic-complete`, `youtube-video`) log full rows/responses.

### Other limitations
- Quiz results are not saved.
- Topic-level progress does not exist; only chapters are tracked.
- `generate-course-content` must finish inside the 60 s `maxDuration`. Large courses on a slow or rate-limited day can time out. The route comment suggests 300 s on Vercel Pro.
- There are no tests and no CI config in the repo.
