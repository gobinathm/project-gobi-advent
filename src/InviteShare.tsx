import { useState } from "react";
import { Share2, Link, X } from "lucide-react";
import { type Challenge } from "./challenges";
export default function InviteShare({
  challenge,
  onClose,
}: {
  challenge: Challenge | null;
  onClose: () => void;
}) {
  const [message, setMessage] = useState(""),
    [busy, setBusy] = useState(false);
  const url = `https://advent.gobinath.com/${challenge ? `challenges/${challenge.id}` : ""}`;
  const title = challenge
    ? `Join me for ${challenge.name}`
    : "Join the Project Gobi Advent community";
  const text = challenge
    ? `A little movement, a lot of merry! Join ${challenge.name}. Choose 25%, 50%, 75%, or 100% of the workout. Everyone is welcome—no competition, just community.`
    : "Three festive fitness challenges, four workout versions, one welcoming community. Join me for Project Gobi Advent—no competition, just movement and fun.";
  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setMessage(
        "Link copied. Paste it into a message, social post, or your Instagram Story link sticker.",
      );
    } catch {
      setMessage("Copy the link from the box below.");
    }
  }
  async function share() {
    setBusy(true);
    try {
      if (navigator.share) await navigator.share({ title, text, url });
      else await copy();
    } catch (e) {
      if (!(e instanceof DOMException && e.name === "AbortError"))
        setMessage("Sharing is unavailable here. Copy the link instead.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="modal-backdrop">
      <section
        className="modal invite-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="invite-title"
      >
        <button
          className="close"
          aria-label="Close invitation"
          onClick={onClose}
        >
          <X />
        </button>
        <Share2 className="modal-tree" />
        <p className="eyebrow">THERE’S ROOM FOR EVERYONE</p>
        <h2 id="invite-title">
          {challenge ? "Share this challenge." : "Invite a friend."}
        </h2>
        <p>{text}</p>
        <label>
          Invitation link
          <input
            value={url}
            readOnly
            onFocus={(e) => e.currentTarget.select()}
          />
        </label>
        <button className="button gold full" disabled={busy} onClick={share}>
          <Share2 size={18} />
          Share invitation
        </button>
        <button className="button outline full" onClick={copy}>
          <Link size={18} />
          Copy link
        </button>
        <div className="social-links">
          <a
            href={`https://wa.me/?text=${encodeURIComponent(`${text}\n${url}`)}`}
            target="_blank"
            rel="noreferrer"
          >
            WhatsApp
          </a>
          <a
            href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`}
            target="_blank"
            rel="noreferrer"
          >
            Facebook
          </a>
          <a
            href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}`}
            target="_blank"
            rel="noreferrer"
          >
            X
          </a>
        </div>
        <p className="fine-print">
          You choose the channel and audience. Nothing is posted automatically.
          For Instagram, paste the link into your Story’s link sticker or bio.
        </p>
        {message && (
          <p className="share-notice" role="status">
            {message}
          </p>
        )}
      </section>
    </div>
  );
}
