import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { SendHorizontal, Search } from "lucide-react";
import { PublicHeader, Logo } from "@/components/layout/AppShell";
import { Button } from "@/components/ui";
import { useAuth } from "@/context/AuthContext";
import { saveDraftRequest } from "@/lib/draftRequest";

/** What happens to a request, in order: the same four stages requesters see on their tracker. */
const STAGES = [
  { title: "Received", body: "You get a tracking ID by email straight away." },
  {
    title: "Triaged",
    body: "AI drafts the ticket; an admin checks it and picks the right person.",
  },
  {
    title: "In progress",
    body: "Staff work on it. Replies and status changes reach you as they happen.",
  },
  {
    title: "Resolved",
    body: "The ticket is closed, and you can still read the whole conversation.",
  },
];

const STAFF_HOME = {
  admin: "/admin_dashboard",
  assignee: "/assignee_dashboard",
};

function RequestBox() {
  const { role } = useAuth();
  const navigate = useNavigate();
  const [text, setText] = useState("");

  if (STAFF_HOME[role]) {
    return (
      <div className="mt-8">
        <Link
          to={STAFF_HOME[role]}
          className="inline-flex h-11 items-center rounded-md bg-ink-900 px-5 text-[15px] font-medium text-ink-50 hover:bg-ink-800"
        >
          Open your queue
        </Link>
      </div>
    );
  }

  const submit = (e) => {
    e.preventDefault();
    saveDraftRequest(text);
    navigate(role === "user" ? "/submit" : "/login");
  };

  return (
    <form
      onSubmit={submit}
      className="mt-8 rounded-lg bg-surface ring-1 ring-ink-300 focus-within:ring-2 focus-within:ring-brand-500"
    >
      <label htmlFor="home-request" className="sr-only">
        Describe the problem
      </label>
      <textarea
        id="home-request"
        value={text}
        onChange={(e) => setText(e.target.value)}
        rows={4}
        placeholder="The projector in room 402 doesn't detect HDMI from any laptop. It started after the weekend."
        className="block w-full resize-none rounded-t-lg bg-transparent px-4 pt-3.5 text-[16px] leading-relaxed placeholder:text-ink-400 focus:outline-none"
      />
      <div className="flex flex-col gap-3 px-3 pb-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="pl-1 text-[13px] text-ink-500">
          {role === "user"
            ? "You'll review it before it's sent."
            : "You'll log in, then review it before it's sent."}
        </p>
        <Button type="submit" icon={SendHorizontal}>
          Continue
        </Button>
      </div>
    </form>
  );
}

export default function Home() {
  return (
    <div className="min-h-screen bg-ink-50">
      <PublicHeader />

      <main>
        {/* Hero: the request box is the product, so it leads */}
        <section className="bg-grain border-b border-ink-200">
          <div className="mx-auto max-w-5xl px-4 pt-16 pb-20 sm:px-6 lg:pt-24">
            <div className="max-w-3xl">
              <h1 className="text-[44px] leading-[1.02] text-ink-900 sm:text-[60px]">
                Tell the CEi team what's wrong.
              </h1>
              <p className="mt-5 max-w-xl text-[17px] leading-relaxed text-ink-600">
                Write it the way you'd say it. We turn it into a ticket, send it
                to the person who can fix it, and keep you posted until it's
                done.
              </p>
              <RequestBox />
              <p className="mt-4 flex items-center gap-2 text-[14px] text-ink-500">
                <Search className="size-4" />
                Already have a tracking ID?
                <Link
                  to="/trackticket"
                  className="font-medium text-ink-900 underline decoration-ink-300 underline-offset-4 hover:decoration-brand-500"
                >
                  Check its status
                </Link>
              </p>
            </div>
          </div>
        </section>

        {/* The life of a request, on the same trace the tracker uses */}
        <section className="bg-surface">
          <div className="mx-auto max-w-5xl px-4 py-16 sm:px-6">
            <h2 className="font-display text-[28px] leading-tight font-semibold">
              What happens after you send it
            </h2>
            <ol className="relative mt-10 grid gap-8 md:grid-cols-4 md:gap-6">
              <span
                className="absolute top-[7px] left-[8px] hidden h-0.5 bg-brand-500 md:block"
                style={{ right: "calc(25% - 1.125rem - 8px)" }}
                aria-hidden="true"
              />
              <span
                className="absolute top-[7px] bottom-2 left-[7px] w-0.5 bg-brand-500 md:hidden"
                aria-hidden="true"
              />
              {STAGES.map((stage, i) => (
                <li key={stage.title} className="relative pl-8 md:pl-0">
                  <span
                    className={
                      "absolute top-0 left-0 size-4 rounded-full md:relative md:block " +
                      (i === STAGES.length - 1
                        ? "bg-brand-500"
                        : "bg-surface ring-[3px] ring-brand-500 ring-inset")
                    }
                    aria-hidden="true"
                  />
                  <h3 className="text-[15px] font-semibold md:mt-4">
                    <span className="mr-1.5 text-ink-400 tabular-nums">
                      {i + 1}.
                    </span>
                    {stage.title}
                  </h3>
                  <p className="mt-1 max-w-[16rem] text-[14px] leading-relaxed text-ink-600">
                    {stage.body}
                  </p>
                </li>
              ))}
            </ol>
          </div>
        </section>
      </main>

      <footer className="border-t border-ink-200">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-6 text-[13px] text-ink-500 sm:px-6">
          <Logo />
          <span>© {new Date().getFullYear()} CEiVoice</span>
        </div>
      </footer>
    </div>
  );
}
