import { useEffect, useState, type FormEvent } from "react";
import {
  TreePine,
  Mountain,
  Check,
  Lock,
  ChevronRight,
  CalendarDays,
  Users,
  LayoutDashboard,
  LogOut,
  Settings,
  X,
  Gift,
  Flame,
  Footprints,
  Dumbbell,
  CheckCircle2,
  Snowflake,
  PartyPopper,
  LoaderCircle,
  Share2,
  ShieldCheck,
} from "lucide-react";
import {
  avatarOptions,
  canComplete,
  challenges,
  dateFor,
  progress,
  effortFor,
  distanceTarget,
  scaledWorkout,
  adventDays,
  type EffortPercent,
  startOptions,
  torontoDate,
  workout,
  type Challenge,
  type ChallengeId,
  type Completion,
  type State,
} from "./challenges";
import EffortPicker from "./EffortPicker";
import InviteShare from "./InviteShare";
import ChallengePage from "./ChallengePage";
import PrivacyNotice, { privacySummary } from "./PrivacyNotice";
import ShareMilestone from "./ShareMilestone";
import {
  earnedMilestones,
  MILESTONES,
  newlyEarnedMilestone,
  type Milestone,
} from "./milestones";
async function api<T>(path: string, body?: unknown): Promise<T> {
  const r = await fetch(
    `/api/${path}`,
    body === undefined
      ? { credentials: "same-origin" }
      : {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "same-origin",
          body: JSON.stringify(body),
        },
  );
  const data = (await r.json()) as T & { error?: string };
  if (!r.ok)
    throw new Error(data.error || "Something went wrong. Please try again.");
  return data;
}
const Icon = ({ id, size = 22 }: { id: ChallengeId; size?: number }) =>
  id === "distance" ? (
    <Footprints size={size} />
  ) : id === "hyrox" ? (
    <Dumbbell size={size} />
  ) : (
    <Flame size={size} />
  );
function Avatar({ name, avatar }: { name: string; avatar: string }) {
  return (
    <span className="avatar">
      {avatar === "initial" ? name.charAt(0).toUpperCase() : avatar}
    </span>
  );
}
function Brand() {
  return (
    <a href="/" className="brand" aria-label="Project Gobi home">
      <Mountain size={34} />
      <span>
        PROJECT GOBI<small>RUN · STRENGTH · HYROX</small>
      </span>
    </a>
  );
}
function Art({ id }: { id: ChallengeId }) {
  return (
    <div className={`challenge-art art-${id}`}>
      <img
        src="/challenge-art.jpg"
        alt={
          id === "distance"
            ? "Running shoe with festive red laces"
            : id === "hyrox"
              ? "Kettlebell wrapped in a Christmas ribbon"
              : "Yoga mat with a golden Christmas ornament"
        }
      />
      <span className="art-tag">
        <Icon id={id} size={16} />
        {id === "distance"
          ? "THE OUTDOOR ONE"
          : id === "hyrox"
            ? "THE SPICY ONE"
            : "THE CORE ONE"}
      </span>
    </div>
  );
}
type CommunityPerson = {
  id: string;
  nickname: string;
  avatar: string;
  enrollments: ChallengeId[];
  completions: Completion[];
};
export default function App() {
  const invited = challenges.find(
    (ch) =>
      window.location.pathname === `/challenges/${ch.id}` ||
      new URLSearchParams(window.location.search).get("challenge") === ch.id,
  );
  const [draftEfforts, setDraftEfforts] = useState<
    Partial<Record<ChallengeId, EffortPercent>>
  >({});
  const [doorEffort, setDoorEffort] = useState<EffortPercent>(100);
  const [inviteOpen, setInviteOpen] = useState(false),
    [inviteChallenge, setInviteChallenge] = useState<Challenge | null>(null);
  function openInvite(ch: Challenge | null = null) {
    setInviteChallenge(ch);
    setInviteOpen(true);
  }

  const [state, setState] = useState<State | null>(null),
    [loading, setLoading] = useState(true),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [view, setView] = useState("dashboard"),
    [mode, setMode] = useState("signup"),
    [authOpen, setAuthOpen] = useState(false),
    [avatar, setAvatar] = useState("initial"),
    [recovery, setRecovery] = useState(""),
    [saved, setSaved] = useState(false),
    [selected, setSelected] = useState<ChallengeId[]>([]),
    [selectOpen, setSelectOpen] = useState(false),
    [active, setActive] = useState<ChallengeId>("distance"),
    [door, setDoor] = useState<{ c: Challenge; day: number } | null>(null),
    [community, setCommunity] = useState<CommunityPerson[]>([]),
    [communityLoading, setCommunityLoading] = useState(false),
    [communityError, setCommunityError] = useState(""),
    [settings, setSettings] = useState(false),
    [toast, setToast] = useState(""),
    [privacyOpen, setPrivacyOpen] = useState(false),
    [shareCard, setShareCard] = useState<{
      challenge: Challenge;
      milestone: Milestone;
    } | null>(null);
  const today = state?.today || torontoDate(),
    ended = today > "2026-12-25",
    christmas = today === "2026-12-25";
  const enrolled = challenges.filter((c) => state?.enrollments.includes(c.id));
  const total = enrolled.reduce((s, c) => s + c.workouts.length, 0),
    done = state?.completions.length || 0,
    percent = total ? Math.round((done / total) * 100) : 0;
  async function refresh() {
    const s = await api<State>("me");
    setState(s);
    setSelected(
      s.enrollments.length
        ? invited && !s.enrollments.includes(invited.id)
          ? [...s.enrollments, invited.id]
          : s.enrollments
        : invited
          ? [invited.id]
          : [],
    );
    if (
      !s.enrollments.length ||
      (invited && !s.enrollments.includes(invited.id))
    )
      setSelectOpen(true);
    else if (!s.enrollments.includes(active))
      setActive(
        invited && s.enrollments.includes(invited.id)
          ? invited.id
          : s.enrollments[0],
      );
    return s;
  }
  useEffect(() => {
    api<State>("me")
      .then((s) => {
        setState(s);
        setSelected(
          s.enrollments.length
            ? invited && !s.enrollments.includes(invited.id)
              ? [...s.enrollments, invited.id]
              : s.enrollments
            : invited
              ? [invited.id]
              : [],
        );
        if (
          !s.enrollments.length ||
          (invited && !s.enrollments.includes(invited.id))
        )
          setSelectOpen(true);
        else
          setActive(
            invited && s.enrollments.includes(invited.id)
              ? invited.id
              : s.enrollments[0],
          );
      })
      .catch((e) => {
        if (e.message !== "Please sign in to continue.") setError(e.message);
      })
      .finally(() => setLoading(false));
  }, []);
  useEffect(() => {
    if (!state) return;
    const id = setInterval(() => {
      api<State>("me")
        .then(setState)
        .catch(() => {});
    }, 60000);
    return () => clearInterval(id);
  }, [state?.user.id]);
  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(() => setToast(""), 6000);
    return () => clearTimeout(id);
  }, [toast]);
  useEffect(() => {
    if (!state || (view !== "community" && !ended && !christmas)) return;
    setCommunityLoading(true);
    setCommunityError("");
    api<CommunityPerson[]>("community")
      .then(setCommunity)
      .catch((e) => setCommunityError(e.message))
      .finally(() => setCommunityLoading(false));
  }, [
    view,
    state?.completions.length,
    state?.enrollments.length,
    ended,
    christmas,
  ]);
  useEffect(() => {
    const open =
      authOpen ||
      !!recovery ||
      selectOpen ||
      settings ||
      !!door ||
      privacyOpen ||
      !!shareCard ||
      inviteOpen;
    if (!open) return;
    const previous = document.activeElement as HTMLElement | null;
    const modal = document.querySelector<HTMLElement>('[role="dialog"]');
    modal?.querySelector<HTMLElement>("button,input")?.focus();
    const handle = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (recovery || selectOpen) return;
        setAuthOpen(false);
        setSettings(false);
        setDoor(null);
        setInviteOpen(false);
        setPrivacyOpen(false);
        setShareCard(null);
      }
      if (e.key === "Tab" && modal) {
        const items = Array.from(
          modal.querySelectorAll<HTMLElement>(
            "button:not(:disabled),input:not(:disabled),select:not(:disabled),a[href]",
          ),
        );
        const first = items[0],
          last = items.at(-1);
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last?.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first?.focus();
        }
      }
    };
    document.addEventListener("keydown", handle);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", handle);
      document.body.style.overflow = overflow;
      previous?.focus();
    };
  }, [
    authOpen,
    recovery,
    selectOpen,
    settings,
    door,
    privacyOpen,
    shareCard,
    inviteOpen,
  ]);
  async function authenticate(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setBusy(true);
    const f = new FormData(e.currentTarget);
    try {
      const r = await api<{ recovery?: string }>("auth", {
        mode,
        nickname: f.get("nickname"),
        passphrase: f.get("passphrase"),
        recovery: f.get("recovery"),
        avatar,
      });
      setAuthOpen(false);
      if (r.recovery) {
        setRecovery(r.recovery);
        setSaved(false);
      } else await refresh();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function enroll() {
    setBusy(true);
    setError("");
    try {
      const s = await api<State>("enroll", {
        challenges: selected,
        efforts: draftEfforts,
      });
      setState(s);
      setSelectOpen(false);
      setActive(
        invited && selected.includes(invited.id) ? invited.id : selected[0],
      );
      setToast("Your festive adventure is ready. One day at a time.");
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function complete(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!door || !state) return;
    setBusy(true);
    setError("");
    const f = new FormData(e.currentTarget),
      existing = state.completions.some(
        (x) => x.challenge_id === door.c.id && x.day === door.day,
      );
    try {
      const s = await api<State>("complete", {
        challenge: door.c.id,
        day: door.day,
        complete: !existing,
        actualKm: f.get("km"),
        effort: doorEffort,
      });
      setState(s);
      setDoor(null);
      if (!existing) {
        const milestone = newlyEarnedMilestone(
          door.c,
          state.completions,
          s.completions,
        );
        if (milestone) setShareCard({ challenge: door.c, milestone });
      }
      setToast(
        existing
          ? "Completion undone. Your calendar is up to date."
          : dateFor(door.day) < today && !state.user.gentle
            ? state.completions.some((x) => x.completed_date === today)
              ? "Two doors, one comeback. Someone’s been negotiating with the advent calendar. 🎄"
              : "A comeback gift! This advent door finally put down its biscuit. 🎄"
            : "A little movement, a little Christmas magic. Well done! ✨",
      );
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  const c = challenges.find((c) => c.id === active)!;
  const suggestedStart = startOptions(c, state?.completions || [], today);
  const missed = state
    ? enrolled.reduce(
        (n, c) =>
          n +
          c.workouts.filter(
            (_, i) =>
              dateFor(c.start + i) < today &&
              !state.completions.some(
                (x) => x.challenge_id === c.id && x.day === c.start + i,
              ),
          ).length,
        0,
      )
    : 0;
  function openAuth(next: string) {
    setMode(ended ? "login" : next);
    setError("");
    setAuthOpen(true);
  }
  function openDoor(ch: Challenge, day: number) {
    setError("");
    setDoorEffort(
      state?.completions.find((x) => x.challenge_id === ch.id && x.day === day)
        ?.effort_percent ?? effortFor(state, ch.id),
    );
    setDoor({ c: ch, day });
  }
  function renderCommunity() {
    return (
      <>
        <div className="section-heading">
          <div>
            <p className="eyebrow">BETTER TOGETHER</p>
            <h2>
              {ended
                ? "The Christmas roll call"
                : christmas
                  ? "Christmas cheer, in progress"
                  : "The merry movement club"}
            </h2>
            <p>No podiums. No pace comparisons. Just people showing up.</p>
          </div>
          <Users className="section-icon" size={32} />
        </div>
        {communityLoading ? (
          <p role="status">Gathering the festive crew…</p>
        ) : communityError ? (
          <p className="error" role="alert">
            {communityError}
          </p>
        ) : community.length === 0 ? (
          <div className="empty">
            <Gift />
            <h3>The first present is yours.</h3>
            <p>Join a challenge to appear here.</p>
          </div>
        ) : (
          <div className="people-grid">
            {community.map((p) => {
              const target = p.enrollments.reduce(
                  (n, id) =>
                    n + challenges.find((c) => c.id === id)!.workouts.length,
                  0,
                ),
                count = p.completions.length,
                full = count === target;
              return (
                <article className="person-card" key={p.id}>
                  <div className="person-title">
                    <Avatar name={p.nickname} avatar={p.avatar} />
                    <div>
                      <h3>
                        {p.nickname}
                        {p.id === state?.user.id && <small> YOU</small>}
                      </h3>
                      <p>
                        {p.enrollments.length} festive{" "}
                        {p.enrollments.length === 1
                          ? "challenge"
                          : "challenges"}
                      </p>
                    </div>
                    {full && (
                      <span aria-label="All selected challenges complete">
                        🌟
                      </span>
                    )}
                  </div>
                  {p.enrollments.map((id) => {
                    const ch = challenges.find((c) => c.id === id)!,
                      n = p.completions.filter(
                        (x) => x.challenge_id === id,
                      ).length;
                    return (
                      <div className="person-progress" key={id}>
                        <span>
                          <Icon id={id} size={16} />
                          {ch.short}
                          <b>
                            {n}/{ch.workouts.length}
                          </b>
                        </span>
                        <div className="bar">
                          <i
                            style={{
                              width: `${(n / ch.workouts.length) * 100}%`,
                            }}
                          />
                        </div>
                      </div>
                    );
                  })}
                  {(ended || christmas) && (
                    <p className="award">
                      {full
                        ? "🏅 Every door opened. Certified festive legend."
                        : state?.user.gentle
                          ? "✨ Every bit of movement was worth celebrating."
                          : count === 0
                            ? "🎁 Saved all that energy for unwrapping presents."
                            : count >= target / 2
                              ? "🦌 A few scenic detours on the way to Christmas."
                              : "🍪 Came for the fitness. Stayed for the festive atmosphere."}
                    </p>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </>
    );
  }
  return (
    <>
      <div className="top-strip">
        <Snowflake size={13} />
        <span>DECEMBER 1–25, 2026</span>
        <span className="strip-dot">✦</span>
        <span>A LITTLE FESTIVE MADNESS</span>
        <Snowflake size={13} />
      </div>
      <header className="header">
        <Brand />
        {state ? (
          <nav aria-label="Main navigation">
            {[
              ["dashboard", "My dashboard"],
              ["community", "The community"],
            ].map(([v, label]) => (
              <button
                key={v}
                className={view === v ? "nav-active" : ""}
                onClick={() => setView(v)}
              >
                {v === "dashboard" ? (
                  <LayoutDashboard size={17} />
                ) : (
                  <Users size={17} />
                )}
                <span>{label}</span>
              </button>
            ))}
            <button
              className="profile-button"
              onClick={() => {
                setError("");
                setSettings(true);
              }}
              aria-label="Open profile settings"
            >
              <Avatar name={state.user.nickname} avatar={state.user.avatar} />
            </button>
          </nav>
        ) : (
          <div className="header-actions">
            <span className="header-motto">More movement. More merry.</span>
            <button
              className="button outline small"
              onClick={() => openAuth("login")}
            >
              Sign in
            </button>
          </div>
        )}
      </header>
      {loading ? (
        <main className="loading">
          <LoaderCircle className="spin" />
          <p>Lighting the Christmas lights…</p>
        </main>
      ) : !state && invited ? (
        <ChallengePage
          challenge={invited}
          effort={draftEfforts[invited.id] ?? 100}
          onEffort={(value) =>
            setDraftEfforts({ ...draftEfforts, [invited.id]: value })
          }
          onJoin={() => {
            setSelected([invited.id]);
            openAuth("signup");
          }}
          onInvite={() => openInvite(invited)}
          ended={ended}
        />
      ) : !state ? (
        <main>
          <section className="landing-hero">
            <div className="hero-copy">
              <p className="eyebrow">
                <span className="tiny-star">✦</span> YOUR DECEMBER, WITH A
                LITTLE EXTRA SPARK
              </p>
              <h1>
                {ended ? (
                  <>
                    Project Gobi Advent will return
                    <br />
                    <em>Christmas 2027.</em>
                  </>
                ) : (
                  <>
                    My kind of
                    <br />
                    <em>Christmas fun.</em>
                  </>
                )}
              </h1>
              <p>
                {ended ? (
                  <>
                    The 2026 season is wrapped. Thank you for every little bit
                    of movement.
                    <br />
                    Sign in to revisit your progress and celebrate the crew.
                  </>
                ) : (
                  <>
                    Three festive challenges. Your own pace.
                    <br />A little movement and a whole lot of merry.
                  </>
                )}
              </p>
              {!ended && (
                <div className="welcome-anytime">
                  <strong>
                    Everyone is welcome. Join anytime during the challenge.
                  </strong>
                  <p>
                    You don’t have to start on December 1. Choose 25%, 50%, 75%
                    or 100% of the workout. It’s a community, not a competition.
                  </p>
                </div>
              )}
              <div className="hero-actions">
                <button
                  className="button gold"
                  onClick={() => openAuth("signup")}
                >
                  {ended
                    ? "Revisit your festive season"
                    : "Find your festive challenge"}{" "}
                  <Gift size={18} />
                </button>
                <span>
                  No email. No pressure.
                  <br />
                  Just a nickname and a little spirit.
                </span>
              </div>
              <div className="hero-note">
                <span>🎄</span>
                <p>
                  No competition. No perfect streaks.
                  <br />
                  <strong>Just you, showing up for you.</strong>
                </p>
              </div>
              {!ended && (
                <p className="timezone-note">
                  Joining after Day 1? You’re still welcome. Start with today’s
                  workout or catch up on an earlier door—no doubles required.
                  All doors follow Toronto time, even if it’s already tomorrow
                  where you are.
                </p>
              )}
            </div>
            <div className="hero-visual">
              <img
                src="/challenge-art.jpg"
                alt="Festive running shoe, ribbon-wrapped kettlebell and yoga mat surrounded by Christmas lights"
              />
              <div className="hero-photo-caption">
                <span className="handwritten">A little festive madness</span>
                <span className="photo-seal">
                  25 DAYS
                  <br />
                  <b>OF MERRY</b>
                </span>
              </div>
            </div>
          </section>
          <section className="landing-challenges" id="challenges">
            <div className="section-heading">
              <div>
                <p className="eyebrow">PICK YOUR KIND OF FUN</p>
                <h2>One challenge. Or the whole sleigh.</h2>
              </div>
              <p>
                Choose what moves you.
                <br />
                We’ll take it one advent door at a time.
              </p>
            </div>
            <div className="challenge-grid">
              {challenges.map((ch) => (
                <article className="challenge-card" key={ch.id}>
                  <Art id={ch.id} />
                  <div className="card-content">
                    <p className="card-date">
                      DEC {ch.start}–{ch.end} <span>·</span>{" "}
                      {ch.workouts.length} DAYS
                    </p>
                    <h3>{ch.name}</h3>
                    <p>{ch.description}</p>
                    <a className="text-button" href={`/challenges/${ch.id}`}>
                      Explore the challenge <ChevronRight size={17} />
                    </a>
                    <div className="challenge-card-links">
                      <button
                        className="text-button"
                        onClick={() => openInvite(ch)}
                      >
                        <Share2 size={15} />
                        Share challenge
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </section>
          <section className="no-pressure">
            <TreePine />
            <h2>
              {ended ? "See you next Christmas." : "Movement is the present."}
            </h2>
            <p>
              Miss a day? Life happens. Catch up when you can, or simply open
              the next door.
              <br />
              This is your December. Let’s make it a good one.
            </p>
            <button className="button gold" onClick={() => openAuth("signup")}>
              {ended ? "View my 2026 journey" : "Count me in"}{" "}
              <Gift size={18} />
            </button>
          </section>
        </main>
      ) : (
        <main className="dashboard">
          {view === "community" ? (
            renderCommunity()
          ) : (
            <>
              {ended ? (
                <section className="season-banner">
                  <PartyPopper size={30} />
                  <div>
                    <p className="eyebrow">THAT’S A WRAP, 2026</p>
                    <h1>
                      Project Gobi Advent will return
                      <br />
                      <em>Christmas 2027.</em>
                    </h1>
                    <p>
                      Every little bit of movement counted. The calendar is
                      closed; the memories stay.
                    </p>
                    <button
                      className="text-button"
                      onClick={() => setView("community")}
                    >
                      See the Christmas roll call <ChevronRight size={18} />
                    </button>
                  </div>
                </section>
              ) : (
                <section className="welcome">
                  <div>
                    <p className="eyebrow">
                      {christmas
                        ? "MERRY CHRISTMAS, YOU FESTIVE LEGEND"
                        : "YOUR LITTLE CORNER OF CHRISTMAS"}
                    </p>
                    <h1>
                      {christmas
                        ? "You made it to Christmas"
                        : "Let’s make some merry"}
                      , <em>{state.user.nickname}.</em>
                    </h1>
                    <p>
                      {christmas
                        ? "One last festive door. Final results settle after midnight."
                        : "A little movement. A little festive madness. All at your own pace."}
                    </p>
                  </div>
                  <div className="date-card">
                    <CalendarDays size={21} />
                    <div>
                      <span>TORONTO TIME</span>
                      <strong>
                        {new Date(today + "T12:00:00").toLocaleDateString(
                          "en-CA",
                          { month: "short", day: "numeric" },
                        )}
                      </strong>
                    </div>
                  </div>
                </section>
              )}
              {!ended && suggestedStart.catchUpDay !== null && (
                <section
                  className="late-start"
                  aria-labelledby="late-start-title"
                >
                  <Gift size={26} />
                  <div>
                    <p className="eyebrow">
                      THE SLEIGH HASN’T LEFT WITHOUT YOU
                    </p>
                    <h2 id="late-start-title">
                      A late start is still a start.
                    </h2>
                    <p>
                      {c.name}: open today’s door or pick up an earlier one when
                      you’re ready. No need to squeeze two workouts into one
                      day. Past doors stay open until December 25, Toronto time.
                    </p>
                    <div className="late-start-actions">
                      {suggestedStart.todayDay !== null && (
                        <button
                          className="button gold small"
                          onClick={() => openDoor(c, suggestedStart.todayDay!)}
                        >
                          Start with today’s workout
                        </button>
                      )}
                      <button
                        className="button outline small"
                        onClick={() => openDoor(c, suggestedStart.catchUpDay!)}
                      >
                        Open Day {suggestedStart.catchUpDay - c.start + 1} · Dec{" "}
                        {suggestedStart.catchUpDay}
                      </button>
                    </div>
                  </div>
                </section>
              )}
              <section className="stats-grid" aria-label="Your progress">
                <article className="stat-card overall">
                  <div
                    className="ring"
                    style={{
                      background: `conic-gradient(var(--gold) ${percent}%, #ffffff16 0)`,
                    }}
                  >
                    <div>
                      <strong>
                        {percent}
                        <small>%</small>
                      </strong>
                    </div>
                  </div>
                  <div>
                    <p>Your festive journey</p>
                    <strong>
                      {done} <span>/ {total} workouts</span>
                    </strong>
                    <small>Every little bit counts.</small>
                  </div>
                </article>
                <article className="stat-card">
                  <span className="stat-icon">
                    <Gift />
                  </span>
                  <div>
                    <p>Advent doors opened</p>
                    <strong>
                      {new Set(state.completions.map((x) => x.day)).size}{" "}
                      <span>days of movement</span>
                    </strong>
                    <small>Across your chosen challenges</small>
                  </div>
                </article>
                <article className="stat-card">
                  <span className="stat-icon">
                    <Footprints />
                  </span>
                  <div>
                    <p>Christmas kilometres</p>
                    <strong>
                      {state.completions
                        .filter((x) => x.challenge_id === "distance")
                        .reduce((s, x) => s + (x.actual_km || 0), 0)
                        .toFixed(1)}{" "}
                      <span>km moved</span>
                    </strong>
                    <small>
                      {state.enrollments.includes("distance")
                        ? `Your ${effortFor(state, "distance")} km version · every version counts`
                        : "A little fresh air is always a gift"}
                    </small>
                  </div>
                </article>
              </section>
              <section
                className="milestones-panel"
                aria-labelledby="milestones-title"
              >
                <div className="section-heading">
                  <div>
                    <p className="eyebrow">LITTLE WINS, BIG CHRISTMAS SPIRIT</p>
                    <h2 id="milestones-title">Your shareable milestones</h2>
                    <p>
                      A festive card for every quarter of each challenge. Yours
                      to share, if you fancy it.
                    </p>
                  </div>
                  <Share2 size={27} />
                </div>
                <div className="milestone-challenges">
                  {enrolled.map((ch) => {
                    const earned = earnedMilestones(ch, state.completions);
                    return (
                      <article key={ch.id}>
                        <h3>
                          <Icon id={ch.id} size={18} />
                          {ch.name}
                        </h3>
                        <div className="milestone-badges">
                          {MILESTONES.map((mark) => (
                            <button
                              key={mark}
                              disabled={!earned.includes(mark)}
                              onClick={() =>
                                setShareCard({ challenge: ch, milestone: mark })
                              }
                              aria-label={`${ch.name}: ${mark}% milestone ${earned.includes(mark) ? "earned, create share image" : "locked"}`}
                            >
                              <span>
                                {earned.includes(mark) ? (
                                  <Gift size={20} />
                                ) : (
                                  <Lock size={17} />
                                )}
                              </span>
                              <strong>{mark}%</strong>
                              <small>
                                {earned.includes(mark)
                                  ? "Create image"
                                  : "Keep moving"}
                              </small>
                            </button>
                          ))}
                        </div>
                      </article>
                    );
                  })}
                </div>
              </section>
              <div className="dashboard-columns">
                <div className="calendar-panel">
                  <div className="section-heading">
                    <div>
                      <p className="eyebrow">ONE DOOR AT A TIME</p>
                      <h2>Your advent calendar</h2>
                    </div>
                    <span className="year-label">DECEMBER 2026</span>
                  </div>
                  <div
                    className="challenge-tabs"
                    role="tablist"
                    aria-label="Challenge calendars"
                  >
                    {enrolled.map((ch) => (
                      <button
                        key={ch.id}
                        role="tab"
                        aria-selected={active === ch.id}
                        onClick={() => setActive(ch.id)}
                        className={active === ch.id ? "active" : ""}
                      >
                        <Icon id={ch.id} size={17} />
                        {ch.id === "distance"
                          ? "100 KM"
                          : ch.id === "hyrox"
                            ? "HYROX"
                            : "Christmas Abs"}
                        <span>
                          {progress(ch, state.completions)}/{ch.workouts.length}
                        </span>
                      </button>
                    ))}
                  </div>
                  {enrolled.length > 0 ? (
                    <>
                      <div className="calendar-subtitle">
                        <span>
                          <Icon id={c.id} size={17} />
                          {c.name}
                        </span>
                        <span>
                          DEC {c.start}–{c.end}
                        </span>
                        <button
                          className="text-button"
                          onClick={() => openInvite(c)}
                        >
                          <Share2 size={15} />
                          Share challenge
                        </button>
                      </div>
                      <EffortPicker
                        value={effortFor(state, c.id)}
                        disabled={busy || ended}
                        label="Your usual version · change any day"
                        onChange={async (value) => {
                          setBusy(true);
                          setError("");
                          try {
                            setState(
                              await api<State>("effort", {
                                challenge: c.id,
                                effort: value,
                              }),
                            );
                            setToast(
                              "Your version is saved. Previous completions stay exactly as they were.",
                            );
                          } catch (e) {
                            setToast((e as Error).message);
                          } finally {
                            setBusy(false);
                          }
                        }}
                      />
                      <p className="calendar-surprise-note">
                        Find today’s date among the presents. Future workouts
                        stay wrapped.
                      </p>
                      <div className="advent-grid">
                        {adventDays(c, state.user.id).map((day) => {
                          const date = dateFor(day),
                            entry = state.completions.find(
                              (x) => x.challenge_id === c.id && x.day === day,
                            ),
                            locked = date > today,
                            isToday = date === today,
                            late = entry && entry.completed_date > date,
                            sleeping = !entry && date < today;
                          return (
                            <button
                              key={day}
                              className={`door palette-${day % 5} ${entry ? "completed" : ""} ${locked ? "locked" : ""} ${isToday ? "today" : ""} ${sleeping ? "sleeping" : ""}`}
                              aria-label={`December ${day}: ${locked ? "A wrapped surprise" : scaledWorkout(c, day, entry?.effort_percent ?? effortFor(state, c.id))}. ${entry ? (late ? "Caught up" : "Completed") : locked ? "Locked" : sleeping ? "Missed, available to catch up" : "Today"}`}
                              onClick={() => openDoor(c, day)}
                            >
                              <span className="door-top">
                                <span>DEC</span>
                                {entry ? (
                                  <Check size={15} />
                                ) : locked ? (
                                  <Lock size={12} />
                                ) : isToday ? (
                                  <span className="today-dot" />
                                ) : null}
                              </span>
                              <strong>{day.toString().padStart(2, "0")}</strong>
                              <span className="door-bottom">
                                {entry ? (
                                  late ? (
                                    "Caught up ✨"
                                  ) : (
                                    "Done!"
                                  )
                                ) : locked ? (
                                  <Gift size={20} />
                                ) : isToday ? (
                                  "OPEN ME"
                                ) : state.user.gentle ? (
                                  "Still here"
                                ) : (
                                  <span>Napping 💤</span>
                                )}
                              </span>
                              {day === 25 && (
                                <span className="christmas-star">✦</span>
                              )}
                            </button>
                          );
                        })}
                      </div>
                      <div className="calendar-legend">
                        <span>
                          <i className="legend-done" />
                          Completed
                        </span>
                        <span>
                          <i className="legend-today" />
                          Today’s door
                        </span>
                        <span>
                          <Lock size={12} />A little surprise for later
                        </span>
                      </div>
                    </>
                  ) : (
                    <div className="empty">
                      <Gift />
                      <p>Your calendar is waiting.</p>
                      <button
                        className="button gold"
                        onClick={() => setSelectOpen(true)}
                      >
                        Choose a challenge
                      </button>
                    </div>
                  )}
                </div>
                <aside>
                  <div className="today-panel">
                    <div className="aside-title">
                      <span className="stat-icon">
                        <Gift size={19} />
                      </span>
                      <p className="eyebrow">
                        {ended ? "SEASON WRAPPED" : "ON TODAY’S LIST"}
                      </p>
                      <span>✦</span>
                    </div>
                    <h2>
                      {ended
                        ? "What a December."
                        : christmas
                          ? "The final festive push."
                          : "A little gift to yourself."}
                    </h2>
                    <p>
                      {ended
                        ? "Your progress is saved for the Christmas roll call."
                        : "No rush. No race. Just your next little win."}
                    </p>
                    {!ended &&
                      enrolled.map((ch) => {
                        const day = Number(today.slice(-2)),
                          available =
                            today.startsWith("2026-12-") &&
                            day >= ch.start &&
                            day <= ch.end,
                          entry = state.completions.some(
                            (x) => x.challenge_id === ch.id && x.day === day,
                          );
                        return (
                          <div className="today-workout" key={ch.id}>
                            <div className="workout-name">
                              <Icon id={ch.id} />
                              <span>{ch.short}</span>
                              {entry && <CheckCircle2 size={18} />}
                            </div>
                            {available ? (
                              <>
                                <h3>
                                  {scaledWorkout(
                                    ch,
                                    day,
                                    effortFor(state, ch.id),
                                  )}
                                </h3>
                                <p className="version-summary">
                                  {effortFor(state, ch.id)}% version · adjust
                                  when you open the door
                                </p>
                                <button
                                  className={`button ${entry ? "outline" : "gold"} full`}
                                  onClick={() => openDoor(ch, day)}
                                >
                                  {entry
                                    ? "Completed · view workout"
                                    : "Let’s do this"}
                                  {!entry && <Check size={17} />}
                                </button>
                              </>
                            ) : (
                              <p>
                                {today < dateFor(ch.start)
                                  ? `Your first door opens December ${ch.start}.`
                                  : "All scheduled doors have opened. Catch up in your calendar."}
                              </p>
                            )}
                          </div>
                        );
                      })}
                    {ended && (
                      <button
                        className="button gold full"
                        onClick={() => setView("community")}
                      >
                        Celebrate the crew <PartyPopper size={18} />
                      </button>
                    )}
                  </div>
                  <div className="gentle-note">
                    <span>☕</span>
                    <div>
                      <h3>
                        {missed
                          ? `${missed} ${missed === 1 ? "door is" : "doors are"} keeping cosy.`
                          : "Showing up is enough."}
                      </h3>
                      <p>
                        {missed
                          ? state.user.gentle
                            ? "They’ll be here whenever you’re ready. Every bit counts."
                            : "Your workouts haven’t left. They’re just having a biscuit. Catch up before Christmas ends, if you fancy it."
                          : "No perfect streak required. Just movement, a little festive madness, and enjoying the journey."}
                      </p>
                    </div>
                  </div>
                  <button
                    className="add-challenge"
                    onClick={() => {
                      setError("");
                      setSelected(state.enrollments);
                      setSelectOpen(true);
                    }}
                  >
                    <Gift size={18} />
                    {enrolled.length < 3
                      ? "Fancy another challenge?"
                      : "View your festive challenges"}
                    <ChevronRight size={16} />
                  </button>
                </aside>
              </div>
              <section className="community-invite">
                <div>
                  <Users size={27} />
                  <div>
                    <h3>A little company for the journey.</h3>
                    <p>See who else is making December a little more active.</p>
                  </div>
                </div>
                <button
                  className="button outline small"
                  onClick={() => setView("community")}
                >
                  Meet the festive crew
                </button>
              </section>
            </>
          )}
        </main>
      )}
      <footer>
        <Brand />
        <button className="text-button" onClick={() => openInvite()}>
          <Share2 size={16} />
          Invite a friend
        </button>
        <p>No competition. No pressure. Just movement & fun.</p>
        <a
          href="https://www.instagram.com/theprojectgobi/"
          target="_blank"
          rel="noreferrer"
        >
          @theprojectgobi
        </a>
        <span className="footer-privacy">
          <ShieldCheck size={16} />
          <span>{privacySummary}</span>
          <button className="text-button" onClick={() => setPrivacyOpen(true)}>
            What we store
          </button>
        </span>
      </footer>
      {inviteOpen && (
        <InviteShare
          challenge={inviteChallenge}
          onClose={() => setInviteOpen(false)}
        />
      )}
      {privacyOpen && <PrivacyNotice onClose={() => setPrivacyOpen(false)} />}
      {shareCard && state && (
        <ShareMilestone
          state={state}
          challenge={shareCard.challenge}
          initialMilestone={shareCard.milestone}
          onClose={() => setShareCard(null)}
        />
      )}
      {toast && (
        <div className="toast" role="status">
          <CheckCircle2 size={20} />
          <span>{toast}</span>
          <button
            aria-label="Dismiss notification"
            onClick={() => setToast("")}
          >
            <X size={16} />
          </button>
        </div>
      )}
      {authOpen && (
        <div className="modal-backdrop">
          <section
            className="modal auth-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="auth-title"
          >
            <button
              className="close"
              aria-label="Close sign in"
              onClick={() => {
                setAuthOpen(false);
                setError("");
              }}
            >
              <X />
            </button>
            <TreePine className="modal-tree" />
            <p className="eyebrow">A LITTLE MOVEMENT. A LOT OF MERRY.</p>
            <h2 id="auth-title">
              {mode === "signup"
                ? "Your December starts here."
                : mode === "recover"
                  ? "Let’s find your way back."
                  : "Welcome back, festive friend."}
            </h2>
            <p>
              {mode === "signup"
                ? "Choose a nickname and passphrase. No email needed."
                : mode === "recover"
                  ? "Use your saved recovery code to set a new passphrase."
                  : "Your advent doors have been waiting for you."}
            </p>
            <form onSubmit={authenticate}>
              <label>
                Nickname
                <input
                  name="nickname"
                  required
                  minLength={2}
                  maxLength={24}
                  autoComplete="username"
                  placeholder="e.g. JingleJogger"
                />
              </label>
              <label>
                {mode === "recover" ? "New passphrase" : "Passphrase"}
                <input
                  name="passphrase"
                  required
                  type="password"
                  minLength={10}
                  maxLength={128}
                  autoComplete={
                    mode === "login" ? "current-password" : "new-password"
                  }
                  placeholder="At least 10 characters"
                />
              </label>
              {mode === "recover" && (
                <label>
                  Recovery code
                  <input
                    name="recovery"
                    required
                    autoComplete="off"
                    placeholder="Your saved recovery code"
                  />
                </label>
              )}
              {mode === "signup" && (
                <>
                  <label>Pick your festive face</label>
                  <div className="avatar-options">
                    {avatarOptions.map((a) => (
                      <button
                        type="button"
                        key={a}
                        aria-label={
                          a === "initial" ? "Use my initial" : `Avatar ${a}`
                        }
                        aria-pressed={avatar === a}
                        className={avatar === a ? "selected" : ""}
                        onClick={() => setAvatar(a)}
                      >
                        {a === "initial" ? "Aa" : a}
                      </button>
                    ))}
                  </div>
                  <p className="fine-print">
                    {privacySummary} Your nickname, avatar and progress appear
                    on the community board. Keep personal details out of your
                    nickname.
                  </p>
                </>
              )}
              {error && (
                <p className="error" role="alert">
                  {error}
                </p>
              )}
              <button className="button gold full" disabled={busy}>
                {busy ? (
                  <LoaderCircle className="spin" size={18} />
                ) : mode === "signup" ? (
                  "Let’s make some merry"
                ) : mode === "recover" ? (
                  "Reset my passphrase"
                ) : (
                  "Open my advent calendar"
                )}
              </button>
            </form>
            <button
              className="text-button centered"
              onClick={() => {
                setMode(mode === "signup" || ended ? "login" : "signup");
                setError("");
              }}
            >
              {ended
                ? "The 2026 season is closed. Sign in to revisit it."
                : mode === "signup"
                  ? "Already part of the crew? Sign in"
                  : "New here? Choose your festive nickname"}
            </button>
            {mode === "login" && (
              <button
                className="text-button centered muted"
                onClick={() => {
                  setMode("recover");
                  setError("");
                }}
              >
                Forgot your passphrase?
              </button>
            )}
          </section>
        </div>
      )}
      {!!recovery && (
        <div className="modal-backdrop">
          <section
            className="modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="recovery-title"
          >
            <Gift className="modal-tree" />
            <h2 id="recovery-title">Keep this little lifeline.</h2>
            <p>
              Save your recovery code somewhere safe. Without an email address,
              this is the only way to reset your passphrase. A reset replaces
              your previous code.
            </p>
            <code className="recovery-code">{recovery}</code>
            <button
              className="button outline full"
              onClick={() => {
                const a = document.createElement("a");
                a.href = URL.createObjectURL(
                  new Blob(
                    [
                      `Project Gobi recovery code\n\n${recovery}\n\nKeep this private. Use it with your nickname to reset your passphrase.`,
                    ],
                    { type: "text/plain" },
                  ),
                );
                a.download = "project-gobi-recovery.txt";
                a.click();
                URL.revokeObjectURL(a.href);
                setSaved(true);
              }}
            >
              Download recovery code
            </button>
            <label className="checkbox-label">
              <input
                type="checkbox"
                checked={saved}
                onChange={(e) => setSaved(e.target.checked)}
              />
              I’ve saved my recovery code.
            </label>
            {error && (
              <p className="error" role="alert">
                {error}
              </p>
            )}
            <button
              className="button gold full"
              disabled={!saved || busy}
              onClick={async () => {
                setBusy(true);
                try {
                  await refresh();
                  setRecovery("");
                } catch (e) {
                  setError((e as Error).message);
                } finally {
                  setBusy(false);
                }
              }}
            >
              Continue to my challenges
            </button>
          </section>
        </div>
      )}
      {selectOpen && !recovery && state && (
        <div className="modal-backdrop">
          <section
            className="modal selection-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="selection-title"
          >
            {state.enrollments.length > 0 && (
              <button
                className="close"
                aria-label="Close challenges"
                onClick={() => setSelectOpen(false)}
              >
                <X />
              </button>
            )}
            <p className="eyebrow">PICK YOUR KIND OF CHRISTMAS FUN</p>
            <h2 id="selection-title">One challenge. Or the whole sleigh.</h2>
            <p>
              Pick one, two, or all three. Each workout stands alone. Miss a
              day? That’s okay.
            </p>
            <div className="selection-grid">
              {challenges.map((ch) => {
                const joined = state.enrollments.includes(ch.id),
                  checked = selected.includes(ch.id);
                return (
                  <div className="selection-option" key={ch.id}>
                    <button
                      className={`select-card ${checked ? "selected" : ""}`}
                      aria-pressed={checked}
                      key={ch.id}
                      disabled={joined}
                      onClick={() =>
                        setSelected(
                          checked
                            ? selected.filter((id) => id !== ch.id)
                            : [...selected, ch.id],
                        )
                      }
                    >
                      <Art id={ch.id} />
                      <div className="select-card-body">
                        <span className="selection-check">
                          {checked ? <Check size={17} /> : null}
                        </span>
                        <p className="card-date">
                          DEC {ch.start}–{ch.end} · {ch.workouts.length} DAYS
                        </p>
                        <h3>{ch.name}</h3>
                        <p>{ch.description}</p>
                        <strong>
                          {joined
                            ? "You’re in!"
                            : checked
                              ? "On my Christmas list"
                              : "Add to my Christmas list"}
                        </strong>
                      </div>
                    </button>
                    {checked && (
                      <EffortPicker
                        value={
                          joined
                            ? effortFor(state, ch.id)
                            : (draftEfforts[ch.id] ?? 100)
                        }
                        disabled={joined}
                        onChange={(value) =>
                          setDraftEfforts({ ...draftEfforts, [ch.id]: value })
                        }
                        label={
                          joined
                            ? "Change your usual version in your calendar"
                            : "Your starting version"
                        }
                      />
                    )}
                  </div>
                );
              })}
            </div>
            <p className="fine-print">
              Everyone is welcome. Every version earns the same progress and
              celebrations. Dates follow Toronto time. Past workouts can be
              caught up until December 25. Joined challenges stay on your
              calendar.
            </p>
            {error && (
              <p className="error" role="alert">
                {error}
              </p>
            )}
            <button
              className="button gold"
              disabled={!selected.length || busy}
              onClick={enroll}
            >
              {busy
                ? "Getting your calendar ready…"
                : `Let’s go · ${selected.length} ${selected.length === 1 ? "challenge" : "challenges"}`}
              <Gift size={18} />
            </button>
          </section>
        </div>
      )}
      {door && (
        <div className="modal-backdrop">
          <section
            className="modal workout-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="workout-title"
          >
            <button
              className="close"
              aria-label="Close workout"
              onClick={() => setDoor(null)}
            >
              <X />
            </button>
            <div className="workout-heading">
              <span className="stat-icon">
                <Icon id={door.c.id} size={25} />
              </span>
              <p className="eyebrow">
                {door.c.name}
                <br />
                DECEMBER {door.day} · DAY {door.day - door.c.start + 1}
              </p>
            </div>
            <h2 id="workout-title">
              {dateFor(door.day) > today
                ? "A little surprise for later."
                : scaledWorkout(door.c, door.day, state ? doorEffort : 100)}
            </h2>
            {!state ? (
              <>
                <p>{door.c.description}</p>
                <p className="fine-print">
                  One surprise workout each day. Choose your version, and join
                  anytime during the challenge. Future doors stay wrapped until
                  their date arrives.
                </p>
                <button
                  className="button gold full"
                  onClick={() => {
                    setDoor(null);
                    openAuth("signup");
                  }}
                >
                  Join the festive crew <Gift size={18} />
                </button>
              </>
            ) : (
              <>
                {dateFor(door.day) > today ? (
                  <div className="empty">
                    <Lock />
                    <h3>Still wrapped, just for you.</h3>
                    <p>
                      This door opens on December {door.day}, at midnight
                      Toronto time.
                    </p>
                  </div>
                ) : ended ? (
                  <p>
                    The 2026 calendar is closed. Your festive efforts are saved.
                    We’ll be back Christmas 2027.
                  </p>
                ) : (
                  <form onSubmit={complete}>
                    <EffortPicker
                      value={doorEffort}
                      disabled={
                        busy ||
                        state.completions.some(
                          (x) =>
                            x.challenge_id === door.c.id && x.day === door.day,
                        )
                      }
                      onChange={setDoorEffort}
                    />
                    <p className="fine-print">
                      Reps round up to whole reps; hold times round to the
                      nearest second. Sets stay the same. Completing your
                      version counts fully.
                    </p>
                    <p>
                      {dateFor(door.day) < today
                        ? state.user.gentle
                          ? "A past door, still here for you. Late completion counts too."
                          : "This door’s been having a cosy lie-in. Ready for a comeback?"
                        : "A little movement is worth celebrating. Choose your version for today."}
                    </p>
                    {door.c.id === "distance" && (
                      <label>
                        Kilometres moved
                        <input
                          name="km"
                          type="number"
                          step="0.01"
                          min={distanceTarget(door.c, door.day, doorEffort)}
                          max={500}
                          key={`${door.c.id}-${door.day}-${doorEffort}`}
                          defaultValue={
                            state.completions.find(
                              (x) =>
                                x.challenge_id === door.c.id &&
                                x.day === door.day,
                            )?.actual_km ??
                            distanceTarget(door.c, door.day, doorEffort)
                          }
                          required
                        />
                        <small>
                          Run, walk, or move. Today’s target:{" "}
                          {distanceTarget(door.c, door.day, doorEffort)} km.
                        </small>
                      </label>
                    )}
                    <p className="fine-print">
                      Honesty-based tracking. Complete only this day’s workout;
                      previous days don’t stack. You can undo a completion
                      before the season closes.
                    </p>
                    {error && (
                      <p className="error" role="alert">
                        {error}
                      </p>
                    )}
                    <button className="button gold full" disabled={busy}>
                      {busy
                        ? "Saving…"
                        : state.completions.some(
                              (x) =>
                                x.challenge_id === door.c.id &&
                                x.day === door.day,
                            )
                          ? "Undo completion"
                          : dateFor(door.day) < today
                            ? "Caught up · mark complete"
                            : "Done it · mark complete"}
                      <Check size={18} />
                    </button>
                  </form>
                )}
              </>
            )}
          </section>
        </div>
      )}
      {settings && state && (
        <div className="modal-backdrop">
          <section
            className="modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="settings-title"
          >
            <button
              className="close"
              aria-label="Close settings"
              onClick={() => setSettings(false)}
            >
              <X />
            </button>
            <Settings className="modal-tree" />
            <h2 id="settings-title">Your festive corner.</h2>
            <p>
              Signed in as <strong>{state.user.nickname}</strong>
            </p>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setBusy(true);
                setError("");
                const f = new FormData(e.currentTarget);
                try {
                  setState(
                    await api<State>("profile", {
                      avatar: f.get("avatar"),
                      gentle: f.get("gentle") === "on",
                    }),
                  );
                  setSettings(false);
                  setToast("Your festive preferences are saved.");
                } catch (e) {
                  setError((e as Error).message);
                } finally {
                  setBusy(false);
                }
              }}
            >
              <fieldset>
                <legend>Your avatar</legend>
                <div className="avatar-options">
                  {avatarOptions.map((a) => (
                    <label className="avatar-radio" key={a}>
                      <input
                        type="radio"
                        name="avatar"
                        value={a}
                        defaultChecked={state.user.avatar === a}
                      />
                      <span>{a === "initial" ? "Aa" : a}</span>
                      <span className="sr-only">
                        {a === "initial" ? "Use my initial" : `Avatar ${a}`}
                      </span>
                    </label>
                  ))}
                </div>
              </fieldset>
              <label className="checkbox-label">
                <input
                  name="gentle"
                  type="checkbox"
                  defaultChecked={!!state.user.gentle}
                />
                Gentle mode: encouragement instead of playful roasts.
              </label>
              {error && (
                <p className="error" role="alert">
                  {error}
                </p>
              )}
              <button className="button gold full" disabled={busy}>
                Save my preferences
              </button>
            </form>
            <button
              className="text-button centered"
              disabled={busy}
              onClick={async () => {
                setBusy(true);
                try {
                  await api("logout", {});
                  setState(null);
                  setSettings(false);
                  setView("dashboard");
                  setSelected([]);
                } catch (e) {
                  setError((e as Error).message);
                } finally {
                  setBusy(false);
                }
              }}
            >
              <LogOut size={17} />
              Sign out
            </button>
          </section>
        </div>
      )}
    </>
  );
}
