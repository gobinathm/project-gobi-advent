import { progress, type Challenge, type Completion } from "./challenges.ts";
export const MILESTONES = [25, 50, 75, 100] as const;
export type Milestone = (typeof MILESTONES)[number];
export function earnedMilestones(
  challenge: Challenge,
  completions: Completion[],
): Milestone[] {
  const count = progress(challenge, completions);
  return MILESTONES.filter(
    (mark) => count * 100 >= mark * challenge.workouts.length,
  );
}
export function newlyEarnedMilestone(
  challenge: Challenge,
  before: Completion[],
  after: Completion[],
): Milestone | undefined {
  const previous = earnedMilestones(challenge, before);
  return earnedMilestones(challenge, after)
    .filter((mark) => !previous.includes(mark))
    .at(-1);
}
export const milestoneMessage: Record<
  Milestone,
  { title: string; subtitle: string }
> = {
  25: {
    title: "A little festive spark.",
    subtitle: "One quarter down. Christmas spirit: activated.",
  },
  50: {
    title: "Halfway to merry.",
    subtitle: "Half the challenge. A whole lot of festive spirit.",
  },
  75: {
    title: "Sleighing the journey.",
    subtitle: "Three quarters down. Still moving, still merry.",
  },
  100: {
    title: "Certified festive legend.",
    subtitle: "Every door opened. Every little effort counted.",
  },
};
export const shareDimensions = {
  story: { width: 1080, height: 1920 },
  post: { width: 1080, height: 1080 },
} as const;
export type ShareFormat = keyof typeof shareDimensions;
export async function renderMilestoneCard(input: {
  challenge: Challenge;
  milestone: Milestone;
  format: ShareFormat;
  nickname: string;
  avatar: string;
  showNickname: boolean;
}): Promise<Blob> {
  const { challenge, milestone, format, nickname, avatar, showNickname } =
    input;
  const { width: w, height: h } = shareDimensions[format];
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx)
    throw new Error(
      "Your browser cannot create a share image. Please try another browser.",
    );
  const gold = "#edca85",
    cream = "#fbf4e5";
  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, "#193e2c");
  bg.addColorStop(0.6, "#09271d");
  bg.addColorStop(1, "#183524");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);
  // Decorative artwork is local. Image export still works if the photograph fails to load.
  try {
    const photo = new Image();
    photo.src = "/challenge-art.jpg";
    await photo.decode();
    const ph = format === "story" ? 690 : 400;
    ctx.save();
    ctx.globalAlpha = 0.8;
    ctx.drawImage(photo, 0, h - ph, w, ph);
    ctx.restore();
    const fade = ctx.createLinearGradient(0, h - ph, 0, h);
    fade.addColorStop(0, "#09271d");
    fade.addColorStop(0.45, "#09271d88");
    fade.addColorStop(1, "#09271d99");
    ctx.fillStyle = fade;
    ctx.fillRect(0, h - ph, w, ph);
  } catch {
    /* Solid evergreen background is intentional fallback. */
  }
  ctx.strokeStyle = "#edca8555";
  ctx.lineWidth = 2;
  ctx.strokeRect(40, 40, w - 80, h - 80);
  for (let i = 0; i < 48; i++) {
    const x = (i * 173 + 67) % w,
      y = (i * 257 + 91) % h;
    ctx.beginPath();
    ctx.arc(x, y, i % 4 === 0 ? 3 : 1.5, 0, Math.PI * 2);
    ctx.fillStyle = i % 3 === 0 ? "#edca8580" : "#ffffff35";
    ctx.fill();
  }
  const text = (
    value: string,
    y: number,
    size: number,
    color = cream,
    font = "Arial",
    weight = "700",
  ) => {
    ctx.fillStyle = color;
    ctx.font = `${weight} ${size}px ${font}`;
    ctx.textAlign = "center";
    ctx.fillText(value, w / 2, y);
  };
  const fit = (
    value: string,
    y: number,
    maxSize: number,
    maxWidth = 900,
    color = cream,
  ) => {
    let size = maxSize;
    while (size > 20) {
      ctx.font = `700 ${size}px Arial`;
      if (ctx.measureText(value).width <= maxWidth) break;
      size--;
    }
    text(value, y, size, color);
  };
  const story = format === "story",
    top = story ? 190 : 105;
  ctx.strokeStyle = gold;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(w / 2 - 63, top + 3);
  ctx.lineTo(w / 2 - 22, top - 35);
  ctx.lineTo(w / 2, top - 14);
  ctx.lineTo(w / 2 + 20, top - 47);
  ctx.lineTo(w / 2 + 66, top + 3);
  ctx.stroke();
  text("PROJECT GOBI", top + 53, 38);
  text("MERRY FITMAS · 2026", top + 94, 22, gold, "Arial", "400");
  const cy = story ? 620 : 410,
    r = story ? 215 : 156;
  ctx.lineWidth = 12;
  ctx.strokeStyle = "#ffffff15";
  ctx.beginPath();
  ctx.arc(w / 2, cy, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = gold;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.arc(
    w / 2,
    cy,
    r,
    -Math.PI / 2,
    -Math.PI / 2 + (Math.PI * 2 * milestone) / 100,
  );
  ctx.stroke();
  text(`${milestone}%`, cy + 30, story ? 142 : 108, gold);
  text(
    "YOUR VERSION. YOUR MILESTONE.",
    cy + (story ? 90 : 75),
    22,
    cream,
    "Arial",
    "400",
  );
  const titleY = story ? 960 : 650;
  fit(milestoneMessage[milestone].title, titleY, story ? 62 : 52);
  fit(
    challenge.id === "distance" ? "Christmas kilometres" : challenge.name,
    titleY + (story ? 90 : 67),
    story ? 43 : 35,
    900,
    gold,
  );
  text(
    milestoneMessage[milestone].subtitle,
    titleY + (story ? 145 : 113),
    story ? 28 : 25,
    cream,
    "Arial",
    "400",
  );
  const nameY = story ? 1280 : 870;
  // Native canvas text prevents a nickname from being interpreted as markup or a URL.
  if (showNickname) {
    text(
      avatar === "initial" ? nickname.charAt(0).toUpperCase() : avatar,
      nameY - 65,
      48,
      gold,
    );
    fit(nickname, nameY, 44, 820);
  } else {
    text("A LITTLE MOVEMENT. A LOT OF MERRY.", nameY, 24, gold);
  }
  text(
    "No competition. No pressure. Just movement & fun.",
    story ? 1480 : 950,
    23,
    cream,
    "Arial",
    "400",
  );
  text("advent.gobinath.com", story ? 1650 : 1000, 28, gold);
  if (story) text("@theprojectgobi", 1700, 24, cream, "Arial", "400");
  return new Promise((resolve, reject) =>
    canvas.toBlob(
      (blob) =>
        blob
          ? resolve(blob)
          : reject(
              new Error("The image could not be created. Please try again."),
            ),
      "image/png",
    ),
  );
}
