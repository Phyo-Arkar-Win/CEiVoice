import { useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Inbox, Search } from "lucide-react";
import { Card, Deadline, EmptyState, Segmented, Skeleton, StatusBadge, StatusDot, TicketId, cx, relativeTime } from "@/components/ui";

const OPEN = ["Draft", "New", "Solving"];
const DAY = 86400000;

const daysLeft = (t) => (t.deadline ? Math.ceil((new Date(t.deadline) - Date.now()) / DAY) : null);
const isOpen = (t) => OPEN.includes(t.status);
const isOverdue = (t) => isOpen(t) && daysLeft(t) !== null && daysLeft(t) < 0;

/** Saved views, help-desk style. Staff work a queue; requesters follow their own requests. */
const VIEWS = {
  staff: [
    { value: "open", label: "Open", match: isOpen },
    { value: "due-soon", label: "Due soon", match: (t) => isOpen(t) && daysLeft(t) !== null && daysLeft(t) >= 0 && daysLeft(t) <= 2 },
    { value: "overdue", label: "Overdue", match: isOverdue },
    { value: "solved", label: "Solved", match: (t) => t.status === "Solved" },
    { value: "failed", label: "Failed", match: (t) => t.status === "Failed" },
    { value: "all", label: "All", match: () => true },
  ],
  requester: [
    { value: "all", label: "All", match: () => true },
    { value: "open", label: "In progress", match: isOpen },
    { value: "closed", label: "Closed", match: (t) => !isOpen(t) },
  ],
};

const time = (v) => (v ? new Date(v).getTime() : 0);
/** Staff: overdue first, then nearest deadline. Requesters: latest activity first. */
const SORTS = {
  staff: (a, b) =>
    Number(isOverdue(b)) - Number(isOverdue(a)) ||
    (a.deadline ? time(a.deadline) : Infinity) - (b.deadline ? time(b.deadline) : Infinity) ||
    time(b.updatedAt || b.createdAt) - time(a.updatedAt || a.createdAt),
  requester: (a, b) => time(b.updatedAt || b.createdAt) - time(a.updatedAt || a.createdAt),
};

const requesterOf = (t) => (t.email ? t.email.split("@")[0] : "");
const isTyping = (el) => el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.tagName === "SELECT" || el.isContentEditable);

function Kbd({ children }) {
  return <kbd className="rounded border border-ink-200 bg-surface px-1 font-sans text-[11px] text-ink-600">{children}</kbd>;
}

/**
 * Ticket inbox: saved views with counts, search, dense rows, and keyboard navigation
 * (↑/↓ or j/k to move, Enter to open, / to search). The view is kept in the URL (?view=…).
 */
export default function TicketTable({
  tickets = [],
  loading = false,
  onOpen,
  title,
  description,
  mode = "staff",
  showDeadline = true,
  showUpdated = false,
  showRequester = mode === "staff",
  emptyTitle = "No tickets yet",
  emptyDescription,
  emptyAction,
  toolbar = true,
  framed = mode !== "staff",
}) {
  const views = VIEWS[mode] || VIEWS.staff;
  const [params, setParams] = useSearchParams();
  const view = views.find((v) => v.value === params.get("view")) || views[0];
  const [query, setQuery] = useState("");
  const [cursor, setCursor] = useState(0);
  const searchRef = useRef(null);
  const listRef = useRef(null);

  const setView = (value) => {
    const next = new URLSearchParams(params);
    if (value === views[0].value) next.delete("view");
    else next.set("view", value);
    setParams(next, { replace: true });
    setCursor(0);
  };

  const viewOptions = useMemo(
    () => views.map((v) => ({ value: v.value, label: v.label, count: tickets.filter(v.match).length })),
    [views, tickets]
  );

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return tickets
      .filter(view.match)
      .filter((t) => !q || [t._id, t.title, t.category, t.email].some((v) => String(v || "").toLowerCase().includes(q)))
      .sort(SORTS[mode] || SORTS.staff);
  }, [tickets, view, query, mode]);

  const active = Math.min(cursor, Math.max(rows.length - 1, 0));

  // Keyboard: "/" focuses search; j/k or arrows move; Enter opens.
  useEffect(() => {
    const onKey = (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === "/" && !isTyping(document.activeElement)) {
        e.preventDefault();
        searchRef.current?.focus();
        return;
      }
      if (e.key === "Escape" && document.activeElement === searchRef.current) {
        searchRef.current.blur();
        return;
      }
      if (isTyping(document.activeElement) || !rows.length) return;
      if (e.key === "j" || e.key === "ArrowDown") {
        e.preventDefault();
        setCursor(Math.min(active + 1, rows.length - 1));
      } else if (e.key === "k" || e.key === "ArrowUp") {
        e.preventDefault();
        setCursor(Math.max(active - 1, 0));
      } else if (e.key === "Enter" && document.activeElement === document.body) {
        onOpen?.(rows[active]);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [rows, active, onOpen]);

  useEffect(() => {
    listRef.current?.querySelector(`[data-row="${active}"]`)?.scrollIntoView({ block: "nearest" });
  }, [active]);

  const Frame = framed ? Card : "section";

  return (
    <Frame className="overflow-hidden">
      {title && (
        <div className={cx("pt-4", framed ? "px-5" : "")}>
          <h2 className="text-[15px] font-semibold">{title}</h2>
          {description && <p className="mt-0.5 text-[13px] text-ink-500">{description}</p>}
        </div>
      )}

      {toolbar && (
        <div className={cx("flex flex-col gap-3 pt-3 sm:flex-row sm:items-end sm:justify-between", framed && "px-5")}>
          <div className="scrollbar-thin -mb-px overflow-x-auto">
            <Segmented options={viewOptions} value={view.value} onChange={setView} bordered={false} />
          </div>
          <label className="relative mb-2 block sm:w-64">
            <span className="sr-only">Search tickets</span>
            <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-ink-400" />
            <input
              ref={searchRef}
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setCursor(0);
              }}
              placeholder="Search title, ID, category"
              className="h-8 w-full rounded-md bg-ink-50 pr-8 pl-8 text-[13px] ring-1 ring-ink-200 ring-inset placeholder:text-ink-400 focus:bg-surface focus:ring-2 focus:ring-brand-500 focus:outline-none"
            />
            <span className="pointer-events-none absolute top-1/2 right-2 -translate-y-1/2">
              <Kbd>/</Kbd>
            </span>
          </label>
        </div>
      )}

      <div className="border-t border-ink-200">
        {loading ? (
          <div className="divide-y divide-ink-100">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="flex items-center gap-4 px-4 py-3">
                <Skeleton className="size-2.5 rounded-full" />
                <Skeleton className="h-3 w-14" />
                <Skeleton className="h-3.5 flex-1" />
                <Skeleton className="hidden h-3 w-20 sm:block" />
              </div>
            ))}
          </div>
        ) : tickets.length === 0 ? (
          <EmptyState icon={Inbox} title={emptyTitle} description={emptyDescription} action={emptyAction} />
        ) : rows.length === 0 ? (
          <EmptyState
            icon={Search}
            title={query ? "No tickets match your search" : `Nothing in ${view.label.toLowerCase()}`}
            description={query ? "Check the spelling, or search another view." : "Pick another view to see more tickets."}
          />
        ) : (
          <ul ref={listRef} role="listbox" aria-label="Tickets" className="divide-y divide-ink-100">
            {rows.map((t, i) => {
              const overdue = isOverdue(t);
              const selected = i === active;
              return (
                <li key={t._id} data-row={i} role="option" aria-selected={selected}>
                  <button
                    type="button"
                    onClick={() => onOpen?.(t)}
                    onMouseEnter={() => setCursor(i)}
                    className={cx(
                      "relative grid w-full grid-cols-[auto_1fr_auto] items-center gap-x-3 px-4 py-2.5 text-left transition-colors",
                      "md:grid-cols-[minmax(0,1fr)_8rem_8.5rem]",
                      selected ? "bg-ink-50" : "hover:bg-ink-50"
                    )}
                  >
                    {selected && <span className="absolute inset-y-0 left-0 w-0.5 bg-brand-500" aria-hidden="true" />}
                    <span className="md:hidden" title={t.status}>
                      <StatusDot status={t.status} />
                    </span>

                    <span className="min-w-0">
                      <span className="flex min-w-0 items-baseline gap-2">
                        <TicketId id={t._id} copyable={false} className="hidden shrink-0 sm:inline-flex" />
                        <span className={cx("truncate text-[14px] text-ink-900", isOpen(t) && "font-medium")}>{t.title || "Untitled ticket"}</span>
                      </span>
                      <span className="mt-0.5 flex min-w-0 items-center gap-2 text-[12px] text-ink-500">
                        {t.category && <span className="truncate">{t.category}</span>}
                        {showRequester && requesterOf(t) && (
                          <span className="hidden truncate text-ink-400 sm:inline">from {requesterOf(t)}</span>
                        )}
                      </span>
                    </span>

                    <span className="hidden md:block">
                      <StatusBadge status={t.status} />
                    </span>

                    <span className={cx("text-right text-[13px]", showDeadline && overdue ? "text-alert-600" : "text-ink-500")}>
                      {showDeadline ? (
                        <Deadline value={t.deadline} muted={!isOpen(t)} />
                      ) : showUpdated ? (
                        <span title="Last activity">{relativeTime(t.updatedAt || t.createdAt) || "—"}</span>
                      ) : null}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {!loading && rows.length > 0 && (
        <p className={cx("hidden items-center gap-3 border-t border-ink-100 py-2 text-[12px] text-ink-400 md:flex", framed ? "px-5" : "px-4")}>
          <span>
            <Kbd>↑</Kbd> <Kbd>↓</Kbd> to move
          </span>
          <span>
            <Kbd>Enter</Kbd> to open
          </span>
          <span>
            <Kbd>/</Kbd> to search
          </span>
          <span className="ml-auto tabular-nums">
            {rows.length} of {tickets.length}
          </span>
        </p>
      )}
    </Frame>
  );
}
