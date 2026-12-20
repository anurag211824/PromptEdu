/**
 * What a visitor can do before being asked to log in. Kept free of server
 * imports so the forms can show the same numbers the API enforces.
 *
 * Every guest course spends the shared Groq/YouTube quota, so keep these small.
 */
export const GUEST_MAX_COURSES = 2;
export const GUEST_MAX_CHAPTERS = 5;
