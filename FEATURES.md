# PromptEdu feature list

All features that can be built, in one place. Written 2026-12-18.

**Effort:** S = about a day, M = a few days, L = a week or more.
**Running cost:** — free, $ under about ₹1 per use, $$ a few rupees, $$$ expensive.
⭐ = build early.

**Already built:** guest mode (2 courses without logging in), profile page (scores, streak, preferences, certificates), course from a prompt, light and dark theme, chapters and topics in a fixed lesson format, YouTube videos per chapter, cached quizzes, saved videos that remember where you stopped (with a note), enroll, Explore, marking chapters complete, chapter regeneration, Tavily banners.

## A. Fix first (things in the code that are broken or risky)

| # | Feature | What it does | Effort | Cost |
|---|---|---|---|---|
| 1 | ⭐ Chapter-by-chapter generation | One request per chapter, with a progress bar; no more half-made courses | M | — |
| 2 | ⭐ Smarter retry + fallback provider | Wait as long as Groq's error says, then switch to a second provider | S | $ |
| 3 | Fix topic completion | `mark-topic-complete` writes to a column that doesn't exist | S | — |
| 4 | Fix semester / syllabus course | The form exists, but `/api/semester-course-layout` is missing | M | $ |
| 5 | ✅ Hide emails | Done: no route sends other users' emails | S | — |
| 6 | Owner checks | Un-enroll doesn't check who owns the enrollment (the generate routes are fixed) | S | — |
| 7 | Unique indexes | They exist in the main database (checked 2026-12-20) but not in `config/schema.js`, so a new database won't get them | S | — |
| 8 | Rate limit in the database | The in-memory limit resets on every cold start | S | — |
| 9 | ✅ Landing page text | Done: it no longer says "Gemini" | S | — |
| 10 | Clean up unused packages | @google/genai, openai, mime, sonner/next-themes | S | — |
| 11 | ✅ Real profile page | Done: stats, streak, quiz topics, preferences, data download, delete account | S | — |

## B. Getting started

| # | Feature | What it does | Effort | Cost |
|---|---|---|---|---|
| 12 | ✅ Guest mode | Done: 2 free courses, on-device progress, login for extras | S | $ |
| 13 | Onboarding questions | Goal, level and language are on the profile page; still to do: ask new users on first login | S | — |
| 14 | Placement test | A 5-minute test that skips or shortens chapters they already know | M | $ |
| 15 | Prerequisite check | "You need X first", and offers a short primer course | M | $ |

## C. Making courses

| # | Feature | What it does | Effort | Cost |
|---|---|---|---|---|
| 16 | From syllabus / PDF / notes | Upload a file and get a course | M | $ |
| 17 | From a YouTube video or playlist | Chapters, quizzes and timestamps from a long video | M | $ |
| 18 | From a web page or article | Paste a link and get a course | S | $ |
| 19 | Exam-prep mode | Questions in the style of a named exam | M | $ |
| 20 | ⭐ Lessons with sources | Tavily search per chapter, with a "Sources" list in each lesson | M | $ |
| 21 | AI self-check pass | A second AI pass reviews each chapter for mistakes | M | $ |
| 22 | ⭐ Report a mistake | Learners flag errors, and the AI fixes that topic | S | $ |
| 23 | Edit a topic by instruction | "Shorter", "add a table", "use Java 17" | S | $ |
| 24 | ✅ Goal-aware content | Done: the goal on the profile page shapes new courses | S | — |
| 25 | Videos per topic | Better-matched videos, ranked by the AI | S | — |
| 26 | Diagrams (Mermaid) | Flowcharts and concept maps written by the AI | M | $ |
| 27 | Auto glossary | Key terms underlined, with a definition on hover | S | $ |
| 28 | AI cover images | Generated banners instead of searched ones | S | $ |
| 29 | Premium quality mode | A stronger model for paid users' courses | S | $$ |

## D. While reading a lesson

| # | Feature | What it does | Effort | Cost |
|---|---|---|---|---|
| 30 | ⭐ Ask this lesson | A chat tutor next to each topic, with streamed answers | M | $ |
| 31 | Explain differently | Simpler, analogy, more technical, real-world | S | $ |
| 32 | Highlight to explain | Select text and get an explanation in a popover | S | $ |
| 33 | ⭐ Translate lesson | Hindi and other languages, cached per topic | S | $ |
| 34 | Another example | A new example, or the code in another language | S | $ |
| 35 | Explain this code | Line-by-line walkthrough of any code block | S | $ |
| 36 | Listen to lesson | Text-to-speech audio, generated once per topic | M | $$ |
| 37 | Podcast mode | A whole chapter as a conversation-style audio | M | $$ |
| 38 | Notes per topic | Private notes on each topic, not only on saved videos | S | — |
| 39 | AI tidy notes | Cleans up notes and turns them into flashcards | S | $ |
| 40 | Run code in browser | JavaScript, and Python via Pyodide | M | — |
| 41 | ✅ Dark mode | Already built (`contexts/ThemeContext.jsx`) | S | — |
| 42 | Reading progress | Remembers where they stopped in a lesson | S | — |

## E. Practice

| # | Feature | What it does | Effort | Cost |
|---|---|---|---|---|
| 43 | ✅ Save quiz attempts | Done: scores per topic, shown on the profile page | S | — |
| 44 | ⭐ "Why was I wrong?" | Explains *their* wrong choice | S | $ |
| 45 | Weak-topic re-quiz | A new quiz built only from what they missed | M | $ |
| 46 | More question types | Fill-in, true/false, "what does this code print?", ordering | M | $ |
| 47 | Explain in your own words | The AI grades their written explanation | M | $ |
| 48 | ⭐ Flashcards + spaced repetition | Cards due again after 1, 3 and 7 days | M | $ |
| 49 | Adaptive difficulty | Questions get harder as they improve | M | $ |
| 50 | Coding exercises + AI review | Hints without giving away the answer | M | $ |
| 51 | Online judge | Run against hidden test cases (Judge0 or E2B) | L | $$ |
| 52 | Debug this | Broken code made from the topic, for them to fix | M | $ |
| 53 | Daily challenge | One question a day from topics they've finished | S | $ |
| 54 | Mock test | A timed exam across a whole course | M | $ |
| 55 | Interview / viva mode | AI interviewer with follow-up questions (text) | M | $ |

## F. Progress and motivation

| # | Feature | What it does | Effort | Cost |
|---|---|---|---|---|
| 56 | Topic-level progress | Tick off topics, not just chapters | S | — |
| 57 | Mastery levels | Familiar → Proficient → Mastered, from quiz scores | M | — |
| 58 | Streaks / daily goal | Streak and calendar done; still to do: daily goal and streak freezes | S | — |
| 59 | XP and badges | Points for lessons, quizzes and streaks | M | — |
| 60 | Leaderboard | Weekly, per course or for friends | M | — |
| 61 | Study plan | "2 weeks, 1 hour a day"; reschedules missed days | M | $ |
| 62 | Gap detection | "You keep missing recursion, review 2.3" | M | $ |
| 63 | What next? | Suggested follow-up courses | S | $ |
| 64 | Weekly AI report | Progress summary on the dashboard or by email | M | $ |
| 65 | Streak reminder emails | Personal "keep your streak" nudges | M | $ |
| 66 | Certificates | Printable certificate done; still to do: list the skills learned | S | — |
| 67 | Learning stats | Topics and average score done; still to do: time spent and scores over time | M | — |

## G. Revision

| # | Feature | What it does | Effort | Cost |
|---|---|---|---|---|
| 68 | Cheat sheet | One-page summary per chapter or course | S | $ |
| 69 | Download as PDF | Whole course or cheat sheet, for offline use | S | — |
| 70 | Exam-eve revision | Summary plus a quiz from their weakest topics | S | $ |
| 71 | Chat with my whole course | Ask about any chapter (needs embeddings) | L | $ |
| 72 | Search my courses by meaning | "Where did I learn deadlocks?" | M | $ |

## H. Voice, images and video

| # | Feature | What it does | Effort | Cost |
|---|---|---|---|---|
| 73 | Ask by voice | Speech-to-text with Groq Whisper | S | $ |
| 74 | Live voice tutor | Talk to it and it talks back | L | $$$ |
| 75 | Voice mock interview | Spoken interview practice | L | $$$ |
| 76 | Photo of a problem | Snap a question and get an explanation | M | $ |
| 77 | Avatar intro videos | AI presenter for chapter intros | M | $$$ |
| 78 | AI video clips | A short animated intro per course | M | $$$ |

## I. Community

| # | Feature | What it does | Effort | Cost |
|---|---|---|---|---|
| 79 | Share a course link | A public page anyone can open | S | — |
| 80 | Ratings and reviews | On Explore courses | S | — |
| 81 | Q&A per topic | Learners ask; the AI or other learners answer | M | $ |
| 82 | Copy and customize | Copy an Explore course and edit it | S | — |
| 83 | Study groups | Shared course, group progress | L | — |
| 84 | Community link | Discord or WhatsApp group | S | — |

## J. For teachers and colleges

| # | Feature | What it does | Effort | Cost |
|---|---|---|---|---|
| 85 | Teacher mode | Make a course for a class and invite students | L | $ |
| 86 | Class progress view | See every student's progress and scores | M | — |
| 87 | Assign quizzes or tests | With deadlines | M | — |
| 88 | Teacher edits content | Change lessons by hand before sharing | M | — |
| 89 | Institution plan | One bill for many seats | M | — |

## K. Money

| # | Feature | What it does | Effort | Cost |
|---|---|---|---|---|
| 90 | ⭐ Usage tracking | Every AI call recorded per user; daily limits | M | — |
| 91 | Plans | Free / Pro, with limits per plan | M | — |
| 92 | Credits | Pay per use for voice tutor and video | M | — |
| 93 | Razorpay payments | Checkout, subscriptions, webhooks | M | ~2.36% per payment |
| 94 | Billing page | Plan, invoices, cancel | S | — |
| 95 | Free trial of Pro | 7 days | S | $ |
| 96 | Coupons and referrals | "Invite a friend, get a month free" | M | — |
| 97 | Student discount | Verified student pricing | M | — |
| 98 | Admin dashboard | Users, AI costs, flagged content, revenue | M | — |
| 99 | Spending alerts | Warns you when AI costs jump | S | — |

## L. Platform and quality

| # | Feature | What it does | Effort | Cost |
|---|---|---|---|---|
| 100 | Streaming responses | Answers appear as they're written | S | — |
| 101 | Shared content cache | Translations, audio and summaries made once for everyone | M | — |
| 102 | Background job queue | Long generation runs outside the web request | M | — |
| 103 | Prompt-injection protection | Lesson text and user input can't take over the AI | S | — |
| 104 | Quality spot-checks | Regularly review a sample of generated lessons and quizzes | M | $ |
| 105 | Error monitoring | Know when things break in production | S | — |
| 106 | Product analytics | Which features people actually use | S | — |
| 107 | Email system | Welcome, reports, reminders | S | — |
| 108 | Installable app (PWA) | Works like an app on phones | M | — |
| 109 | Hindi / other UI languages | Translate the interface, not just lessons | M | — |
| 110 | Accessibility | Keyboard use, screen readers, contrast | M | — |
| 111 | SEO for Explore courses | Public course pages show up on Google | M | — |
| 112 | Privacy and parental consent | DPDP Act if users are under 18 | M | — |
| 113 | Terms, privacy policy, refunds | Needed before charging | S | — |

## M. Later or experimental

| # | Feature | What it does | Effort | Cost |
|---|---|---|---|---|
| 114 | AI career roadmap | "Become a backend dev": a series of courses | M | $ |
| 115 | Project builder | A guided real project with AI review at each step | L | $ |
| 116 | Resume and skills profile | Built from completed courses and certificates | M | $ |
| 117 | Contests | Weekly timed quiz or coding contest | L | $ |
| 118 | Mobile app | Native app; only after the PWA (108) proves useful | L | — |

## Suggested order

1. **Fix the base:** 1–3, 5–8, 90, 100.
2. **Core learning loop:** 30, 43, 44, 48, 56, 33, 20, 22.
3. **Start charging:** 12, 91–94, 66, 113.
4. **Motivation:** 57, 58, 64, 68.
5. **Premium extras:** 36, 73, 74, 51, 77.

## AI services to buy (prices checked 2026-12-18; they change often)

| Need | Options | Rough cost |
|---|---|---|
| Text (lessons, tutor, quizzes) | Groq Developer tier (`gpt-oss-120b`, `gpt-oss-20b`); second provider as fallback | ~$0.005–0.01 per 5-chapter course |
| Images | FLUX schnell, Imagen 4 Fast, Ideogram 3.0 | ~$0.003–0.04 per image |
| Text-to-speech | Google Standard, Inworld, AssemblyAI, ElevenLabs | ~$4–80 per 1M characters |
| Speech-to-text | Groq Whisper Large v3 Turbo | ~$0.04 per hour of audio |
| Live voice tutor | OpenAI realtime, AssemblyAI Voice Agent | ~$0.02–0.43 per minute |
| Video clips | Veo, Runway, Luma, Kling | ~$0.03–0.70 per second (skip for now) |
| Avatar videos | HeyGen, D-ID, Synthesia, VEED | ~$1–5 per minute |
| Running code | In-browser (free), E2B, Judge0 (self-host) | free to $$ |
| Payments | Razorpay | ~2% + 18% GST on the fee |
