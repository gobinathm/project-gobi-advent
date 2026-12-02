import test from "node:test";
import assert from "node:assert/strict";
import {
  startOptions,
  canComplete,
  challenges,
  dateFor,
  torontoDate,
  workout,
} from "../src/challenges.ts";
test("the source distance calendar totals exactly 100 km across 24 days", () => {
  const c = challenges[0];
  assert.equal(
    c.distances!.reduce((a, b) => a + b, 0),
    100,
  );
  assert.equal(c.workouts.length, 24);
  assert.equal(workout(c, 13), "9 KM");
  assert.equal(workout(c, 24), "7 KM");
});
test("core starts December 13 and retains its own workout numbering", () => {
  const c = challenges[2];
  assert.equal(workout(c, 13), "20 Crunches");
  assert.equal(workout(c, 24), "1-min Plank + 20 Crunches");
  assert.equal(c.end - c.start + 1, c.workouts.length);
});
test("Toronto midnight gates dates independently from UTC", () => {
  assert.equal(torontoDate(new Date("2026-12-02T04:59:59Z")), "2026-12-01");
  assert.equal(torontoDate(new Date("2026-12-02T05:00:00Z")), "2026-12-02");
});
test("future doors lock, catch-up stays open through Christmas, then freezes", () => {
  const c = challenges[0];
  assert.equal(canComplete(c, 2, "2026-12-01"), false);
  assert.equal(canComplete(c, 1, "2026-12-25"), true);
  assert.equal(canComplete(c, 1, "2026-12-26"), false);
  assert.equal(canComplete(c, 1, "2026-11-30"), false);
  assert.equal(canComplete(c, 25, "2026-12-25"), false);
  assert.equal(canComplete(c, 1.5, "2026-12-25"), false);
});
test("HYROX includes the full Christmas Day finale", () => {
  const c = challenges[1];
  assert.equal(c.workouts.length, 25);
  assert.match(
    workout(c, 25),
    /100 Air Squats.*50 Push-Ups.*100 Walking Lunges.*30 Burpee Broad Jumps.*100 Wall Balls.*100 Mountain Climbers/,
  );
  assert.equal(canComplete(c, 25, dateFor(25)), true);
});

test("late starts offer today and the first unfinished earlier door without shifting dates", () => {
  const c = challenges[0];
  assert.deepEqual(startOptions(c, [], "2026-12-02"), {
    todayDay: 2,
    catchUpDay: 1,
  });
  const one = {
    challenge_id: "distance" as const,
    day: 1,
    completed_date: "2026-12-02",
    actual_km: 2,
  };
  assert.deepEqual(startOptions(c, [one], "2026-12-02"), {
    todayDay: 2,
    catchUpDay: null,
  });
  assert.deepEqual(startOptions(c, [], "2026-12-01"), {
    todayDay: 1,
    catchUpDay: null,
  });
  assert.deepEqual(startOptions(c, [], "2026-12-26"), {
    todayDay: null,
    catchUpDay: null,
  });
});
test("late-start suggestions respect the core start date and each challenge’s own completions", () => {
  const c = challenges[2];
  assert.deepEqual(startOptions(c, [], "2026-12-02"), {
    todayDay: null,
    catchUpDay: null,
  });
  assert.deepEqual(
    startOptions(
      c,
      [
        {
          challenge_id: "distance",
          day: 13,
          completed_date: "2026-12-13",
          actual_km: 9,
        },
      ],
      "2026-12-14",
    ),
    { todayDay: 14, catchUpDay: 13 },
  );
  assert.deepEqual(startOptions(challenges[0], [], "2026-12-25"), {
    todayDay: null,
    catchUpDay: 1,
  });
});
