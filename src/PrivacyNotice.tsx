import { ShieldCheck, X } from "lucide-react";
export const privacySummary =
  "No real name, email, phone number, photo, or location required. Just a nickname and your festive progress.";
export default function PrivacyNotice({ onClose }: { onClose: () => void }) {
  return (
    <div className="modal-backdrop">
      <section
        className="modal privacy-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="privacy-title"
      >
        <button
          className="close"
          aria-label="Close privacy details"
          onClick={onClose}
        >
          <X />
        </button>
        <ShieldCheck className="modal-tree" />
        <p className="eyebrow">A NICKNAME IS PLENTY</p>
        <h2 id="privacy-title">More movement. Less personal detail.</h2>
        <p>
          {privacySummary} Please keep identifying information out of your
          nickname and passphrase.
        </p>
        <h3>What the app stores</h3>
        <p>
          Your nickname, preset avatar, selected challenges and workout
          versions, workout completions, optional kilometres, and preferences.
          We also store protected login and recovery hashes, account timestamps,
          and session records so you can return safely.
        </p>
        <h3>What other participants see</h3>
        <p>
          Your nickname, avatar, chosen challenges, and completed workout days.
          Your passphrase, recovery code, and session details are never shown on
          the community board.
        </p>
        <h3>Basic technical information</h3>
        <p>
          Cloudflare processes connection information, such as IP addresses and
          requests, to host and protect the site. Our login rate limiter stores
          hashed identifiers rather than raw IP addresses. An essential session
          cookie keeps you signed in. We have no advertising trackers or
          third-party analytics in this app.
        </p>
        <h3>Your share images</h3>
        <p>
          Milestone cards are made on your device and are not uploaded to our
          database. You choose whether to include your nickname and avatar, and
          whether to share the image. Posting an image makes its visible details
          available to the audience you choose.
        </p>
        <button className="button gold full" onClick={onClose}>
          Back to the festive fun
        </button>
      </section>
    </div>
  );
}
