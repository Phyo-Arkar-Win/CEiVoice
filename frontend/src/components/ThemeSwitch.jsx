import { Moon, Sun } from "lucide-react";
import { useTheme } from "@/context/ThemeContext";
import { cx } from "@/components/ui";

const OPTIONS = [
  { value: "light", label: "Light", icon: Sun },
  { value: "dark", label: "Dark", icon: Moon },
];

/**
 * Light / Dark picker.
 * `segmented` shows both (icons, plus labels when `labels` is set);
 * `button` is a single icon button that flips between them, for tight headers.
 */
export default function ThemeSwitch({ variant = "segmented", labels = false, className }) {
  const { theme, setTheme } = useTheme();

  if (variant === "button") {
    const next = theme === "dark" ? OPTIONS[0] : OPTIONS[1];
    const Icon = next.icon;
    const label = `Switch to ${next.label.toLowerCase()} mode`;
    return (
      <button
        type="button"
        onClick={() => setTheme(next.value)}
        className={cx("rounded-md p-2 text-ink-400 transition hover:bg-ink-100 hover:text-ink-800", className)}
        aria-label={label}
        title={label}
      >
        <Icon className="size-4" />
      </button>
    );
  }

  return (
    <div role="radiogroup" aria-label="Theme" className={cx("inline-flex rounded-md bg-ink-100 p-0.5", className)}>
      {OPTIONS.map(({ value, label, icon }) => {
        const Icon = icon;
        const active = theme === value;
        return (
          <button
            key={value}
            type="button"
            role="radio"
            aria-checked={active}
            aria-label={labels ? undefined : label}
            title={label}
            onClick={() => setTheme(value)}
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
