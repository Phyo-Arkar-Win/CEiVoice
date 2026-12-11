import { Link } from "react-router-dom";
import { ArrowRight, Sparkles, MessageSquareText, Route, BellRing, Search, CheckCircle2 } from "lucide-react";
import { PublicHeader, Logo } from "@/components/layout/AppShell";
import { StatusBadge, Avatar } from "@/components/ui";
import { useAuth } from "@/context/AuthContext";

const STEPS = [
  {
    icon: MessageSquareText,
    title: "Describe it in your words",
    body: "No forms or categories to wrestle with. Just tell us what's going on — one box, plain language.",
  },
  {
    icon: Sparkles,
    title: "AI drafts and routes it",
    body: "CEiVoice summarises your request, spots duplicates and suggests the right person on staff.",
  },
  {
    icon: BellRing,
    title: "Track every step",
    body: "Get an email with your tracking ID, follow status changes and reply to the team any time.",
  },
];

/** Decorative product preview on the right of the hero. */
function HeroPreview() {
  return (
    <div className="relative mx-auto w-full max-w-md lg:mx-0">
      <div className="absolute -inset-10 -z-10 rounded-full bg-brand-400/25 blur-3xl" />

      {/* Back card */}
      <div className="absolute -top-6 right-6 left-10 rotate-3 rounded-2xl bg-white/70 p-4 shadow-card ring-1 ring-ink-200 backdrop-blur">
        <div className="flex items-center justify-between">
          <span className="font-mono text-xs text-ink-400"># 4F1A9C</span>
          <StatusBadge status="Solved" />
        </div>
        <p className="mt-2 text-sm font-medium text-ink-500">Projector in room 402 not detecting HDMI</p>
      </div>

      {/* Main card */}
      <div className="relative animate-fade-up rounded-3xl bg-white p-5 shadow-lift ring-1 ring-ink-200 sm:p-6">
        <div className="flex items-center justify-between">
          <span className="font-mono text-xs text-ink-400"># 7C21E0</span>
          <StatusBadge status="Solving" />
        </div>
        <h3 className="mt-3 text-lg leading-snug font-semibold">Can't access the lab VPN since this morning's update</h3>
        <div className="mt-4 flex flex-wrap gap-2">
          <span className="inline-flex items-center gap-1 rounded-lg bg-brand-50 px-2 py-1 text-xs font-medium text-brand-700 ring-1 ring-brand-200">
            <Sparkles className="size-3" /> AI summary
          </span>
          <span className="rounded-lg bg-ink-100 px-2 py-1 text-xs font-medium text-ink-600">Network</span>
          <span className="rounded-lg bg-ink-100 px-2 py-1 text-xs font-medium text-ink-600">Due Fri</span>
        </div>

        <div className="mt-5 space-y-3 border-t border-ink-100 pt-5">
          <div className="flex gap-2.5">
            <Avatar name="Napat K" size="sm" />
            <div className="rounded-2xl rounded-tl-md bg-ink-50 px-3.5 py-2 text-[13px] text-ink-700 ring-1 ring-ink-200">
              Rolled back the client config — can you try reconnecting?
            </div>
          </div>
          <div className="flex flex-row-reverse gap-2.5">
            <Avatar name="You" size="sm" />
            <div className="rounded-2xl rounded-tr-md bg-ink-900 px-3.5 py-2 text-[13px] text-white">Works now, thank you! 🙌</div>
          </div>
        </div>

        <div className="mt-5 flex items-center gap-2 rounded-xl bg-emerald-50 px-3 py-2.5 text-[13px] text-emerald-800 ring-1 ring-emerald-200">
          <CheckCircle2 className="size-4" /> Assigned to Network team · 12 min first response
        </div>
      </div>
    </div>
  );
}

export default function Home() {
  const { role } = useAuth();
  const submitTo = role === "user" ? "/submit" : role ? "/" : "/login";

  return (
    <div className="min-h-screen overflow-x-hidden bg-ink-50">
      <PublicHeader />

      {/* Hero */}
      <section className="bg-grain relative">
        <div className="mx-auto grid max-w-6xl items-center gap-16 px-4 pt-16 pb-24 sm:px-6 lg:grid-cols-[1.1fr_1fr] lg:pt-24 lg:pb-32">
          <div className="animate-fade-up">
            <span className="inline-flex items-center gap-2 rounded-full bg-white px-3 py-1 text-xs font-medium text-ink-600 shadow-card ring-1 ring-ink-200">
              <span className="size-1.5 rounded-full bg-brand-500" />
              The CEi help desk
            </span>
            <h1 className="mt-6 text-[44px] leading-[1.02] font-extrabold tracking-[-0.03em] text-ink-900 sm:text-6xl lg:text-[68px]">
              Every voice,
              <br />
              heard and <span className="relative whitespace-nowrap text-brand-500">
                handled
                <svg viewBox="0 0 220 12" className="absolute -bottom-2 left-0 w-full" aria-hidden="true">
                  <path d="M2 9 C 60 2, 160 2, 218 7" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
                </svg>
              </span>
              .
            </h1>
            <p className="mt-7 max-w-lg text-lg leading-relaxed text-ink-600">
              Report an issue, make a request or share feedback with the CEi team. We'll route it to the right person and keep
              you posted until it's done.
            </p>
            <div className="mt-9 flex flex-col gap-3 sm:flex-row">
              <Link
                to={submitTo}
                className="group inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-brand-500 px-6 text-[15px] font-medium text-white transition hover:bg-brand-600 hover:shadow-glow"
              >
                Submit a request
                <ArrowRight className="size-4 transition group-hover:translate-x-0.5" />
              </Link>
              <Link
                to="/trackticket"
                className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-white px-6 text-[15px] font-medium text-ink-800 ring-1 ring-ink-200 transition hover:ring-ink-300"
              >
                <Search className="size-4 text-ink-400" />
                Track a ticket
              </Link>
            </div>
            <p className="mt-5 text-sm text-ink-400">Have a tracking ID? You don't need an account to check on it.</p>
          </div>

          <HeroPreview />
        </div>
      </section>

      {/* How it works */}
      <section className="border-t border-ink-200 bg-white">
        <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
          <div className="flex items-center gap-3">
            <Route className="size-5 text-brand-500" />
            <p className="text-xs font-semibold tracking-[0.16em] text-brand-600 uppercase">How it works</p>
          </div>
          <h2 className="mt-3 max-w-xl text-3xl font-bold sm:text-4xl">From "something's wrong" to solved, in three steps.</h2>

          <div className="mt-12 grid gap-px overflow-hidden rounded-3xl bg-ink-200 ring-1 ring-ink-200 md:grid-cols-3">
            {STEPS.map(({ icon: Icon, title, body }, i) => (
              <div key={title} className="group relative bg-white p-8 transition hover:bg-ink-50">
                <span className="absolute top-7 right-8 font-display text-5xl font-extrabold text-ink-100 transition group-hover:text-brand-100">
                  {i + 1}
                </span>
                <span className="flex size-11 items-center justify-center rounded-xl bg-ink-900 text-white">
                  <Icon className="size-5" />
                </span>
                <h3 className="mt-6 text-lg font-semibold">{title}</h3>
                <p className="mt-2 text-[15px] leading-relaxed text-ink-500">{body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA band */}
      <section className="bg-ink-950">
        <div className="relative mx-auto flex max-w-6xl flex-col items-start justify-between gap-6 overflow-hidden px-4 py-16 sm:px-6 md:flex-row md:items-center">
          <div className="absolute -top-24 right-0 size-72 rounded-full bg-brand-500/30 blur-3xl" />
          <div className="relative">
            <h2 className="text-3xl font-bold text-white">Need help right now?</h2>
            <p className="mt-2 text-ink-400">Sign in with Google and send us a request in under a minute.</p>
          </div>
          <Link
            to={submitTo}
            className="relative inline-flex h-12 items-center gap-2 rounded-xl bg-white px-6 text-[15px] font-medium text-ink-900 hover:bg-brand-50"
          >
            Get started <ArrowRight className="size-4" />
          </Link>
        </div>
        <div className="border-t border-white/10">
          <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-6 text-sm text-ink-500 sm:px-6">
            <Logo dark />
            <span>© {new Date().getFullYear()} CEiVoice</span>
          </div>
        </div>
      </section>
    </div>
  );
}
