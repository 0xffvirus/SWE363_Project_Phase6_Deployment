/*
  Admin - Platform statistics (screen 24, FR-AD6)
  Counts for a range (7 days / 30 days / all time), applications by status and a sign-ups chart.
*/
import { useState } from 'react'
import { Briefcase, Building2, Clock, GraduationCap, Send } from 'lucide-react'
import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { Card, PageHeader, StatCard, Tabs } from '../../../components/ui'
import { useDocumentTitle } from '../../../hooks/useDocumentTitle'
import { useApi } from '../../../hooks/useApi'
import LoadState from '../components/LoadState'

const RANGES = [
  { value: '7', label: '7 days', days: 7 },
  { value: '30', label: '30 days', days: 30 },
  { value: 'all', label: 'All time', days: null },
]

// the server's days are UTC midnights, so label them in UTC too
const shortDate = (iso) => new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' })

function StatusBars({ counts, total }) {
  const max = Math.max(1, ...counts.map((c) => c.value))
  return (
    <ul className="space-y-3">
      {counts.map(({ status, value }) => (
        <li key={status} className="grid grid-cols-[92px_1fr_40px] items-center gap-3 text-xs">
          <span className="text-body">{status}</span>
          <span className="h-2.5 overflow-hidden rounded-full bg-[#efefec]">
            <span className="block h-full rounded-full bg-primary" style={{ width: `${(value / max) * 100}%` }} />
          </span>
          <span className="text-right font-semibold text-ink">{value}</span>
        </li>
      ))}
      {total === 0 && <li className="pt-1 text-xs text-muted">No applications in this range.</li>}
    </ul>
  )
}

export default function StatisticsPage() {
  useDocumentTitle('Platform statistics')
  const [rangeKey, setRangeKey] = useState('30')
  const range = RANGES.find((r) => r.value === rangeKey)
  const { data, error, loading, reload } = useApi('/admin/stats', { range: rangeKey })

  // GET /admin/stats counts everything with aggregation pipelines; only the chart labels are made here
  const stats = data && {
    ...data,
    series: data.signups.map((p) => ({ date: shortDate(p.date), Students: p.students, Companies: p.companies })),
  }

  const inLabel = range.days ? `in the last ${range.days} days` : 'all time'

  return (
    <>
      <PageHeader
        eyebrow="Admin console"
        title="Platform statistics"
        subtitle="Monitor activity and growth across InternConnect."
        actions={
          <Tabs
            variant="segmented"
            className="w-full sm:w-72"
            value={rangeKey}
            onChange={setRangeKey}
            options={RANGES.map(({ value, label }) => ({ value, label }))}
          />
        }
      />

      <LoadState loading={loading} error={error} onRetry={reload}>
        {stats && (
          <>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <StatCard icon={GraduationCap} value={stats.students} label="Student accounts" note={`New ${inLabel}`} />
              <StatCard
                icon={Building2}
                value={stats.verifiedCompanies}
                label="Verified companies"
                note={`${stats.pendingCompanies} pending requests`}
              />
              <StatCard
                icon={Briefcase}
                value={stats.activePostings}
                label="Active postings"
                note={`${stats.newPostings} posted ${inLabel}`}
              />
              <StatCard icon={Send} value={stats.applications} label="Applications sent" note={`Sent ${inLabel}`} />
            </div>

            <div className="mt-4 flex items-center gap-2 text-xs text-muted">
              <Clock className="size-3.5" /> {stats.pendingCompanies} company request{stats.pendingCompanies === 1 ? '' : 's'} waiting for
              review
            </div>

            <div className="mt-4 grid gap-4 lg:grid-cols-2">
              <Card
                title="Applications by status"
                subtitle={`Applications sent ${inLabel}`}
                action={<span className="text-xs text-muted">{stats.applications} total</span>}
              >
                <StatusBars counts={stats.byStatus} total={stats.applications} />
              </Card>

              <Card title="New sign-ups" subtitle={`Students and companies ${range.days ? 'per day' : 'per week'}`}>
                <div className="h-[260px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={stats.series} margin={{ top: 8, right: 12, left: -20, bottom: 0 }}>
                      <CartesianGrid stroke="#e5e5e1" vertical={false} />
                      <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#666e6b' }} tickLine={false} axisLine={false} minTickGap={24} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#666e6b' }} tickLine={false} axisLine={false} />
                      <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8, borderColor: '#e5e5e1' }} />
                      <Legend verticalAlign="top" align="right" iconType="plainline" wrapperStyle={{ fontSize: 11, paddingBottom: 8 }} />
                      <Line type="monotone" dataKey="Students" stroke="#0f766e" strokeWidth={2.5} dot={false} />
                      <Line type="monotone" dataKey="Companies" stroke="#8a918e" strokeWidth={2.5} dot={false} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </Card>
            </div>
          </>
        )}
      </LoadState>
    </>
  )
}
