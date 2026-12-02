import test from "node:test";
import assert from "node:assert/strict";
import { challenges, type Completion } from "../src/challenges.ts";
import {
  earnedMilestones,
  newlyEarnedMilestone,
  shareDimensions,
} from "../src/milestones.ts";
const entries = (id: Completion["challenge_id"], n: number): Completion[] =>
  Array.from({ length: n }, (_, i) => ({
    challenge_id: id,
    day: (id === "core" ? 13 : 1) + i,
    completed_date: "2026-12-25",
    actual_km: null,
  }));
test("24-day challenge unlocks each quarter exactly at 6, 12, 18, 24 workouts", () => {
  const c = challenges[0];
  assert.deepEqual(earnedMilestones(c, entries(c.id, 5)), []);
  assert.deepEqual(earnedMilestones(c, entries(c.id, 6)), [25]);
  assert.deepEqual(earnedMilestones(c, entries(c.id, 12)), [25, 50]);
  assert.deepEqual(earnedMilestones(c, entries(c.id, 18)), [25, 50, 75]);
  assert.deepEqual(earnedMilestones(c, entries(c.id, 24)), [25, 50, 75, 100]);
});
test("HYROX uses actual ratios, so 24/25 is never 100% and rounded percentages cannot unlock early", () => {
  const c = challenges[1];
  assert.deepEqual(earnedMilestones(c, entries(c.id, 6)), []);
  assert.deepEqual(earnedMilestones(c, entries(c.id, 7)), [25]);
  assert.deepEqual(earnedMilestones(c, entries(c.id, 12)), [25]);
  assert.deepEqual(earnedMilestones(c, entries(c.id, 13)), [25, 50]);
  assert.deepEqual(earnedMilestones(c, entries(c.id, 18)), [25, 50]);
  assert.deepEqual(earnedMilestones(c, entries(c.id, 19)), [25, 50, 75]);
  assert.deepEqual(earnedMilestones(c, entries(c.id, 24)), [25, 50, 75]);
  assert.deepEqual(earnedMilestones(c, entries(c.id, 25)), [25, 50, 75, 100]);
});
test("core awards depend only on core completions, including catch-up entries", () => {
  const c = challenges[2];
  assert.deepEqual(
    earnedMilestones(c, [...entries("distance", 24), ...entries("core", 3)]),
    [25],
  );
  assert.deepEqual(earnedMilestones(c, entries("core", 12)), [25, 50, 75, 100]);
});
test("celebration only triggers when a threshold is newly crossed, not on undo or repeated completion", () => {
  const c = challenges[0];
  assert.equal(
    newlyEarnedMilestone(c, entries("distance", 5), entries("distance", 6)),
    25,
  );
  assert.equal(
    newlyEarnedMilestone(c, entries("distance", 6), entries("distance", 6)),
    undefined,
  );
  assert.equal(
    newlyEarnedMilestone(c, entries("distance", 6), entries("distance", 5)),
    undefined,
  );
});
test("exports use Instagram story and square post dimensions", () => {
  assert.deepEqual(shareDimensions.story, { width: 1080, height: 1920 });
  assert.deepEqual(shareDimensions.post, { width: 1080, height: 1080 });
});
