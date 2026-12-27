import { type FormEvent, useEffect, useMemo, useState } from 'react'
import { useLocation, useNavigate } from 'react-router'
import {
  Activity,
  AlertTriangle,
  Building2,
  CalendarDays,
  CarFront,
  Eye,
  EyeOff,
  LoaderCircle,
  LogOut,
  Pencil,
  Plus,
  Search,
  Shield,
  Trash2,
  Users,
  X,
} from 'lucide-react'
import { useApp } from '../context/appContext'
import { Badge } from '../components/ui/Badge'
import { Card } from '../components/ui/Card'
import { Input } from '../components/ui/Input'
import { Modal } from '../components/ui/Modal'
import { Select } from '../components/ui/Select'
import {
  cancelAdminBooking,
  createAdminUser,
  deleteAdminUser,
  fetchAdminActivity,
  fetchAdminAgencies,
  fetchAdminBookings,
  fetchAdminOverview,
  fetchAdminReviews,
  fetchAdminUsers,
  fetchAdminVehicles,
  moderateAdminReview,
  updateAdminUserRole,
  updateAdminUser,
  updateAdminVehicle,
  type AdminActivityEvent,
  type AdminFleetVehicle,
  type AdminOverview,
  type AdminReview,
  type AdminUser,
  type AdminUserCreateInput,
} from '../services/adminService'
import { getApiErrorMessage } from '../services/api'
import type { Agency, Booking, UserRole } from '../types'

type Section = 'overview' | 'users' | 'bookings' | 'fleet' | 'reviews' | 'activity'
type DisplayVehicle = AdminFleetVehicle & { agencyName: string }

const SECTION_ITEMS: Array<{ id: Section; label: string; icon: typeof Activity }> = [
  { id: 'overview', label: 'Overview', icon: Activity },
  { id: 'users', label: 'Users', icon: Users },
  { id: 'bookings', label: 'Bookings', icon: CalendarDays },
  { id: 'fleet', label: 'Agencies & fleet', icon: CarFront },
  { id: 'reviews', label: 'Reviews', icon: Eye },
  { id: 'activity', label: 'Activity log', icon: Shield },
]

const roleLabel: Record<UserRole, string> = {
  customer: 'Customer',
  agency_owner: 'Agency owner',
  admin: 'Administrator',
}

function MetricCard({
  label,
  value,
  detail,
}: {
  label: string
  value: number
  detail: string
}) {
  return (
    <Card className="p-5">
      <p className="text-sm font-medium text-slate-500 dark:text-slate-400">{label}</p>
      <p className="mt-2 text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
        {value.toLocaleString()}
      </p>
      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{detail}</p>
    </Card>
  )
}

function eventLabel(event: AdminActivityEvent): string {
  return event.eventType.replaceAll('.', ' ').replaceAll('_', ' ')
}

function canCancelBooking(booking: Booking): boolean {
  return (
    booking.status !== 'Cancelled' &&
    booking.returnDate > new Date().toISOString().slice(0, 10)
  )
}

export function AdminPage({
  initialSection = 'overview',
}: {
  initialSection?: Section
}) {
  const { user, logout } = useApp()
  const navigate = useNavigate()
  const location = useLocation()
  const requestedSection = (location.state as { adminSection?: Section } | null)?.adminSection
  const [section, setSection] = useState<Section>(initialSection ?? requestedSection ?? 'overview')
  const [overview, setOverview] = useState<AdminOverview | null>(null)
  const [users, setUsers] = useState<AdminUser[]>([])
  const [bookings, setBookings] = useState<Booking[]>([])
  const [agencies, setAgencies] = useState<Agency[]>([])
  const [vehicles, setVehicles] = useState<DisplayVehicle[]>([])
  const [reviews, setReviews] = useState<AdminReview[]>([])
  const [activity, setActivity] = useState<AdminActivityEvent[]>([])
  const [search, setSearch] = useState('')
  const [eventFilter, setEventFilter] = useState('all')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [userDialog, setUserDialog] = useState<
    { mode: 'create' } | { mode: 'edit'; user: AdminUser } | null
  >(null)
  const [userForm, setUserForm] = useState<AdminUserCreateInput>({
    username: '',
    fullName: '',
    email: '',
    password: '',
    role: 'customer',
  })
  const [editingVehicle, setEditingVehicle] = useState<DisplayVehicle | null>(null)
  const [vehicleForm, setVehicleForm] = useState({
    title: '',
    category: '',
    city: '',
    pricePerDay: '',
    isAvailable: true,
  })

  useEffect(() => {
    const controller = new AbortController()
    const load = async () => {
      try {
        const [nextOverview, nextUsers, nextBookings, nextAgencies, nextReviews, nextActivity] =
          await Promise.all([
            fetchAdminOverview(controller.signal),
            fetchAdminUsers(controller.signal),
            fetchAdminBookings(controller.signal),
            fetchAdminAgencies(controller.signal),
            fetchAdminReviews(controller.signal),
            fetchAdminActivity(controller.signal),
          ])
        const agencyVehicles = await Promise.all(
          nextAgencies.map(async (agency) =>
            (await fetchAdminVehicles(agency.id, controller.signal)).map((vehicle) => ({
              ...vehicle,
              agencyName: agency.name,
            })),
          ),
        )
        if (controller.signal.aborted) return
        setOverview(nextOverview)
        setUsers(nextUsers)
        setBookings(nextBookings)
        setAgencies(nextAgencies)
        setVehicles(agencyVehicles.flat())
        setReviews(nextReviews)
        setActivity(nextActivity)
      } catch (loadError) {
        if (!controller.signal.aborted) {
          setError(getApiErrorMessage(loadError, 'Could not load administrator data.'))
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false)
      }
    }
    void load()
    return () => controller.abort()
  }, [])

  const visibleUsers = useMemo(() => {
    const query = search.trim().toLowerCase()
    if (!query) return users
    return users.filter((item) =>
      [item.fullName, item.username, item.email, item.id].some((value) =>
        value.toLowerCase().includes(query),
      ),
    )
  }, [search, users])

  const visibleActivity = useMemo(
    () =>
      eventFilter === 'all'
        ? activity
        : activity.filter((event) => event.eventType.startsWith(eventFilter)),
    [activity, eventFilter],
  )

  const refreshAuditSummary = async () => {
    try {
      const [nextOverview, nextActivity] = await Promise.all([
        fetchAdminOverview(),
        fetchAdminActivity(),
      ])
      setOverview(nextOverview)
      setActivity(nextActivity)
    } catch (refreshError) {
      setError(
        `The change was saved, but the summary could not refresh: ${getApiErrorMessage(
          refreshError,
          'Refresh failed.',
        )}`,
      )
    }
  }

  const changeRole = async (target: AdminUser, role: UserRole) => {
    if (role === target.role) return
    if (!window.confirm(
      `Change ${target.fullName || target.email} from ${roleLabel[target.role]} to ${roleLabel[role]}?`,
    )) return
    setSaving(`user-${target.id}`)
    setError(null)
    setNotice(null)
    try {
      const updated = await updateAdminUserRole(target.id, role)
      setUsers((current) => current.map((item) => (item.id === updated.id ? updated : item)))
      await refreshAuditSummary()
      setNotice(`${updated.fullName || updated.email} is now ${roleLabel[role].toLowerCase()}.`)
    } catch (actionError) {
      setError(getApiErrorMessage(actionError, 'Could not change this user role.'))
    } finally {
      setSaving(null)
    }
  }

  const openCreateUser = () => {
    setError(null)
    setNotice(null)
    setUserForm({
      username: '',
      fullName: '',
      email: '',
      password: '',
      role: 'customer',
    })
    setUserDialog({ mode: 'create' })
  }

  const openUserEditor = (account: AdminUser) => {
    setError(null)
    setNotice(null)
    setUserForm({
      username: account.username,
      fullName: account.fullName,
      email: account.email,
      password: '',
      role: account.role === 'agency_owner' ? 'agency_owner' : 'customer',
    })
    setUserDialog({ mode: 'edit', user: account })
  }

  const saveUser = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!userDialog) return
    const profile = {
      username: userForm.username.trim(),
      fullName: userForm.fullName.trim(),
      email: userForm.email.trim(),
    }
    const isCreate = userDialog.mode === 'create'
    if (isCreate && userForm.password.length < 8) {
      setError('A new account password must be at least 8 characters.')
      return
    }
    const savingKey = isCreate ? 'user-create' : `user-${userDialog.user.id}`
    setSaving(savingKey)
    setError(null)
    setNotice(null)
    try {
      const updated = isCreate
        ? await createAdminUser({ ...profile, password: userForm.password, role: userForm.role })
        : await updateAdminUser(userDialog.user.id, profile)
      setUsers((current) =>
        isCreate
          ? [...current, updated]
          : current.map((account) => (account.id === updated.id ? updated : account)),
      )
      setUserDialog(null)
      await refreshAuditSummary()
      setNotice(
        isCreate
          ? `${updated.fullName || updated.email} was added as ${roleLabel[updated.role].toLowerCase()}.`
          : `${updated.fullName || updated.email} was updated.`,
      )
    } catch (actionError) {
      setError(getApiErrorMessage(actionError, 'Could not save this account.'))
    } finally {
      setSaving(null)
    }
  }

  const removeUser = async (account: AdminUser) => {
    if (account.id === user?.id) return
    if (!window.confirm(
      `Permanently delete ${account.fullName || account.email}? This cannot be undone. Accounts with related agency or history records cannot be deleted.`,
    )) return
    setSaving(`user-delete-${account.id}`)
    setError(null)
    setNotice(null)
    try {
      await deleteAdminUser(account.id)
      setUsers((current) => current.filter((item) => item.id !== account.id))
      await refreshAuditSummary()
      setNotice(`${account.fullName || account.email} was deleted.`)
    } catch (actionError) {
      setError(getApiErrorMessage(actionError, 'Could not delete this account.'))
    } finally {
      setSaving(null)
    }
  }

  const cancelBooking = async (booking: Booking) => {
    if (!window.confirm(`Cancel booking ${booking.id} for ${booking.carName}?`)) return
    setSaving(`booking-${booking.id}`)
    setError(null)
    setNotice(null)
    try {
      const updated = await cancelAdminBooking(booking.id)
      setBookings((current) => current.map((item) => (item.id === updated.id ? updated : item)))
      await refreshAuditSummary()
      setNotice(`Booking ${booking.id} was cancelled.`)
    } catch (actionError) {
      setError(getApiErrorMessage(actionError, 'Could not cancel this booking.'))
    } finally {
      setSaving(null)
    }
  }

  const toggleReview = async (review: AdminReview) => {
    const status = review.status === 'hidden' ? 'published' : 'hidden'
    setSaving(`review-${review.id}`)
    setError(null)
    setNotice(null)
    try {
      const updated = await moderateAdminReview(review.id, status)
      setReviews((current) => current.map((item) => (item.id === updated.id ? updated : item)))
      await refreshAuditSummary()
      setNotice(`Review ${review.id} is now ${status}.`)
    } catch (actionError) {
      setError(getApiErrorMessage(actionError, 'Could not update this review.'))
    } finally {
      setSaving(null)
    }
  }

  const openVehicleEditor = (vehicle: DisplayVehicle) => {
    setError(null)
    setNotice(null)
    setEditingVehicle(vehicle)
    setVehicleForm({
      title: vehicle.title,
      category: vehicle.category,
      city: vehicle.city,
      pricePerDay: String(vehicle.pricePerDay),
      isAvailable: vehicle.isAvailable,
    })
  }

  const saveVehicle = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!editingVehicle) return
    const pricePerDay = Number(vehicleForm.pricePerDay)
    if (!Number.isFinite(pricePerDay) || pricePerDay <= 0) {
      setError('Enter a valid daily price greater than zero.')
      return
    }
    setSaving(`vehicle-${editingVehicle.id}`)
    setError(null)
    setNotice(null)
    try {
      const updated = await updateAdminVehicle(editingVehicle.agencyId, editingVehicle.id, {
        title: vehicleForm.title.trim(),
        category: vehicleForm.category.trim(),
        city: vehicleForm.city.trim(),
        pricePerDay,
        isAvailable: vehicleForm.isAvailable,
      })
      setVehicles((current) =>
        current.map((item) =>
          item.id === updated.id ? { ...updated, agencyName: editingVehicle.agencyName } : item,
        ),
      )
      setEditingVehicle(null)
      await refreshAuditSummary()
      setNotice(`${updated.title} was updated.`)
    } catch (actionError) {
      setError(getApiErrorMessage(actionError, 'Could not update this vehicle.'))
    } finally {
      setSaving(null)
    }
  }

  const handleLogout = () => {
    logout()
    navigate('/', { replace: true })
  }

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center gap-3 text-slate-500">
        <LoaderCircle className="h-5 w-5 animate-spin" />
        Loading administrator console…
      </div>
    )
  }

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-7 flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-sm font-semibold tracking-wide text-orange-500 uppercase">Administration</p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
            Website control center
          </h1>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
            Manage access and operations, and review the latest site activity.
          </p>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="inline-flex cursor-pointer items-center gap-2 self-start rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition-colors hover:border-rose-500/40 hover:text-rose-600 dark:border-slate-700 dark:bg-[#111827] dark:text-slate-200 dark:hover:border-rose-500/40 dark:hover:text-rose-400"
        >
          <LogOut className="h-4 w-4" />
          <span>Sign Out</span>
        </button>
      </div>

      {error && (
        <div role="alert" className="mb-4 flex items-start gap-2 rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-800 dark:border-red-900 dark:bg-red-950/40 dark:text-red-200">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
          <button type="button" className="ml-auto" aria-label="Dismiss error" onClick={() => setError(null)}>
            <X className="h-4 w-4" />
          </button>
        </div>
      )}
      {notice && <div role="status" className="mb-4 rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-3 text-sm text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200">{notice}</div>}

      <div className="mb-6 flex gap-2 overflow-x-auto border-b border-slate-200 pb-2 dark:border-slate-800">
        {SECTION_ITEMS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => {
              setSection(id)
              navigate(id === 'users' ? '/admin/users' : '/admin', {
                state: { adminSection: id },
              })
            }}
            className={`inline-flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
              section === id
                ? 'bg-orange-500 text-white'
                : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
            }`}
          >
            <Icon className="h-4 w-4" />
            {label}
          </button>
        ))}
      </div>

      {section === 'overview' && overview && (
        <section aria-label="Website overview">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <MetricCard label="Total users" value={overview.users} detail={`${overview.customers} customers`} />
            <MetricCard label="Agency owners" value={overview.agency_owners} detail={`${overview.admins} administrators`} />
            <MetricCard label="Bookings" value={overview.bookings} detail={`${overview.active_bookings} active rentals`} />
            <MetricCard label="Fleet vehicles" value={overview.vehicles} detail={`${overview.available_vehicles} available`} />
            <MetricCard label="Agencies" value={overview.agencies} detail="Registered rental agencies" />
            <MetricCard label="Reviews" value={overview.reviews} detail={`${overview.hidden_reviews} hidden for moderation`} />
          </div>
          <div className="mt-5 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111b2d]">
            <h2 className="font-semibold text-slate-900 dark:text-white">Recent activity</h2>
            <div className="mt-3 divide-y divide-slate-100 dark:divide-slate-800">
              {activity.slice(0, 6).map((event) => <ActivityRow key={event.id} event={event} />)}
              {!activity.length && <p className="py-5 text-sm text-slate-500">No activity recorded in the last 90 days.</p>}
            </div>
          </div>
        </section>
      )}

      {section === 'users' && (
        <section>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-semibold text-slate-900 dark:text-white">User accounts</h2>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Add, edit, remove, or change roles. Linked business history is protected from deletion.</p>
            </div>
            <div className="flex w-full flex-wrap gap-2 sm:w-auto">
              <label className="relative min-w-56 flex-1 sm:w-72">
                <Search className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <Input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search name, email, username, or ID" className="rounded-xl py-2.5 pl-9" />
              </label>
              <button type="button" onClick={openCreateUser} className="inline-flex items-center gap-2 rounded-xl bg-orange-500 px-4 py-2.5 text-sm font-semibold text-white hover:bg-orange-600">
                <Plus className="h-4 w-4" /> Add user
              </button>
            </div>
          </div>
          <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#111b2d]">
            <table className="w-full min-w-[900px] text-left text-sm">
              <thead className="bg-slate-50 text-xs tracking-wide text-slate-500 uppercase dark:bg-slate-900/60">
                <tr><th className="px-4 py-3">Account</th><th className="px-4 py-3">Username</th><th className="px-4 py-3">Role</th><th className="px-4 py-3">Change role</th><th className="px-4 py-3">Actions</th></tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {visibleUsers.map((account) => (
                  <tr key={account.id}>
                    <td className="px-4 py-3"><p className="font-medium text-slate-900 dark:text-white">{account.fullName || '—'}</p><p className="text-xs text-slate-500">{account.email} · ID {account.id}</p></td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{account.username}</td>
                    <td className="px-4 py-3">
                      <Badge variant={account.role === 'admin' ? 'brand' : 'neutral'}>
                        {roleLabel[account.role]}
                      </Badge>
                    </td>
                    <td className="px-4 py-3">
                      <Select aria-label={`Change role for ${account.fullName || account.email}`} value={account.role} disabled={saving === `user-${account.id}` || saving === `user-delete-${account.id}` || account.id === user?.id} onChange={(event) => void changeRole(account, event.target.value as UserRole)} className="px-2.5">
                        <option value="customer">Customer</option>
                        <option value="agency_owner">Agency owner</option>
                        <option value="admin">Administrator</option>
                      </Select>
                      {account.id === user?.id && <p className="mt-1 text-xs text-slate-500">Ask another admin to change your role.</p>}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <button type="button" disabled={saving === `user-${account.id}` || saving === `user-delete-${account.id}`} onClick={() => openUserEditor(account)} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-2 text-xs font-medium hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:hover:bg-slate-800">
                          <Pencil className="h-3.5 w-3.5" /> Edit
                        </button>
                        <button type="button" disabled={account.id === user?.id || saving === `user-${account.id}` || saving === `user-delete-${account.id}`} onClick={() => void removeUser(account)} className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 px-2.5 py-2 text-xs font-medium text-red-700 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-red-900 dark:text-red-300 dark:hover:bg-red-950/40">
                          <Trash2 className="h-3.5 w-3.5" /> Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {!visibleUsers.length && <tr><td colSpan={5} className="px-4 py-8 text-center text-slate-500">No users match this search.</td></tr>}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {section === 'bookings' && (
        <section>
          <h2 className="mb-4 text-xl font-semibold text-slate-900 dark:text-white">All bookings</h2>
          <div className="grid gap-3">
            {bookings.map((booking) => (
              <article key={booking.id} className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#111b2d]">
                <div><p className="font-semibold text-slate-900 dark:text-white">{booking.carName} <span className="font-normal text-slate-500">· #{booking.id}</span></p><p className="mt-1 text-sm text-slate-500">{booking.pickupDate} – {booking.returnDate} · {booking.pickupLocation}</p></div>
                <div className="flex items-center gap-3">
                  <Badge variant={booking.status === 'Cancelled' ? 'neutral' : booking.status === 'Upcoming' ? 'brand' : 'success'}>
                    {booking.status}
                  </Badge>
                  {canCancelBooking(booking) && <button type="button" disabled={saving === `booking-${booking.id}`} onClick={() => void cancelBooking(booking)} className="rounded-lg border border-red-200 px-3 py-2 text-sm font-medium text-red-700 hover:bg-red-50 disabled:opacity-50 dark:border-red-900 dark:text-red-300 dark:hover:bg-red-950/40">{saving === `booking-${booking.id}` ? 'Cancelling…' : 'Cancel booking'}</button>}
                </div>
              </article>
            ))}
            {!bookings.length && <EmptyState>There are no bookings yet.</EmptyState>}
          </div>
        </section>
      )}

      {section === 'fleet' && (
        <section>
          <div className="mb-4"><h2 className="text-xl font-semibold text-slate-900 dark:text-white">Agencies and fleet</h2><p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Update vehicle details or availability. Deletion is intentionally unavailable here.</p></div>
          <div className="mb-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {agencies.map((agency) => <article key={agency.id} className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#111b2d]"><div className="flex items-center gap-2 font-semibold text-slate-900 dark:text-white"><Building2 className="h-4 w-4 text-orange-500" />{agency.name}</div><p className="mt-1 text-sm text-slate-500">{agency.city}</p></article>)}
            {!agencies.length && <EmptyState>No agencies have been registered.</EmptyState>}
          </div>
          <div className="grid gap-3">
            {vehicles.map((vehicle) => <article key={vehicle.id} className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#111b2d]"><div><p className="font-semibold text-slate-900 dark:text-white">{vehicle.title}</p><p className="mt-1 text-sm text-slate-500">{vehicle.agencyName} · {vehicle.city} · {vehicle.category} · {vehicle.pricePerDay.toFixed(2)}/day</p></div><div className="flex items-center gap-3"><Badge variant={vehicle.isAvailable ? 'success' : 'neutral'}>{vehicle.isAvailable ? 'Available' : 'Unavailable'}</Badge><button type="button" onClick={() => openVehicleEditor(vehicle)} className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800">Edit</button></div></article>)}
            {!vehicles.length && agencies.length > 0 && <EmptyState>These agencies do not have any vehicles yet.</EmptyState>}
          </div>
        </section>
      )}

      {section === 'reviews' && (
        <section>
          <h2 className="mb-4 text-xl font-semibold text-slate-900 dark:text-white">Review moderation</h2>
          <div className="grid gap-3">
            {reviews.map((review) => (
              <article key={review.id} className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#111b2d]">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div><p className="font-semibold text-slate-900 dark:text-white">{review.vehicleTitle} · {review.rating}/5</p><p className="mt-0.5 text-xs text-slate-500">By {review.author} · {new Date(review.createdAt).toLocaleDateString()}</p></div>
                  <button type="button" disabled={saving === `review-${review.id}`} onClick={() => void toggleReview(review)} className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:hover:bg-slate-800">
                    {review.status === 'hidden' ? <><Eye className="h-4 w-4" /> Publish</> : <><EyeOff className="h-4 w-4" /> Hide</>}
                  </button>
                </div>
                <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-slate-700 dark:text-slate-300">{review.comment}</p>
                <p className="mt-2 flex items-center gap-2 text-xs text-slate-500">
                  <Badge variant={review.status === 'hidden' ? 'warning' : 'success'}>{review.status}</Badge>
                  {review.moderationReason}
                </p>
              </article>
            ))}
            {!reviews.length && <EmptyState>No customer reviews have been submitted.</EmptyState>}
          </div>
        </section>
      )}

      {section === 'activity' && (
        <section>
          <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
            <div><h2 className="text-xl font-semibold text-slate-900 dark:text-white">Activity log</h2><p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Events are retained for 90 days. Showing the latest 100.</p></div>
            <label className="text-sm text-slate-600 dark:text-slate-300">Filter
              <Select value={eventFilter} onChange={(event) => setEventFilter(event.target.value)} className="ml-2">
                <option value="all">All events</option><option value="account">Accounts</option><option value="auth">Authentication</option><option value="booking">Bookings</option><option value="agency">Agencies</option><option value="vehicle">Vehicles</option><option value="review">Reviews</option>
              </Select>
            </label>
          </div>
          <div className="divide-y divide-slate-100 rounded-2xl border border-slate-200 bg-white px-4 dark:divide-slate-800 dark:border-slate-800 dark:bg-[#111b2d]">
            {visibleActivity.map((event) => <ActivityRow key={event.id} event={event} />)}
            {!visibleActivity.length && <p className="py-8 text-center text-sm text-slate-500">No events match this filter.</p>}
          </div>
        </section>
      )}

      {userDialog && (
        <Modal
          open
          title={userDialog.mode === 'create' ? 'Add user' : 'Edit account'}
          onClose={() => setUserDialog(null)}
        >
          <form onSubmit={(event) => void saveUser(event)}>
            <p className="mb-4 text-sm text-slate-500">
              {userDialog.mode === 'create'
                ? 'Create a customer or agency-owner account. Admin access can be granted from the role menu.'
                : 'Edit the account profile. Passwords cannot be viewed or changed here.'}
            </p>
            {error && <p role="alert" className="mb-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800 dark:bg-red-950/40 dark:text-red-200">{error}</p>}
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="text-sm font-medium text-slate-700 dark:text-slate-300">
                Username
                <Input required maxLength={50} autoComplete="off" value={userForm.username} onChange={(event) => setUserForm((current) => ({ ...current, username: event.target.value }))} className="mt-1" />
              </label>
              <label className="text-sm font-medium text-slate-700 dark:text-slate-300">
                Full name
                <Input maxLength={120} autoComplete="name" value={userForm.fullName} onChange={(event) => setUserForm((current) => ({ ...current, fullName: event.target.value }))} className="mt-1" />
              </label>
              <label className="text-sm font-medium text-slate-700 dark:text-slate-300 sm:col-span-2">
                Email
                <Input required type="email" maxLength={120} autoComplete="email" value={userForm.email} onChange={(event) => setUserForm((current) => ({ ...current, email: event.target.value }))} className="mt-1" />
              </label>
              {userDialog.mode === 'create' && (
                <>
                  <label className="text-sm font-medium text-slate-700 dark:text-slate-300">
                    Temporary password
                    <Input required minLength={8} type="password" autoComplete="new-password" value={userForm.password} onChange={(event) => setUserForm((current) => ({ ...current, password: event.target.value }))} className="mt-1" />
                  </label>
                  <label className="text-sm font-medium text-slate-700 dark:text-slate-300">
                    Account type
                    <Select value={userForm.role} onChange={(event) => setUserForm((current) => ({ ...current, role: event.target.value as AdminUserCreateInput['role'] }))} className="mt-1 block w-full">
                      <option value="customer">Customer</option>
                      <option value="agency_owner">Agency owner</option>
                    </Select>
                  </label>
                </>
              )}
            </div>
            <div className="mt-6 flex justify-end gap-2">
              <button type="button" onClick={() => setUserDialog(null)} className="rounded-lg border border-slate-200 px-4 py-2 text-sm dark:border-slate-700">Cancel</button>
              <button type="submit" disabled={saving === 'user-create' || (userDialog.mode === 'edit' && saving === `user-${userDialog.user.id}`)} className="rounded-lg bg-orange-500 px-4 py-2 text-sm font-semibold text-white hover:bg-orange-600 disabled:opacity-50">
                {saving === 'user-create' ? 'Adding…' : saving?.startsWith('user-') && userDialog.mode === 'edit' ? 'Saving…' : userDialog.mode === 'create' ? 'Add account' : 'Save changes'}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {editingVehicle && (
        <Modal open title="Edit vehicle" onClose={() => setEditingVehicle(null)}>
          <form onSubmit={(event) => void saveVehicle(event)}>
            <p className="mb-4 text-sm text-slate-500">{editingVehicle.agencyName}</p>
            {error && <p role="alert" className="mb-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800 dark:bg-red-950/40 dark:text-red-200">{error}</p>}
            <div className="grid gap-3 sm:grid-cols-2">
              {([
                ['title', 'Vehicle title'],
                ['category', 'Category'],
                ['city', 'City'],
                ['pricePerDay', 'Price per day'],
              ] as const).map(([key, label]) => <label key={key} className="text-sm font-medium text-slate-700 dark:text-slate-300">{label}<Input required min={key === 'pricePerDay' ? '0.01' : undefined} step={key === 'pricePerDay' ? '0.01' : undefined} type={key === 'pricePerDay' ? 'number' : 'text'} value={vehicleForm[key]} onChange={(event) => setVehicleForm((current) => ({ ...current, [key]: event.target.value }))} className="mt-1" /></label>)}
            </div>
            <label className="mt-4 flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300"><input type="checkbox" checked={vehicleForm.isAvailable} onChange={(event) => setVehicleForm((current) => ({ ...current, isAvailable: event.target.checked }))} />Available for booking</label>
            <div className="mt-6 flex justify-end gap-2"><button type="button" onClick={() => setEditingVehicle(null)} className="rounded-lg border border-slate-200 px-4 py-2 text-sm dark:border-slate-700">Cancel</button><button type="submit" disabled={saving === `vehicle-${editingVehicle.id}`} className="rounded-lg bg-orange-500 px-4 py-2 text-sm font-semibold text-white hover:bg-orange-600 disabled:opacity-50">{saving === `vehicle-${editingVehicle.id}` ? 'Saving…' : 'Save changes'}</button></div>
          </form>
        </Modal>
      )}
    </div>
  )
}

function ActivityRow({ event }: { event: AdminActivityEvent }) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3 py-3">
      <div className="flex items-start gap-3">
        <span className="mt-0.5 rounded-lg bg-orange-500/10 p-2 text-orange-600 dark:text-orange-400"><Activity className="h-4 w-4" /></span>
        <div><p className="text-sm font-medium text-slate-900 dark:text-white">{event.summary}</p><p className="mt-0.5 text-xs text-slate-500">{eventLabel(event)}{event.actorId ? ` · Actor #${event.actorId}` : ' · Unauthenticated'}{event.targetType && event.targetId ? ` · ${event.targetType} #${event.targetId}` : ''}</p></div>
      </div>
      <time className="text-xs text-slate-500" dateTime={event.createdAt}>{new Date(event.createdAt).toLocaleString()}</time>
    </div>
  )
}

function EmptyState({ children }: { children: string }) {
  return <p className="rounded-xl border border-dashed border-slate-300 px-4 py-8 text-center text-sm text-slate-500 dark:border-slate-700">{children}</p>
}
