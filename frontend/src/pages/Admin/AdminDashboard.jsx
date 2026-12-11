import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Ticket, Timer, Activity, Trophy, ArrowUpRight } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from "recharts";
import { StaffShell } from "@/components/layout/AppShell";
import { Card, CardHeader, EmptyState, PageHeader, Segmented, Skeleton, StatCard, STATUS_STYLES } from "@/components/ui";
import api from "../../api/axios";

const PERIODS = [
  { value: 7, label: "7 days" },
  { value: 30, label: "30 days" },
  { value: 90, label: "90 days" },
];

const STATUS_ORDER = ["Draft", "New", "Solving", "Solved", "Failed"];

function ChartTooltip({ active, payload }) {
  if (!active || !payload?.length) return null;
  const p = payload[0];
  return (
    <div className="rounded-xl bg-ink-900 px-3 py-2 text-xs text-ink-50 shadow-lift">
      <p className="text-ink-400">{p.payload.name}</p>
      <p className="mt-0.5 text-sm font-semibold tabular-nums">
        {p.value} ticket{p.value === 1 ? "" : "s"}
      </p>
    </div>
  );
}

export default function Admin_Dashboard() {
  const [period, setPeriod] = useState(7);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({ totalTickets: 0, avgResolution: "0h", activeTickets: 0, topCategory: "-" });
  const [categoryData, setCategoryData] = useState([]);
  const [statusData, setStatusData] = useState([]);

  useEffect(() => {
    const fetchDashboardAndScopes = async () => {
      setLoading(true);
      try {
        const [res, scopesRes] = await Promise.all([api.get(`/admin/dashboard?period=${period}`), api.get("/scopes")]);
        const data = res.data;
        const scopesData = scopesRes.data || [];

        // Map scope _id → name (category may be stored as either)
        const nameMap = {};
        scopesData.forEach((scope) => (nameMap[String(scope._id)] = scope.name));

        setStats({
          totalTickets: data.ticketsCreated || 0,
          avgResolution: data.avgResolutionTime || "0h",
          activeTickets: data.activeTickets || 0,
          topCategory: data.topCategory?.name || "-",
        });

        /* Category: every scope listed, even with 0 tickets */
        const counts = new Map();
        scopesData.forEach((s) => s.name && counts.set(s.name, 0));
        (data.ticketsByCategory || []).forEach((item) => {
          let name = String(item._id || "Unknown");
          if (nameMap[name]) name = nameMap[name];
          else if (item._id && typeof item._id === "object" && item._id.name) name = item._id.name;
          const key = [...counts.keys()].find((k) => k.toLowerCase() === name.toLowerCase()) || name;
          counts.set(key, (counts.get(key) || 0) + (Number(item.count) || 0));
        });
        setCategoryData([...counts.entries()].map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count));

        /* Status */
        const byStatus = (data.ticketsByStatus || []).map((i) => ({ name: i._id, count: Number(i.count) || 0 }));
        byStatus.sort((a, b) => STATUS_ORDER.indexOf(a.name) - STATUS_ORDER.indexOf(b.name));
        setStatusData(byStatus);
      } catch (error) {
        console.error("Dashboard error:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchDashboardAndScopes();
  }, [period]);

  const statusTotal = statusData.reduce((s, d) => s + d.count, 0);
  const catMax = Math.max(1, ...categoryData.map((c) => c.count));

  return (
    <StaffShell role="admin">
      <PageHeader
        eyebrow="Admin console"
        title="Overview"
        description="Ticket volume, workload and where requests are coming from."
        actions={<Segmented options={PERIODS} value={period} onChange={setPeriod} />}
      />

      <div className="mb-6 grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
        <StatCard label="Tickets created" value={stats.totalTickets} icon={Ticket} tone="ink" loading={loading} hint={`Last ${period} days`} />
        <StatCard label="Avg. resolution" value={stats.avgResolution} icon={Timer} tone="sky" loading={loading} hint="Created → solved" />
        <StatCard label="Active tickets" value={stats.activeTickets} icon={Activity} tone="brand" loading={loading} hint="New + solving" />
        <StatCard label="Top category" value={stats.topCategory} icon={Trophy} tone="violet" loading={loading} hint="Most requests" />
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        {/* Category */}
        <Card>
          <CardHeader
            title="By category"
            description="Where requests land"
            action={
              <Link to="/tickets" className="inline-flex items-center gap-1 text-sm font-medium text-ink-500 hover:text-brand-600">
                All tickets <ArrowUpRight className="size-4" />
              </Link>
            }
          />
          <div className="px-3 pb-5 sm:px-5">
            {loading ? (
              <div className="space-y-4 px-2 py-2">
                {[80, 60, 45, 30, 20].map((w) => (
                  <Skeleton key={w} className="h-7" style={{ width: `${w}%` }} />
                ))}
              </div>
            ) : categoryData.length === 0 ? (
              <EmptyState title="No categories yet" description="Add scopes in Staff to start categorising." />
            ) : (
              <div style={{ height: Math.max(220, categoryData.length * 46) }}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={categoryData} layout="vertical" margin={{ left: 8, right: 36, top: 4, bottom: 4 }} barCategoryGap={10}>
                    <XAxis type="number" hide domain={[0, catMax]} allowDecimals={false} />
                    <YAxis
                      type="category"
                      dataKey="name"
                      width={120}
                      axisLine={false}
                      tickLine={false}
                      tick={{ fill: "var(--color-ink-600)", fontSize: 13 }}
                    />
                    <Tooltip content={<ChartTooltip />} cursor={{ fill: "var(--color-ink-50)" }} />
                    <Bar
                      dataKey="count"
                      radius={[6, 6, 6, 6]}
                      background={{ fill: "var(--color-ink-100)", radius: 6 }}
                      label={{ position: "right", fill: "var(--color-ink-700)", fontSize: 12, fontWeight: 600 }}
                    >
                      {categoryData.map((d, i) => (
                        <Cell key={d.name} fill={i === 0 ? "var(--color-brand-500)" : "var(--color-ink-700)"} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
        </Card>

        {/* Status */}
        <Card>
          <CardHeader title="By status" description="Pipeline health" />
          <div className="px-5 pb-6">
            {loading ? (
              <Skeleton className="mx-auto size-48 rounded-full" />
            ) : statusTotal === 0 ? (
              <EmptyState title="No tickets in this period" />
            ) : (
              <>
                <div className="relative mx-auto h-52 w-52">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={statusData} dataKey="count" nameKey="name" innerRadius="68%" outerRadius="100%" paddingAngle={2} stroke="none" cornerRadius={4}>
                        {statusData.map((d) => (
                          <Cell key={d.name} fill={STATUS_STYLES[d.name]?.hex || "#a39b8f"} />
                        ))}
                      </Pie>
                      <Tooltip content={<ChartTooltip />} />
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                    <span className="font-display text-3xl font-semibold tabular-nums">{statusTotal}</span>
                    <span className="text-xs text-ink-500">tickets</span>
                  </div>
                </div>
                <ul className="mt-6 space-y-2.5">
                  {statusData.map((d) => (
                    <li key={d.name} className="flex items-center gap-3 text-sm">
                      <span className="size-2.5 rounded-full" style={{ background: STATUS_STYLES[d.name]?.hex }} />
                      <span className="flex-1 text-ink-700">{d.name}</span>
                      <span className="font-medium tabular-nums">{d.count}</span>
                      <span className="w-10 text-right text-xs text-ink-400 tabular-nums">{Math.round((d.count / statusTotal) * 100)}%</span>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </div>
        </Card>
      </div>
    </StaffShell>
  );
}
