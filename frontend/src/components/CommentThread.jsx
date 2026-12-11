import { useMemo, useState } from "react";
import { Lock, SendHorizontal } from "lucide-react";
import { Avatar, Button, Segmented, cx, formatDateTime, relativeTime } from "@/components/ui";

const getSender = (comment) => {
  const u = comment?.user;
  if (u && typeof u === "object") return u.name || u.email || "Unknown user";
  if (typeof u === "string") return u;
  return comment?.email || comment?.senderEmail || comment?.name || "Unknown user";
};

const getRole = (comment) => String(comment?.user?.role || comment?.role || comment?.senderRole || "").toLowerCase();
const ROLE_NAME = { admin: "Admin", assignee: "Staff", user: "Requester" };
const when = (c) => c?.createdAt || c?.timestamp;

/**
 * One entry on the circuit trace: a node on the line, then who, when, and the message.
 * Internal notes get an amber node and a tinted body so they never read as replies.
 */
function TraceEntry({ name, avatar, role, at, internal, mine, children }) {
  return (
    <li className="relative pb-6 pl-9 last:pb-0">
      {/* the trace */}
      <span className="absolute top-3 bottom-0 left-[11px] w-0.5 bg-ink-200" aria-hidden="true" />
      {/* the node */}
      <span
        className={cx(
          "absolute top-1 left-[5px] flex size-3.5 items-center justify-center rounded-full bg-surface ring-2",
          internal ? "ring-amber-500" : role === "user" ? "ring-brand-500" : "ring-ink-400"
        )}
        aria-hidden="true"
      >
        <span className={cx("size-1.5 rounded-full", internal ? "bg-amber-500" : role === "user" ? "bg-brand-500" : "bg-ink-400")} />
      </span>

      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[13px]">
        <Avatar name={name} src={avatar} size="sm" className="size-5 text-[9px]" />
        <span className="font-semibold text-ink-900">{mine ? "You" : name}</span>
        {ROLE_NAME[role] && <span className="text-ink-500">{ROLE_NAME[role]}</span>}
        {internal && (
          <span className="inline-flex items-center gap-1 text-amber-800">
            <Lock className="size-3" /> Internal note
          </span>
        )}
        {at && (
          <time className="text-ink-400" title={formatDateTime(at)}>
            {relativeTime(at)}
          </time>
        )}
      </div>
      <div
        className={cx(
          "mt-1.5 text-[14px] leading-relaxed break-words whitespace-pre-wrap text-ink-800",
          internal && "rounded-md bg-amber-50 px-3 py-2 ring-1 ring-amber-200 ring-inset"
        )}
      >
        {children}
      </div>
    </li>
  );
}

/**
 * The ticket's conversation, drawn as one timeline: the original request first, then replies
 * and (for staff) internal notes, merged by date. The composer sits at the end of the trace.
 * `allowInternal` turns on internal notes and the Reply / Internal note switch.
 */
export default function CommentThread({
  request,
  publicComments = [],
  internalComments = [],
  allowInternal = false,
  currentUser,
  onSubmit,
  submitting = false,
  error = "",
  disabled = false,
}) {
  const [filter, setFilter] = useState("all");
  const [mode, setMode] = useState("Public");
  const [text, setText] = useState("");

  const entries = useMemo(() => {
    const list = [
      ...publicComments.map((c) => ({ ...c, _internal: false })),
      ...(allowInternal ? internalComments.map((c) => ({ ...c, _internal: true })) : []),
    ];
    return list
      .filter((c) => filter === "all" || (filter === "internal" ? c._internal : !c._internal))
      .sort((a, b) => new Date(when(a)) - new Date(when(b)));
  }, [publicComments, internalComments, allowInternal, filter]);

  const isMine = (sender) => {
    const s = String(sender).toLowerCase();
    return s === String(currentUser?.email || "").toLowerCase() || s === String(currentUser?.name || "").toLowerCase();
  };

  const internalMode = allowInternal && mode === "Internal";

  const submit = async () => {
    const message = text.trim();
    if (!message || submitting) return;
    const ok = await onSubmit(message, internalMode ? "Internal" : "Public");
    if (ok !== false) setText("");
  };

  const requester = request?.creator?.name || (request?.email ? request.email.split("@")[0] : "Requester");

  return (
    <section aria-label="Conversation">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <h2 className="text-[15px] font-semibold">Activity</h2>
        {allowInternal && (
          <Segmented
            value={filter}
            onChange={setFilter}
            options={[
              { value: "all", label: "Everything", count: publicComments.length + internalComments.length },
              { value: "public", label: "Replies", count: publicComments.length },
              { value: "internal", label: "Internal notes", count: internalComments.length },
            ]}
          />
        )}
      </div>

      <ol>
        {request?.issue && filter !== "internal" && (
          <TraceEntry
            name={requester}
            avatar={request?.creator?.avatar}
            role="user"
            at={request.createdAt}
            mine={isMine(request?.email) || isMine(requester)}
          >
            {request.issue}
          </TraceEntry>
        )}

        {entries.map((comment, index) => {
          const sender = getSender(comment);
          return (
            <TraceEntry
              key={comment?._id || comment?.id || index}
              name={sender}
              avatar={comment?.user?.avatar}
              role={getRole(comment)}
              at={when(comment)}
              internal={comment._internal}
              mine={isMine(sender)}
            >
              {comment?.comment || comment?.message}
            </TraceEntry>
          );
        })}

        {/* Composer: the trace ends here */}
        <li className="relative pl-9">
          <span className="absolute top-0 left-[11px] h-4 w-0.5 bg-ink-200" aria-hidden="true" />
          <span className="absolute top-4 left-[7px] size-2.5 rounded-full border-2 border-ink-300 bg-surface" aria-hidden="true" />
          <div
            className={cx(
              "rounded-lg ring-1 transition-shadow focus-within:ring-2",
              internalMode ? "bg-amber-50/60 ring-amber-300 focus-within:ring-amber-500" : "bg-surface ring-ink-300 focus-within:ring-brand-500"
            )}
          >
            {allowInternal && (
              <div className={cx("flex gap-1 border-b px-2 pt-1.5", internalMode ? "border-amber-200" : "border-ink-200")} role="tablist" aria-label="Message type">
                {[
                  { v: "Public", label: "Reply to requester" },
                  { v: "Internal", label: "Internal note" },
                ].map(({ v, label }) => (
                  <button
                    key={v}
                    type="button"
                    role="tab"
                    aria-selected={mode === v}
                    onClick={() => setMode(v)}
                    className={cx(
                      "-mb-px inline-flex items-center gap-1.5 border-b-2 px-2 pb-1.5 text-[13px] font-medium transition-colors",
                      mode === v
                        ? v === "Internal"
                          ? "border-amber-500 text-amber-900"
                          : "border-brand-500 text-ink-900"
                        : "border-transparent text-ink-500 hover:text-ink-800"
                    )}
                  >
                    {v === "Internal" && <Lock className="size-3" />}
                    {label}
                  </button>
                ))}
              </div>
            )}
            <label className="sr-only" htmlFor="comment-composer">
              {internalMode ? "Internal note" : "Reply"}
            </label>
            <textarea
              id="comment-composer"
              value={text}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
                  e.preventDefault();
                  submit();
                }
              }}
              rows={3}
              disabled={disabled}
              placeholder={internalMode ? "Only staff will see this note" : allowInternal ? "Write a reply to the requester" : "Write a reply to the support team"}
              className="block w-full resize-y bg-transparent px-3 pt-2.5 text-[14px] leading-relaxed placeholder:text-ink-400 focus:outline-none"
            />
            <div className="flex items-center justify-between gap-2 px-2 pb-2">
              <span className="pl-1 text-[12px] text-ink-400">Ctrl + Enter to send</span>
              <Button size="sm" variant={internalMode ? "dark" : "primary"} onClick={submit} loading={submitting} disabled={disabled || !text.trim()}>
                {!submitting && <SendHorizontal className="size-3.5" />}
                {internalMode ? "Add note" : "Send reply"}
              </Button>
            </div>
          </div>
          {error && <p className="mt-2 text-[13px] text-alert-600">{error}</p>}
        </li>
      </ol>
    </section>
  );
}
