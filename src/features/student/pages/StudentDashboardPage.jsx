/*
  Screen 6 - Student dashboard (FR-S3, FR-AI2, FR-AI5)
  States: profile incomplete banner, no resume, resume being analysed, recommendations,
  closing soon (saved listings), recent applications, empty rows.
*/
import { Link } from 'react-router-dom'
import { ArrowRight, FileText } from 'lucide-react'
import { useAuth } from '../../../context/authContext'
import { useApi } from '../../../hooks/useApi'
import { useSavedListings } from '../../../hooks/useSavedListings'
import { useDocumentTitle } from '../../../hooks/useDocumentTitle'
import { daysUntil, deadlineLabel, greeting, isListingOpen, listingCompany } from '../../../lib/format'
import { cn } from '../../../lib/cn'
import { PATHS } from '../../../routes/paths'
import { Alert, Button, Card, EmptyState, PageHeader, Spinner, StatusBadge } from '../../../components/ui'
import ListingCard from '../../../components/listings/ListingCard'
import ProfileCompletionBanner from '../components/ProfileCompletionBanner'
import ActivityRow from '../components/ActivityRow'
import { profileCompletion } from '../utils/profileCompletion'

function CardLink({ to, children }) {
  return (
    <Link to={to} className="text-[13px] font-semibold text-primary hover:underline">
      {children}
    </Link>
  )
}

export default function StudentDashboardPage() {
  useDocumentTitle('Dashboard')
  const { user, profile } = useAuth()
  const { savedRows, isSaved, toggleSave } = useSavedListings()

  const firstName = (profile?.name ?? user.name ?? '').split(' ')[0]
  const completion = profileCompletion(profile)
  const resume = profile?.resume ?? null
  const analysing = resume?.status === 'pending'

  // recommendations (FR-S3) come from the server: best first, already-applied listings left out
  const recs = useApi(resume ? '/students/me/recommendations' : null)
  const recommended = recs.data?.data ?? []
  // the server sends newest first
  const { data: applications } = useApi('/applications')
  const recentApplications = applications?.data.slice(0, 3) ?? []

  const closingSoon = savedRows
    .map((s) => s.listing)
    .filter((l) => l && isListingOpen(l))
    .sort((a, b) => new Date(a.deadline) - new Date(b.deadline))
    .slice(0, 3)

  return (
    <div className="pb-4">
      <PageHeader
        eyebrow="Student workspace"
        title={`${greeting()}, ${firstName}`}
        subtitle="Here's what's happening with your internship search."
      />

      {completion.percent < 100 && <ProfileCompletionBanner completion={completion} />}

      {/* Recommended for you */}
      <section className="mt-8">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-2xl font-bold">Recommended for you</h2>
            <p className="mt-0.5 text-xs text-muted">Based on your major, skills, and preferences</p>
          </div>
          <Link to={PATHS.student.search} className="flex items-center gap-1 text-[13px] font-semibold text-primary hover:underline">
            View all opportunities <ArrowRight className="size-3.5" />
          </Link>
        </div>

        {!resume ? (
          <Card className="mt-4">
            <EmptyState
              icon={FileText}
              title="Upload your resume to get recommendations"
              message="We use your resume, major and skills to suggest opportunities that fit you."
              action={<Button to={PATHS.student.profile}>Upload resume</Button>}
            />
          </Card>
        ) : (
          <>
            {analysing && <Spinner label="We're analysing your resume" className="mt-4" />}
            {recs.error ? (
              <Alert tone="danger" title="Could not load recommendations" className="mt-4">
                {recs.error.message}
              </Alert>
            ) : recs.loading ? (
              <Spinner label="Loading recommendations" className="mt-4" />
            ) : recommended.length === 0 ? (
              <Card className="mt-4">
                <EmptyState
                  title="No recommendations right now"
                  message="Add more skills and preferences to your profile, or browse all open opportunities."
                  action={<Button to={PATHS.student.search}>Find opportunities</Button>}
                />
              </Card>
            ) : (
              <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {recommended.map(({ listing, label }) => (
                  <ListingCard
                    key={listing.id}
                    listing={listing}
                    companyName={listingCompany(listing).name}
                    saved={isSaved(listing.id)}
                    onToggleSave={() => toggleSave(listing.id)}
                    matchLabel={label ?? undefined}
                    showDeadline
                  />
                ))}
              </div>
            )}
          </>
        )}
      </section>

      {/* Closing soon + Recent applications */}
      <div className="mt-8 grid gap-5 lg:grid-cols-2 [&>*]:min-w-0">
        <Card
          title="Closing soon"
          subtitle="Saved opportunities nearing their deadline"
          action={<CardLink to={PATHS.student.saved}>View saved</CardLink>}
        >
          {closingSoon.length === 0 ? (
            <p className="py-4 text-sm text-muted">
              No saved opportunities are closing soon.{' '}
              <Link to={PATHS.student.search} className="font-semibold text-primary hover:underline">
                Find opportunities
              </Link>
            </p>
          ) : (
            <ul>
              {closingSoon.map((listing) => {
                const companyName = listingCompany(listing).name
                return (
                  <ActivityRow
                    key={listing.id}
                    to={PATHS.listing(listing.id)}
                    avatarName={companyName}
                    title={listing.title}
                    subtitle={`${companyName} · ${listing.city}`}
                    right={
                      <span className={cn('text-[11px] font-semibold', daysUntil(listing.deadline) <= 3 ? 'text-danger' : 'text-muted')}>
                        {deadlineLabel(listing.deadline)}
                      </span>
                    }
                  />
                )
              })}
            </ul>
          )}
        </Card>

        <Card
          title="Recent applications"
          subtitle="Your latest activity"
          action={<CardLink to={PATHS.student.applications}>View tracker</CardLink>}
        >
          {recentApplications.length === 0 ? (
            <p className="py-4 text-sm text-muted">
              No applications yet.{' '}
              <Link to={PATHS.student.search} className="font-semibold text-primary hover:underline">
                Search listings
              </Link>
            </p>
          ) : (
            <ul>
              {recentApplications.map((app) => {
                const listing = app.listing ?? null
                const companyName = listingCompany(listing).name
                return (
                  <ActivityRow
                    key={app.id}
                    to={PATHS.student.applications}
                    avatarName={companyName}
                    title={listing?.title ?? 'Listing removed'}
                    subtitle={companyName}
                    right={<StatusBadge status={app.status} />}
                  />
                )
              })}
            </ul>
          )}
        </Card>
      </div>
    </div>
  )
}

