import { useEffect, useState } from 'react'
import './App.css'

// Backend base URL. Set VITE_API_URL in client/.env to point at a deployed API.
const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000'
const API_URL = `${API_BASE_URL}/api/incidents`
const AUTH_URL = `${API_BASE_URL}/api/auth`
const TOKEN_STORAGE_KEY = 'incidentdesk_token'
const USER_STORAGE_KEY = 'incidentdesk_user'

const readStoredUser = () => {
  try {
    return JSON.parse(localStorage.getItem(USER_STORAGE_KEY) || 'null')
  } catch {
    return null
  }
}

const toClassToken = (value = '') => value.toLowerCase().replaceAll(' ', '-')

const formatIncidentDate = (value) => {
  if (!value) return '—'
  const date = new Date(value)
  return Number.isNaN(date.getTime())
    ? '—'
    : date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })
}

function AppIcon({ name, size = 18 }) {
  const iconContents = {
    overview: <><rect x="3" y="3" width="7" height="7" rx="1.5" /><rect x="14" y="3" width="7" height="7" rx="1.5" /><rect x="3" y="14" width="7" height="7" rx="1.5" /><rect x="14" y="14" width="7" height="7" rx="1.5" /></>,
    incidents: <><path d="M12 3 21 19H3L12 3Z" /><path d="M12 9v4m0 3h.01" /></>,
    settings: <><circle cx="12" cy="12" r="3" /><path d="m19.4 15 .1.1 1.2 1-1.5 2.6-1.5-.6a8 8 0 0 1-1.7 1l-.3 1.6h-3l-.3-1.6a8 8 0 0 1-1.7-1l-1.5.6-1.5-2.6 1.2-1a8 8 0 0 1 0-2l-1.2-1 1.5-2.6 1.5.6a8 8 0 0 1 1.7-1l.3-1.6h3l.3 1.6a8 8 0 0 1 1.7 1l1.5-.6 1.5 2.6-1.2 1a8 8 0 0 1 0 2Z" /></>,
    arrow: <><path d="M5 12h14m-6-6 6 6-6 6" /></>
  }

  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {iconContents[name] || iconContents.overview}
    </svg>
  )
}

function App() {
  const [searchTerm, setSearchTerm] = useState('')
const [severityFilter, setSeverityFilter] = useState('All')
const [statusFilter, setStatusFilter] = useState('All')
  const [incidents, setIncidents] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [authMode, setAuthMode] = useState('login')
  const [authForm, setAuthForm] = useState({ name: '', email: '', password: '' })
  const [authError, setAuthError] = useState('')
  const [authSuccess, setAuthSuccess] = useState('')
  const [authSubmitting, setAuthSubmitting] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_STORAGE_KEY) || '')
  const [currentUser, setCurrentUser] = useState(readStoredUser)
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [authChecking, setAuthChecking] = useState(() => Boolean(localStorage.getItem(TOKEN_STORAGE_KEY)))
  const [activePage, setActivePage] = useState('overview')
  const [form, setForm] = useState({
    title: '',
    description: '',
    service: 'API',
    severity: 'Medium'
  })
  
  const [editingId, setEditingId] = useState(null)
  const [incidentDialog, setIncidentDialog] = useState(null)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [isSavingIncident, setIsSavingIncident] = useState(false)
  const [deletingIncidentId, setDeletingIncidentId] = useState(null)
  const [updatingStatusId, setUpdatingStatusId] = useState(null)

const [editForm, setEditForm] = useState({
  title: '',
  description: '',
  service: 'API',
  severity: 'Medium'
})
const filteredIncidents = incidents.filter((incident) => {
  const matchesSearch =
    incident.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
    incident.description.toLowerCase().includes(searchTerm.toLowerCase())

  const matchesSeverity =
    severityFilter === 'All' || incident.severity === severityFilter

  const matchesStatus =
    statusFilter === 'All' || incident.status === statusFilter

  return matchesSearch && matchesSeverity && matchesStatus
})
const statusCounts = incidents.reduce((counts, incident) => {
  if (Object.hasOwn(counts, incident.status)) {
    counts[incident.status] += 1
  }
  return counts
}, {
  Open: 0,
  Investigating: 0,
  'In Progress': 0,
  Resolved: 0,
  Closed: 0
})
// Every status is counted in exactly one card, so Open + In progress + Resolved = total.
const openCount = statusCounts.Open
const inProgressCount = statusCounts.Investigating + statusCounts['In Progress']
const resolvedCount = statusCounts.Resolved + statusCounts.Closed
  const severitySummary = ['Critical', 'High', 'Medium', 'Low'].map((severity) => {
    const count = incidents.filter((incident) => incident.severity === severity).length
    return {
      severity,
      count,
      percentage: incidents.length ? Math.round((count / incidents.length) * 100) : 0
    }
  })
  const recentIncidents = [...incidents]
    .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0))
    .slice(0, 5)

  const clearAuthSession = (message = '') => {
    localStorage.removeItem(TOKEN_STORAGE_KEY)
    localStorage.removeItem(USER_STORAGE_KEY)
    setToken('')
    setCurrentUser(null)
    setIsAuthenticated(false)
    setAuthChecking(false)
    setIncidents([])
    setLoading(false)
    setEditingId(null)
    setError('')
    setAuthError(message)
    setAuthSuccess('')
  }

  const incidentRequest = async (url, options = {}, requestToken = token) => {
    const activeToken = localStorage.getItem(TOKEN_STORAGE_KEY) || requestToken

    if (!activeToken) {
      const error = new Error('Please log in to continue.')
      error.status = 401
      clearAuthSession(error.message)
      throw error
    }

    const response = await fetch(url, {
      ...options,
      headers: {
        ...(options.headers || {}),
        Authorization: `Bearer ${activeToken}`
      }
    })

    if (response.status === 401) {
      const error = new Error('Your session has expired. Please log in again.')
      error.status = 401
      clearAuthSession(error.message)
      throw error
    }

    return response
  }

  const fetchIncidents = async (requestToken = token, restoringSession = false) => {
    try {
      const response = await incidentRequest(API_URL, {}, requestToken)
      const result = await response.json()

      if (!response.ok) throw new Error(result.message || 'Failed to fetch incidents')

      setIncidents(result.data || [])
      setIsAuthenticated(true)
      setAuthError('')
    } catch (err) {
      if (err.status !== 401) {
        if (restoringSession) {
          setAuthError('Unable to verify your saved session. Please log in again or try refreshing.')
        } else {
          setError(err.message)
        }
      }
    } finally {
      setLoading(false)
      if (restoringSession) setAuthChecking(false)
    }
  }

  useEffect(() => {
    if (!token) {
      setLoading(false)
      setAuthChecking(false)
      setIsAuthenticated(false)
      return
    }

    setAuthChecking(true)
    setLoading(true)
    fetchIncidents(token, true)
  }, [token])

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value })
  }

  const handleAuthChange = (e) => {
    setAuthForm({ ...authForm, [e.target.name]: e.target.value })
    setAuthError('')
    setAuthSuccess('')
  }

  const switchAuthMode = (mode) => {
    setAuthMode(mode)
    setAuthError('')
    setAuthSuccess('')
  }

  const handleAuthSubmit = async (e) => {
    e.preventDefault()
    setAuthError('')
    setAuthSuccess('')

    const name = authForm.name.trim()
    const email = authForm.email.trim()
    const password = authForm.password

    if (authMode === 'register' && !name) {
      setAuthError('Please enter your name.')
      return
    }

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setAuthError('Please enter a valid email address.')
      return
    }

    if (password.length < 6) {
      setAuthError('Password must contain at least 6 characters.')
      return
    }

    setAuthSubmitting(true)

    try {
      const response = await fetch(`${AUTH_URL}/${authMode}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(
          authMode === 'register' ? { name, email, password } : { email, password }
        )
      })
      const result = await response.json()

      if (!response.ok) {
        throw new Error(result.message || 'Unable to complete your request.')
      }

      setAuthForm((current) => ({ ...current, password: '' }))

      if (authMode === 'register') {
        setAuthMode('login')
        setAuthSuccess('Your account is ready. Please log in.')
      } else {
        if (!result.token) {
          throw new Error('Login response did not include an authentication token.')
        }

        localStorage.setItem(TOKEN_STORAGE_KEY, result.token)
        const userProfile = result.user
          ? { id: result.user.id, name: result.user.name, email: result.user.email, role: result.user.role }
          : null
        if (userProfile) {
          localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(userProfile))
        } else {
          localStorage.removeItem(USER_STORAGE_KEY)
        }
        setCurrentUser(userProfile)
        setAuthSuccess('')
        setAuthError('')
        setToken(result.token)
        setAuthChecking(true)
        setLoading(true)
      }
    } catch (err) {
      setAuthError(err.message || 'Unable to reach the server. Please try again.')
    } finally {
      setAuthSubmitting(false)
    }
  }

  const handleLogout = () => {
    clearAuthSession()
    setAuthMode('login')
    setAuthForm((current) => ({ ...current, password: '' }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setIsSavingIncident(true)

    try {
      const response = await incidentRequest(API_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(form)
      })

      const result = await response.json()

      if (!response.ok) {
        throw new Error(result.message || 'Failed to create incident')
      }

      setForm({
        title: '',
        description: '',
        service: 'API',
        severity: 'Medium'
      })

      setIncidentDialog(null)
      setError('')
      await fetchIncidents()
    } catch (err) {
      setError(err.message)
    } finally {
      setIsSavingIncident(false)
    }
  }


const updateStatus = async (id, newStatus) => {
  setUpdatingStatusId(id)
  try {
    const response = await incidentRequest(`${API_URL}/${id}/status`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ status: newStatus })
    })

    const result = await response.json()

    if (!response.ok) {
      throw new Error(result.message || 'Failed to update status')
    }

    setIncidents((prevIncidents) =>
      prevIncidents.map((incident) =>
        incident._id === id ? result.data : incident
      )
    )

    setError('')
  } catch (err) {
    setError(err.message)
  } finally {
    setUpdatingStatusId(null)
  }
}


const deleteIncident = async (id) => {
  setDeletingIncidentId(id)
  try {
    const response = await incidentRequest(`${API_URL}/${id}`, {
      method: 'DELETE'
    })

    const result = await response.json()

    if (!response.ok) {
      throw new Error(result.message || 'Failed to delete incident')
    }

    setIncidents((prevIncidents) =>
      prevIncidents.filter((incident) => incident._id !== id)
    )

    setDeleteTarget(null)
    setError('')
  } catch (err) {
    setError(err.message)
  } finally {
    setDeletingIncidentId(null)
  }
}


// Start editing an incident
const startEdit = (incident) => {
  setEditingId(incident._id)
  setIncidentDialog('edit')
  setError('')

  setEditForm({
    title: incident.title,
    description: incident.description,
    service: incident.service,
    severity: incident.severity
  })
}

// Handle editing form changes
const handleEditChange = (e) => {
  setEditForm({
    ...editForm,
    [e.target.name]: e.target.value
  })
}

// Save edited incident
const saveEdit = async (id) => {
  setIsSavingIncident(true)
  try {
    const response = await incidentRequest(`${API_URL}/${id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(editForm)
    })

    const result = await response.json()

    if (!response.ok) {
      throw new Error(result.message || 'Failed to update incident')
    }

    setIncidents((prevIncidents) =>
      prevIncidents.map((incident) =>
        incident._id === id ? result.data : incident
      )
    )

    setEditingId(null)
    setIncidentDialog(null)
    setError('')

  } catch (err) {
    setError(err.message)
  } finally {
    setIsSavingIncident(false)
  }
}

const openCreateIncident = () => {
  setForm({ title: '', description: '', service: 'API', severity: 'Medium' })
  setError('')
  setIncidentDialog('create')
}

const closeIncidentDialog = () => {
  if (isSavingIncident) return
  setIncidentDialog(null)
  setEditingId(null)
  setError('')
}

const handleEditSubmit = (e) => {
  e.preventDefault()
  if (editingId) saveEdit(editingId)
}

useEffect(() => {
  if (!incidentDialog && !deleteTarget) return undefined

  const handleDialogKeyDown = (event) => {
    if (event.key === 'Escape' && !isSavingIncident && !deletingIncidentId) {
      setIncidentDialog(null)
      setEditingId(null)
      setDeleteTarget(null)
    }
  }

  window.addEventListener('keydown', handleDialogKeyDown)
  return () => window.removeEventListener('keydown', handleDialogKeyDown)
}, [incidentDialog, deleteTarget, isSavingIncident, deletingIncidentId])

  const authView = (
    <div className="auth-screen">
      <div className="auth-layout">
        <aside className="auth-visual" aria-label="IncidentDesk platform overview">
          <div className="auth-visual-top">
            <span className="brand-mark" aria-hidden="true">
              <svg viewBox="0 0 32 32" fill="none">
                <path d="M16 3.5 27 8v7.4c0 6.4-4.5 10.9-11 13.1C9.5 26.3 5 21.8 5 15.4V8l11-4.5Z" stroke="currentColor" strokeWidth="2" />
                <path d="m11.5 16 3 3 6-6.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </span>
            <span>IncidentDesk</span>
          </div>

          <div className="auth-visual-copy">
            <span className="eyebrow">INCIDENT RESPONSE, IN FOCUS</span>
            <h1>Clarity when every minute matters.</h1>
            <p>Bring your incident workflow into one calm, dependable workspace.</p>
          </div>

          <div className="auth-art" aria-hidden="true">
            <svg viewBox="0 0 520 340" fill="none">
              <defs>
                <linearGradient id="authGlow" x1="90" y1="50" x2="420" y2="310" gradientUnits="userSpaceOnUse">
                  <stop stopColor="#818CF8" stopOpacity=".9" />
                  <stop offset="1" stopColor="#38BDF8" stopOpacity=".25" />
                </linearGradient>
              </defs>
              <circle cx="268" cy="172" r="118" stroke="url(#authGlow)" strokeOpacity=".42" />
              <circle cx="268" cy="172" r="87" stroke="url(#authGlow)" strokeOpacity=".55" />
              <circle cx="268" cy="172" r="56" fill="#202B50" stroke="url(#authGlow)" />
              <path d="M268 136v39l26 17" stroke="#C7D2FE" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M82 248h91M347 91h89M384 270h61" stroke="#A5B4FC" strokeOpacity=".55" strokeWidth="2" strokeLinecap="round" />
              <circle cx="82" cy="248" r="5" fill="#818CF8" />
              <circle cx="436" cy="91" r="5" fill="#38BDF8" />
              <circle cx="384" cy="270" r="5" fill="#818CF8" />
            </svg>
            <div className="auth-art-caption">
              <span className="art-status-dot" />
              <span>One workspace. A clearer response.</span>
            </div>
          </div>

          <p className="auth-visual-footer">Built for teams that keep services running.</p>
        </aside>

        <section className="auth-panel" aria-labelledby="auth-heading">
          <div className="auth-mobile-brand">
            <span className="brand-mark" aria-hidden="true">
              <svg viewBox="0 0 32 32" fill="none">
                <path d="M16 3.5 27 8v7.4c0 6.4-4.5 10.9-11 13.1C9.5 26.3 5 21.8 5 15.4V8l11-4.5Z" stroke="currentColor" strokeWidth="2" />
                <path d="m11.5 16 3 3 6-6.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </span>
            <span>IncidentDesk</span>
          </div>

          {authChecking ? (
            <div className="auth-verification" role="status" aria-live="polite">
              <span className="loading-spinner" aria-hidden="true" />
              <h2>Verifying your session</h2>
              <p>Securing your workspace before you continue.</p>
            </div>
          ) : (
            <>
              <div className="auth-heading">
                <span className="auth-kicker">{authMode === 'login' ? 'WELCOME BACK' : 'GET STARTED'}</span>
                <h2 id="auth-heading">{authMode === 'login' ? 'Sign in to IncidentDesk' : 'Create your account'}</h2>
                <p>{authMode === 'login' ? 'Enter your details to access your workspace.' : 'Set up your account to start managing incidents.'}</p>
              </div>

              <div className="auth-tabs" role="tablist" aria-label="Account access">
                <button type="button" role="tab" aria-selected={authMode === 'login'} className={authMode === 'login' ? 'active' : ''} onClick={() => switchAuthMode('login')}>Login</button>
                <button type="button" role="tab" aria-selected={authMode === 'register'} className={authMode === 'register' ? 'active' : ''} onClick={() => switchAuthMode('register')}>Create account</button>
              </div>

              <form className="auth-form" onSubmit={handleAuthSubmit}>
                {authMode === 'register' && (
                  <label className="auth-field">
                    <span>Full name</span>
                    <input type="text" name="name" autoComplete="name" placeholder="Your name" value={authForm.name} onChange={handleAuthChange} required />
                  </label>
                )}
                <label className="auth-field">
                  <span>Work email</span>
                  <input type="email" name="email" autoComplete="email" placeholder="you@company.com" value={authForm.email} onChange={handleAuthChange} required />
                </label>
                <label className="auth-field">
                  <span>Password</span>
                  <span className="password-input-wrap">
                    <input type={showPassword ? 'text' : 'password'} name="password" autoComplete={authMode === 'login' ? 'current-password' : 'new-password'} placeholder="At least 6 characters" value={authForm.password} onChange={handleAuthChange} minLength={6} required />
                    <button type="button" className="password-toggle" onClick={() => setShowPassword((visible) => !visible)} aria-label={showPassword ? 'Hide password' : 'Show password'}>
                      {showPassword ? (
                        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M3 3l18 18M10.6 10.7a2 2 0 0 0 2.7 2.7" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round"/><path d="M9.9 5.2A10.8 10.8 0 0 1 12 5c5.5 0 9 7 9 7a15.5 15.5 0 0 1-3.1 3.9M6.2 6.3C4.1 7.7 3 12 3 12s3.5 7 9 7c1.1 0 2.1-.2 3-.6" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"/></svg>
                      ) : (
                        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M3 12s3.5-7 9-7 9 7 9 7-3.5 7-9 7-9-7-9-7Z" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round"/><circle cx="12" cy="12" r="2.5" stroke="currentColor" strokeWidth="1.7"/></svg>
                      )}
                    </button>
                  </span>
                  <span className="auth-hint">Use at least 6 characters.</span>
                </label>

                {authError && <p className="auth-message error" role="alert">{authError}</p>}
                {authSuccess && <p className="auth-message success" role="status">{authSuccess}</p>}

                <button className="auth-submit" type="submit" disabled={authSubmitting}>
                  {authSubmitting ? <><span className="button-spinner" />Please wait</> : authMode === 'login' ? 'Sign in' : 'Create account'}
                </button>
              </form>
              <p className="auth-panel-footer">Secure access for your incident response team.</p>
            </>
          )}
        </section>
      </div>
    </div>
  )

  if (authChecking || !isAuthenticated) return authView

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="sidebar-brand">
          <span className="sidebar-brand-mark"><AppIcon name="overview" size={20} /></span>
          <span className="sidebar-brand-name">IncidentDesk</span>
        </div>
        <p className="sidebar-section-label">WORKSPACE</p>
        <nav className="sidebar-nav" aria-label="Main navigation">
          <button type="button" className={activePage === 'overview' ? 'active' : ''} onClick={() => setActivePage('overview')}>
            <AppIcon name="overview" /><span>Overview</span>
          </button>
          <button type="button" className={activePage === 'incidents' ? 'active' : ''} onClick={() => setActivePage('incidents')}>
            <AppIcon name="incidents" /><span>Incidents</span>
          </button>
          <button type="button" className={activePage === 'settings' ? 'active' : ''} onClick={() => setActivePage('settings')}>
            <AppIcon name="settings" /><span>Settings</span>
          </button>
        </nav>
        <div className="sidebar-footer">
          <span className="sidebar-status-dot" />
          <span>Incident workspace</span>
        </div>
      </aside>

      <div className="workspace-shell">
        <header className="topbar">
          <div className="topbar-title">
            <span className="topbar-eyebrow">INCIDENTDESK</span>
            <h1>{activePage === 'overview' ? 'Overview' : activePage === 'incidents' ? 'Incidents' : 'Settings'}</h1>
          </div>
          <div className="topbar-account">
            <div className="profile-summary">
              <span className="profile-avatar" aria-hidden="true">
                {currentUser?.name?.trim()?.charAt(0)?.toUpperCase() || currentUser?.email?.charAt(0)?.toUpperCase() || <AppIcon name="settings" size={17} />}
              </span>
              <span className="profile-copy">
                <strong>{currentUser?.name || currentUser?.email || 'Account'}</strong>
                {currentUser?.role && <small>{currentUser.role}</small>}
              </span>
            </div>
            <button type="button" className="topbar-logout" onClick={handleLogout}>Logout</button>
          </div>
        </header>

      {authChecking && (
        <section className="auth-section" aria-live="polite">
          <div className="auth-card">Verifying session...</div>
        </section>
      )}

      {!isAuthenticated && !authChecking && (
      <section className="auth-section" aria-labelledby="auth-heading">
        <div className="auth-card">
          <div className="auth-heading">
            <span className="auth-eyebrow">INCIDENTDESK ACCOUNT</span>
            <h2 id="auth-heading">{authMode === 'login' ? 'Welcome back' : 'Create your account'}</h2>
            <p>
              {authMode === 'login'
                ? 'Sign in to continue to your incident workspace.'
                : 'Register to get started with IncidentDesk.'}
            </p>
          </div>

          <div className="auth-tabs" role="tablist" aria-label="Account access">
            <button
              type="button"
              role="tab"
              aria-selected={authMode === 'login'}
              className={authMode === 'login' ? 'active' : ''}
              onClick={() => switchAuthMode('login')}
            >
              Login
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={authMode === 'register'}
              className={authMode === 'register' ? 'active' : ''}
              onClick={() => switchAuthMode('register')}
            >
              Register
            </button>
          </div>

          <form className="auth-form" onSubmit={handleAuthSubmit}>
            {authMode === 'register' && (
              <label>
                Name
                <input
                  type="text"
                  name="name"
                  autoComplete="name"
                  placeholder="Your name"
                  value={authForm.name}
                  onChange={handleAuthChange}
                  required
                />
              </label>
            )}
            <label>
              Email address
              <input
                type="email"
                name="email"
                autoComplete="email"
                placeholder="you@example.com"
                value={authForm.email}
                onChange={handleAuthChange}
                required
              />
            </label>
            <label>
              Password
              <input
                type="password"
                name="password"
                autoComplete={authMode === 'login' ? 'current-password' : 'new-password'}
                placeholder="At least 6 characters"
                value={authForm.password}
                onChange={handleAuthChange}
                minLength={6}
                required
              />
              <span className="auth-hint">Use at least 6 characters.</span>
            </label>

            {authError && <p className="auth-message error" role="alert">{authError}</p>}
            {authSuccess && <p className="auth-message success" role="status">{authSuccess}</p>}

            <button className="auth-submit" type="submit" disabled={authSubmitting}>
              {authSubmitting
                ? 'Please wait…'
                : authMode === 'login' ? 'Sign in' : 'Create account'}
            </button>
          </form>
        </div>
      </section>
      )}

      <main className="workspace-content">
      {activePage === 'overview' && (
        <section className="overview-page">
          <div className="welcome-panel">
            <div>
              <span className="section-kicker">LIVE OPERATIONS</span>
              <h2>{currentUser?.name ? `Welcome back, ${currentUser.name}` : 'Your incident overview'}</h2>
              <p>A clear view of current incidents and their severity across your workspace.</p>
            </div>
            <button type="button" className="primary-action" onClick={() => setActivePage('incidents')}>
              View incidents <AppIcon name="arrow" size={16} />
            </button>
          </div>

          {error && <div className="dashboard-alert" role="alert">{error}</div>}

          <div className="overview-kpis">
            <article className="overview-kpi">
              <span className="kpi-icon"><AppIcon name="incidents" /></span>
              <span className="kpi-label">Total incidents</span>
              <strong>{incidents.length}</strong>
              <small>All reported incidents</small>
            </article>
            <article className="overview-kpi">
              <span className="kpi-icon kpi-open"><span /></span>
              <span className="kpi-label">Open</span>
              <strong>{openCount}</strong>
              <small>Awaiting investigation</small>
            </article>
            <article className="overview-kpi">
              <span className="kpi-icon kpi-progress"><span /></span>
              <span className="kpi-label">In progress</span>
              <strong>{inProgressCount}</strong>
              <small>Investigating or being worked</small>
            </article>
            <article className="overview-kpi">
              <span className="kpi-icon kpi-resolved"><span /></span>
              <span className="kpi-label">Resolved</span>
              <strong>{resolvedCount}</strong>
              <small>Resolved or closed</small>
            </article>
          </div>

          <div className="overview-panels">
            <section className="overview-panel severity-panel">
              <div className="panel-heading">
                <div><h3>Severity distribution</h3><p>Current incidents by severity</p></div>
                <span className="panel-count">{incidents.length} total</span>
              </div>
              {loading ? (
                <p className="panel-state">Loading incident data…</p>
              ) : incidents.length === 0 ? (
                <p className="panel-state">No incidents yet. Severity data will appear here when incidents are reported.</p>
              ) : (
                <div className="severity-list">
                  {severitySummary.map(({ severity, count, percentage }) => (
                    <div className="severity-row" key={severity}>
                      <div className="severity-row-label"><span className={`severity-dot severity-${severity.toLowerCase()}`} />{severity}<strong>{count}</strong></div>
                      <div className="severity-track" aria-label={`${severity}: ${count} incidents`}>
                        <span className={`severity-fill severity-${severity.toLowerCase()}`} style={{ width: `${percentage}%` }} />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section className="overview-panel recent-panel">
              <div className="panel-heading">
                <div><h3>Recent incidents</h3><p>Latest activity from your workspace</p></div>
                <button type="button" className="text-action" onClick={() => setActivePage('incidents')}>View all <AppIcon name="arrow" size={15} /></button>
              </div>
              {loading ? (
                <p className="panel-state">Loading recent incidents…</p>
              ) : recentIncidents.length === 0 ? (
                <p className="panel-state">There are no incidents to show yet.</p>
              ) : (
                <div className="recent-list">
                  {recentIncidents.map((incident) => (
                    <button type="button" className="recent-row" key={incident._id} onClick={() => setActivePage('incidents')}>
                      <span className={`recent-severity severity-${(incident.severity || 'medium').toLowerCase()}`} />
                      <span className="recent-copy"><strong>{incident.title}</strong><small>{incident.service} · {incident.createdAt ? new Date(incident.createdAt).toLocaleDateString() : 'Date unavailable'}</small></span>
                      <span className={`status-pill status-${(incident.status || 'open').toLowerCase().replaceAll(' ', '-')}`}>{incident.status}</span>
                    </button>
                  ))}
                </div>
              )}
            </section>
          </div>
        </section>
      )}

      {activePage === 'settings' && (
        <section className="settings-page">
          <div className="page-intro"><span className="section-kicker">ACCOUNT</span><h2>Profile settings</h2><p>Account details returned by your IncidentDesk login.</p></div>
          <div className="overview-panel settings-card">
            <div className="settings-field"><span>Name</span><strong>{currentUser?.name || 'Profile unavailable'}</strong></div>
            <div className="settings-field"><span>Email</span><strong>{currentUser?.email || 'Profile unavailable'}</strong></div>
            <div className="settings-field"><span>Role</span><strong>{currentUser?.role || 'Profile unavailable'}</strong></div>
          </div>
        </section>
      )}

      {activePage === 'incidents' && (
      <main className="dashboard">

        <div className="incidents-page-heading">
          <div>
            <span className="section-kicker">INCIDENT OPERATIONS</span>
            <h2>All incidents</h2>
            <p>Search, triage, and manage incidents across your services.</p>
          </div>
          <button type="button" className="primary-action" onClick={openCreateIncident}>
            Create incident
          </button>
        </div>

        <div className="stats-grid">
  <div className="stat-card blue">
    <p>Total Incidents</p>
    <h2>{incidents.length}</h2>
  </div>

  <div className="stat-card orange">
    <p>Open</p>
    <h2>{openCount}</h2>
  </div>

  <div className="stat-card purple">
    <p>In Progress</p>
    <h2>{inProgressCount}</h2>
  </div>

  <div className="stat-card green">
    <p>Resolved</p>
    <h2>{resolvedCount}</h2>
  </div>
</div>

        
<section className="incidents-section">

  <div className="dashboard-heading">
    <h2>All Incidents</h2>
    <span>Total: {incidents.length}</span>
  </div>

  {/* Search and Filters */}
  <div className="filters">
    <input
      type="text"
      placeholder="Search incidents..."
      value={searchTerm}
      onChange={(e) => setSearchTerm(e.target.value)}
    />

    <select
      value={severityFilter}
      onChange={(e) => setSeverityFilter(e.target.value)}
    >
      <option value="All">All Severities</option>
      <option value="Critical">Critical</option>
      <option value="High">High</option>
      <option value="Medium">Medium</option>
      <option value="Low">Low</option>
    </select>

    <select
      value={statusFilter}
      onChange={(e) => setStatusFilter(e.target.value)}
    >
      <option value="All">All Statuses</option>
      <option value="Open">Open</option>
      <option value="Investigating">Investigating</option>
      <option value="In Progress">In Progress</option>
      <option value="Resolved">Resolved</option>
      <option value="Closed">Closed</option>
    </select>

    <button
      type="button"
      onClick={() => {
        setSearchTerm('')
        setSeverityFilter('All')
        setStatusFilter('All')
      }}
    >
      Reset
    </button>
  </div>

  {loading && <p>Loading incidents...</p>}
  {error && <p className="dashboard-alert" role="alert">{error}</p>}

  {!loading && filteredIncidents.length === 0 && (
    <div className="incident-empty-state">
      <strong>{incidents.length === 0 ? 'No incidents yet' : 'No incidents match these filters'}</strong>
      <p>{incidents.length === 0 ? 'Create an incident to start tracking service issues.' : 'Try a different search or reset your filters.'}</p>
      {incidents.length === 0 && <button type="button" className="primary-action" onClick={openCreateIncident}>Create incident</button>}
    </div>
  )}

  {!loading && filteredIncidents.length > 0 && (
    <div className="incident-table-wrap">
      <table className="incident-table">
        <thead>
          <tr><th scope="col">Incident</th><th scope="col">Service</th><th scope="col">Severity</th><th scope="col">Status</th><th scope="col">Assignee</th><th scope="col">Reported</th><th scope="col">Actions</th></tr>
        </thead>
        <tbody>
          {filteredIncidents.map((incident) => (
            <tr key={incident._id}>
              <td className="incident-title-cell"><strong>{incident.title}</strong><span>{incident.description}</span></td>
              <td>{incident.service || '—'}</td>
              <td><span className={`incident-badge severity-${toClassToken(incident.severity)}`}>{incident.severity}</span></td>
              <td>
                <label className="sr-only" htmlFor={`status-${incident._id}`}>Status for {incident.title}</label>
                <select className={`incident-status-select status-${toClassToken(incident.status)}`} id={`status-${incident._id}`} value={incident.status} disabled={updatingStatusId === incident._id} onChange={(e) => updateStatus(incident._id, e.target.value)}>
                  <option value="Open">Open</option><option value="Investigating">Investigating</option><option value="In Progress">In Progress</option><option value="Resolved">Resolved</option><option value="Closed">Closed</option>
                </select>
              </td>
              <td>{incident.assignedTo || 'Unassigned'}</td>
              <td>{formatIncidentDate(incident.createdAt || incident.updatedAt)}</td>
              <td><div className="incident-row-actions"><button type="button" className="incident-action-button" onClick={() => startEdit(incident)} aria-label={`Edit ${incident.title}`}>Edit</button><button type="button" className="incident-action-button danger" onClick={() => setDeleteTarget(incident)} aria-label={`Delete ${incident.title}`}>Delete</button></div></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )}

</section>

{incidentDialog && (
  <div className="incident-modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) closeIncidentDialog() }}>
    <section className="incident-modal" role="dialog" aria-modal="true" aria-labelledby="incident-modal-title">
      <div className="incident-modal-heading"><div><span className="section-kicker">INCIDENT OPERATIONS</span><h2 id="incident-modal-title">{incidentDialog === 'create' ? 'Create incident' : 'Edit incident'}</h2></div><button type="button" className="incident-modal-close" onClick={closeIncidentDialog} aria-label="Close dialog">×</button></div>
      <form className="incident-modal-form" onSubmit={incidentDialog === 'create' ? handleSubmit : handleEditSubmit}>
        <label>Title<input name="title" value={incidentDialog === 'create' ? form.title : editForm.title} onChange={incidentDialog === 'create' ? handleChange : handleEditChange} required maxLength={120} /></label>
        <label>Description<textarea name="description" value={incidentDialog === 'create' ? form.description : editForm.description} onChange={incidentDialog === 'create' ? handleChange : handleEditChange} required rows={4} /></label>
        <div className="incident-modal-fields">
          <label>Service<select name="service" value={incidentDialog === 'create' ? form.service : editForm.service} onChange={incidentDialog === 'create' ? handleChange : handleEditChange}><option value="API">API</option><option value="Database">Database</option><option value="Server">Server</option><option value="Network">Network</option></select></label>
          <label>Severity<select name="severity" value={incidentDialog === 'create' ? form.severity : editForm.severity} onChange={incidentDialog === 'create' ? handleChange : handleEditChange}><option value="Low">Low</option><option value="Medium">Medium</option><option value="High">High</option><option value="Critical">Critical</option></select></label>
        </div>
        {error && <p className="dashboard-alert" role="alert">{error}</p>}
        <div className="incident-modal-actions"><button type="button" className="secondary-action" onClick={closeIncidentDialog} disabled={isSavingIncident}>Cancel</button><button type="submit" className="primary-action" disabled={isSavingIncident}>{isSavingIncident ? 'Saving…' : incidentDialog === 'create' ? 'Create incident' : 'Save changes'}</button></div>
      </form>
    </section>
  </div>
)}

{deleteTarget && (
  <div className="incident-modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget && !deletingIncidentId) setDeleteTarget(null) }}>
    <section className="incident-modal incident-confirm-dialog" role="alertdialog" aria-modal="true" aria-labelledby="delete-dialog-title" aria-describedby="delete-dialog-description">
      <span className="section-kicker">CONFIRM DELETION</span><h2 id="delete-dialog-title">Delete this incident?</h2><p id="delete-dialog-description">“{deleteTarget.title}” will be permanently removed.</p>
      {error && <p className="dashboard-alert" role="alert">{error}</p>}
      <div className="incident-modal-actions"><button type="button" className="secondary-action" onClick={() => setDeleteTarget(null)} disabled={Boolean(deletingIncidentId)}>Cancel</button><button type="button" className="danger-action" onClick={() => deleteIncident(deleteTarget._id)} disabled={Boolean(deletingIncidentId)}>{deletingIncidentId ? 'Deleting…' : 'Delete incident'}</button></div>
    </section>
  </div>
)}


      </main>
      )}
      </main>
      </div>
    </div>
  )
}

export default App