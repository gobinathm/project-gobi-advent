import { Gift, Share2, CalendarDays, Users } from "lucide-react";
import { type Challenge, type EffortPercent } from "./challenges";
import EffortPicker from "./EffortPicker";
export default function ChallengePage({
  challenge,
  effort,
  onEffort,
  onJoin,
  onInvite,
  ended,
}: {
  challenge: Challenge;
  effort: EffortPercent;
  onEffort: (value: EffortPercent) => void;
  onJoin: () => void;
  onInvite: () => void;
  ended: boolean;
}) {
  return (
    <main className="challenge-page">
      <a className="text-button" href="/">
        All festive challenges
      </a>
      <section className="challenge-landing">
        <div>
          <p className="eyebrow">EVERYONE IS WELCOME. JUST A COMMUNITY.</p>
          <h1>{challenge.name}</h1>
          <p className="challenge-intro">{challenge.description}</p>
          <div className="challenge-facts">
            <span>
              <CalendarDays size={18} />
              December {challenge.start}–{challenge.end}, 2026
            </span>
            <span>
              <Gift size={18} />
              {challenge.workouts.length} surprise doors
            </span>
          </div>
          <h2>You don’t have to start on Day 1.</h2>
          <p>
            Join anytime during the challenge. Start with today’s door or catch
            up on earlier ones when you fancy it. No doubles required, no
            competition, and no shame for a missed day. All dates follow Toronto
            time, and the season wraps up on December 25.
          </p>
          <EffortPicker value={effort} onChange={onEffort} />
          {challenge.id === "distance" && (
            <p className="version-summary">
              Your {effort} km version of the original 100 km calendar.
            </p>
          )}
          <p className="fine-print">
            Distances, repetitions and hold times scale to your chosen version.
            Repetitions round up to whole reps; holds round to the nearest
            second. You can change your version on any day.
          </p>
          <div className="hero-actions">
            <button className="button gold" onClick={onJoin}>
              {ended ? "Revisit your festive season" : "Join this challenge"}
              <Gift size={18} />
            </button>
            <button className="button outline" onClick={onInvite}>
              <Share2 size={18} />
              Invite a friend
            </button>
          </div>
        </div>
        <div className={`challenge-art challenge-page-art art-${challenge.id}`}>
          <img
            src="/challenge-art.jpg"
            alt="Festive fitness equipment wrapped with Christmas ribbons"
          />
        </div>
      </section>
      <section className="challenge-how">
        <Users />
        <h2>One community. Your kind of movement.</h2>
        <p>
          Pick 25%, 50%, 75% or 100% of each workout. Completing your version
          counts as a completed day and earns the same milestone celebrations.
          Future workouts stay wrapped until their date arrives.
        </p>
      </section>
    </main>
  );
}
