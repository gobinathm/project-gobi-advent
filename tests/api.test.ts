import test from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";
import worker from "../worker/index.ts";

function database() {
  const sql = new DatabaseSync(":memory:");
  sql.exec(
    readFileSync(
      new URL("../migrations/0001_initial.sql", import.meta.url),
      "utf8",
    ),
  );
  sql.exec(
    readFileSync(
      new URL("../migrations/0002_effort_levels.sql", import.meta.url),
      "utf8",
    ),
  );
  sql.exec("PRAGMA foreign_keys=ON");
  const prepare = (query: string, args: unknown[] = []) => ({
    bind: (...values: unknown[]) => prepare(query, values),
    async first() {
      return sql.prepare(query).get(...(args as [])) || null;
    },
    async all() {
      return { results: sql.prepare(query).all(...(args as [])) };
    },
    async run() {
      return sql.prepare(query).run(...(args as []));
    },
  });
  return {
    prepare,
    async batch(statements: { run: () => Promise<unknown> }[]) {
      sql.exec("BEGIN");
      try {
        const rows = [];
        for (const s of statements) rows.push(await s.run());
        sql.exec("COMMIT");
        return rows;
      } catch (e) {
        sql.exec("ROLLBACK");
        throw e;
      }
    },
  };
}
test("real API lifecycle: identity, enrollment, dates, completion, privacy, recovery", async (t) => {
  t.mock.timers.enable({
    apis: ["Date"],
    now: new Date("2026-12-14T17:00:00Z"),
  });
  const env = {
    DB: database(),
    ASSETS: { fetch: () => new Response("asset") },
  };
  const request = async (
    path: string,
    body?: unknown,
    cookie = "",
    origin = "http://local.test",
  ) =>
    worker.fetch(
      new Request(`http://local.test/api/${path}`, {
        method: body === undefined ? "GET" : "POST",
        headers: {
          "Content-Type": "application/json",
          Origin: origin,
          Cookie: cookie,
        },
        body: body === undefined ? undefined : JSON.stringify(body),
      }),
      env as never,
    );
  assert.equal((await request("me")).status, 401);
  assert.equal(
    (
      await request(
        "auth",
        {
          mode: "signup",
          nickname: "FestiveFox",
          passphrase: "a festive passphrase",
        },
        "",
        "http://elsewhere.test",
      )
    ).status,
    403,
  );
  const signup = await request("auth", {
    mode: "signup",
    nickname: "FestiveFox",
    passphrase: "a festive passphrase",
    avatar: "🦊",
  });
  assert.equal(signup.status, 200);
  const { recovery } = (await signup.json()) as { recovery: string };
  assert.equal(recovery.length, 64);
  let cookie = signup.headers.get("Set-Cookie")!.split(";")[0];
  assert.match(signup.headers.get("Set-Cookie")!, /HttpOnly; SameSite=Strict/);
  assert.equal(
    (
      await request("auth", {
        mode: "signup",
        nickname: "festivefox",
        passphrase: "a festive passphrase",
      })
    ).status,
    409,
  );
  assert.equal(
    (
      await request("auth", {
        mode: "login",
        nickname: "FestiveFox",
        passphrase: "wrong passphrase",
      })
    ).status,
    401,
  );
  assert.equal(
    (await request("enroll", { challenges: ["distance", "core"] }, cookie))
      .status,
    200,
  );
  assert.equal(
    (
      await request(
        "complete",
        { challenge: "hyrox", day: 1, complete: true },
        cookie,
      )
    ).status,
    403,
  );
  assert.equal(
    (
      await request(
        "complete",
        { challenge: "distance", day: 15, complete: true },
        cookie,
      )
    ).status,
    400,
  );
  assert.equal(
    (
      await request(
        "complete",
        { challenge: "core", day: 1, complete: true },
        cookie,
      )
    ).status,
    400,
  );
  assert.equal(
    (
      await request(
        "complete",
        { challenge: "distance", day: 1, complete: true, actualKm: 1 },
        cookie,
      )
    ).status,
    400,
  );
  let r = await request(
    "complete",
    { challenge: "distance", day: 1, complete: true, actualKm: 2.5 },
    cookie,
  );
  assert.equal(r.status, 200);
  let data = (await r.json()) as any;
  assert.equal(data.completions[0].completed_date, "2026-12-14");
  assert.equal(data.completions[0].actual_km, 2.5);
  await request(
    "complete",
    { challenge: "distance", day: 1, complete: true, actualKm: 2.5 },
    cookie,
  );
  data = await (await request("me", undefined, cookie)).json();
  assert.equal(data.completions.length, 1);
  await request(
    "complete",
    { challenge: "core", day: 13, complete: true },
    cookie,
  );
  const board = (await (
    await request("community", undefined, cookie)
  ).json()) as any[];
  assert.equal(board[0].completions.length, 2);
  assert.equal(board[0].nickname, "FestiveFox");
  assert.equal("password_hash" in board[0], false);
  assert.equal("recovery_hash" in board[0], false);
  assert.equal("completed_date" in board[0].completions[0], false);
  await request(
    "complete",
    { challenge: "distance", day: 1, complete: false },
    cookie,
  );
  data = await (await request("me", undefined, cookie)).json();
  assert.equal(data.completions.length, 1);
  r = await request("profile", { avatar: "🐧", gentle: true }, cookie);
  data = await r.json();
  assert.equal(data.user.gentle, 1);
  assert.equal(data.user.avatar, "🐧");
  assert.equal(
    (await request("effort", { challenge: "distance", effort: 25 }, cookie))
      .status,
    200,
  );
  assert.equal(
    (await request("effort", { challenge: "distance", effort: 10 }, cookie))
      .status,
    400,
  );
  assert.equal(
    (await request("effort", { challenge: "hyrox", effort: 25 }, cookie))
      .status,
    403,
  );
  assert.equal(
    (
      await request(
        "complete",
        { challenge: "distance", day: 1, complete: true, actualKm: 0.49 },
        cookie,
      )
    ).status,
    400,
  );
  r = await request(
    "complete",
    { challenge: "distance", day: 1, complete: true, actualKm: 0.5 },
    cookie,
  );
  assert.equal(r.status, 200);
  data = await r.json();
  assert.equal(data.efforts.distance, 25);
  assert.equal(
    data.completions.find((x: any) => x.challenge_id === "distance")
      .effort_percent,
    25,
  );
  await request("effort", { challenge: "distance", effort: 100 }, cookie);
  data = await (await request("me", undefined, cookie)).json();
  assert.equal(data.efforts.distance, 100);
  assert.equal(
    data.completions.find((x: any) => x.challenge_id === "distance")
      .effort_percent,
    25,
  );
  assert.equal(
    (
      await request(
        "complete",
        {
          challenge: "distance",
          day: 2,
          complete: true,
          actualKm: 1,
          effort: 25,
        },
        cookie,
      )
    ).status,
    200,
  );
  assert.equal(
    (
      await request(
        "complete",
        {
          challenge: "distance",
          day: 3,
          complete: true,
          actualKm: 1,
          effort: 0,
        },
        cookie,
      )
    ).status,
    400,
  );
  const reset = await request("auth", {
    mode: "recover",
    nickname: "FestiveFox",
    passphrase: "new festive passphrase",
    recovery,
  });
  assert.equal(reset.status, 200);
  const nextRecovery = ((await reset.json()) as any).recovery;
  assert.notEqual(nextRecovery, recovery);
  assert.equal((await request("me", undefined, cookie)).status, 401);
  cookie = reset.headers.get("Set-Cookie")!.split(";")[0];
  assert.equal((await request("me", undefined, cookie)).status, 200);
  assert.equal(
    (
      await request("auth", {
        mode: "recover",
        nickname: "FestiveFox",
        passphrase: "third festive passphrase",
        recovery,
      })
    ).status,
    401,
  );
  t.mock.timers.setTime(new Date("2026-12-26T17:00:00Z").getTime());
  assert.equal(
    (
      await request("auth", {
        mode: "signup",
        nickname: "LateElf",
        passphrase: "a festive passphrase",
      })
    ).status,
    400,
  );
  assert.equal(
    (await request("enroll", { challenges: ["hyrox"] }, cookie)).status,
    400,
  );
  assert.equal(
    (
      await request(
        "complete",
        { challenge: "core", day: 13, complete: false },
        cookie,
      )
    ).status,
    400,
  );
  assert.equal(
    (
      await request(
        "complete",
        { challenge: "distance", day: 2, complete: true },
        cookie,
      )
    ).status,
    400,
  );
  assert.equal((await request("logout", {}, cookie)).status, 200);
  assert.equal((await request("me", undefined, cookie)).status, 401);
});
