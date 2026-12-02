import {
  avatarOptions,
  EFFORT_LEVELS,
  distanceTarget,
  type EffortPercent,
  canComplete,
  challenges,
  torontoDate,
  type ChallengeId,
} from "../src/challenges.ts";
interface Env {
  DB: D1Database;
  ASSETS: Fetcher;
}
const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
const enc = new TextEncoder();
const hex = (b: ArrayBuffer) =>
  Array.from(new Uint8Array(b), (x) => x.toString(16).padStart(2, "0")).join(
    "",
  );
const random = () => hex(crypto.getRandomValues(new Uint8Array(32)).buffer);
const digest = async (s: string) =>
  hex(await crypto.subtle.digest("SHA-256", enc.encode(s)));
async function password(s: string, salt: string) {
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(s),
    "PBKDF2",
    false,
    ["deriveBits"],
  );
  return hex(
    await crypto.subtle.deriveBits(
      {
        name: "PBKDF2",
        salt: enc.encode(salt),
        iterations: 100000,
        hash: "SHA-256",
      },
      key,
      256,
    ),
  );
}
function equal(a: string, b: string) {
  if (a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}
class HttpError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}
function assert(ok: unknown, message: string, status = 400): asserts ok {
  if (!ok) throw new HttpError(status, message);
}
async function limit(db: D1Database, key: string, max: number) {
  const now = Date.now();
  const r = await db
    .prepare(
      "INSERT INTO rate_limits(key,count,reset_at) VALUES(?,1,?) ON CONFLICT(key) DO UPDATE SET count=CASE WHEN reset_at<? THEN 1 ELSE count+1 END,reset_at=CASE WHEN reset_at<? THEN excluded.reset_at ELSE reset_at END RETURNING count",
    )
    .bind(key, now + 900000, now, now)
    .first<{ count: number }>();
  assert(
    r && r.count <= max,
    "A little breather! Please try again in 15 minutes.",
    429,
  );
}
async function session(env: Env, request: Request, userId: string) {
  const token = random();
  await env.DB.prepare(
    "INSERT INTO sessions(token_hash,user_id,expires_at) VALUES(?,?,?)",
  )
    .bind(await digest(token), userId, Date.now() + 30 * 86400000)
    .run();
  return `gobi_session=${token}; HttpOnly; SameSite=Strict; Path=/; Max-Age=2592000${new URL(request.url).protocol === "https:" ? "; Secure" : ""}`;
}
async function current(env: Env, req: Request) {
  const token = req.headers
    .get("Cookie")
    ?.match(/(?:^|;\s*)gobi_session=([a-f0-9]{64})(?:;|$)/)?.[1];
  if (!token) return null;
  return env.DB.prepare(
    "SELECT u.id,u.nickname,u.avatar,u.gentle,u.created_at FROM users u JOIN sessions s ON s.user_id=u.id WHERE s.token_hash=? AND s.expires_at>?",
  )
    .bind(await digest(token), Date.now())
    .first();
}
async function state(env: Env, user: Record<string, unknown>) {
  const [e, c] = await Promise.all([
    env.DB.prepare(
      "SELECT challenge_id,effort_percent FROM enrollments WHERE user_id=?",
    )
      .bind(user.id)
      .all(),
    env.DB.prepare(
      "SELECT challenge_id,day,completed_date,actual_km,effort_percent FROM completions WHERE user_id=?",
    )
      .bind(user.id)
      .all(),
  ]);
  return {
    user,
    enrollments: e.results.map((x) => x.challenge_id),
    efforts: Object.fromEntries(
      e.results.map((x) => [x.challenge_id, x.effort_percent]),
    ),
    completions: c.results,
    today: torontoDate(),
  };
}
async function api(req: Request, env: Env) {
  const path = new URL(req.url).pathname;
  const method = req.method;
  const today = torontoDate();
  if (method !== "GET") {
    assert(
      req.headers.get("Origin") === new URL(req.url).origin,
      "Request origin not allowed.",
      403,
    );
    assert(
      req.headers.get("Content-Type")?.includes("application/json"),
      "JSON required.",
      415,
    );
    const len = Number(req.headers.get("Content-Length") || 0);
    assert(len <= 8192, "Request too large.", 413);
  }
  let body: Record<string, unknown> = {};
  if (method !== "GET") {
    const raw = await req.text();
    assert(raw.length <= 8192, "Request too large.", 413);
    try {
      body = JSON.parse(raw);
      assert(
        body && typeof body === "object" && !Array.isArray(body),
        "Invalid request.",
      );
    } catch {
      throw new HttpError(400, "Invalid request.");
    }
  }
  if (path === "/api/auth" && method === "POST") {
    const mode = body.mode;
    assert(
      ["signup", "login", "recover"].includes(String(mode)),
      "Unknown login action.",
    );
    const nickname =
      typeof body.nickname === "string" ? body.nickname.trim() : "";
    const passphrase =
      typeof body.passphrase === "string" ? body.passphrase : "";
    assert(
      /^[\p{L}\p{N} _.-]{2,24}$/u.test(nickname),
      "Use 2–24 letters, numbers, spaces, dots, underscores or hyphens.",
    );
    assert(
      passphrase.length >= 10 && passphrase.length <= 128,
      "Use a passphrase of 10–128 characters.",
    );
    const ip = await digest(req.headers.get("CF-Connecting-IP") || "local");
    await limit(env.DB, `auth:${ip}`, 20);
    await limit(env.DB, `name:${await digest(nickname.toLowerCase())}`, 20);
    if (mode === "signup") {
      assert(
        today <= "2026-12-25",
        "The 2026 season is closed. We’ll return Christmas 2027.",
      );
      await limit(env.DB, `signup:${ip}`, 5);
      const avatar = String(body.avatar || "initial");
      assert(avatarOptions.includes(avatar), "Choose an available avatar.");
      const id = crypto.randomUUID(),
        salt = random(),
        recovery = random();
      const hash = await password(passphrase, salt);
      try {
        await env.DB.prepare(
          "INSERT INTO users(id,nickname,password_hash,salt,recovery_hash,avatar) VALUES(?,?,?,?,?,?)",
        )
          .bind(id, nickname, hash, salt, await digest(recovery), avatar)
          .run();
      } catch (e) {
        if (String(e).includes("UNIQUE"))
          throw new HttpError(
            409,
            "That nickname is already taken. Try another festive alias.",
          );
        throw e;
      }
      return new Response(JSON.stringify({ recovery }), {
        headers: {
          "Content-Type": "application/json",
          "Cache-Control": "no-store",
          "Set-Cookie": await session(env, req, id),
        },
      });
    }
    const u = await env.DB.prepare(
      "SELECT * FROM users WHERE nickname=? COLLATE NOCASE",
    )
      .bind(nickname)
      .first<{
        id: string;
        salt: string;
        password_hash: string;
        recovery_hash: string;
      }>();
    if (mode === "login") {
      const hash = await password(
        passphrase,
        u?.salt || "unavailable-account-salt",
      );
      assert(
        u && equal(hash, u.password_hash),
        "Nickname or passphrase did not match.",
        401,
      );
      return new Response("{}", {
        headers: {
          "Content-Type": "application/json",
          "Cache-Control": "no-store",
          "Set-Cookie": await session(env, req, u.id),
        },
      });
    }
    assert(
      u &&
        typeof body.recovery === "string" &&
        equal(await digest(body.recovery.trim()), u.recovery_hash),
      "Nickname or recovery code did not match.",
      401,
    );
    const salt = random(),
      recovery = random();
    await env.DB.batch([
      env.DB.prepare(
        "UPDATE users SET salt=?,password_hash=?,recovery_hash=? WHERE id=?",
      ).bind(
        salt,
        await password(passphrase, salt),
        await digest(recovery),
        u.id,
      ),
      env.DB.prepare("DELETE FROM sessions WHERE user_id=?").bind(u.id),
    ]);
    return new Response(JSON.stringify({ recovery }), {
      headers: {
        "Content-Type": "application/json",
        "Cache-Control": "no-store",
        "Set-Cookie": await session(env, req, u.id),
      },
    });
  }
  const user = await current(env, req);
  assert(user, "Please sign in to continue.", 401);
  if (path === "/api/me" && method === "GET")
    return json(await state(env, user));
  if (path === "/api/logout" && method === "POST") {
    const token = req.headers
      .get("Cookie")
      ?.match(/gobi_session=([a-f0-9]{64})/)?.[1];
    if (token)
      await env.DB.prepare("DELETE FROM sessions WHERE token_hash=?")
        .bind(await digest(token))
        .run();
    return new Response("{}", {
      headers: {
        "Content-Type": "application/json",
        "Set-Cookie":
          "gobi_session=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0",
      },
    });
  }
  if (path === "/api/enroll" && method === "POST") {
    assert(
      today <= "2026-12-25",
      "The season is closed. Your selected challenges are preserved.",
    );
    assert(
      Array.isArray(body.challenges) &&
        body.challenges.length > 0 &&
        body.challenges.length <= 3,
      "Choose at least one challenge.",
    );
    const ids = [...new Set(body.challenges)];
    assert(
      ids.every((id) => challenges.some((c) => c.id === id)),
      "Unknown challenge.",
    );
    const efforts = (body.efforts ?? {}) as Record<string, unknown>;
    assert(
      typeof efforts === "object" &&
        efforts !== null &&
        !Array.isArray(efforts),
      "Invalid workout versions.",
    );
    assert(
      ids.every(
        (id) =>
          efforts[String(id)] === undefined ||
          EFFORT_LEVELS.includes(efforts[String(id)] as EffortPercent),
      ),
      "Choose 25%, 50%, 75%, or 100%.",
    );
    await env.DB.batch(
      ids.map((id) =>
        env.DB.prepare(
          "INSERT OR IGNORE INTO enrollments(user_id,challenge_id,effort_percent) VALUES(?,?,?)",
        ).bind(user.id, id, efforts[String(id)] ?? 100),
      ),
    );
    return json(await state(env, user));
  }
  if (path === "/api/effort" && method === "POST") {
    assert(today <= "2026-12-25", "The season is closed.");
    assert(
      challenges.some((c) => c.id === body.challenge) &&
        EFFORT_LEVELS.includes(body.effort as EffortPercent),
      "Choose a valid challenge and version.",
    );
    const joined = await env.DB.prepare(
      "SELECT effort_percent FROM enrollments WHERE user_id=? AND challenge_id=?",
    )
      .bind(user.id, body.challenge)
      .first();
    assert(joined, "Join this challenge first.", 403);
    await env.DB.prepare(
      "UPDATE enrollments SET effort_percent=? WHERE user_id=? AND challenge_id=?",
    )
      .bind(body.effort, user.id, body.challenge)
      .run();
    return json(await state(env, user));
  }
  if (path === "/api/profile" && method === "POST") {
    assert(
      avatarOptions.includes(String(body.avatar)) &&
        typeof body.gentle === "boolean",
      "Invalid profile.",
    );
    await env.DB.prepare("UPDATE users SET avatar=?,gentle=? WHERE id=?")
      .bind(body.avatar, body.gentle ? 1 : 0, user.id)
      .run();
    return json(
      await state(env, {
        ...user,
        avatar: body.avatar,
        gentle: body.gentle ? 1 : 0,
      }),
    );
  }
  if (path === "/api/complete" && method === "POST") {
    const c = challenges.find((c) => c.id === body.challenge);
    const day = Number(body.day);
    assert(
      c && canComplete(c, day, today),
      "That door is locked or the season has finished.",
    );
    const enrolled = await env.DB.prepare(
      "SELECT effort_percent FROM enrollments WHERE user_id=? AND challenge_id=?",
    )
      .bind(user.id, c.id)
      .first();
    assert(enrolled, "Join this challenge first.", 403);
    assert(typeof body.complete === "boolean", "Completion status required.");
    if (body.complete) {
      const effort = (body.effort ?? enrolled.effort_percent) as EffortPercent;
      assert(EFFORT_LEVELS.includes(effort), "Choose 25%, 50%, 75%, or 100%.");
      const target = distanceTarget(c, day, effort);
      let km: number | null = null;
      if (c.id === "distance") {
        km = body.actualKm == null ? target : Number(body.actualKm);
        assert(
          Number.isFinite(km) && km >= target && km <= 500,
          "Distance must meet today’s target (maximum 500 km).",
        );
      }
      await env.DB.prepare(
        "INSERT OR IGNORE INTO completions(user_id,challenge_id,day,completed_date,actual_km,effort_percent) VALUES(?,?,?,?,?,?)",
      )
        .bind(user.id, c.id, day, today, km, effort)
        .run();
    } else
      await env.DB.prepare(
        "DELETE FROM completions WHERE user_id=? AND challenge_id=? AND day=?",
      )
        .bind(user.id, c.id, day)
        .run();
    return json(await state(env, user));
  }
  if (path === "/api/community" && method === "GET") {
    const [users, enrollments, completions] = await Promise.all([
      env.DB.prepare(
        "SELECT id,nickname,avatar FROM users WHERE EXISTS(SELECT 1 FROM enrollments e WHERE e.user_id=users.id) ORDER BY nickname COLLATE NOCASE",
      ).all(),
      env.DB.prepare("SELECT user_id,challenge_id FROM enrollments").all(),
      env.DB.prepare("SELECT user_id,challenge_id,day FROM completions").all(),
    ]);
    return json(
      users.results.map((u) => ({
        ...u,
        enrollments: enrollments.results
          .filter((e) => e.user_id === u.id)
          .map((e) => e.challenge_id),
        completions: completions.results
          .filter((c) => c.user_id === u.id)
          .map((c) => ({ challenge_id: c.challenge_id, day: c.day })),
      })),
    );
  }
  return json({ error: "Not found." }, 404);
}
export default {
  async fetch(req: Request, env: Env) {
    try {
      if (new URL(req.url).pathname.startsWith("/api/"))
        return await api(req, env);
      const pathname = new URL(req.url).pathname;
      const challengePage = challenges.find(
        (c) => pathname === `/challenges/${c.id}`,
      );
      let res = await env.ASSETS.fetch(
        challengePage ? new Request(new URL("/", req.url), req) : req,
      );
      if (challengePage) {
        const title = `${challengePage.name} · Project Gobi Advent`;
        const description = `Join anytime during December ${challengePage.start}–${challengePage.end}. Choose 25%, 50%, 75% or 100% of the workout. Everyone is welcome—no competition, just community.`;
        const canonical = `https://advent.gobinath.com/challenges/${challengePage.id}`;
        res = new HTMLRewriter()
          .on("title", {
            element(el) {
              el.setInnerContent(title);
            },
          })
          .on('meta[name="description"],meta[property="og:description"]', {
            element(el) {
              el.setAttribute("content", description);
            },
          })
          .on('meta[property="og:title"]', {
            element(el) {
              el.setAttribute("content", title);
            },
          })
          .on('meta[property="og:url"]', {
            element(el) {
              el.setAttribute("content", canonical);
            },
          })
          .on('link[rel="canonical"]', {
            element(el) {
              el.setAttribute("href", canonical);
            },
          })
          .transform(res);
      }
      const headers = new Headers(res.headers);
      headers.set("X-Content-Type-Options", "nosniff");
      headers.set("Referrer-Policy", "same-origin");
      headers.set("X-Frame-Options", "DENY");
      headers.set(
        "Content-Security-Policy",
        "default-src 'self'; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; script-src 'self'; connect-src 'self'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'",
      );
      return new Response(res.body, { status: res.status, headers });
    } catch (e) {
      if (e instanceof HttpError) return json({ error: e.message }, e.status);
      console.error(
        "Request failed",
        e instanceof Error ? e.message : "unknown",
      );
      return json({ error: "The elves hit a snag. Please try again." }, 500);
    }
  },
} satisfies ExportedHandler<Env>;
