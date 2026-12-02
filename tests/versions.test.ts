import test from "node:test";
import assert from "node:assert/strict";
import {
  challenges,
  scaledWorkout,
  distanceTarget,
  adventDays,
} from "../src/challenges.ts";
test("distance versions scale precisely, including fractions of a kilometre", () => {
  const c = challenges[0];
  assert.equal(scaledWorkout(c, 1, 25), "0.5 KM");
  assert.equal(scaledWorkout(c, 1, 50), "1 KM");
  assert.equal(scaledWorkout(c, 1, 75), "1.5 KM");
  assert.equal(scaledWorkout(c, 1, 100), "2 KM");
  assert.equal(distanceTarget(c, 3, 25), 1.25);
});
test("repetitions round up, sets remain unchanged, and minutes convert to scaled seconds", () => {
  const c = challenges[1];
  assert.equal(scaledWorkout(c, 1, 25), "13 Air Squats");
  assert.equal(scaledWorkout(c, 2, 50), "15 Push-Ups");
  assert.equal(scaledWorkout(c, 6, 25), "3 × 11-sec Plank");
  assert.equal(scaledWorkout(c, 16, 25), "3 × 15-sec Wall Sit");
  assert.equal(
    scaledWorkout(challenges[2], 24, 25),
    "15-sec Plank + 5 Crunches",
  );
  assert.equal(
    scaledWorkout(challenges[2], 21, 50),
    "15-sec Side Plank Left + 15-sec Side Plank Right",
  );
});
test("the original plans are unchanged and every Christmas finale term scales", () => {
  for (const c of challenges)
    for (let day = c.start; day <= c.end; day++)
      assert.equal(scaledWorkout(c, day, 100), c.workouts[day - c.start]);
  assert.equal(
    scaledWorkout(challenges[1], 25, 25),
    "25 Air Squats • 13 Push-Ups • 25 Walking Lunges • 8 Burpee Broad Jumps • 25 Wall Balls • 25 Mountain Climbers",
  );
});
test("door placement is shuffled but stable, and includes every date exactly once", () => {
  for (const c of challenges) {
    const order = adventDays(c, "elf");
    assert.deepEqual(order, adventDays(c, "elf"));
    assert.equal(new Set(order).size, c.workouts.length);
    assert.deepEqual(
      [...order].sort((a, b) => a - b),
      c.workouts.map((_, i) => c.start + i),
    );
    assert.notDeepEqual(
      order,
      c.workouts.map((_, i) => c.start + i),
    );
    assert.notDeepEqual(order, adventDays(c, "another-elf"));
  }
});
