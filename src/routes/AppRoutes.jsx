/*
  All routes of the app. Owned by Musa (main branch).
  Teammates: you do NOT need to edit this file - your pages are already registered.
  Just replace the placeholder page files in your own feature folder.
*/
import { lazy } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { ROLES } from '../lib/constants'
import ProtectedRoute from './ProtectedRoute'
import PublicLayout from '../components/layout/PublicLayout'
import AppLayout from '../components/layout/AppLayout'
import AuthLayout from '../components/layout/AuthLayout'

// guest + auth (Musa)
import LandingPage from '../features/guest/pages/LandingPage'
import ListingDetailPage from '../features/guest/pages/ListingDetailPage'
import NotFoundPage from '../features/guest/pages/NotFoundPage'
import SignupPage from '../features/auth/pages/SignupPage'
import LoginPage from '../features/auth/pages/LoginPage'
import ForgotPasswordPage from '../features/auth/pages/ForgotPasswordPage'
import ResetPasswordPage from '../features/auth/pages/ResetPasswordPage'
import CheckEmailPage from '../features/auth/pages/CheckEmailPage'
import VerifyEmailPage from '../features/auth/pages/VerifyEmailPage'
import CompanyPendingPage from '../features/auth/pages/CompanyPendingPage'

// signed-in areas load on first visit, so guests don't download the dashboards (and recharts)
// student (Asim)
const StudentDashboardPage = lazy(() => import('../features/student/pages/StudentDashboardPage'))
const StudentProfilePage = lazy(() => import('../features/student/pages/StudentProfilePage'))
const SearchPage = lazy(() => import('../features/student/pages/SearchPage'))
const ApplyPage = lazy(() => import('../features/student/pages/ApplyPage'))
const SavedPage = lazy(() => import('../features/student/pages/SavedPage'))
const ApplicationsPage = lazy(() => import('../features/student/pages/ApplicationsPage'))
const SettingsPage = lazy(() => import('../features/student/pages/SettingsPage'))
const NotificationsPage = lazy(() => import('../features/student/pages/NotificationsPage'))

// company (Bahaa)
const CompanyDashboardPage = lazy(() => import('../features/company/pages/CompanyDashboardPage'))
const PostingsPage = lazy(() => import('../features/company/pages/PostingsPage'))
const PostingFormPage = lazy(() => import('../features/company/pages/PostingFormPage'))
const ApplicantsPage = lazy(() => import('../features/company/pages/ApplicantsPage'))
const AllApplicantsPage = lazy(() => import('../features/company/pages/AllApplicantsPage'))
const ApplicantDetailPage = lazy(() => import('../features/company/pages/ApplicantDetailPage'))
const CompanyProfilePage = lazy(() => import('../features/company/pages/CompanyProfilePage'))

// company shortlist + admin (Raed)
const ShortlistPage = lazy(() => import('../features/company/shortlist/ShortlistPage'))
const CompanyRequestsPage = lazy(() => import('../features/admin/pages/CompanyRequestsPage'))
const UsersPage = lazy(() => import('../features/admin/pages/UsersPage'))
const AdminPostingsPage = lazy(() => import('../features/admin/pages/AdminPostingsPage'))
const ImportedListingsPage = lazy(() => import('../features/admin/pages/ImportedListingsPage'))
const ExternalSourcesPage = lazy(() => import('../features/admin/pages/ExternalSourcesPage'))
const StatisticsPage = lazy(() => import('../features/admin/pages/StatisticsPage'))

export default function AppRoutes() {
  return (
    <Routes>
      {/* guest pages */}
      <Route element={<PublicLayout />}>
        <Route path="/" element={<LandingPage />} />
        <Route path="/listings/:id" element={<ListingDetailPage />} />
      </Route>

      {/* auth pages */}
      <Route element={<AuthLayout />}>
        <Route path="/signup" element={<SignupPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/reset-password/:token" element={<ResetPasswordPage />} />
        <Route path="/check-email" element={<CheckEmailPage />} />
        <Route path="/verify-email/:token" element={<VerifyEmailPage />} />
      </Route>

      {/* student */}
      <Route element={<ProtectedRoute role={ROLES.STUDENT} />}>
        <Route element={<AppLayout />}>
          <Route path="/student" element={<StudentDashboardPage />} />
          <Route path="/student/profile" element={<StudentProfilePage />} />
          <Route path="/student/search" element={<SearchPage />} />
          <Route path="/student/apply/:listingId" element={<ApplyPage />} />
          <Route path="/student/saved" element={<SavedPage />} />
          <Route path="/student/applications" element={<ApplicationsPage />} />
          <Route path="/student/settings" element={<SettingsPage />} />
          <Route path="/student/notifications" element={<NotificationsPage />} />
        </Route>
      </Route>

      {/* company waiting for approval (or rejected) */}
      <Route element={<ProtectedRoute role={ROLES.COMPANY} allowPendingCompany />}>
        <Route element={<AppLayout />}>
          <Route path="/company/pending" element={<CompanyPendingPage />} />
        </Route>
      </Route>

      {/* approved company */}
      <Route element={<ProtectedRoute role={ROLES.COMPANY} />}>
        <Route element={<AppLayout />}>
          <Route path="/company" element={<CompanyDashboardPage />} />
          <Route path="/company/postings" element={<PostingsPage />} />
          <Route path="/company/postings/new" element={<PostingFormPage />} />
          <Route path="/company/postings/:listingId/edit" element={<PostingFormPage />} />
          <Route path="/company/postings/:listingId/applicants" element={<ApplicantsPage />} />
          <Route path="/company/postings/:listingId/shortlist" element={<ShortlistPage />} />
          <Route path="/company/applicants" element={<AllApplicantsPage />} />
          <Route path="/company/applicants/:applicationId" element={<ApplicantDetailPage />} />
          <Route path="/company/profile" element={<CompanyProfilePage />} />
        </Route>
      </Route>

      {/* admin */}
      <Route element={<ProtectedRoute role={ROLES.ADMIN} />}>
        <Route element={<AppLayout />}>
          <Route path="/admin" element={<Navigate to="/admin/requests" replace />} />
          <Route path="/admin/requests" element={<CompanyRequestsPage />} />
          <Route path="/admin/users" element={<UsersPage />} />
          <Route path="/admin/postings" element={<AdminPostingsPage />} />
          <Route path="/admin/imports" element={<ImportedListingsPage />} />
          <Route path="/admin/sources" element={<ExternalSourcesPage />} />
          <Route path="/admin/statistics" element={<StatisticsPage />} />
        </Route>
      </Route>

      <Route element={<PublicLayout />}>
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  )
}
