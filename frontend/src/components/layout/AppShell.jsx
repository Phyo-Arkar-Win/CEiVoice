import { useEffect, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  Inbox,
  Ticket,
  Users,
  History,
  LogOut,
  Menu,
  X,
  PlusCircle,
  Search,
  Settings,
} from "lucide-react";
import ceiLogo from "@/assets/cei.png";
import { useAuth } from "@/context/AuthContext";
import { Avatar, cx } from "@/components/ui";

const NAV = {
  admin: [
    { to: "/admin_dashboard", label: "Overview", icon: LayoutDashboard },
    { to: "/drafts", label: "Draft inbox", icon: Inbox },
    { to: "/tickets", label: "All tickets", icon: Ticket },
    { to: "/staff", label: "Staff", icon: Users },
  ],
  assignee: [
    { to: "/assignee_dashboard", label: "My queue", icon: LayoutDashboard },
    { to: "/assignee_historylog", label: "History log", icon: History },
  ],
  user: [
    { to: "/dashboard", label: "My tickets", icon: LayoutDashboard },
    { to: "/submit", label: "New request", icon: PlusCircle },
    { to: "/track", label: "Track", icon: Search },
  ],
};

const ROLE_LABEL = { admin: "Administrator", assignee: "Assignee", user: "Member" };

// Staff have no use for the public landing page, so their logo goes to their own dashboard.
const LOGO_HOME = { admin: "/admin_dashboard", assignee: "/assignee_dashboard" };

export function Logo({ dark = false, className }) {
  const { role } = useAuth();
  return (
    <Link to={LOGO_HOME[role] || "/"} className={cx("flex items-center gap-2.5", className)}>
      <span className={cx("flex size-9 items-center justify-center rounded-xl", dark ? "bg-white" : "bg-white ring-1 ring-ink-200")}>
        <img src={ceiLogo} alt="" className="size-7 object-contain" />
      </span>
      <span className={cx("font-display text-[19px] font-bold tracking-tight", dark ? "text-white" : "text-ink-900")}>
        CEi<span className="text-brand-500">Voice</span>
      </span>
    </Link>
  );
}

function useLogout() {
  const navigate = useNavigate();
  const { logout } = useAuth();
  return () => {
    logout();
    navigate("/login");
  };
}

/* ─── Staff shell: dark sidebar (admin + assignee) ────────────────────────── */

function Sidebar({ role, onNavigate }) {
  const { user } = useAuth();
  const handleLogout = useLogout();
  const items = NAV[role] || [];

  return (
    <div className="flex h-full flex-col bg-ink-950 text-ink-300">
      <div className="flex h-16 items-center px-5">
        <Logo dark />
      </div>

      <p className="mt-4 mb-2 px-6 text-[11px] font-semibold tracking-[0.16em] text-ink-500 uppercase">
        {role === "admin" ? "Admin console" : "Workspace"}
      </p>
      <nav className="flex-1 space-y-0.5 px-3">
        {items.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            onClick={onNavigate}
            className={({ isActive }) =>
              cx(
                "group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-[14px] font-medium transition-colors",
                isActive ? "bg-white/[0.07] text-white" : "hover:bg-white/[0.04] hover:text-white"
              )
            }
          >
            {({ isActive }) => (
              <>
                <span
                  className={cx(
                    "absolute top-1/2 -left-3 h-5 w-1 -translate-y-1/2 rounded-r-full bg-brand-500 transition-opacity",
                    isActive ? "opacity-100" : "opacity-0"
                  )}
                />
                <Icon className={cx("size-[18px]", isActive ? "text-brand-400" : "text-ink-500 group-hover:text-ink-300")} />
                {label}
              </>
            )}
          </NavLink>
        ))}
      </nav>

      <div className="m-3 rounded-2xl bg-white/[0.04] p-3 ring-1 ring-white/[0.06]">
        <div className="flex items-center gap-1">
          <Link
            to="/profile"
            onClick={onNavigate}
            className="flex min-w-0 flex-1 items-center gap-3 rounded-xl p-1 -m-1 transition hover:bg-white/[0.06]"
            title="Profile settings"
          >
            <Avatar name={user?.name || user?.email} src={user?.avatar} />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-white">{user?.name || "Signed in"}</p>
              <p className="truncate text-xs text-ink-500">{ROLE_LABEL[role]}</p>
            </div>
          </Link>
          <Link
            to="/profile"
            onClick={onNavigate}
            className="rounded-lg p-2 text-ink-500 transition hover:bg-white/10 hover:text-white"
            aria-label="Profile settings"
            title="Profile settings"
          >
            <Settings className="size-4" />
          </Link>
          <button
            onClick={handleLogout}
            className="rounded-lg p-2 text-ink-500 transition hover:bg-white/10 hover:text-white"
            aria-label="Log out"
            title="Log out"
          >
            <LogOut className="size-4" />
          </button>
        </div>
      </div>
    </div>
  );
}

export function StaffShell({ role, children }) {
  const [open, setOpen] = useState(false);
  const location = useLocation();

  useEffect(() => setOpen(false), [location.pathname]);

  return (
    <div className="min-h-screen bg-ink-50">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 lg:block">
        <Sidebar role={role} />
      </aside>

      {/* Mobile top bar */}
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-ink-200 bg-white/85 px-4 backdrop-blur-lg lg:hidden">
        <Logo />
        <button onClick={() => setOpen(true)} className="rounded-lg p-2 text-ink-700 hover:bg-ink-100" aria-label="Open menu">
          <Menu className="size-5" />
        </button>
      </header>

      {/* Mobile drawer */}
      <div className={cx("fixed inset-0 z-50 lg:hidden", open ? "" : "pointer-events-none")}>
        <div
          onClick={() => setOpen(false)}
          className={cx("absolute inset-0 bg-ink-950/50 backdrop-blur-sm transition-opacity", open ? "opacity-100" : "opacity-0")}
        />
        <div className={cx("absolute inset-y-0 left-0 w-72 transition-transform duration-300", open ? "translate-x-0" : "-translate-x-full")}>
          <Sidebar role={role} onNavigate={() => setOpen(false)} />
          <button
            onClick={() => setOpen(false)}
            className="absolute top-4 -right-12 rounded-full bg-white p-2 text-ink-700 shadow-lift"
            aria-label="Close menu"
          >
            <X className="size-4" />
          </button>
        </div>
      </div>

      <main className="lg:pl-64">
        <div className="mx-auto max-w-7xl animate-fade-up px-4 py-6 sm:px-6 lg:px-10 lg:py-10">{children}</div>
      </main>
    </div>
  );
}

/* ─── User shell: light top nav ───────────────────────────────────────────── */

export function UserShell({ children, wide = false }) {
  const { user } = useAuth();
  const handleLogout = useLogout();
  const [open, setOpen] = useState(false);
  const location = useLocation();
  useEffect(() => setOpen(false), [location.pathname]);

  const linkCls = ({ isActive }) =>
    cx(
      "inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
      isActive ? "bg-ink-900 text-white" : "text-ink-600 hover:bg-ink-100 hover:text-ink-900"
    );

  return (
    <div className="min-h-screen bg-ink-50">
      <header className="sticky top-0 z-30 border-b border-ink-200/80 bg-white/80 backdrop-blur-lg">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-6 px-4 sm:px-6">
          <div className="flex items-center gap-8">
            <Logo />
            <nav className="hidden items-center gap-1 md:flex">
              {NAV.user.map(({ to, label, icon: Icon }) => (
                <NavLink key={to} to={to} className={linkCls}>
                  <Icon className="size-4" />
                  {label}
                </NavLink>
              ))}
            </nav>
          </div>

          <div className="hidden items-center gap-1 md:flex">
            <Link
              to="/profile"
              className="flex items-center gap-3 rounded-xl py-1 pr-1 pl-3 transition hover:bg-ink-100"
              title="Profile settings"
            >
              <div className="text-right leading-tight">
                <p className="text-sm font-medium text-ink-900">{user?.name || "User"}</p>
                <p className="text-xs text-ink-500">{user?.email}</p>
              </div>
              <Avatar name={user?.name || user?.email} src={user?.avatar} />
            </Link>
            <button
              onClick={handleLogout}
              className="ml-1 rounded-lg p-2 text-ink-500 hover:bg-ink-100 hover:text-ink-900"
              aria-label="Log out"
              title="Log out"
            >
              <LogOut className="size-4" />
            </button>
          </div>

          <button onClick={() => setOpen((v) => !v)} className="rounded-lg p-2 text-ink-700 hover:bg-ink-100 md:hidden" aria-label="Menu">
            {open ? <X className="size-5" /> : <Menu className="size-5" />}
          </button>
        </div>

        {open && (
          <div className="animate-fade-up border-t border-ink-200 bg-white px-4 py-3 md:hidden">
            <nav className="flex flex-col gap-1">
              {NAV.user.map(({ to, label, icon: Icon }) => (
                <NavLink key={to} to={to} className={linkCls}>
                  <Icon className="size-4" />
                  {label}
                </NavLink>
              ))}
            </nav>
            <div className="mt-3 flex items-center justify-between border-t border-ink-100 pt-3">
              <Link to="/profile" className="flex items-center gap-3">
                <Avatar name={user?.name || user?.email} src={user?.avatar} size="sm" />
                <span className="text-sm font-medium">{user?.name || "User"}</span>
                <Settings className="size-4 text-ink-400" />
              </Link>
              <button onClick={handleLogout} className="inline-flex items-center gap-2 text-sm text-ink-600 hover:text-ink-900">
                <LogOut className="size-4" /> Log out
              </button>
            </div>
          </div>
        )}
      </header>

      <main className={cx("mx-auto animate-fade-up px-4 py-8 sm:px-6 lg:py-12", wide ? "max-w-6xl" : "max-w-4xl")}>{children}</main>
    </div>
  );
}

/* ─── Public shell ────────────────────────────────────────────────────────── */

export function PublicHeader() {
  const { pathname } = useLocation();
  const { role } = useAuth();
  const home = role === "admin" ? "/admin_dashboard" : role === "assignee" ? "/assignee_dashboard" : "/dashboard";

  return (
    <header className="sticky top-0 z-30 border-b border-ink-200/60 bg-ink-50/80 backdrop-blur-lg">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Logo />
        <nav className="flex items-center gap-1.5">
          {pathname !== "/trackticket" && (
            <Link to="/trackticket" className="hidden rounded-lg px-3 py-2 text-sm font-medium text-ink-600 hover:bg-ink-100 hover:text-ink-900 sm:inline-flex">
              Track a ticket
            </Link>
          )}
          {role ? (
            <Link to={home} className="inline-flex h-9 items-center rounded-xl bg-ink-900 px-4 text-sm font-medium text-white hover:bg-ink-800">
              Open dashboard
            </Link>
          ) : (
            <>
              {pathname !== "/login" && (
                <Link to="/login" className="rounded-lg px-3 py-2 text-sm font-medium text-ink-700 hover:bg-ink-100">
                  Log in
                </Link>
              )}
              {pathname !== "/signup" && (
                <Link to="/signup" className="inline-flex h-9 items-center rounded-xl bg-ink-900 px-4 text-sm font-medium text-white hover:bg-ink-800">
                  Sign up
                </Link>
              )}
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
