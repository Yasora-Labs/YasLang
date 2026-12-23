/** When the app asks how the learner likes it: never on the first days, and rarely after that. */
export const DAY = 86_400_000;
export const WAIT = { first: 3 * DAY, later: 30 * DAY, told: 90 * DAY } as const;

/** `stored` is the time of the next question, "never", or nothing on a new install. */
export function due(stored: string | null, now: number): boolean {
  return stored !== null && stored !== "never" && now >= Number(stored);
}
