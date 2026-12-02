import { EFFORT_LEVELS, type EffortPercent } from "./challenges";
export default function EffortPicker({
  value,
  onChange,
  disabled = false,
  label = "Choose your version",
}: {
  value: EffortPercent;
  onChange: (value: EffortPercent) => void;
  disabled?: boolean;
  label?: string;
}) {
  return (
    <fieldset className="effort-picker" disabled={disabled}>
      <legend>{label}</legend>
      <div>
        {EFFORT_LEVELS.map((level) => (
          <button
            key={level}
            type="button"
            aria-pressed={value === level}
            className={value === level ? "selected" : ""}
            onClick={() => onChange(level)}
          >
            {level}%
          </button>
        ))}
      </div>
      <p>Same community. Same celebration. Every version counts fully.</p>
    </fieldset>
  );
}
