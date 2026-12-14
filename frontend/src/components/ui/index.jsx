import { forwardRef, useState } from "react";
import { Check, Copy, Loader2, ChevronDown } from "lucide-react";

export const cx = (...classes) => classes.filter(Boolean).join(" ");

/* ─── Button ──────────────────────────────────────────────────────────────── */

const BUTTON_VARIANTS = {
  primary: "bg-brand-500 text-white hover:bg-brand-600 active:bg-brand-700",
  dark: "bg-ink-900 text-ink-50 hover:bg-ink-800 active:bg-ink-950",
  secondary:
    "bg-surface text-ink-800 ring-1 ring-inset ring-ink-200 hover:bg-ink-50 hover:ring-ink-300",
  ghost: "text-ink-600 hover:bg-ink-100 hover:text-ink-900",
  danger: "bg-surface text-rose-700 ring-1 ring-inset ring-rose-200 hover:bg-rose-50",
};

const BUTTON_SIZES = {
  sm: "h-7 px-2.5 text-[13px] gap-1.5 rounded-md",
  md: "h-9 px-3.5 text-[14px] gap-2 rounded-md",
  lg: "h-11 px-5 text-[15px] gap-2 rounded-md",
  icon: "h-8 w-8 rounded-md",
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
        "disabled:pointer-events-none disabled:opacity-50",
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
    <div className={cx("rounded-lg border border-ink-200 bg-surface", className)} {...props}>
      {children}
    </div>
  );
}

export function CardHeader({ title, description, action, className }) {
  return (
    <div className={cx("flex items-start justify-between gap-4 px-5 pt-4 pb-3", className)}>
      <div className="min-w-0">
        <h2 className="text-[15px] font-semibold text-ink-900">{title}</h2>
        {description && <p className="mt-0.5 text-sm text-ink-500">{description}</p>}
      </div>
      {action}
    </div>
  );
}

/* ─── Page header ─────────────────────────────────────────────────────────── */

// eslint-disable-next-line no-unused-vars -- `eyebrow` is still passed by older pages; it is intentionally not shown.
export function PageHeader({ eyebrow, title, description, actions, className }) {
  return (
    <div className={cx("mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between", className)}>
      <div className="min-w-0">
        <h1 className="text-[28px] leading-[1.1] text-ink-900">{title}</h1>
        {description && <p className="mt-1.5 max-w-2xl text-[14px] leading-relaxed text-ink-500">{description}</p>}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

/* ─── Status badge ────────────────────────────────────────────────────────── */

export const STATUS_STYLES = {
  Draft: { badge: "text-violet-700", dot: "bg-violet-500", ring: "ring-violet-500", hex: "#7c5ce0", label: "Draft" },
  New: { badge: "text-blue-700", dot: "bg-blue-600", ring: "ring-blue-600", hex: "#2b62d9", label: "New" },
  Solving: { badge: "text-amber-800", dot: "bg-amber-500", ring: "ring-amber-500", hex: "#d18f13", label: "Solving" },
  Solved: { badge: "text-emerald-700", dot: "bg-emerald-600", ring: "ring-emerald-600", hex: "#1d7f55", label: "Solved" },
  Failed: { badge: "text-ink-600", dot: "bg-ink-400", ring: "ring-ink-400", hex: "#9aa0ac", label: "Failed" },
};

/** The status mark on its own: a filled dot, half-filled while someone is working on it. */
export function StatusDot({ status, className }) {
  const style = STATUS_STYLES[status] || STATUS_STYLES.Draft;
  if (status === "Solving") {
    return (
      <span
        aria-hidden="true"
        className={cx("inline-block size-2.5 shrink-0 rounded-full ring-[1.5px] ring-inset", style.ring, className)}
        style={{ background: `linear-gradient(90deg, ${style.hex} 50%, transparent 50%)` }}
      />
    );
  }
  return <span aria-hidden="true" className={cx("inline-block size-2.5 shrink-0 rounded-full", style.dot, className)} />;
}

export function StatusBadge({ status, className }) {
  const style = STATUS_STYLES[status] || STATUS_STYLES.Draft;
  return (
    <span className={cx("inline-flex items-center gap-1.5 text-[13px] font-medium whitespace-nowrap", style.badge, className)}>
      <StatusDot status={status} />
      {status || "Unknown"}
    </span>
  );
}

export function Tag({ children, className, onRemove }) {
  return (
    <span
      className={cx(
        "inline-flex items-center gap-1 rounded bg-ink-100 px-1.5 py-0.5 text-xs font-medium text-ink-700",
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
    <span className={cx("group/id inline-flex items-center gap-0.5 font-mono text-[12px] text-ink-500", className)} title={String(id)}>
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
  "bg-orange-100 text-orange-900",
  "bg-blue-100 text-blue-900",
  "bg-emerald-100 text-emerald-900",
  "bg-violet-100 text-violet-900",
  "bg-amber-100 text-amber-900",
  "bg-slate-200 text-slate-800",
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
  "w-full rounded-md bg-surface px-3 text-[14px] text-ink-900 ring-1 ring-inset ring-ink-300 placeholder:text-ink-400 transition-shadow " +
  "hover:ring-ink-400 focus:ring-2 focus:ring-brand-500 focus:outline-none disabled:bg-ink-50 disabled:text-ink-500 disabled:ring-ink-200";

export function Label({ children, htmlFor, hint, className }) {
  return (
    <label htmlFor={htmlFor} className={cx("mb-1.5 flex items-baseline justify-between text-[13px] font-medium text-ink-700", className)}>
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
        <Icon className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-400" />
        <input ref={ref} className={cx(FIELD_BASE, "h-10 pl-9", className)} {...props} />
      </div>
    );
  }
  return <input ref={ref} className={cx(FIELD_BASE, "h-10", className)} {...props} />;
});

export const Textarea = forwardRef(function Textarea({ className, ...props }, ref) {
  return <textarea ref={ref} className={cx(FIELD_BASE, "min-h-28 resize-y py-3 leading-relaxed", className)} {...props} />;
});

export const Select = forwardRef(function Select({ className, children, ...props }, ref) {
  return (
    <div className="relative">
      <select ref={ref} className={cx(FIELD_BASE, "h-10 appearance-none pr-9", className)} {...props}>
        {children}
      </select>
      <ChevronDown className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-ink-400" />
    </div>
  );
});

/* ─── Segmented control ───────────────────────────────────────────────────── */

export function Segmented({ options, value, onChange, className, bordered = true }) {
  return (
    <div className={cx("inline-flex gap-1", bordered && "border-b border-ink-200", className)} role="tablist">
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
              "-mb-px inline-flex items-center gap-1.5 border-b-2 px-2.5 pt-1 pb-2 text-[13px] font-medium whitespace-nowrap transition-colors",
              active ? "border-brand-500 text-ink-900" : "border-transparent text-ink-500 hover:text-ink-800"
            )}
          >
            {item.label}
            {item.count !== undefined && (
              <span className={cx("text-[12px] tabular-nums", active ? "text-ink-600" : "text-ink-400")}>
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
      {Icon && <Icon className="mb-3 size-6 text-ink-300" strokeWidth={1.5} />}
      <p className="text-[15px] font-semibold text-ink-900">{title}</p>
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
    <div role={tone === "error" ? "alert" : "status"} className={cx("rounded-md px-3.5 py-2.5 text-[13px] ring-1 ring-inset", tones[tone], className)}>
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
    <Card className={cx("relative overflow-hidden px-4 py-3.5", className)}>
      <p className="flex items-center gap-1.5 text-[13px] text-ink-500">
        {Icon && <Icon className={cx("size-3.5", tones[tone]?.split(" ")[1])} />}
        {label}
      </p>
      {loading ? (
        <Skeleton className="mt-2 h-7 w-16" />
      ) : (
        <p className="mt-1 truncate font-display text-[30px] leading-none font-semibold text-ink-900 tabular-nums">{value}</p>
      )}
      {hint && <p className="mt-1.5 text-xs text-ink-400">{hint}</p>}
    </Card>
  );
}

/* ─── Detail list item ────────────────────────────────────────────────────── */

export function DetailItem({ label, children, className }) {
  return (
    <div className={className}>
      <dt className="text-[13px] text-ink-500">{label}</dt>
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
  const overdue = !muted && days < 0;
  const tone = muted ? "text-ink-600" : overdue ? "text-alert-600" : days <= 2 ? "text-amber-700" : "text-ink-600";
  return (
    <span className={cx("inline-flex flex-col", tone)}>
      <span className="inline-flex items-center gap-1.5 text-[13px] tabular-nums">
        {overdue && <span className="size-1.5 rounded-full bg-alert-500" aria-hidden="true" />}
        {formatDate(value)}
      </span>
      {!muted && <span className="text-[11px] opacity-80">{overdue ? `Overdue, ${relativeTime(value)}` : relativeTime(value)}</span>}
    </span>
  );
}
