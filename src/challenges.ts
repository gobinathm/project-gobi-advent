export type ChallengeId = "distance" | "hyrox" | "core";
export type Challenge = {
  id: ChallengeId;
  name: string;
  short: string;
  description: string;
  start: number;
  end: number;
  icon: string;
  workouts: string[];
  distances?: number[];
};
const distances = [
  2, 4, 5, 2, 4, 8, 2, 3, 3, 5, 2, 4, 9, 2, 4, 3, 6, 2, 4, 10, 2, 3, 4, 7,
];
export const challenges: Challenge[] = [
  {
    id: "distance",
    name: "100 KM of Christmas",
    short: "Christmas kilometres",
    description:
      "Run, walk, or move. A little fresh air, a little Christmas magic.",
    start: 1,
    end: 24,
    icon: "👟",
    distances,
    workouts: distances.map((k) => `${k} KM`),
  },
  {
    id: "hyrox",
    name: "HYROX Advent Challenge",
    short: "Festive fitness",
    description:
      "25 days of festive fitness fun. No machines. Just you showing up.",
    start: 1,
    end: 25,
    icon: "🏋️",
    workouts: [
      "50 Air Squats",
      "30 Push-Ups",
      "100 Walking Lunges",
      "40 Burpees",
      "100 Wall Balls",
      "3 × 45-sec Plank",
      "50 Glute Bridges + 50 Sit-Ups",
      "60 Reverse Lunges",
      "30 Burpee Broad Jumps",
      "100 Mountain Climbers",
      "75 Air Squats",
      "50 Push-Ups",
      "150 Walking Lunges",
      "50 Burpees",
      "150 Wall Balls",
      "3 × 1-min Wall Sit",
      "100 Alternating Reverse Lunges",
      "50 Burpee Broad Jumps",
      "100 Sit-Ups + 50 Push-Ups",
      "100 Air Squats + 100 Mountain Climbers",
      "200 Walking Lunges",
      "75 Wall Balls",
      "60 Burpees",
      "100 Wall Balls + 100 Lunges",
      "100 Air Squats • 50 Push-Ups • 100 Walking Lunges • 30 Burpee Broad Jumps • 100 Wall Balls • 100 Mountain Climbers",
    ],
  },
  {
    id: "core",
    name: "12 Days of Christmas Abs",
    short: "Christmas core",
    description:
      "Core work with holiday spice. A little festive burn for the midsection.",
    start: 13,
    end: 24,
    icon: "🔥",
    workouts: [
      "20 Crunches",
      "20 Bicycle Crunches",
      "30-sec Plank",
      "20 Leg Raises",
      "20 Heel Touches per side",
      "30-sec Hollow Hold",
      "20 Sit-Ups",
      "20 Russian Twists per side",
      "30-sec Side Plank Left + 30-sec Side Plank Right",
      "20 Flutter Kicks per side",
      "20 Dead Bugs per side",
      "1-min Plank + 20 Crunches",
    ],
  },
];
export const SEASON = 2026;
export const dateFor = (day: number) =>
  `2026-12-${String(day).padStart(2, "0")}`;
export function torontoDate(now: Date = new Date()): string {
  const p = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Toronto",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);
  return `${p.find((x) => x.type === "year")!.value}-${p.find((x) => x.type === "month")!.value}-${p.find((x) => x.type === "day")!.value}`;
}
export function workout(c: Challenge, day: number) {
  return c.workouts[day - c.start];
}
export function canComplete(c: Challenge, day: number, today: string) {
  return (
    Number.isInteger(day) &&
    day >= c.start &&
    day <= c.end &&
    dateFor(day) <= today &&
    today <= "2026-12-25"
  );
}
export type Completion = {
  challenge_id: ChallengeId;
  day: number;
  completed_date: string;
  actual_km: number | null;
  effort_percent?: EffortPercent;
};
export type Profile = {
  id: string;
  nickname: string;
  avatar: string;
  gentle: number;
  created_at: string;
};
export type State = {
  user: Profile;
  enrollments: ChallengeId[];
  efforts?: Partial<Record<ChallengeId, EffortPercent>>;
  completions: Completion[];
  today: string;
};
export function progress(c: Challenge, completions: Completion[]) {
  return completions.filter((x) => x.challenge_id === c.id).length;
}
export const avatarOptions = [
  "initial",
  "🦊",
  "🐻",
  "🐧",
  "🦌",
  "⛄",
  "🎅",
  "🐼",
  "🦉",
];

/** Offer fixed-date doors, never a shifted schedule or extra required workouts. */
export function startOptions(
  c: Challenge,
  completions: Completion[],
  today: string,
) {
  const unfinished = (day: number) =>
    !completions.some((x) => x.challenge_id === c.id && x.day === day);
  if (today > "2026-12-25") return { todayDay: null, catchUpDay: null };
  const days = c.workouts.map((_, i) => c.start + i);
  return {
    todayDay:
      days.find((day) => dateFor(day) === today && unfinished(day)) ?? null,
    catchUpDay:
      days.find((day) => dateFor(day) < today && unfinished(day)) ?? null,
  };
}

export const EFFORT_LEVELS = [25, 50, 75, 100] as const;
export type EffortPercent = (typeof EFFORT_LEVELS)[number];
export function effortFor(state: State | null, id: ChallengeId): EffortPercent {
  return state?.efforts?.[id] ?? 100;
}
export function distanceTarget(
  c: Challenge,
  day: number,
  effort: EffortPercent = 100,
) {
  return ((c.distances?.[day - c.start] ?? 0) * effort) / 100;
}
/** Keep sets unchanged, scale hold durations in seconds and round repetitions up. */
export function scaledWorkout(
  c: Challenge,
  day: number,
  effort: EffortPercent = 100,
): string {
  const original = workout(c, day);
  if (effort === 100) return original;
  if (c.id === "distance") return `${distanceTarget(c, day, effort)} KM`;
  return original.replace(
    /(\d+)(-sec|-min)?(\s*×)?/g,
    (match, n, unit, sets) => {
      if (sets) return match;
      if (unit)
        return `${Math.max(1, Math.round((Number(n) * (unit === "-min" ? 60 : 1) * effort) / 100))}-sec`;
      return String(Math.max(1, Math.ceil((Number(n) * effort) / 100)));
    },
  );
}
/** A stable shuffle: refreshing or completing a door never moves the presents. */
export function adventDays(c: Challenge, seed: string): number[] {
  const days = c.workouts.map((_, i) => c.start + i);
  let value = 2166136261;
  for (const char of `${SEASON}:${c.id}:${seed}`)
    value = Math.imul(value ^ char.charCodeAt(0), 16777619) >>> 0;
  for (let i = days.length - 1; i > 0; i--) {
    value = (Math.imul(value, 1664525) + 1013904223) >>> 0;
    const j = value % (i + 1);
    [days[i], days[j]] = [days[j], days[i]];
  }
  return days;
}
