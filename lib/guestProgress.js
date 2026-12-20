/**
 * Completed chapters for visitors who aren't logged in, kept in this browser as
 * `{ [cid]: [chapterIndex, ...] }`. Moved to their account when they log in
 * (see contexts/UserContext.jsx).
 *
 * Storage can be unavailable (private mode, blocked cookies), so every call
 * fails quietly.
 */
const STORAGE_KEY = "promptedu-guest-progress";

export function getAllGuestProgress() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "{}");
    return saved && typeof saved === "object" && !Array.isArray(saved) ? saved : {};
  } catch {
    return {};
  }
}

export function getGuestProgress(cid) {
  const chapters = getAllGuestProgress()[cid];
  return Array.isArray(chapters) ? chapters : [];
}

/** Returns false when the browser refused to store it. */
export function setGuestProgress(cid, chapters) {
  try {
    const all = getAllGuestProgress();
    if (chapters.length > 0) all[cid] = chapters;
    else delete all[cid];
    localStorage.setItem(STORAGE_KEY, JSON.stringify(all));
    return true;
  } catch {
    return false;
  }
}

export function clearGuestProgress() {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Nothing to clear.
  }
}
