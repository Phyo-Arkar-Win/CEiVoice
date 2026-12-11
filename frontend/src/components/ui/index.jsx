import { forwardRef, useState } from "react";
import { Check, Copy, Loader2, ChevronDown } from "lucide-react";

export const cx = (...classes) => classes.filter(Boolean).join(" ");

/* ─── Button ──────────────────────────────────────────────────────────────── */

const BUTTON_VARIANTS = {
  primary:
    "bg-brand-500 text-white shadow-[0_1px_0_rgb(255_255_255/0.2)_inset] hover:bg-brand-600 hover:shadow-glow active:bg-brand-700",
  dark: "bg-ink-900 text-white hover:bg-ink-800 active:bg-ink-950",
  secondary:
    "bg-white text-ink-800 ring-1 ring-inset ring-ink-200 hover:bg-ink-50 hover:ring-ink-300",
  ghost: "text-ink-600 hover:bg-ink-100 hover:text-ink-900",
  danger: "bg-white text-rose-700 ring-1 ring-inset ring-rose-200 hover:bg-rose-50",
};

const BUTTON_SIZES = {
  sm: "h-8 px-3 text-[13px] gap-1.5 rounded-lg",
  md: "h-10 px-4 text-sm gap-2 rounded-xl",
  lg: "h-12 px-6 text-[15px] gap-2 rounded-xl",
  icon: "h-9 w-9 rounded-lg",
};

export const Button = forwardRef(function Button(
  { variant = "primary", size = "md", loading = false, icon: Icon, className, children, disabled, ...props },
  ref
) {
  return (
    <button
      ref={ref}
      disabled={disabled || loading}
      className={cx(
        "inline-flex shrink-0 items-center justify-center font-medium whitespace-nowrap transition-all duration-150",
        "disabled:pointer-events-none disabled:opacity-50 active:scale-[0.98]",
        BUTTON_VARIANTS[variant],
        BUTTON_SIZES[size],
        className
      )}
      {...props}
    >
      {loading ? <Loader2 className="size-4 animate-spin" /> : Icon ? <Icon className="size-4" /> : null}
      {children}
    </button>
  );
});

/* ─── Card ────────────────────────────────────────────────────────────────── */

export function Card({ className, children, ...props }) {
  return (
    <div className={cx("rounded-2xl bg-white shadow-card ring-1 ring-ink-200/70", className)} {...props}>
      {children}
    </div>
  );
}

export function CardHeader({ title, description, action, className }) {
  return (
    <div className={cx("flex items-start justify-between gap-4 px-5 pt-5 pb-4 sm:px-6", className)}>
      <div className="min-w-0">
        <h2 className="text-[17px] font-semibold text-ink-900">{title}</h2>
        {description && <p className="mt-0.5 text-sm text-ink-500">{description}</p>}
      </div>
      {action}
    </div>
  );
}

/* ─── Page header ─────────────────────────────────────────────────────────── */

export function PageHeader({ eyebrow, title, description, actions, className }) {
  return (
    <div className={cx("mb-7 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between", className)}>
      <div className="min-w-0">
        {eyebrow && (
          <p className="mb-1.5 text-xs font-semibold tracking-[0.14em] text-brand-600 uppercase">{eyebrow}</p>
        )}
        <h1 className="text-[28px] leading-tight font-bold text-ink-900 sm:text-[32px]">{title}</h1>
        {description && <p className="mt-1.5 max-w-2xl text-[15px] text-ink-500">{description}</p>}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

/* ─── Status badge ────────────────────────────────────────────────────────── */

export const STATUS_STYLES = {
  Draft: { badge: "bg-ink-100 text-ink-700 ring-ink-200", dot: "bg-ink-400", hex: "#a39b8f" },
  New: { badge: "bg-sky-50 text-sky-700 ring-sky-200", dot: "bg-sky-500", hex: "#0ea5e9" },
  Solving: { badge: "bg-amber-50 text-amber-800 ring-amber-200", dot: "bg-amber-500", hex: "#f59e0b" },
  Solved: { badge: "bg-emerald-50 text-emerald-700 ring-emerald-200", dot: "bg-emerald-500", hex: "#10b981" },
  Failed: { badge: "bg-rose-50 text-rose-700 ring-rose-200", dot: "bg-rose-500", hex: "#f43f5e" },
};

export function StatusBadge({ status, className }) {
  const style = STATUS_STYLES[status] || STATUS_STYLES.Draft;
  return (
    <span
      className={cx(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset",
        style.badge,
        className
      )}
    >
      <span className={cx("size-1.5 rounded-full", style.dot, status === "Solving" && "animate-pulse")} />
      {status || "Unknown"}
    </span>
  );
}

export function Tag({ children, className, onRemove }) {
  return (
    <span
      className={cx(
        "inline-flex items-center gap-1 rounded-md bg-ink-100 px-2 py-0.5 text-xs font-medium text-ink-700",
        className
      )}
    >
      {children}
      {onRemove && (
        <button
          type="button"
          onClick={onRemove}
          className="-mr-0.5 ml-0.5 rounded px-0.5 text-ink-400 hover:bg-ink-200 hover:text-ink-800"
          aria-label={`Remove ${children}`}
        >
          ×
        </button>
      )}
    </span>
  );
}

/* ─── Ticket ID (shortened, copyable) ─────────────────────────────────────── */

export const shortId = (id) => {
  const value = String(id || "");
  return value.length > 10 ? value.slice(-6).toUpperCase() : value.toUpperCase();
};

export function TicketId({ id, className, copyable = true }) {
  const [copied, setCopied] = useState(false);
  if (!id) return <span className="text-ink-400">—</span>;

  const copy = (e) => {
    e.stopPropagation();
    navigator.clipboard?.writeText(String(id));
    setCopied(true);
    setTimeout(() => setCopied(false), 1400);
  };

  return (
    <span className={cx("group/id inline-flex items-center gap-1 font-mono text-xs text-ink-500", className)} title={String(id)}>
      <span className="text-ink-300">#</span>
      {shortId(id)}
      {copyable && (
        <button
          type="button"
          onClick={copy}
          className="rounded p-0.5 text-ink-400 opacity-0 transition group-hover/id:opacity-100 hover:bg-ink-100 hover:text-ink-700 focus:opacity-100"
          aria-label="Copy full ticket ID"
        >
          {copied ? <Check className="size-3 text-emerald-600" /> : <Copy className="size-3" />}
        </button>
      )}
    </span>
  );
}

/* ─── Avatar ──────────────────────────────────────────────────────────────── */

const AVATAR_TONES = [
  "bg-brand-100 text-brand-800",
  "bg-sky-100 text-sky-800",
  "bg-emerald-100 text-emerald-800",
  "bg-violet-100 text-violet-800",
  "bg-amber-100 text-amber-800",
  "bg-rose-100 text-rose-800",
];

export function initials(name = "") {
  const parts = String(name).replace(/@.*/, "").split(/[\s._-]+/).filter(Boolean);
  if (!parts.length) return "?";
  return (parts[0][0] + (parts[1]?.[0] || "")).toUpperCase();
}

const AVATAR_SIZES = { sm: "size-7 text-[11px]", md: "size-9 text-xs", lg: "size-11 text-sm", xl: "size-24 text-2xl" };

/** Shows the profile picture when `src` is set, otherwise coloured initials. */
export function Avatar({ name, src, size = "md", className }) {
  if (src) {
    return (
      <img
        src={src}
        alt=""
        aria-hidden="true"
        className={cx("inline-block shrink-0 rounded-full object-cover ring-1 ring-black/5", AVATAR_SIZES[size], className)}
      />
    );
  }
  const tone = AVATAR_TONES[[...String(name || "")].reduce((a, c) => a + c.charCodeAt(0), 0) % AVATAR_TONES.length];
  const sizes = AVATAR_SIZES;
  return (
    <span
      className={cx("inline-flex shrink-0 items-center justify-center rounded-full font-semibold", tone, sizes[size], className)}
      aria-hidden="true"
    >
      {initials(name)}
    </span>
  );
}

/* ─── Form fields ─────────────────────────────────────────────────────────── */

const FIELD_BASE =
  "w-full rounded-xl bg-white px-3.5 text-[15px] text-ink-900 ring-1 ring-inset ring-ink-200 placeholder:text-ink-400 transition-shadow " +
  "hover:ring-ink-300 focus:ring-2 focus:ring-brand-500 focus:outline-none disabled:bg-ink-50 disabled:text-ink-500";

export function Label({ children, htmlFor, hint, className }) {
  return (
    <label htmlFor={htmlFor} className={cx("mb-1.5 flex items-baseline justify-between text-sm font-medium text-ink-700", className)}>
      <span>{children}</span>
      {hint && <span className="text-xs font-normal text-ink-400">{hint}</span>}
    </label>
  );
}

export function Field({ label, hint, htmlFor, className, children }) {
  return (
    <div className={className}>
      {label && (
        <Label htmlFor={htmlFor} hint={hint}>
          {label}
        </Label>
      )}
      {children}
    </div>
  );
}

export const Input = forwardRef(function Input({ className, icon: Icon, ...props }, ref) {
  if (Icon) {
    return (
      <div className="relative">
        <Icon className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-ink-400" />
        <input ref={ref} className={cx(FIELD_BASE, "h-11 pl-10", className)} {...props} />
      </div>
    );
  }
  return <input ref={ref} className={cx(FIELD_BASE, "h-11", className)} {...props} />;
});

export const Textarea = forwardRef(function Textarea({ className, ...props }, ref) {
  return <textarea ref={ref} className={cx(FIELD_BASE, "min-h-28 resize-y py-3 leading-relaxed", className)} {...props} />;
});

export const Select = forwardRef(function Select({ className, children, ...props }, ref) {
  return (
    <div className="relative">
      <select ref={ref} className={cx(FIELD_BASE, "h-11 appearance-none pr-10", className)} {...props}>
        {children}
      </select>
      <ChevronDown className="pointer-events-none absolute top-1/2 right-3.5 size-4 -translate-y-1/2 text-ink-400" />
    </div>
  );
});

/* ─── Segmented control ───────────────────────────────────────────────────── */

export function Segmented({ options, value, onChange, className }) {
  return (
    <div className={cx("inline-flex rounded-xl bg-ink-100 p-1", className)} role="tablist">
      {options.map((opt) => {
        const item = typeof opt === "object" ? opt : { value: opt, label: opt };
        const active = item.value === value;
        return (
          <button
            key={item.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(item.value)}
            className={cx(
              "inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[13px] font-medium transition-all",
              active ? "bg-white text-ink-900 shadow-card" : "text-ink-500 hover:text-ink-800"
            )}
          >
            {item.label}
            {item.count !== undefined && (
              <span className={cx("rounded-md px-1.5 text-[11px] tabular-nums", active ? "bg-ink-100 text-ink-700" : "text-ink-400")}>
                {item.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

/* ─── Feedback ────────────────────────────────────────────────────────────── */

export function Spinner({ className }) {
  return <Loader2 className={cx("size-5 animate-spin text-ink-400", className)} />;
}

export function Skeleton({ className, ...props }) {
  return <div className={cx("skeleton h-4", className)} {...props} />;
}

export function EmptyState({ icon: Icon, title, description, action, className }) {
  return (
    <div className={cx("flex flex-col items-center justify-center px-6 py-14 text-center", className)}>
      {Icon && (
        <div className="mb-4 flex size-12 items-center justify-center rounded-2xl bg-ink-100 text-ink-500 ring-1 ring-ink-200">
          <Icon className="size-5" />
        </div>
      )}
      <p className="font-display text-base font-semibold text-ink-900">{title}</p>
      {description && <p className="mt-1 max-w-sm text-sm text-ink-500">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function Alert({ tone = "error", children, className }) {
  const tones = {
    error: "bg-rose-50 text-rose-800 ring-rose-200",
    success: "bg-emerald-50 text-emerald-800 ring-emerald-200",
    info: "bg-sky-50 text-sky-800 ring-sky-200",
  };
  return (
    <div role={tone === "error" ? "alert" : "status"} className={cx("rounded-xl px-4 py-3 text-sm ring-1 ring-inset", tones[tone], className)}>
      {children}
    </div>
  );
}

/* ─── Stat card ───────────────────────────────────────────────────────────── */

export function StatCard({ label, value, icon: Icon, tone = "ink", hint, loading, className }) {
  const tones = {
    ink: "bg-ink-100 text-ink-700",
    brand: "bg-brand-100 text-brand-700",
    sky: "bg-sky-100 text-sky-700",
    amber: "bg-amber-100 text-amber-700",
    rose: "bg-rose-100 text-rose-700",
    emerald: "bg-emerald-100 text-emerald-700",
    violet: "bg-violet-100 text-violet-700",
  };
  return (
    <Card className={cx("relative overflow-hidden p-5", className)}>
      <div className="flex items-start justify-between">
        <p className="text-[13px] font-medium text-ink-500">{label}</p>
        {Icon && (
          <span className={cx("flex size-8 items-center justify-center rounded-lg", tones[tone])}>
            <Icon className="size-4" />
          </span>
        )}
      </div>
      {loading ? (
        <Skeleton className="mt-3 h-8 w-20" />
      ) : (
        <p className="mt-2 truncate font-display text-[30px] leading-none font-bold tracking-tight text-ink-900 tabular-nums">
          {value}
        </p>
      )}
      {hint && <p className="mt-2 text-xs text-ink-400">{hint}</p>}
    </Card>
  );
}

/* ─── Detail list item ────────────────────────────────────────────────────── */

export function DetailItem({ label, children, className }) {
  return (
    <div className={className}>
      <dt className="text-xs font-medium tracking-wide text-ink-400 uppercase">{label}</dt>
      <dd className="mt-1 text-sm text-ink-900">{children}</dd>
    </div>
  );
}

/* ─── Date helpers ────────────────────────────────────────────────────────── */

export function formatDate(value, opts = { month: "short", day: "numeric", year: "numeric" }) {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleDateString(undefined, opts);
}

export function formatDateTime(value) {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleString(undefined, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
}

export function relativeTime(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const diff = (date.getTime() - Date.now()) / 1000;
  const units = [
    ["year", 31536000],
    ["month", 2592000],
    ["week", 604800],
    ["day", 86400],
    ["hour", 3600],
    ["minute", 60],
  ];
  const rtf = new Intl.RelativeTimeFormat(undefined, { numeric: "auto" });
  for (const [unit, secs] of units) {
    if (Math.abs(diff) >= secs) return rtf.format(Math.round(diff / secs), unit);
  }
  return "just now";
}

/** Deadline with a colour cue: overdue → rose, ≤2 days → amber. */
export function Deadline({ value, muted }) {
  if (!value) return <span className="text-ink-400">No deadline</span>;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return <span>{String(value)}</span>;
  const days = Math.ceil((date - new Date()) / 86400000);
  const tone = muted ? "text-ink-600" : days < 0 ? "text-rose-600" : days <= 2 ? "text-amber-700" : "text-ink-600";
  return (
    <span className={cx("inline-flex flex-col", tone)}>
      <span className="text-sm tabular-nums">{formatDate(value)}</span>
      {!muted && <span className="text-[11px] opacity-75">{relativeTime(value)}</span>}
    </span>
  );
}
