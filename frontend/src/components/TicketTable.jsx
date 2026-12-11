import { useMemo, useState } from "react";
import { ArrowUpRight, Inbox, Search } from "lucide-react";
import { Card, Deadline, EmptyState, Input, Segmented, Skeleton, StatusBadge, TicketId, cx, relativeTime } from "@/components/ui";

const ALL = "All";

/**
 * Searchable, filterable ticket list. Rows are fully clickable.
 * `showDeadline` / `showUpdated` choose the right-hand date column.
 */
export default function TicketTable({
  tickets = [],
  loading = false,
  onOpen,
  title,
  description,
  showDeadline = true,
  showUpdated = false,
  emptyTitle = "No tickets yet",
  emptyDescription,
  emptyAction,
  toolbar = true,
}) {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState(ALL);

  const counts = useMemo(() => {
    const c = {};
    tickets.forEach((t) => (c[t.status] = (c[t.status] || 0) + 1));
    return c;
  }, [tickets]);

  const statusOptions = useMemo(() => {
    const order = ["New", "Solving", "Solved", "Failed", "Draft"];
    const present = order.filter((s) => counts[s]);
    return [{ value: ALL, label: "All", count: tickets.length }, ...present.map((s) => ({ value: s, label: s, count: counts[s] }))];
  }, [counts, tickets.length]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return tickets.filter((t) => {
      if (status !== ALL && t.status !== status) return false;
      if (!q) return true;
      return [t._id, t.title, t.category, t.email].some((v) => String(v || "").toLowerCase().includes(q));
    });
  }, [tickets, query, status]);

  return (
    <Card className="overflow-hidden">
      {(title || toolbar) && (
        <div className="flex flex-col gap-4 border-b border-ink-100 px-5 py-4 sm:px-6 lg:flex-row lg:items-center lg:justify-between">
          {title && (
            <div>
              <h2 className="text-[17px] font-semibold">{title}</h2>
              {description && <p className="mt-0.5 text-sm text-ink-500">{description}</p>}
            </div>
          )}
          {toolbar && tickets.length > 0 && (
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <div className="scrollbar-thin -mx-1 overflow-x-auto px-1">
                <Segmented options={statusOptions} value={status} onChange={setStatus} />
              </div>
              <div className="sm:w-60">
                <Input icon={Search} value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search tickets…" className="h-10 text-sm" />
              </div>
            </div>
          )}
        </div>
      )}

      {loading ? (
        <div className="divide-y divide-ink-100">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="flex items-center gap-6 px-6 py-4">
              <Skeleton className="h-3 w-16" />
              <Skeleton className="h-4 flex-1" />
              <Skeleton className="h-5 w-20 rounded-full" />
              <Skeleton className="hidden h-4 w-24 sm:block" />
            </div>
          ))}
        </div>
      ) : tickets.length === 0 ? (
        <EmptyState icon={Inbox} title={emptyTitle} description={emptyDescription} action={emptyAction} />
      ) : filtered.length === 0 ? (
        <EmptyState icon={Search} title="No matches" description="Try a different search or status filter." />
      ) : (
        <>
          {/* Desktop table */}
          <table className="hidden w-full text-left md:table">
            <thead>
              <tr className="border-b border-ink-100 text-xs font-medium tracking-wide text-ink-400 uppercase">
                <th className="py-3 pr-3 pl-6 font-medium">Ticket</th>
                <th className="px-3 py-3 font-medium">Status</th>
                {showDeadline && <th className="px-3 py-3 font-medium">Deadline</th>}
                {showUpdated && <th className="px-3 py-3 font-medium">Updated</th>}
                <th className="w-12 py-3 pr-6" />
              </tr>
            </thead>
            <tbody className="divide-y divide-ink-100">
              {filtered.map((t) => (
                <tr
                  key={t._id}
                  onClick={() => onOpen?.(t)}
                  onKeyDown={(e) => e.key === "Enter" && onOpen?.(t)}
                  tabIndex={0}
                  className="group cursor-pointer transition-colors hover:bg-brand-50/40 focus:bg-brand-50/40 focus:outline-none"
                >
                  <td className="py-3.5 pr-3 pl-6">
                    <p className="line-clamp-1 font-medium text-ink-900 group-hover:text-brand-700">{t.title || "Untitled ticket"}</p>
                    <div className="mt-0.5 flex items-center gap-2">
                      <TicketId id={t._id} />
                      {t.category && (
                        <>
                          <span className="text-ink-300">·</span>
                          <span className="text-xs text-ink-500">{t.category}</span>
                        </>
                      )}
                    </div>
                  </td>
                  <td className="px-3 py-3.5">
                    <StatusBadge status={t.status} />
                  </td>
                  {showDeadline && (
                    <td className="px-3 py-3.5">
                      <Deadline value={t.deadline} muted={t.status === "Solved" || t.status === "Failed"} />
                    </td>
                  )}
                  {showUpdated && <td className="px-3 py-3.5 text-sm text-ink-500">{relativeTime(t.updatedAt || t.createdAt) || "—"}</td>}
                  <td className="py-3.5 pr-6 text-right">
                    <ArrowUpRight className="ml-auto size-4 text-ink-300 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-brand-600" />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {/* Mobile list */}
          <ul className="divide-y divide-ink-100 md:hidden">
            {filtered.map((t) => (
              <li key={t._id}>
                <button onClick={() => onOpen?.(t)} className="flex w-full items-start gap-3 px-5 py-4 text-left active:bg-ink-50">
                  <div className="min-w-0 flex-1">
                    <p className="line-clamp-2 font-medium text-ink-900">{t.title || "Untitled ticket"}</p>
                    <div className="mt-1.5 flex flex-wrap items-center gap-2">
                      <StatusBadge status={t.status} />
                      <TicketId id={t._id} copyable={false} />
                    </div>
                  </div>
                  <div className={cx("shrink-0 text-right text-xs", !showDeadline && "hidden")}>
                    <Deadline value={t.deadline} muted />
                  </div>
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
    </Card>
  );
}
