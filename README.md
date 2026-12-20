# PromptEdu

Type a topic, get a full course: chapters, written lessons, YouTube videos and a quiz for every topic.

**Live:** https://prompt-edu.vercel.app

## Screenshots

![Landing page](public/screenshots/landing.png)

## What it does

- **Start without an account.** Visitors type a topic on the home page and can create 2 courses (up to 5 chapters each), read them, take their quizzes, browse Explore and track progress in their browser. When they log in, their courses and progress move to their account.
- **Course from a short form.** Enter a course name, number of chapters, difficulty and category. An LLM writes the chapters and topics.
- **Description suggestions.** While you type the course name, three description options appear. Click one to use it.
- **Banner image.** A cover image is found for each course through the Tavily search API.
- **Written lessons.** Every topic gets a Markdown lesson with the same five sections: Overview, Key Concepts, How It Works, Example (with highlighted code) and Key Takeaways.
- **Videos per chapter.** Each chapter comes with YouTube videos. Each topic has a "Videos" page with more results.
- **Retry failed chapters.** If a chapter fails to generate, the reader shows a button to generate just that chapter, or all missing chapters.
- **Enroll and track progress.** Enroll in a course, mark chapters complete, and see a progress bar on the dashboard and in the reader.
- **Quiz on any topic.** 10 multiple-choice questions written from the lesson, with explanations, a timer, keyboard shortcuts and a review screen.
- **Saved videos.** Save a video against a topic. It remembers where you stopped, and you can add a note and mark it as watched.
- **Explore.** Browse and search every course on the platform.
- **Profile.** Course progress, average quiz score, topics to review, a daily streak with an activity calendar, and controls to download your data or delete your account.
- **Learning preferences.** A goal, usual level and lesson language (Hindi, Tamil, Spanish and others) that shape new courses.
- **Certificates.** A printable certificate for every course with all chapters complete.
- **Light and dark theme**, and a mobile chapter drawer.

## Tech stack

| Layer | Choice |
|---|---|
| Framework | Next.js 15 (App Router, Turbopack), React 19 |
| Language | JavaScript (JSX) |
| Styling | Tailwind CSS 4, Radix UI primitives (shadcn layout), lucide-react icons |
| Auth | Clerk |
| Database | Neon Postgres + Drizzle ORM |
| LLM | Groq through LangChain (`@langchain/groq`), with a 3-model fallback chain |
| JSON repair | `jsonrepair` |
| Videos | YouTube Data API v3, `react-youtube` |
| Images | Tavily search API |
| Lesson rendering | `react-markdown`, `remark-gfm`, `rehype-raw`, `react-syntax-highlighter` |
| Hosting | Vercel |

## How it works

1. You fill in the "Create a course" form. While you type, `/api/suggest-description` offers three descriptions.
2. `/api/generate-course-layout` asks the LLM for a course layout (chapters, topics, duration), finds a banner image with Tavily, and saves a row in `courses`.
3. On the course page you press **Generate Content**. `/api/generate-course-content` writes each chapter's lessons, 3 chapters at a time, and fetches YouTube videos for each chapter at the same time.
4. Chapters that fail are saved as empty placeholders. You can fill them in later through `/api/regenerate-chapters`.
5. You enroll and read the course at `/course/<id>`. Progress is saved in `enrollCourse`.
6. From any topic you can open a quiz (`/api/generate-quiz`, cached per topic) or find and save videos (`/api/saved-videos`).

```mermaid
flowchart TD
    A["Create course form"] -->|course name| S["/api/suggest-description"]
    A -->|submit| L["/api/generate-course-layout"]
    L --> LLM[("Groq LLM (lib/llm.js)")]
    L --> T["Tavily: banner image"]
    L --> DB[("Neon Postgres")]
    B["Generate Content button"] --> C["/api/generate-course-content"]
    C -->|3 chapters at a time| LLM
    C --> Y["YouTube Data API"]
    C --> DB
    R["Reader: /course/id"] -->|failed chapter| RG["/api/regenerate-chapters"]
    RG --> LLM
    R -->|topic quiz| Q["/api/generate-quiz"]
    Q -->|cache miss| LLM
    Q <-->|cache| DB
    R -->|save video| SV["/api/saved-videos"]
    SV --> DB
```

## Engineering decisions

### Model fallback (`lib/llm.js`)

Groq's free tier limits tokens per minute **per model**. One course needs more tokens than one model allows in a minute. So instead of only waiting, the code moves to another model, which has its own limit.

- Model chain: `GROQ_MODEL` (default `openai/gpt-oss-120b`) → `openai/gpt-oss-20b` → `qwen/qwen3.8-27b`.
- On a rate limit or server error (429, 500, 502, 503, timeouts, empty output) the code retries the same model once after about 1 second, then moves to the next model.
- On the last model it backs off exponentially (1 s, 2 s, 4 s, 8 s, max 15 s, plus jitter), up to 4 retries.
- A model that no longer exists (404) is skipped.
- LangChain's built-in retries are turned off (`maxRetries: 0`) so all retry logic is in one place.
- Output is limited to 6000 tokens with `reasoning_effort: "low"`. These are reasoning models; with the default limit they used all tokens thinking and returned nothing.

The model's JSON is cleaned before parsing: code fences are removed, the text between the first `{` and the last `}` is kept, and if `JSON.parse` fails, `jsonrepair` is tried.

### Chapters generated in parallel

Generating chapters one by one was too slow. Firing all of them at once hit the rate limit. `mapWithConcurrency()` in `lib/courseGeneration.js` runs at most 3 chapters at a time (2 when regenerating) and keeps results in chapter order. The YouTube search for a chapter runs at the same time as its LLM call, and a YouTube error never fails the chapter.

### Retrying failed chapters

One bad chapter does not throw away the others. A failed chapter is saved as a placeholder with its chapter and topic names but no lesson text, so chapter numbers stay correct. The reader detects empty chapters and offers to generate them again. `/api/regenerate-chapters` uses the original layout as the source of truth and only replaces the chapters it was asked to fix.

### Quiz caching

A quiz is about the lesson, not the learner, so it is cached per `(course, chapter, topic)` in the `quiz` table and shared by everyone studying that topic. The first visit calls the LLM; later visits read from the database. "Retake" reuses the same questions in the browser. "New questions" asks for a fresh set and replaces the cached one. Every question is checked (4 options, valid answer index) before it is saved or shown.

## Run it locally

### 1. Install

```bash
git clone <this repo>
cd promptedu
npm install
```

Node.js 18.18 or newer is needed for Next.js 15.

### 2. Environment variables

Copy the example file and fill in your own keys:

```bash
cp .env.example .env
```

| Variable | Where to get it | Needed |
|---|---|---|
| `DATABASE_URL` | Neon project connection string | yes |
| `GROQ_API_KEY` | console.groq.com (starts with `gsk_`) | yes |
| `GROQ_MODEL` | any Groq model id, overrides the first model | no |
| `YOUTUBE_API_KEY` | Google Cloud, YouTube Data API v3 | yes, for videos |
| `TAVILY_API_KEY` | tavily.com | no, courses are created without a banner if missing |
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY` | Clerk dashboard | yes |
| `NEXT_PUBLIC_CLERK_SIGN_IN_URL`, `NEXT_PUBLIC_CLERK_SIGN_UP_URL` | set to `/sign-in` and `/sign-up` | recommended |
| `NEXT_PUBLIC_CLERK_SIGN_IN_FALLBACK_REDIRECT_URL`, `NEXT_PUBLIC_CLERK_SIGN_UP_FALLBACK_REDIRECT_URL` | for example `/workspace` | recommended |

### 3. Database

The tables are defined in `config/schema.js`. Push them to your Neon database with Drizzle Kit:

```bash
npx drizzle-kit push
```

The quiz cache and saved-video upserts use `ON CONFLICT`, which needs these unique indexes. They are not in `config/schema.js` yet, so create them once in the Neon SQL editor:

```sql
CREATE UNIQUE INDEX IF NOT EXISTS quiz_course_chapter_topic_idx
  ON quiz ("courseCid", "chapterIndex", "topicIndex");

CREATE UNIQUE INDEX IF NOT EXISTS saved_video_user_topic_video_idx
  ON "savedVideo" ("userEmail", "courseCid", "chapterIndex", "topicIndex", "videoId");
```

If your database was created before guest courses were added, also run `scripts/sql/guest-courses.sql` once. If it was created before the profile page was added, run `scripts/sql/profile.sql` too.

### 4. Start

```bash
npm run dev
```

Open http://localhost:3000.

Other scripts:

```bash
npm run build              # production build
npm run start              # run the production build
npm run lint               # ESLint
npm run backfill:banners   # dry run: find courses with missing/old banners (add -- --apply to write)
```

## Folder structure

```
app/
  (auth)/                 Clerk sign-in and sign-up pages
  _components/            landing page parts
  api/                    API routes (course layout, content, quiz, saved videos, enroll, ...)
  course/[courseId]/      course reader, quiz/ and saved/ pages
  course/_components/     chapter sidebar, chapter content, Markdown lesson renderer
  workspace/              dashboard, explore, my learning, edit/view course
  youtube/[topic]/        YouTube results for one topic, with "save video"
components/ui/            Radix/shadcn UI primitives
config/                   Drizzle client (db.jsx) and table schema (schema.js)
contexts/                 user, theme and selected-chapter React contexts
lib/                      llm.js, courseGeneration.js, bannerImage.js, formatTime.js
scripts/                  backfill-banners.mjs
middleware.js             Clerk route protection
```

`PROJECT_UNDERSTANDING.md` has a full description of every route, table and flow.

## Known limitations

- **Semester courses do not work.** The form at `/workspace/semester-course` calls `/api/semester-course-layout`, which does not exist. The page is not linked from the sidebar.
- **Certificates show the day they are opened.** The day a course was finished isn't stored. They rely on learners marking their own chapters complete.
- **Rate limiting is in memory.** The 20-second limit on course creation and the per-network guest limits live in one server instance's memory, so on Vercel they reset and are not shared between instances. A guest can also clear the cookie to get more free courses (the per-network limit caps this at 6 a day per instance).
- **Unclaimed guest courses stay in the database.** There is no cleanup job for guests who never sign in.
- **Timeouts on large courses.** Content generation must finish within 60 seconds (Vercel Hobby limit). Big courses on a busy day can time out; the missing chapters can then be regenerated.
- **Only chapters are tracked.** There is no per-topic progress.
- **The "Include Videos" switch has no effect.** Videos are always fetched.
- **No tests** are included.
