import { Card, DetailItem, StatusBadge, TicketId, cx, formatDateTime, relativeTime } from "@/components/ui";

const STAGES = [
  { key: "Draft", label: "Received", hint: "We've got your request" },
  { key: "New", label: "Triaged", hint: "Reviewed and assigned" },
  { key: "Solving", label: "In progress", hint: "Someone is working on it" },
  { key: "Solved", label: "Resolved", hint: "All done" },
];

/**
 * The ticket's progress as a circuit trace: one line with a node per stage.
 * Done stages are filled, the current one is a ring, a failed ticket ends in a grey node.
 */
export function StatusTimeline({ status }) {
  const failed = status === "Failed";
  const solved = status === "Solved";
  const current = failed ? 2 : Math.max(0, STAGES.findIndex((s) => s.key === status));
  const reached = solved ? STAGES.length - 1 : current;
  const pct = (reached / (STAGES.length - 1)) * 100;

  return (
    <div>
      <p className="mb-3 text-[13px] text-ink-500">
        {failed ? "This request was closed without a fix." : solved ? "This request is resolved." : STAGES[current]?.hint}
      </p>
      <div className="relative px-1.5">
        <div className="absolute top-1/2 right-1.5 left-1.5 h-0.5 -translate-y-1/2 bg-ink-200" aria-hidden="true" />
        <div
          className={cx("absolute top-1/2 left-1.5 h-0.5 -translate-y-1/2", failed ? "bg-ink-400" : "bg-brand-500")}
          style={{ width: `calc((100% - 0.75rem) * ${pct / 100})` }}
          aria-hidden="true"
        />
        <ol className="relative flex justify-between">
          {STAGES.map((stage, i) => {
            const done = i < reached || (solved && i === reached);
            const now = i === reached && !solved && !failed;
            const end = failed && i === STAGES.length - 1;
            return (
              <li key={stage.key} className="flex size-3.5 items-center justify-center" aria-current={now ? "step" : undefined}>
                <span
                  className={cx(
                    "rounded-full",
                    end
                      ? "size-3.5 bg-ink-400"
                      : done
                        ? cx("size-3.5", failed ? "bg-ink-400" : "bg-brand-500")
                        : now
                          ? "size-3.5 bg-surface ring-[3px] ring-brand-500"
                          : "size-2.5 bg-ink-300"
                  )}
                />
              </li>
            );
          })}
        </ol>
      </div>
      {/* Labels sit exactly under their nodes: first and last align to the ends. */}
      <ol className="relative mt-2 h-4 text-[12px]">
        {STAGES.map((stage, i) => {
          const last = i === STAGES.length - 1;
          const pos = (i / (STAGES.length - 1)) * 100;
          return (
            <li
              key={stage.key}
              className={cx(
                "absolute top-0 whitespace-nowrap",
                i === 0 ? "left-0" : last ? "right-0" : "-translate-x-1/2",
                i <= reached ? "font-medium text-ink-900" : "text-ink-400"
              )}
              style={i === 0 || last ? undefined : { left: `${pos}%` }}
            >
              {failed && last ? "Closed" : stage.label}
            </li>
          );
        })}
      </ol>
    </div>
  );
}

export default function TrackResult({ ticket, id, showPriority }) {
  return (
    <Card className="overflow-hidden">
      <div className="border-b border-ink-100 px-5 py-4">
        <div className="flex flex-wrap items-center gap-3">
          <TicketId id={id || ticket._id} />
          <StatusBadge status={ticket.status} />
        </div>
        <h2 className="mt-1.5 text-[18px] font-semibold">{ticket.title || "Your request"}</h2>
        {ticket.updatedAt && (
          <p className="mt-1 text-sm text-ink-500" title={formatDateTime(ticket.updatedAt)}>
            Last updated {relativeTime(ticket.updatedAt)}
          </p>
        )}
      </div>
      <div className="px-5 py-5">
        <StatusTimeline status={ticket.status} />
      </div>
      <dl className="grid gap-5 border-t border-ink-100 px-5 py-5 sm:grid-cols-3">
        <DetailItem label="Category">{ticket.category || "Not categorised yet"}</DetailItem>
        {showPriority && <DetailItem label="Priority">{ticket.priority || "—"}</DetailItem>}
        <DetailItem label="Last updated">{formatDateTime(ticket.updatedAt) || "—"}</DetailItem>
        <DetailItem label="Your message" className="sm:col-span-3">
          <p className="leading-relaxed whitespace-pre-wrap text-ink-700">{ticket.issue || "—"}</p>
        </DetailItem>
      </dl>
    </Card>
  );
}
