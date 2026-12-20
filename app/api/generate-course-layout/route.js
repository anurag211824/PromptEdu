import { db } from "@/config/db";
import { coursesTable } from "@/config/schema";
import { count, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { findBannerImage } from "@/lib/bannerImage";
import { invokeLlmJson } from "@/lib/llm";
import { GUEST_MAX_CHAPTERS, GUEST_MAX_COURSES } from "@/lib/guestLimits";
import { getClientIp, getOwner } from "@/lib/owner";
import { isRateLimited } from "@/lib/rateLimit";
import { preferenceRules } from "@/lib/preferences";
import { getPreferences } from "@/lib/profile";

const RATE_LIMIT_TIME = 20000; // 20 seconds
const userRequestTimestamps = new Map();

// Backstop for guests who clear the cookie to get more free courses. Above the
// per-guest limit because a home, office or college can share one address.
const GUEST_COURSES_PER_IP = { windowMs: 24 * 60 * 60 * 1000, max: 6 };

const PROMPT = `Generate Learning Course based on the following details.
Make sure to include:
- Course Name,
- Course Description,
- Category,
- Difficulty,
- Number of Chapters,
- Include Videos,
- Chapters with Duration and Topics.
Return valid JSON only in this format:
{
  "course": {
    "course_name": "string",
    "course_description": "string",
    "category": "string",
    "difficulty": "string",
    "include_videos": "boolean",
    "chapters_number": "number",
    "chapters": [
      { "chapterName": "string", "duration": "string", "topics": ["string"] }
    ]
  }
}
`;

function rateLimit(userId) {
  const now = Date.now();
  if (userRequestTimestamps.has(userId)) {
    const lastReq = userRequestTimestamps.get(userId);
    if (now - lastReq < RATE_LIMIT_TIME) {
      throw new Error("You're doing it too fast. Please wait a few seconds and try again.");
    }
  }
  userRequestTimestamps.set(userId, now);
}

/** A 403 the client recognises, so it can ask the visitor to log in. */
function guestLimit(message) {
  return NextResponse.json(
    { success: false, code: "GUEST_LIMIT", error: message },
    { status: 403 }
  );
}

export async function POST(req) {
  try {
    const formData = await req.json();
    // Guests get a cookie here, on their first course.
    const owner = await getOwner({ createGuest: true });

    const chaptersNumber = Number(formData?.chapters_number);
    if (!formData?.courseId || !formData?.course_name?.trim()) {
      return NextResponse.json(
        { success: false, error: "A course name is required." },
        { status: 400 }
      );
    }
    if (!Number.isInteger(chaptersNumber) || chaptersNumber < 1) {
      return NextResponse.json(
        { success: false, error: "Enter how many chapters you want (at least 1)." },
        { status: 400 }
      );
    }

    if (owner.isGuest) {
      if (chaptersNumber > GUEST_MAX_CHAPTERS) {
        return guestLimit(
          `Free courses can have up to ${GUEST_MAX_CHAPTERS} chapters. Log in for longer ones.`
        );
      }

      const [{ value: existing }] = await db
        .select({ value: count() })
        .from(coursesTable)
        .where(eq(coursesTable.guestId, owner.guestId));

      if (existing >= GUEST_MAX_COURSES) {
        return guestLimit(
          `You've used your ${GUEST_MAX_COURSES} free courses. Log in to create more.`
        );
      }

      if (isRateLimited(`guest-course:${getClientIp(req)}`, GUEST_COURSES_PER_IP)) {
        return guestLimit("Too many free courses from this network today. Log in to keep going.");
      }
    }

    rateLimit(owner.userId ?? owner.guestId);

    // Only known fields reach the model and the database; never spread the
    // request body into the insert, or a caller could set userEmail/guestId.
    const courseInput = {
      course_name: formData.course_name.trim(),
      course_description: formData.course_description ?? "",
      chapters_number: chaptersNumber,
      include_videos: Boolean(formData.include_videos),
      difficulty: formData.difficulty ?? "",
      category: formData.category ?? "",
    };

    // A nice extra, so a problem reading them must not stop a course being made.
    const preferences = owner.email
      ? await getPreferences(owner.email).catch((error) => {
          console.error("Could not read learning preferences:", error);
          return null;
        })
      : null;
    const rules = preferenceRules(preferences);

    const jsonResp = await invokeLlmJson(
      `${PROMPT}${rules && `Also follow these rules:\n${rules}`}User Input:\n${JSON.stringify(courseInput)}`,
      { throwOnFailure: true }
    );

    // The model sometimes writes more chapters than asked; hold guests to the cap.
    if (owner.isGuest && Array.isArray(jsonResp?.course?.chapters)) {
      jsonResp.course.chapters = jsonResp.course.chapters.slice(0, GUEST_MAX_CHAPTERS);
    }

    const imageUrl = await findBannerImage({
      courseName: jsonResp?.course?.course_name ?? courseInput.course_name,
      category: jsonResp?.course?.category ?? courseInput.category,
    });

    await db.insert(coursesTable).values({
      ...courseInput,
      // Kept with the course, so chapters written later match the first ones.
      courseJson: preferences
        ? { ...jsonResp, preferences: { goal: preferences.goal, language: preferences.language } }
        : jsonResp,
      userEmail: owner.email,
      guestId: owner.guestId,
      cid: formData.courseId,
      bannerImageUrl: imageUrl ?? "",
    });

    return NextResponse.json({
      success: true,
      courseId: formData.courseId,
      isGuest: owner.isGuest,
    });

  } catch (error) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}





// import { db } from "@/config/db";
// import { coursesTable } from "@/config/schema";
// import { currentUser } from "@clerk/nextjs/server";
// import { NextResponse } from "next/server";

// const RATE_LIMIT_TIME = 20000; // 20 seconds
// const userRequestTimestamps = new Map();

// const OLLAMA_URL = process.env.OLLAMA_URL || "http://localhost:11434";

// const PROMPT = `Generate Learning Course based on the following details.
// Make sure to include:
// - Course Name,
// - Course Description,
// - Category,
// - Difficulty,
// - Number of Chapters,
// - Include Videos,
// - 3D Banner Image Prompt,
// - Chapters with Duration and Topics.
// Return valid JSON only in this format:
// {
//   "course": {
//     "course_name": "string",
//     "course_description": "string",
//     "category": "string",
//     "difficulty": "string",
//     "include_videos": "boolean",
//     "chapters_number": "number",
//     "bannerImagePrompt": "string",
//     "chapters": [
//       { "chapterName": "string", "duration": "string", "topics": ["string"] }
//     ]
//   }
// }
// User Input:
// `;

// function rateLimit(userId) {
//   const now = Date.now();
//   if (userRequestTimestamps.has(userId)) {
//     const lastReq = userRequestTimestamps.get(userId);
//     if (now - lastReq < RATE_LIMIT_TIME) {
//       throw new Error("You're doing it too fast. Please wait a few seconds and try again.");
//     }
//   }
//   userRequestTimestamps.set(userId, now);
// }

// async function callOllama(prompt, retries = 2) {
//   try {
//     const response = await fetch(`${OLLAMA_URL}/api/generate`, {
//       method: "POST",
//       headers: {
//         "Content-Type": "application/json",
//       },
//       body: JSON.stringify({
//         model: "tinyllama",
//         prompt: prompt,
//         stream: false,
//         format: "json"
//       }),
//     });

//     if (!response.ok) {
//       throw new Error(`Ollama API error: ${response.status}`);
//     }

//     const data = await response.json();
//     return data.response;
//   } catch (error) {
//     if (retries > 0) {
//       console.warn("Ollama call failed. Retrying in 3 seconds...");
//       await new Promise(res => setTimeout(res, 3000));
//       return callOllama(prompt, retries - 1);
//     }
//     throw error;
//   }
// }

// export async function POST(req) {
//   try {
//     const formData = await req.json();
//     const user = await currentUser();

//     if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

//     rateLimit(user.id);

//     const fullPrompt = PROMPT + JSON.stringify(formData);

//     const rawText = await callOllama(fullPrompt);

//     let jsonResp;
//     try {
//       jsonResp = JSON.parse(rawText);
//     } catch {
//       throw new Error("AI response was not valid JSON");
//     }

//     const imagePrompt = jsonResp?.course?.bannerImagePrompt || "3D abstract course banner";

//     const imageUrl = await generateImage(imagePrompt);

//     await db.insert(coursesTable).values({
//       ...formData,
//       courseJson: jsonResp,
//       userEmail: user?.primaryEmailAddress?.emailAddress,
//       cid: formData.courseId,
//       bannerImageUrl: imageUrl
//     });

//     return NextResponse.json({ success: true, courseId: formData.courseId });

//   } catch (error) {
//     return NextResponse.json({ success: false, error: error.message }, { status: 500 });
//   }
// }

// async function generateImage(prompt) {
//   try {
//     const encodedPrompt = encodeURIComponent(prompt);
//     return `https://image.pollinations.ai/prompt/${encodedPrompt}?width=1024&height=1024&model=flux&seed=${Date.now()}`;
//   } catch {
//     return null;
//   }
// }