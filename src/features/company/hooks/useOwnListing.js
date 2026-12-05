import { useApi } from '../../../hooks/useApi'

/*
  One of the logged-in company's postings, in any status, with its applicant counts.
  GET /listings/:id hides removed postings, so this reads the company's own list.
  shortcut: loads every own posting to show one; add GET /companies/me/listings/:id if companies get hundreds.
*/
export function useOwnListing(listingId) {
  const { data, error, loading, reload } = useApi(listingId ? '/companies/me/listings' : null)
  const listing = data?.data.find((l) => l.id === listingId) ?? null
  return { listing, error, loading, reload }
}
