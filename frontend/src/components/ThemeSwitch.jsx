import { Monitor, Moon, Sun } from "lucide-react";
import { useTheme } from "@/context/ThemeContext";
import { cx } from "@/components/ui";

const OPTIONS = [
  { value: "light", label: "Light", icon: Sun },
  { value: "dark", label: "Dark", icon: Moon },
  { value: "system", label: "System", icon: Monitor },
];

/**
 * Light / Dark / System picker.
 * `segmented` shows all three (icons, plus labels when `labels` is set);
 * `button` is a single icon button that steps through them, for tight headers.
 */
export default function ThemeSwitch({ variant = "segmented", labels = false, className }) {
  const { preference, setPreference } = useTheme();

  if (variant === "button") {
    const index = OPTIONS.findIndex((o) => o.value === preference);
    const current = OPTIONS[index] || OPTIONS[2];
    const next = OPTIONS[(index + 1) % OPTIONS.length];
    const Icon = current.icon;
    return (
      <button
        type="button"
        onClick={() => setPreference(next.value)}
        className={cx("rounded-md p-2 text-ink-400 transition hover:bg-ink-100 hover:text-ink-800", className)}
        aria-label={`Theme: ${current.label}. Switch to ${next.label.toLowerCase()}`}
        title={`Theme: ${current.label}. Click for ${next.label.toLowerCase()}`}
      >
        <Icon className="size-4" />
      </button>
    );
  }

  return (
    <div role="radiogroup" aria-label="Theme" className={cx("inline-flex rounded-md bg-ink-100 p-0.5", className)}>
      {OPTIONS.map(({ value, label, icon }) => {
        const Icon = icon;
        const active = preference === value;
        return (
          <button
            key={value}
            type="button"
            role="radio"
            aria-checked={active}
            aria-label={labels ? undefined : label}
            title={label}
            onClick={() => setPreference(value)}
            className={cx(
              "inline-flex items-center justify-center gap-1.5 rounded px-2 py-1 text-[13px] font-medium transition-colors",
              active ? "bg-surface text-ink-900 shadow-card ring-1 ring-ink-200" : "text-ink-500 hover:text-ink-800"
            )}
          >
            <Icon className="size-3.5" />
            {labels && label}
          </button>
        );
      })}
    </div>
  );
}
