import { Logo } from "./AppShell";
import { StatusTimeline } from "@/components/TrackResult";
import ThemeSwitch from "@/components/ThemeSwitch";

const POINTS = [
  "Describe the problem in your own words. AI drafts the ticket for you.",
  "Follow the status and reply to staff in one place.",
  "Staff notes stay internal; you only see replies meant for you.",
];

export default function AuthLayout({ title, subtitle, children, footer }) {
  return (
    <div className="grid min-h-screen bg-surface lg:grid-cols-[1fr_1fr]">
      {/* Form side */}
      <div className="flex flex-col px-6 py-5 sm:px-10">
        <div className="flex items-center justify-between">
          <Logo />
          <ThemeSwitch variant="button" />
        </div>
        <div className="flex flex-1 items-center justify-center py-10">
          <div className="w-full max-w-[360px]">
            <h1 className="text-[32px] leading-tight">{title}</h1>
            {subtitle && <p className="mt-1.5 text-[15px] text-ink-500">{subtitle}</p>}
            <div className="mt-7">{children}</div>
            {footer && <div className="mt-7 text-center text-[14px] text-ink-500">{footer}</div>}
          </div>
        </div>
      </div>

      {/* Context side: what a request looks like once it's in */}
      <div className="bg-grain hidden border-l border-ink-200 bg-ink-50 lg:flex lg:flex-col lg:justify-center lg:px-14">
        <div className="max-w-md">
          <p className="font-display text-[36px] leading-[1.08] font-semibold text-ink-900">From a sentence to a fix, and you can see every step.</p>
          <div className="mt-8 rounded-lg border border-ink-200 bg-surface px-5 py-4">
            <p className="text-[14px] font-medium text-ink-900">Lab VPN drops after the latest update</p>
            <div className="mt-3">
              <StatusTimeline status="Solving" />
            </div>
          </div>
          <ul className="mt-8 space-y-3 text-[14px] leading-relaxed text-ink-600">
            {POINTS.map((text) => (
              <li key={text} className="flex gap-3">
                <span className="mt-[7px] size-1.5 shrink-0 rounded-full bg-brand-500" aria-hidden="true" />
                {text}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}

export function OrDivider() {
  return (
    <div className="my-5 flex items-center gap-3 text-[13px] text-ink-400">
      <div className="h-px flex-1 bg-ink-200" />
      or
      <div className="h-px flex-1 bg-ink-200" />
    </div>
  );
}
