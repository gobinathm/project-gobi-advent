import { useEffect, useState } from "react";
import { Download, Share2, X, LoaderCircle } from "lucide-react";
import {
  earnedMilestones,
  MILESTONES,
  milestoneMessage,
  renderMilestoneCard,
  type Milestone,
  type ShareFormat,
} from "./milestones";
import { type Challenge, type State } from "./challenges";
export default function ShareMilestone({
  state,
  challenge,
  initialMilestone,
  onClose,
}: {
  state: State;
  challenge: Challenge;
  initialMilestone: Milestone;
  onClose: () => void;
}) {
  const [milestone, setMilestone] = useState(initialMilestone),
    [format, setFormat] = useState<ShareFormat>("story"),
    [showNickname, setShowNickname] = useState(true),
    [image, setImage] = useState<{ url: string; blob: Blob } | null>(null),
    [generating, setGenerating] = useState(true),
    [error, setError] = useState(""),
    [notice, setNotice] = useState(""),
    [sharing, setSharing] = useState(false);
  const earned = earnedMilestones(challenge, state.completions);
  useEffect(() => {
    let cancelled = false,
      url = "";
    setGenerating(true);
    setImage(null);
    setError("");
    setNotice("");
    renderMilestoneCard({
      challenge,
      milestone,
      format,
      nickname: state.user.nickname,
      avatar: state.user.avatar,
      showNickname,
    })
      .then((blob) => {
        if (cancelled) return;
        url = URL.createObjectURL(blob);
        setImage({ url, blob });
      })
      .catch((e) => {
        if (!cancelled)
          setError(
            e instanceof Error ? e.message : "Could not create your image.",
          );
      })
      .finally(() => {
        if (!cancelled) setGenerating(false);
      });
    return () => {
      cancelled = true;
      if (url) URL.revokeObjectURL(url);
    };
  }, [
    challenge,
    milestone,
    format,
    state.user.nickname,
    state.user.avatar,
    showNickname,
  ]);
  const filename = `project-gobi-${challenge.id}-${milestone}-${format}.png`;
  function download() {
    if (!image || generating) return;
    const link = document.createElement("a");
    link.href = image.url;
    link.download = filename;
    link.click();
    setNotice(
      "Image downloaded. Open Instagram and choose it from your photos or files.",
    );
  }
  async function share() {
    if (!image || generating) return;
    setSharing(true);
    setError("");
    try {
      const file = new File([image.blob], filename, { type: "image/png" });
      if (navigator.canShare?.({ files: [file] }) && navigator.share) {
        await navigator.share({ files: [file] });
        setNotice("Your image was handed to your device’s share menu.");
      } else download();
    } catch (e) {
      if (!(e instanceof DOMException && e.name === "AbortError"))
        setError(
          "Your device could not share the image. Use Download PNG instead.",
        );
    } finally {
      setSharing(false);
    }
  }
  return (
    <div className="modal-backdrop">
      <section
        className="modal share-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="share-title"
      >
        <button
          className="close"
          aria-label="Close share image"
          onClick={onClose}
        >
          <X />
        </button>
        <p className="eyebrow">YOUR EFFORT DESERVES A LITTLE CONFETTI</p>
        <h2 id="share-title">{milestoneMessage[milestone].title}</h2>
        <p>
          {challenge.name} · Share your {milestone}% milestone.
        </p>
        <div className="share-layout">
          <div
            className={`share-preview preview-${format}`}
            aria-busy={generating}
          >
            {generating ? (
              <div role="status">
                <LoaderCircle className="spin" />
                Creating your festive card…
              </div>
            ) : image ? (
              <img
                src={image.url}
                alt={`${milestone}% milestone for ${challenge.name}${showNickname ? `, personalized for ${state.user.nickname}` : ""}`}
              />
            ) : (
              <p role="alert">{error}</p>
            )}
          </div>
          <div className="share-controls">
            <fieldset>
              <legend>Earned milestones</legend>
              <div className="share-choices">
                {MILESTONES.map((mark) => (
                  <button
                    key={mark}
                    className={mark === milestone ? "selected" : ""}
                    aria-pressed={mark === milestone}
                    disabled={!earned.includes(mark)}
                    onClick={() => setMilestone(mark)}
                  >
                    {mark}%
                  </button>
                ))}
              </div>
            </fieldset>
            <fieldset>
              <legend>Image format</legend>
              <div className="share-formats">
                {(["story", "post"] as const).map((f) => (
                  <button
                    key={f}
                    className={format === f ? "selected" : ""}
                    aria-pressed={format === f}
                    onClick={() => setFormat(f)}
                  >
                    <strong>
                      {f === "story" ? "Instagram Story" : "Square post"}
                    </strong>
                    <span>
                      {f === "story"
                        ? "1080 × 1920 · 9:16"
                        : "1080 × 1080 · 1:1"}
                    </span>
                  </button>
                ))}
              </div>
            </fieldset>
            <label className="checkbox-label">
              <input
                type="checkbox"
                checked={showNickname}
                onChange={(e) => setShowNickname(e.target.checked)}
              />
              Include my nickname and avatar
            </label>
            <p className="fine-print">
              Made on your device. No image is uploaded or saved to our
              database. Only the visible card is shared—never your login
              details.
            </p>
            {error && image && (
              <p role="alert" className="error">
                {error}
              </p>
            )}
            <button
              className="button gold full"
              disabled={!image || generating || sharing}
              onClick={share}
            >
              <Share2 size={18} />
              Share image
            </button>
            <button
              className="button outline full"
              disabled={!image || generating}
              onClick={download}
            >
              <Download size={18} />
              Download PNG
            </button>
            <p className="fine-print">
              Instagram posting is your choice: use your device’s share menu
              where supported, or upload the downloaded image to your Story or
              feed.
            </p>
            {notice && (
              <p role="status" className="share-notice">
                {notice}
              </p>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
