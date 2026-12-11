import { Sparkles, ShieldCheck, Clock3 } from "lucide-react";
import { Logo } from "./AppShell";

const POINTS = [
  { icon: Sparkles, text: "AI summarises and routes each request to the right team" },
  { icon: Clock3, text: "Live status, deadlines and replies in one place" },
  { icon: ShieldCheck, text: "Internal notes stay private to staff" },
];

export default function AuthLayout({ title, subtitle, children, footer }) {
  return (
    <div className="grid min-h-screen bg-white lg:grid-cols-[1fr_1.05fr]">
      {/* Form side */}
      <div className="flex flex-col px-6 py-6 sm:px-10">
        <Logo />
        <div className="flex flex-1 items-center justify-center py-10">
          <div className="w-full max-w-[380px] animate-fade-up">
            <h1 className="text-3xl font-bold">{title}</h1>
            {subtitle && <p className="mt-2 text-ink-500">{subtitle}</p>}
            <div className="mt-8">{children}</div>
            {footer && <div className="mt-8 text-center text-sm text-ink-500">{footer}</div>}
          </div>
        </div>
      </div>

      {/* Brand side */}
      <div className="relative hidden overflow-hidden bg-ink-950 lg:block">
        <div className="absolute -top-32 -right-32 size-[520px] rounded-full bg-brand-500/40 blur-[120px]" />
        <div className="absolute bottom-0 -left-20 size-80 rounded-full bg-brand-700/30 blur-[100px]" />
        <div
          className="absolute inset-0 opacity-[0.07]"
          style={{
            backgroundImage: "linear-gradient(#fff 1px, transparent 1px), linear-gradient(90deg, #fff 1px, transparent 1px)",
            backgroundSize: "44px 44px",
          }}
        />
        <div className="relative flex h-full flex-col justify-end p-14">
          <p className="font-display text-[44px] leading-[1.05] font-bold tracking-tight text-white">
            Less chasing.
            <br />
            <span className="text-brand-400">More solving.</span>
          </p>
          <ul className="mt-10 space-y-4">
            {POINTS.map(({ icon: Icon, text }) => (
              <li key={text} className="flex items-center gap-3 text-[15px] text-ink-300">
                <span className="flex size-9 items-center justify-center rounded-xl bg-white/[0.06] ring-1 ring-white/10">
                  <Icon className="size-4 text-brand-400" />
                </span>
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
    <div className="my-6 flex items-center gap-3 text-xs font-medium tracking-wide text-ink-400 uppercase">
      <div className="h-px flex-1 bg-ink-200" />
      or
      <div className="h-px flex-1 bg-ink-200" />
    </div>
  );
}
