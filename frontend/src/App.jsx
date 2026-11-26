import { useCallback, useEffect, useState } from 'react'
import './App.css'
import { AIAnalyst, AnomalyDetectionModule, ChartBuilder, ForecastingModule, ReportsModule } from './analytics'

const configuredApiUrl = (import.meta.env.VITE_API_URL || 'http://localhost:5000').replace(/\/+$/, '')
const API_ROOT = configuredApiUrl.endsWith('/api/auth') ? configuredApiUrl.slice(0, -9) : configuredApiUrl
const API_URL = `${API_ROOT}/api/auth`
const DATASETS_URL = `${API_ROOT}/api/datasets`

const icons = {
  arrow: 'M5 12h14M13 6l6 6-6 6', chart: 'M4 19V5m0 14h16M8 16v-4m4 4V8m4 8v-7', check: 'm5 12 4 4L19 6', chevron: 'm7 10 5 5 5-5', grid: 'M4 4h6v6H4zm10 0h6v6h-6zM4 14h6v6H4zm10 0h6v6h-6z', lock: 'M6 10h12v10H6zM8 10V7a4 4 0 0 1 8 0v3', mail: 'M4 6h16v12H4zM4 7l8 6 8-6', moon: 'M20 15.5A8.5 8.5 0 0 1 8.5 4 8.5 8.5 0 1 0 20 15.5z', plus: 'M12 5v14M5 12h14', shield: 'M12 3 19 6v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6zM9 12l2 2 4-4', spark: 'm12 3 1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z', sun: 'M12 3v2m0 14v2M3 12h2m14 0h2M5.6 5.6 7 7m10 10 1.4 1.4M18.4 5.6 17 7M7 17l-1.4 1.4M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0z', user: 'M20 21a8 8 0 0 0-16 0M12 13a4 4 0 1 0 0-8 4 4 0 0 0 0 8z',
}

function Icon({ name, size = 18, strokeWidth = 1.8 }) {
  return <svg className="icon" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={icons[name]} /></svg>
}

function Brand({ compact = false, onClick }) {
  return <button className={`brand-lockup ${compact ? 'brand-compact' : ''}`} onClick={onClick} type="button"><img src="/insightflow-logo.png" alt="Insight AI Flow" />{compact && <span>Insight<span>Flow</span><small>AI</small></span>}</button>
}

function ThemeToggle({ theme, onToggle }) {
  return <button className="theme-toggle" type="button" onClick={onToggle} aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}><span className={theme === 'light' ? 'active' : ''}><Icon name="sun" size={15} /></span><span className={theme === 'dark' ? 'active' : ''}><Icon name="moon" size={15} /></span></button>
}

function Navbar({ user, theme, onToggleTheme, onNavigate, onLogout }) {
  return <header className="topbar"><Brand compact onClick={() => onNavigate('home')} /><nav className="nav-links" aria-label="Primary navigation"><button type="button" onClick={() => onNavigate('home')}>Product</button><button type="button" onClick={() => document.getElementById('how-it-works')?.scrollIntoView({ behavior: 'smooth' })}>How it works</button><button type="button" onClick={() => document.getElementById('signals')?.scrollIntoView({ behavior: 'smooth' })}>Signals</button></nav><div className="nav-actions"><ThemeToggle theme={theme} onToggle={onToggleTheme} />{user ? <><button className="user-chip" type="button" onClick={() => onNavigate('dashboard')}><span>{user.name?.slice(0, 1).toUpperCase()}</span>{user.name?.split(' ')[0]}</button><button className="nav-logout" type="button" onClick={onLogout}>Log out</button></> : <><button className="nav-login" type="button" onClick={() => onNavigate('auth')}>Sign in</button><button className="button button-small" type="button" onClick={() => onNavigate('auth')}>Start free <Icon name="arrow" size={15} /></button></>}</div></header>
}

function WelcomeScreen({ onEnter }) {
  return <main className="welcome-screen" onClick={onEnter}><div className="welcome-grid" /><div className="welcome-aurora aurora-one" /><div className="welcome-aurora aurora-two" /><div className="welcome-content"><div className="welcome-eyebrow"><span className="live-dot" /> Intelligence, in motion</div><button className="welcome-logo-wrap" type="button" onClick={onEnter} aria-label="Enter InsightFlow-AI"><span className="logo-halo" /><img src="/insightflow-logo.png" alt="Insight AI Flow logo" /></button><p className="welcome-caption">Make your next move with clarity.</p><div className="enter-prompt"><span>Click to enter</span><Icon name="arrow" size={16} /></div></div><div className="welcome-footer"><span>INSIGHTFLOW-AI</span><span>EST. 2025</span></div></main>
}

function HomePage({ user, theme, onToggleTheme, onNavigate, onLogout }) {
  return <div className="page-shell"><Navbar user={user} theme={theme} onToggleTheme={onToggleTheme} onNavigate={onNavigate} onLogout={onLogout} /><main><section className="hero-section"><div className="hero-copy"><div className="eyebrow"><span className="eyebrow-line" /> The operating system for better decisions</div><h1>Turn every signal<br /><em>into momentum.</em></h1><p className="hero-description">InsightFlow-AI brings your scattered data into focus, then shows you exactly where to move next.</p><div className="hero-actions"><button className="button button-primary" type="button" onClick={() => onNavigate(user ? 'dashboard' : 'auth')}>Explore your flow <Icon name="arrow" size={17} /></button><button className="text-button" type="button" onClick={() => document.getElementById('how-it-works')?.scrollIntoView({ behavior: 'smooth' })}>See how it works <span>â†“</span></button></div><div className="hero-note"><span className="avatar-stack"><i>J</i><i>M</i><i>A</i></span><span>Trusted by 2,400+ clarity-seekers</span></div></div><div className="hero-visual" aria-label="InsightFlow analytics preview"><div className="visual-orbit orbit-a" /><div className="visual-orbit orbit-b" /><div className="float-card float-card-top"><span className="float-icon"><Icon name="spark" size={16} /></span><div><small>Signal strength</small><strong>+28.4%</strong></div><span className="up-mark">â†—</span></div><div className="dashboard-preview"><div className="preview-top"><span className="preview-kicker">YOUR FLOW <b>â— LIVE</b></span><span className="preview-dots">â€¢â€¢â€¢</span></div><div className="preview-heading"><div><small>Good morning, Alex</small><h3>Your clarity score</h3></div><strong>86<span>/100</span></strong></div><div className="chart-area"><div className="chart-grid"><i /><i /><i /><i /></div><svg viewBox="0 0 420 150" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="lineGradient" x1="0" x2="1"><stop offset="0" stopColor="#9c5dff" /><stop offset="1" stopColor="#ff68d5" /></linearGradient><linearGradient id="areaGradient" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#b46fff" stopOpacity=".32" /><stop offset="1" stopColor="#b46fff" stopOpacity="0" /></linearGradient></defs><path className="chart-fill" d="M0 124 C38 119 48 95 78 103S122 116 148 76 192 83 220 64 252 76 278 48 327 42 355 33 393 47 420 17 V150 H0Z" fill="url(#areaGradient)" /><path className="chart-line" d="M0 124 C38 119 48 95 78 103S122 116 148 76 192 83 220 64 252 76 278 48 327 42 355 33 393 47 420 17" fill="none" stroke="url(#lineGradient)" strokeWidth="3" strokeLinecap="round" /></svg></div><div className="preview-legend"><span><i className="legend-purple" /> Focus</span><span><i className="legend-pink" /> Momentum</span><span>Last 30 days <Icon name="chevron" size={13} /></span></div></div><div className="float-card float-card-bottom"><span className="signal-ring"><Icon name="check" size={15} /></span><div><small>Next best action</small><strong>Review Q3 growth</strong></div></div></div></section><section className="metric-strip"><div><strong>01</strong><span>Capture</span><p>Bring every signal into one calm place.</p></div><div><strong>02</strong><span>Connect</span><p>See the patterns hiding in plain sight.</p></div><div><strong>03</strong><span>Move</span><p>Turn insights into your next right action.</p></div></section><section className="story-section" id="how-it-works"><div className="section-label">A clearer way forward</div><div className="story-heading"><h2>Your data is talking.<br /><em>We help you listen.</em></h2><p>InsightFlow-AI is the quiet layer between information overload and confident action. Built for teams who want less dashboard, more direction.</p></div><div className="feature-grid" id="signals"><article><span className="feature-number">01</span><Icon name="grid" size={27} /><h3>One source of truth</h3><p>Connect the tools you already use and make the full picture visible without the busywork.</p><a href="#signals">Explore capture <Icon name="arrow" size={14} /></a></article><article><span className="feature-number">02</span><Icon name="chart" size={27} /><h3>Signals, not noise</h3><p>AI surfaces the changes that matter, so your team can spend its energy on what comes next.</p><a href="#signals">Explore signals <Icon name="arrow" size={14} /></a></article><article><span className="feature-number">03</span><Icon name="spark" size={27} /><h3>Momentum by design</h3><p>Move from knowing to doing with clear recommendations and a rhythm that keeps you moving.</p><a href="#signals">Explore momentum <Icon name="arrow" size={14} /></a></article></div></section><section className="cta-section"><div className="cta-glow" /><div className="section-label">Your next chapter</div><h2>Clarity is a<br /><em>competitive edge.</em></h2><button className="button button-primary" type="button" onClick={() => onNavigate(user ? 'dashboard' : 'auth')}>Start your flow <Icon name="arrow" size={17} /></button></section></main><footer className="site-footer"><Brand compact onClick={() => onNavigate('home')} /><span>Â© 2025 InsightFlow-AI</span><span>Made for meaningful work.</span></footer></div>
}

function AuthPage({ mode, setMode, theme, onToggleTheme, onNavigate, onAuth }) {
  const [form, setForm] = useState({ name: '', email: '', password: '', confirmPassword: '' })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  function update(event) { setForm((current) => ({ ...current, [event.target.name]: event.target.value })); setError('') }
  async function submit(event) { event.preventDefault(); if (mode === 'register' && form.password !== form.confirmPassword) return setError('Passwords do not match'); setLoading(true); setError(''); try { const response = await fetch(`${API_URL}/${mode === 'register' ? 'register' : 'login'}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: form.name, email: form.email, password: form.password }) }); const data = await response.json(); if (!response.ok) throw new Error(data.message || 'Something went wrong'); localStorage.setItem('insightflow_token', data.token); onAuth(data.user) } catch (submitError) { setError(submitError.message || 'Unable to connect. Please try again.') } finally { setLoading(false) } }
  return <div className="auth-shell"><div className="auth-brand-panel"><button className="auth-back" type="button" onClick={() => onNavigate('home')}>â† Back to home</button><Brand onClick={() => onNavigate('home')} /><div className="auth-panel-copy"><div className="eyebrow"><span className="eyebrow-line" /> Your clearer operating system</div><h1>Make space<br />for <em>what matters.</em></h1><p>Sign in to your flow and keep the signal moving.</p><div className="auth-quote"><span>â€œ</span><p>When the noise falls away, the next move becomes obvious.</p></div></div><div className="auth-panel-foot"><span>INSIGHTFLOW-AI</span><span>01 / 02</span></div></div><div className="auth-form-panel"><div className="auth-top"><span>Already a member?</span><button type="button" onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setError('') }}>{mode === 'login' ? 'Create account' : 'Sign in'}</button><ThemeToggle theme={theme} onToggle={onToggleTheme} /></div><div className="auth-card"><div className="auth-card-heading"><span className="auth-mark"><Icon name="spark" size={17} /></span><p>{mode === 'login' ? 'Welcome back' : 'Start your flow'}</p><h2>{mode === 'login' ? 'Letâ€™s pick up where you left off.' : 'A clearer way to work starts here.'}</h2><span>{mode === 'login' ? 'Your best work is waiting.' : 'Join thousands building with more clarity.'}</span></div><form onSubmit={submit} noValidate>{mode === 'register' && <label><span>Full name</span><div className="input-wrap"><Icon name="user" size={17} /><input name="name" type="text" value={form.name} onChange={update} placeholder="Alex Morgan" required minLength="2" /></div></label>}<label><span>Email address</span><div className="input-wrap"><Icon name="mail" size={17} /><input name="email" type="email" value={form.email} onChange={update} placeholder="you@company.com" required /></div></label><label><span>Password</span><div className="input-wrap"><Icon name="lock" size={17} /><input name="password" type="password" value={form.password} onChange={update} placeholder="8+ characters" required minLength="8" /></div></label>{mode === 'register' && <label><span>Confirm password</span><div className="input-wrap"><Icon name="lock" size={17} /><input name="confirmPassword" type="password" value={form.confirmPassword} onChange={update} placeholder="Repeat your password" required /></div></label>}{error && <div className="form-error" role="alert">{error}</div>}<button className="button button-primary auth-submit" disabled={loading} type="submit">{loading ? 'Opening your flowâ€¦' : mode === 'login' ? 'Sign in to InsightFlow' : 'Create my account'}<Icon name="arrow" size={17} /></button></form><div className="auth-secure"><Icon name="shield" size={15} /> Your data is encrypted and never sold.</div></div><div className="auth-bottom">By continuing, you agree to our <a href="#terms">Terms</a> and <a href="#privacy">Privacy Policy</a></div></div></div>
}

function formatFileSize(bytes) {
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

function formatDatasetDate(value) {
  return new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', year: 'numeric' }).format(new Date(value))
}

function DatasetManagement({ onLogout, onOpenProfile }) {
  const token = localStorage.getItem('insightflow_token')
  const [datasets, setDatasets] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [uploading, setUploading] = useState(false)
  const [uploadMessage, setUploadMessage] = useState('')
  const [selectedDataset, setSelectedDataset] = useState(null)
  const [previewLoading, setPreviewLoading] = useState(false)
  const [previewError, setPreviewError] = useState('')
  const [deleteId, setDeleteId] = useState('')
  const [worksheetDataset, setWorksheetDataset] = useState(null)
  const [worksheetName, setWorksheetName] = useState('')
  const [worksheetSaving, setWorksheetSaving] = useState(false)
  const [downloadingId, setDownloadingId] = useState('')

  const readResponse = useCallback(async (response) => {
    const data = await response.json().catch(() => ({}))
    if (response.status === 401) { onLogout(); throw new Error('Your session has expired. Please sign in again.') }
    if (!response.ok) throw new Error(data.message || 'Something went wrong')
    return data
  }, [onLogout])

  async function loadDatasets() {
    setLoading(true)
    setError('')
    try {
      const response = await fetch(DATASETS_URL, { headers: { Authorization: `Bearer ${token}` } })
      const data = await readResponse(response)
      setDatasets(data.datasets || [])
    } catch (loadError) {
      setError(loadError.message || 'Unable to load your datasets')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    let cancelled = false
    async function initialLoad() {
      setLoading(true)
      setError('')
      try {
        const response = await fetch(DATASETS_URL, { headers: { Authorization: `Bearer ${token}` } })
        const data = await readResponse(response)
        if (!cancelled) setDatasets(data.datasets || [])
      } catch (loadError) {
        if (!cancelled) setError(loadError.message || 'Unable to load your datasets')
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    initialLoad()
    return () => { cancelled = true }
  }, [readResponse, token])

  async function uploadFile(event) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    setUploadMessage('')
    setError('')
    if (!['.csv', '.xlsx', '.xls'].some((extension) => file.name.toLowerCase().endsWith(extension))) return setError('Only CSV, XLSX and XLS files can be uploaded.')
    if (file.size > 25 * 1024 * 1024) return setError('CSV files must be 25 MB or smaller.')
    setUploading(true)
    try {
      const formData = new FormData()
      formData.append('file', file)
      const response = await fetch(DATASETS_URL, { method: 'POST', headers: { Authorization: `Bearer ${token}` }, body: formData })
      const data = await readResponse(response)
      setDatasets((current) => [data.dataset, ...current])
      if (data.requiresWorksheetSelection) {
        setWorksheetDataset(data.dataset)
        setWorksheetName(data.dataset.worksheets?.[0] || '')
        setUploadMessage(`${file.name} uploaded. Select a worksheet to finish setup.`)
      } else setUploadMessage(`${file.name} is ready to explore.`)
    } catch (uploadError) {
      setError(uploadError.message || 'Unable to upload this dataset')
    } finally {
      setUploading(false)
    }
  }

  async function openPreview(dataset) {
    setSelectedDataset(dataset)
    setPreviewLoading(true)
    setPreviewError('')
    try {
      const response = await fetch(`${DATASETS_URL}/${dataset.id}/preview`, { headers: { Authorization: `Bearer ${token}` } })
      const data = await readResponse(response)
      setSelectedDataset(data.dataset)
    } catch (previewLoadError) {
      setPreviewError(previewLoadError.message || 'Unable to load this preview')
    } finally {
      setPreviewLoading(false)
    }
  }

  async function removeDataset(dataset) {
    if (!window.confirm(`Delete ${dataset.name}? This cannot be undone.`)) return
    setDeleteId(dataset.id)
    setError('')
    try {
      const response = await fetch(`${DATASETS_URL}/${dataset.id}`, { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } })
      await readResponse(response)
      setDatasets((current) => current.filter((item) => item.id !== dataset.id))
      if (selectedDataset?.id === dataset.id) setSelectedDataset(null)
      setUploadMessage(`${dataset.name} was deleted.`)
    } catch (deleteError) {
      setError(deleteError.message || 'Unable to delete this dataset')
    } finally {
      setDeleteId('')
    }
  }

  async function chooseWorksheet() {
    if (!worksheetDataset || !worksheetName) return
    setWorksheetSaving(true)
    setError('')
    try {
      const response = await fetch(`${DATASETS_URL}/${worksheetDataset.id}/worksheet`, { method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ worksheet: worksheetName }) })
      const data = await readResponse(response)
      setDatasets((current) => current.map((dataset) => dataset.id === data.dataset.id ? data.dataset : dataset))
      setWorksheetDataset(null)
      setUploadMessage(`${data.dataset.name} is ready to explore.`)
    } catch (worksheetError) {
      setError(worksheetError.message || 'Unable to process this worksheet')
    } finally {
      setWorksheetSaving(false)
    }
  }

  async function downloadDataset(dataset) {
    setDownloadingId(dataset.id)
    setError('')
    try {
      const response = await fetch(`${API_ROOT}${dataset.downloadUrl}`, { headers: { Authorization: `Bearer ${token}` } })
      if (response.status === 401) { onLogout(); throw new Error('Your session has expired. Please sign in again.') }
      if (!response.ok) { const data = await response.json().catch(() => ({})); throw new Error(data.message || 'Unable to download this dataset') }
      const blobUrl = URL.createObjectURL(await response.blob())
      const link = document.createElement('a')
      link.href = blobUrl
      link.download = dataset.name
      document.body.appendChild(link)
      link.click()
      link.remove()
      URL.revokeObjectURL(blobUrl)
    } catch (downloadError) {
      setError(downloadError.message || 'Unable to download this dataset')
    } finally {
      setDownloadingId('')
    }
  }

  return <section className="dataset-page">
    <div className="dataset-heading"><div><div className="eyebrow"><span className="eyebrow-line" /> Private data library</div><h1>Datasets<span>.</span></h1><p>Bring your CSVs and Excel files into one calm, secure place. Preview the signal before you decide what comes next.</p></div><label className={`button button-primary dataset-upload-button ${uploading ? 'is-loading' : ''}`}><Icon name="plus" size={17} /> {uploading ? 'Uploading…' : 'Upload dataset'}<input id="dataset-upload-input" type="file" accept=".csv,.xlsx,.xls,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel" onChange={uploadFile} disabled={uploading} /></label></div>
    {(error || uploadMessage) && <div className={`dataset-notice ${error ? 'dataset-notice-error' : 'dataset-notice-success'}`} role="status"><Icon name={error ? 'shield' : 'check'} size={15} /><span>{error || uploadMessage}</span><button type="button" onClick={() => { setError(''); setUploadMessage('') }} aria-label="Dismiss notification">×</button></div>}
    <div className="dataset-stat-grid"><div className="dataset-stat-card"><span className="panel-kicker">TOTAL DATASETS</span><strong>{loading ? '—' : datasets.length}</strong><small>In your private library</small></div><div className="dataset-stat-card"><span className="panel-kicker">ROWS INGESTED</span><strong>{loading ? '—' : datasets.reduce((total, dataset) => total + dataset.rowCount, 0).toLocaleString()}</strong><small>Across all uploaded files</small></div><div className="dataset-stat-card dataset-stat-highlight"><span className="panel-kicker">SUPPORTED FORMAT</span><strong>CSV · XLSX · XLS</strong><small>Up to 25 MB per file</small></div></div>
    <div className="dataset-upload-panel dashboard-panel"><div><span className="panel-kicker">ADD A NEW SOURCE</span><h2>Start with the raw signal</h2><p>Upload CSV, XLSX or XLS files up to 25 MB. Excel uploads keep every worksheet available for selection and the original file private to your account.</p></div><label className="dataset-dropzone"><span className="dataset-drop-icon"><Icon name="grid" size={22} /></span><strong>{uploading ? 'Reading your file…' : 'Choose a CSV or Excel file'}</strong><small>{uploading ? 'This should only take a moment.' : 'Supported formats: CSV · XLSX · XLS'}</small><input type="file" accept=".csv,.xlsx,.xls,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel" onChange={uploadFile} disabled={uploading} /></label></div>
    <div className="dataset-list-panel dashboard-panel"><div className="panel-heading"><div><span className="panel-kicker">YOUR LIBRARY</span><h2>Uploaded datasets</h2></div><span className="source-count">{loading ? 'Loading…' : `${datasets.length} ${datasets.length === 1 ? 'file' : 'files'}`}</span></div>{loading ? <div className="dataset-state"><span className="dataset-loader" /><strong>Loading your library</strong><p>Checking the datasets attached to your account.</p></div> : error && datasets.length === 0 ? <div className="dataset-state"><span className="dataset-state-icon"><Icon name="shield" size={22} /></span><strong>We couldn’t load your library</strong><p>{error}</p><button className="button button-soft" type="button" onClick={loadDatasets}>Try again</button></div> : datasets.length === 0 ? <div className="dataset-state"><span className="dataset-state-icon"><Icon name="grid" size={22} /></span><strong>Your library is ready for its first signal</strong><p>Upload a CSV or Excel file above to see its worksheets, columns and preview here.</p></div> : <div className="dataset-table-wrap"><table className="dataset-table"><thead><tr><th>Dataset</th><th>Shape</th><th>Size</th><th>Added</th><th><span className="sr-only">Actions</span></th></tr></thead><tbody>{datasets.map((dataset) => <tr key={dataset.id}><td><div className="dataset-name-cell"><span className="dataset-file-icon">{dataset.format?.toUpperCase() || 'CSV'}</span><div><strong>{dataset.name}</strong><small>{dataset.status === 'pending' ? `${dataset.worksheets.length} worksheets · selection needed` : `${dataset.worksheetName ? `${dataset.worksheetName} · ` : ''}${dataset.columns.slice(0, 3).join(' · ')}${dataset.columns.length > 3 ? ' …' : ''}`}</small></div></div></td><td><strong>{dataset.status === 'pending' ? '—' : dataset.rowCount.toLocaleString()}</strong><small>{dataset.status === 'pending' ? 'Select a worksheet' : `${dataset.columnCount} columns`}</small></td><td>{formatFileSize(dataset.size)}</td><td>{formatDatasetDate(dataset.createdAt)}</td><td><div className="dataset-actions">{dataset.status === 'pending' ? <button className="table-action" type="button" onClick={() => { setWorksheetDataset(dataset); setWorksheetName(dataset.worksheets?.[0] || '') }}>Choose sheet</button> : <><button className="table-action" type="button" onClick={() => openPreview(dataset)}>Preview</button><button className="table-action" type="button" onClick={() => onOpenProfile(dataset)}>Profile</button><button className="table-action" type="button" onClick={() => downloadDataset(dataset)} disabled={downloadingId === dataset.id}>{downloadingId === dataset.id ? 'Downloading…' : 'Download'}</button></>}<button className="table-action danger" type="button" onClick={() => removeDataset(dataset)} disabled={deleteId === dataset.id}>{deleteId === dataset.id ? 'Deleting…' : 'Delete'}</button></div></td></tr>)}</tbody></table></div>}</div>
    {worksheetDataset && <div className="preview-overlay" role="presentation"><section className="preview-dialog worksheet-dialog" role="dialog" aria-modal="true" aria-labelledby="worksheet-title"><div className="preview-dialog-head"><div><span className="panel-kicker">EXCEL WORKSHEET</span><h2 id="worksheet-title">Choose a worksheet</h2><p>{worksheetDataset.name} · {worksheetDataset.worksheets.length} available</p></div><button className="preview-close" type="button" onClick={() => setWorksheetDataset(null)} aria-label="Close worksheet selection">×</button></div><div className="worksheet-picker"><label htmlFor="worksheet-select">Worksheet</label><select id="worksheet-select" value={worksheetName} onChange={(event) => setWorksheetName(event.target.value)}>{worksheetDataset.worksheets.map((worksheet) => <option key={worksheet} value={worksheet}>{worksheet}</option>)}</select><p>We’ll validate the header row and show the first 10 rows after selection.</p><button className="button button-primary" type="button" onClick={chooseWorksheet} disabled={!worksheetName || worksheetSaving}>{worksheetSaving ? 'Processing worksheet…' : 'Use this worksheet'} <Icon name="arrow" size={15} /></button></div></section></div>}
    {selectedDataset && <div className="preview-overlay" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setSelectedDataset(null) }}><section className="preview-dialog" role="dialog" aria-modal="true" aria-labelledby="preview-title"><div className="preview-dialog-head"><div><span className="panel-kicker">DATASET PREVIEW · {selectedDataset.format?.toUpperCase() || 'CSV'}</span><h2 id="preview-title">{selectedDataset.name}</h2><p>{selectedDataset.rowCount.toLocaleString()} rows · {selectedDataset.columnCount} columns · {formatFileSize(selectedDataset.size)}{selectedDataset.worksheetName ? ` · ${selectedDataset.worksheetName}` : ''}</p></div><button className="preview-close" type="button" onClick={() => setSelectedDataset(null)} aria-label="Close preview">×</button></div>{previewLoading ? <div className="dataset-state preview-state"><span className="dataset-loader" /><strong>Preparing preview</strong><p>Loading the first 10 rows.</p></div> : previewError ? <div className="dataset-state preview-state"><span className="dataset-state-icon"><Icon name="shield" size={22} /></span><strong>Preview unavailable</strong><p>{previewError}</p></div> : <div className="preview-table-wrap"><table className="preview-table"><thead><tr>{selectedDataset.columns.map((column) => <th key={column}>{column}</th>)}</tr></thead><tbody>{selectedDataset.preview?.length ? selectedDataset.preview.map((row, rowIndex) => <tr key={`row-${rowIndex}`}>{selectedDataset.columns.map((column, columnIndex) => <td key={`${column}-${columnIndex}`}>{row[columnIndex] || '—'}</td>)}</tr>) : <tr><td colSpan={selectedDataset.columns.length} className="preview-empty">This dataset has a header row but no data rows yet.</td></tr>}</tbody></table></div>}</section></div>}
  </section>
}

function formatProfileValue(value) {
  if (value === null || value === undefined) return '—'
  return typeof value === 'number' ? value.toLocaleString(undefined, { maximumFractionDigits: 3 }) : value
}

function useCleaningReview(configuration) {
  const signature = JSON.stringify(configuration)
  const [preview, setPreview] = useState(null)
  const [previewSignature, setPreviewSignature] = useState('')
  const [confirmed, setConfirmed] = useState(false)
  const previewIsCurrent = Boolean(preview && previewSignature === signature)

  const savePreview = useCallback((value) => {
    setPreview(value)
    setPreviewSignature(signature)
    setConfirmed(false)
  }, [signature])

  const invalidatePreview = useCallback(() => {
    setPreview(null)
    setPreviewSignature('')
    setConfirmed(false)
  }, [])

  return { preview: previewIsCurrent ? preview : null, rawPreview: preview, setPreview, savePreview, invalidatePreview, confirmed, setConfirmed, previewIsCurrent, canApply: previewIsCurrent && confirmed }
}

function CleaningPreviewComparison({ before, after, removedIndexes = [], issueCells = [], issueCount, proposedCount, removedCount, unchangedCount }) {
  const [issueFilter, setIssueFilter] = useState('all')
  const [changedOnly, setChangedOnly] = useState(false)
  if (!before || !after) return null
  const columns = [...new Set([...(before.columns || []), ...(after.columns || [])])]
  const removed = new Set(removedIndexes)
  const pairs = []
  let proposedIndex = 0
  ;(before.rows || []).forEach((row, rowIndex) => {
    if (removed.has(rowIndex)) {
      pairs.push({ before: row, after: null, removed: true })
      return
    }
    pairs.push({ before: row, after: after.rows?.[proposedIndex] || null, removed: false })
    proposedIndex += 1
  })
  if (!removedIndexes.length) {
    pairs.splice(0, pairs.length, ...(before.rows || []).map((row, rowIndex) => ({ before: row, after: after.rows?.[rowIndex] || null, removed: false })))
  }
  const changes = pairs.reduce((result, pair) => {
    if (pair.removed) {
      result.affectedRows += 1
      columns.forEach((column) => { if (pair.before?.[before.columns.indexOf(column)] !== undefined && pair.before[before.columns.indexOf(column)] !== '') result.columns.add(column) })
      return result
    }
    let rowChanged = false
    columns.forEach((column) => {
      const beforeIndex = before.columns.indexOf(column)
      const afterIndex = after.columns.indexOf(column)
      const oldValue = beforeIndex < 0 ? '' : String(pair.before?.[beforeIndex] ?? '')
      const newValue = afterIndex < 0 ? '' : String(pair.after?.[afterIndex] ?? '')
      if (oldValue !== newValue) {
        result.changedValues += 1
        result.columns.add(column)
        rowChanged = true
      }
    })
    if (rowChanged) result.affectedRows += 1
    return result
  }, { changedValues: 0, affectedRows: 0, columns: new Set() })

  const valueFor = (row, sourceColumns, column) => {
    const index = sourceColumns.indexOf(column)
    return index < 0 ? '' : String(row?.[index] ?? '')
  }
  const issueFor = (rowIndex, column) => issueCells.find((item) => {
    const itemRow = item.rowNumber !== undefined ? item.rowNumber - 2 : item.rowIndex
    return itemRow === rowIndex && item.column === column && (issueFilter === 'all' || item.type === issueFilter)
  }) || (() => {
    const pair = pairs[rowIndex]
    if (pair?.removed && (issueFilter === 'all' || issueFilter === 'duplicate')) return { type: 'duplicate', reason: 'Duplicate record — Needs Attention' }
    if (pair && valueFor(pair.before, before.columns, column) === '' && (issueFilter === 'all' || issueFilter === 'missing')) return { type: 'missing', reason: 'Missing Value — Needs Attention' }
    if (pair && changed(pair, column) && (issueFilter === 'all' || issueFilter === 'source-change')) return { type: 'source-change', reason: 'Original value changes in prepared preview' }
    return null
  })()
  const changed = (pair, column) => !pair.removed && valueFor(pair.before, before.columns, column) !== valueFor(pair.after, after.columns, column)
  const proposed = (pair, column) => changed(pair, column)
  const visiblePair = (pair, rowIndex) => !changedOnly || pair.removed || columns.some((column) => changed(pair, column) || issueFor(rowIndex, column))
  const displayValue = (value) => value === '' ? '—' : value
  const sampleIssueCount = pairs.reduce((count, pair, rowIndex) => count + columns.filter((column) => issueFor(rowIndex, column)).length, 0)
  const sampleProposedCount = pairs.reduce((count, pair) => count + columns.filter((column) => proposed(pair, column)).length, 0)
  const sampleRemovedCount = pairs.filter((pair) => pair.removed).length
  const sampleUnchangedCount = pairs.reduce((count, pair) => count + (pair.removed ? 0 : columns.filter((column) => !changed(pair, column) && !issueFor(pairs.indexOf(pair), column)).length), 0)
  const issueTypes = [...new Set([...issueCells.map((item) => item.type), 'missing', 'duplicate', 'source-change'].filter((type) => type && pairs.some((pair, rowIndex) => columns.some((column) => issueFor(rowIndex, column)?.type === type))))]
  const focusFirstIssue = () => {
    const first = pairs.flatMap((pair, rowIndex) => columns.map((column) => ({ rowIndex, column, issue: issueFor(rowIndex, column) }))).find((item) => item.issue)
    if (first) document.getElementById(`change-cell-original-${first.rowIndex}-${first.column}`)?.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'center' })
  }
  const cellTitle = (issue, isProposed, isChanged, removedCell) => {
    if (removedCell) return 'Record marked for removal'
    if (issue) return issue.reason || (issue.type === 'missing' ? 'Missing Value — Needs Attention' : 'Source value needs attention')
    if (isProposed) return 'Proposed value differs from the original value'
    if (isChanged) return 'Changed in prepared preview'
    return undefined
  }

  return <div className="cleaning-comparison" data-changed-values={changes.changedValues} data-affected-rows={changes.affectedRows} data-affected-columns={changes.columns.size}>
    <div className="change-preview-toolbar"><div className="change-preview-legend" aria-label="Change highlight legend"><span className="change-legend-item"><i className="change-swatch change-swatch-issue" /> RED <small>original issue</small></span><span className="change-legend-item"><i className="change-swatch change-swatch-proposed" /> GREEN <small>proposed change</small></span><span className="change-legend-item"><i className="change-swatch change-swatch-normal" /> NORMAL <small>unchanged</small></span></div><div className="change-preview-counts"><button type="button" className="change-count change-count-issue" onClick={focusFirstIssue} disabled={!sampleIssueCount}><b>{Number(issueCount ?? sampleIssueCount).toLocaleString()}</b><span>issues</span></button><span><b>{Number(issueCount ?? sampleIssueCount).toLocaleString()}</b> cells requiring changes</span><span><b>{Number(proposedCount ?? sampleProposedCount).toLocaleString()}</b> proposed changes</span><span><b>{Number(removedCount ?? sampleRemovedCount).toLocaleString()}</b> records removed</span><span><b>{Number(unchangedCount ?? sampleUnchangedCount).toLocaleString()}</b> unchanged</span></div><div className="change-preview-controls"><label>Issue type <select value={issueFilter} onChange={(event) => setIssueFilter(event.target.value)}><option value="all">All issues</option>{issueTypes.map((type) => <option value={type} key={type}>{type.replaceAll('-', ' ')}</option>)}</select></label><label><input type="checkbox" checked={changedOnly} onChange={(event) => setChangedOnly(event.target.checked)} /> Show changed only</label><button type="button" className="text-button" onClick={() => setChangedOnly(false)}>Show all original rows</button></div></div>
    <div className="cleaning-comparison-pane"><div className="cleaning-comparison-label"><span className="panel-kicker">ORIGINAL VALUE</span><span>Source preview · row IDs are stable source positions</span></div><div className="preview-table-wrap"><table className="preview-table change-preview-table"><thead><tr><th className="change-row-id-header">Source row</th>{columns.map((column) => <th key={column}>{column}</th>)}</tr></thead><tbody>{pairs.map((pair, rowIndex) => visiblePair(pair, rowIndex) && <tr className={pair.removed ? 'cleaning-row-removed' : ''} key={`original-${rowIndex}`}><th className="change-row-id" scope="row">{rowIndex + 2}</th>{columns.map((column) => { const issue = issueFor(rowIndex, column); const isChanged = changed(pair, column); return <td key={column}><span id={`change-cell-original-${rowIndex}-${column}`} className={issue ? 'change-cell-issue' : isChanged || pair.removed ? 'change-cell-proposed' : 'change-cell-normal'} title={cellTitle(issue, false, isChanged, pair.removed)}>{issue && <span className="change-warning-icon" aria-hidden="true">⚠</span>}{displayValue(valueFor(pair.before, before.columns, column))}</span>{pair.removed && <small className="cleaning-removed-label">Removed</small>}</td> })}</tr>)}</tbody></table></div></div>
    <div className="cleaning-comparison-pane"><div className="cleaning-comparison-label"><span className="panel-kicker">PROPOSED VALUE</span><span>Prepared preview · unchanged values stay normal</span></div><div className="preview-table-wrap"><table className="preview-table change-preview-table"><thead><tr><th className="change-row-id-header">Source row</th>{columns.map((column) => <th key={column}>{column}</th>)}</tr></thead><tbody>{pairs.map((pair, rowIndex) => visiblePair(pair, rowIndex) && <tr className={pair.removed ? 'cleaning-row-removed' : ''} key={`proposed-${rowIndex}`}><th className="change-row-id" scope="row">{rowIndex + 2}</th>{columns.map((column) => { const isChanged = changed(pair, column); return <td key={column}>{pair.removed ? <span className="cleaning-removed-label">Row removed</span> : <span className={isChanged ? 'change-cell-proposed' : 'change-cell-normal'} title={cellTitle(null, isChanged, isChanged, false)}>{isChanged && <span className="change-proposed-icon" aria-hidden="true">✓</span>}{displayValue(valueFor(pair.after, after.columns, column))}</span>}</td> })}</tr>)}</tbody></table></div></div>
  </div>
}

function CleaningConfirmation({ confirmed, onChange, onConfirm, onCancel, applying }) {
  return <div className="cleaning-confirmation"><div><strong>Review before applying</strong><p>This creates a separate cleaned version. Your original uploaded file will stay unchanged.</p><label><input type="checkbox" checked={confirmed} onChange={(event) => onChange(event.target.checked)} disabled={applying} /><span>I have reviewed the preview and confirm these changes.</span></label></div><div className="cleaning-confirmation-actions"><button className="button button-soft" type="button" onClick={onCancel} disabled={applying}>Cancel</button><button className="button button-primary" type="button" onClick={onConfirm} disabled={!confirmed || applying}>{applying ? 'Applying changes…' : 'Confirm Changes'}</button></div></div>
}

function CleaningFinalResult({ result, changedValues, affectedRows, affectedColumns, operation, onView, onDownload, downloading }) {
  if (!result) return null
  const detail = result.preview
  const sourceRows = result.sourceDataset?.rowCount ?? detail.before?.rowCount ?? detail.sampleBefore?.rows?.length ?? 0
  const finalRows = result.cleanedDataset.rowCount ?? detail.after?.rowCount ?? detail.sampleAfter?.rows?.length ?? 0
  const sourceColumns = result.sourceDataset?.columnCount ?? detail.sampleBefore?.columns?.length ?? result.cleanedDataset.columnCount
  const finalColumns = result.cleanedDataset.columnCount ?? detail.sampleAfter?.columns?.length ?? 0
  return <section className="dashboard-panel cleaning-final-result" role="status"><div className="cleaning-final-heading"><span className="cleaning-success-mark"><Icon name="check" size={18} /></span><div><span className="panel-kicker">CLEANED VERSION SAVED</span><h2>Changes applied successfully</h2><p>{result.cleanedDataset.name} · {operation}</p></div></div><div className="cleaning-final-stats"><div><span>Rows</span><strong>{sourceRows.toLocaleString()} → {finalRows.toLocaleString()}</strong></div><div><span>Columns</span><strong>{sourceColumns.toLocaleString()} → {finalColumns.toLocaleString()}</strong></div><div><span>Changed values</span><strong>{Number(changedValues || 0).toLocaleString()}</strong></div><div><span>Affected rows / columns</span><strong>{Number(affectedRows || 0).toLocaleString()} / {Number(affectedColumns || 0).toLocaleString()}</strong></div></div><CleaningPreviewComparison before={detail.sampleBefore} after={detail.sampleAfter} removedIndexes={result.removedIndexes || []} /><div className="cleaning-final-actions"><button className="button button-soft" type="button" onClick={() => onView(result.cleanedDataset)}>View saved version</button><button className="button button-primary" type="button" onClick={() => onDownload(result.cleanedDataset)} disabled={downloading}>{downloading ? 'Downloading…' : 'Download cleaned version'}</button></div></section>
}

function DataProfiling({ dataset, onSelectDataset, onNavigateToDatasets, onLogout }) {
  const token = localStorage.getItem('insightflow_token')
  const [profile, setProfile] = useState(null)
  const [availableDatasets, setAvailableDatasets] = useState([])
  const [loading, setLoading] = useState(Boolean(dataset))
  const [error, setError] = useState('')

  const readResponse = useCallback(async (response) => {
    const data = await response.json().catch(() => ({}))
    if (response.status === 401) { onLogout(); throw new Error('Your session has expired. Please sign in again.') }
    if (!response.ok) throw new Error(data.message || 'Unable to load data profiling')
    return data
  }, [onLogout])

  useEffect(() => {
    let cancelled = false
    async function loadProfile() {
      if (!dataset) {
        setLoading(true)
        try {
          const response = await fetch(DATASETS_URL, { headers: { Authorization: `Bearer ${token}` } })
          const data = await readResponse(response)
          if (!cancelled) setAvailableDatasets((data.datasets || []).filter((item) => item.status === 'ready'))
        } catch (loadError) {
          if (!cancelled) setError(loadError.message || 'Unable to load your datasets')
        } finally {
          if (!cancelled) setLoading(false)
        }
        return
      }

      setLoading(true)
      setError('')
      fetch(`${DATASETS_URL}/${dataset.id}/profile`, { headers: { Authorization: `Bearer ${token}` } })
        .then(readResponse)
        .then((data) => { if (!cancelled) setProfile(data.profile) })
        .catch((loadError) => { if (!cancelled) setError(loadError.message || 'Unable to profile this dataset') })
        .finally(() => { if (!cancelled) setLoading(false) })
    }
    loadProfile()
    return () => { cancelled = true }
  }, [dataset, readResponse, token])

  if (loading) return <section className="profiling-page"><div className="dataset-state profiling-state"><span className="dataset-loader" /><strong>Profiling your dataset</strong><p>Scanning values, types, missing cells and duplicates.</p></div></section>
  if (error) return <section className="profiling-page"><div className="dataset-state profiling-state"><span className="dataset-state-icon"><Icon name="shield" size={22} /></span><strong>Profiling unavailable</strong><p>{error}</p><button className="button button-soft" type="button" onClick={onNavigateToDatasets}>Back to datasets</button></div></section>
  if (!profile) return <section className="profiling-page"><div className="dataset-heading"><div><div className="eyebrow"><span className="eyebrow-line" /> Data quality workspace</div><h1>Data profiling<span>.</span></h1><p>Choose a ready dataset to inspect its shape, quality and column-level patterns.</p></div></div><div className="profiling-picker dashboard-panel"><span className="panel-kicker">SELECT A DATASET</span>{availableDatasets.length ? <div className="profiling-dataset-list">{availableDatasets.map((item) => <button className="profiling-dataset-option" type="button" key={item.id} onClick={() => onSelectDataset(item)}><span className="dataset-file-icon">{item.format?.toUpperCase() || 'CSV'}</span><span><strong>{item.name}</strong><small>{item.rowCount.toLocaleString()} rows · {item.columnCount} columns{item.worksheetName ? ` · ${item.worksheetName}` : ''}</small></span><Icon name="arrow" size={15} /></button>)}</div> : <div className="dataset-state"><span className="dataset-state-icon"><Icon name="grid" size={22} /></span><strong>No ready datasets yet</strong><p>Upload a CSV or finish selecting a worksheet before profiling.</p><button className="button button-soft" type="button" onClick={onNavigateToDatasets}>Go to datasets</button></div>}</div></section>

  const quality = profile.qualityScore
  const missingColumns = profile.columns.filter((column) => column.missingCount > 0).sort((left, right) => right.missingPercentage - left.missingPercentage).slice(0, 8)
  return <section className="profiling-page"><div className="profiling-heading"><div><div className="eyebrow"><span className="eyebrow-line" /> Data quality workspace</div><h1>Data profiling<span>.</span></h1><p>{profile.dataset.name}{profile.dataset.worksheetName ? ` · ${profile.dataset.worksheetName}` : ''} · A clear view of what your data is ready to say.</p></div><button className="button button-soft" type="button" onClick={onNavigateToDatasets}>Change dataset</button></div><div className="profiling-quality dashboard-panel"><div className="quality-copy"><span className="panel-kicker">OVERALL DATA QUALITY</span><h2>{quality >= 85 ? 'Strong foundation' : quality >= 65 ? 'Room to refine' : 'Needs attention'}</h2><p>Quality score combines completeness, uniqueness and type consistency.</p><small>{profile.qualityCalculation}</small></div><div className="quality-score"><strong>{Math.round(quality)}</strong><span>/100</span><i style={{ '--quality-progress': `${Math.max(0, Math.min(100, quality))}%` }} /></div><div className="quality-breakdown"><div><span>Completeness</span><strong>{formatProfileValue(profile.qualityComponents.completeness)}%</strong></div><div><span>Uniqueness</span><strong>{formatProfileValue(profile.qualityComponents.uniqueness)}%</strong></div><div><span>Type consistency</span><strong>{formatProfileValue(profile.qualityComponents.typeConsistency)}%</strong></div></div></div><div className="profiling-stat-grid"><div className="profiling-stat-card"><span className="panel-kicker">TOTAL ROWS</span><strong>{profile.totalRows.toLocaleString()}</strong><small>Records analyzed</small></div><div className="profiling-stat-card"><span className="panel-kicker">TOTAL COLUMNS</span><strong>{profile.totalColumns}</strong><small>Fields profiled</small></div><div className="profiling-stat-card"><span className="panel-kicker">MISSING VALUES</span><strong>{profile.totalMissingValues.toLocaleString()}</strong><small>Across all columns</small></div><div className="profiling-stat-card"><span className="panel-kicker">DUPLICATE ROWS</span><strong>{profile.duplicateRowCount.toLocaleString()}</strong><small>Repeated records</small></div></div><div className="profiling-main-grid"><section className="dashboard-panel profiling-missing-panel"><div className="panel-heading"><div><span className="panel-kicker">MISSING VALUE SIGNAL</span><h2>Where completeness dips</h2></div></div>{missingColumns.length ? <div className="missing-bars">{missingColumns.map((column) => <div className="missing-bar-row" key={column.name}><div><strong>{column.name}</strong><span>{formatProfileValue(column.missingPercentage)}%</span></div><i><b style={{ width: `${Math.max(2, Math.min(100, column.missingPercentage))}%` }} /></i></div>)}</div> : <div className="profiling-inline-empty"><Icon name="check" size={18} /><span>No missing values found.</span></div>}</section><section className="dashboard-panel profiling-method-panel"><span className="panel-kicker">HOW TO READ THIS</span><h2>One pass, three signals</h2><p>Every non-empty cell contributes to completeness. Repeated full rows affect uniqueness. Mixed types lower consistency without discarding the original values.</p><div className="profiling-legend"><span><i className="legend-purple" /> Completeness 50%</span><span><i className="legend-pink" /> Uniqueness 25%</span><span><i className="legend-green" /> Type consistency 25%</span></div></section></div><section className="dashboard-panel profiling-table-panel"><div className="panel-heading"><div><span className="panel-kicker">COLUMN PROFILING</span><h2>Field-by-field detail</h2></div><span className="source-count">{profile.columns.length} columns</span></div><div className="profiling-table-wrap"><table className="profiling-table"><thead><tr><th>Column</th><th>Type</th><th>Missing</th><th>Unique</th><th>Statistics</th></tr></thead><tbody>{profile.columns.map((column) => <tr key={column.name}><td><strong>{column.name}</strong></td><td><span className={`profile-type profile-type-${column.dataType}`}>{column.dataType}</span></td><td><strong>{column.missingCount.toLocaleString()}</strong><small>{formatProfileValue(column.missingPercentage)}%</small></td><td>{column.uniqueValues.toLocaleString()}</td><td>{column.numeric ? <div className="profile-numeric-stats"><span>Min <b>{formatProfileValue(column.numeric.min)}</b></span><span>Max <b>{formatProfileValue(column.numeric.max)}</b></span><span>Mean <b>{formatProfileValue(column.numeric.mean)}</b></span><span>Median <b>{formatProfileValue(column.numeric.median)}</b></span><span>Std dev <b>{formatProfileValue(column.numeric.standardDeviation)}</b></span></div> : <div className="profile-categorical-stats"><span>Categories <b>{column.categorical?.uniqueCategories ?? 0}</b></span><span>Most frequent <b>{formatProfileValue(column.categorical?.mostFrequentValue)}</b></span><small>{column.categorical?.mostFrequentCount ? `${column.categorical.mostFrequentCount.toLocaleString()} occurrences` : 'No non-empty values'}</small></div>}</td></tr>)}</tbody></table></div></section></section>
}

function MissingValueHandling({ dataset, onSelectDataset, onNavigateToDatasets, onLogout }) {
  const token = localStorage.getItem('insightflow_token')
  const [availableDatasets, setAvailableDatasets] = useState([])
  const [analysis, setAnalysis] = useState(null)
  const [cleanedVersions, setCleanedVersions] = useState([])
  const [operations, setOperations] = useState({})
  const review = useCleaningReview(operations)
  const { preview, savePreview, invalidatePreview, confirmed, setConfirmed, canApply } = review
  const [finalResult, setFinalResult] = useState(null)
  const [viewingCleaned, setViewingCleaned] = useState(null)
  const [loading, setLoading] = useState(Boolean(dataset))
  const [action, setAction] = useState('')
  const [worksheetSaving, setWorksheetSaving] = useState(false)
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')

  const readResponse = useCallback(async (response) => {
    const data = await response.json().catch(() => ({}))
    if (response.status === 401) { onLogout(); throw new Error('Your session has expired. Please sign in again.') }
    if (!response.ok) throw new Error(data.message || 'Something went wrong')
    return data
  }, [onLogout])

  useEffect(() => {
    let cancelled = false
    async function load() {
      setLoading(true)
      setError('')
      setNotice('')
      invalidatePreview()
      setFinalResult(null)
      setOperations({})
      try {
        if (!dataset) {
          const response = await fetch(DATASETS_URL, { headers: { Authorization: `Bearer ${token}` } })
          const data = await readResponse(response)
          if (!cancelled) setAvailableDatasets((data.datasets || []).filter((item) => item.status === 'ready'))
          return
        }
        const [analysisResponse, cleanedResponse] = await Promise.all([
          fetch(`${DATASETS_URL}/${dataset.id}/missing-values`, { headers: { Authorization: `Bearer ${token}` } }),
          fetch(`${DATASETS_URL}/${dataset.id}/cleaned`, { headers: { Authorization: `Bearer ${token}` } }),
        ])
        const analysisData = await readResponse(analysisResponse)
        const cleanedData = await readResponse(cleanedResponse)
        if (!cancelled) {
          setAnalysis(analysisData.analysis)
          setCleanedVersions(cleanedData.cleanedDatasets || [])
        }
      } catch (loadError) {
        if (!cancelled) setError(loadError.message || 'Unable to load missing-value analysis')
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    load()
    return () => { cancelled = true }
  }, [dataset, invalidatePreview, readResponse, token])

  function defaultMethod(column) {
    if (column.dataType === 'numeric') return 'mean'
    if (['categorical', 'boolean', 'date'].includes(column.dataType)) return 'mode'
    return 'custom'
  }

  function changeOperation(column, method, value = '') {
    invalidatePreview()
    setNotice('')
    setOperations((current) => ({ ...current, [column.name]: { method, value } }))
  }

  function toggleColumn(column, checked) {
    changeOperation(column, checked ? defaultMethod(column) : 'none')
  }

  function selectAllApplicable() {
    const next = {}
    analysis.columns.filter((column) => column.hasMissing).forEach((column) => {
      const method = defaultMethod(column)
      if (method !== 'custom' || column.dataType !== 'mixed') next[column.name] = { method, value: '' }
    })
    invalidatePreview()
    setOperations(next)
  }

  function clearSelection() {
    invalidatePreview()
    setOperations({})
  }

  const selectedOperations = analysis?.columns.filter((column) => operations[column.name]?.method && operations[column.name].method !== 'none').map((column) => ({ column: column.name, method: operations[column.name].method, value: operations[column.name].value })) || []

  async function previewChanges() {
    if (!selectedOperations.length) return setError('Select at least one column and cleaning method.')
    setAction('preview')
    setError('')
    try {
      const response = await fetch(`${DATASETS_URL}/${dataset.id}/clean/preview`, { method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ operations: selectedOperations }) })
      const data = await readResponse(response)
      savePreview(data.preview)
    } catch (previewError) {
      setError(previewError.message || 'Unable to preview these changes')
    } finally {
      setAction('')
    }
  }

  async function applyChanges() {
    if (!canApply) return setError('Preview the changes before applying them.')
    setAction('apply')
    setError('')
    try {
      const response = await fetch(`${DATASETS_URL}/${dataset.id}/clean`, { method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ operations: selectedOperations }) })
      const data = await readResponse(response)
      setCleanedVersions((current) => [data.cleanedDataset, ...current])
      setNotice(`${data.cleanedDataset.name} was created without changing the original dataset.`)
      setFinalResult({ preview: data.cleaning, cleanedDataset: data.cleanedDataset, sourceDataset: dataset })
      invalidatePreview()
    } catch (applyError) {
      setError(applyError.message || 'Unable to apply these changes')
    } finally {
      setAction('')
    }
  }

  async function changeWorksheet(event) {
    const worksheet = event.target.value
    setWorksheetSaving(true)
    setError('')
    try {
      const response = await fetch(`${DATASETS_URL}/${dataset.id}/worksheet`, { method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ worksheet }) })
      const data = await readResponse(response)
      onSelectDataset(data.dataset)
    } catch (worksheetError) {
      setError(worksheetError.message || 'Unable to process this worksheet')
    } finally {
      setWorksheetSaving(false)
    }
  }

  async function downloadCleaned(version) {
    setAction(`download-${version.id}`)
    setError('')
    try {
      const response = await fetch(`${API_ROOT}${version.downloadUrl}`, { headers: { Authorization: `Bearer ${token}` } })
      if (response.status === 401) { onLogout(); throw new Error('Your session has expired. Please sign in again.') }
      if (!response.ok) { const data = await response.json().catch(() => ({})); throw new Error(data.message || 'Unable to download the cleaned dataset') }
      const blobUrl = URL.createObjectURL(await response.blob())
      const link = document.createElement('a')
      link.href = blobUrl
      link.download = version.name
      document.body.appendChild(link)
      link.click()
      link.remove()
      URL.revokeObjectURL(blobUrl)
    } catch (downloadError) {
      setError(downloadError.message || 'Unable to download the cleaned dataset')
    } finally {
      setAction('')
    }
  }

  function methodOptions(column) {
    const options = [['none', 'Choose method'], ['remove', 'Remove missing rows']]
    if (column.dataType === 'numeric') options.push(['mean', 'Mean imputation'], ['median', 'Median imputation'])
    if (['categorical', 'boolean', 'date'].includes(column.dataType)) options.push(['mode', 'Mode imputation'])
    options.push(['custom', 'Custom value'])
    return options
  }

  if (loading) return <section className="missing-page"><div className="dataset-state profiling-state"><span className="dataset-loader" /><strong>Reading missing values</strong><p>Scanning cells without changing your original data.</p></div></section>
  if (!dataset) return <section className="missing-page"><div className="dataset-heading"><div><div className="eyebrow"><span className="eyebrow-line" /> Data preparation workspace</div><h1>Missing values<span>.</span></h1><p>Choose a ready dataset to inspect and safely prepare its incomplete cells.</p></div></div><div className="missing-picker dashboard-panel"><span className="panel-kicker">SELECT A DATASET</span>{availableDatasets.length ? <div className="profiling-dataset-list">{availableDatasets.map((item) => <button className="profiling-dataset-option" type="button" key={item.id} onClick={() => onSelectDataset(item)}><span className="dataset-file-icon">{item.format?.toUpperCase() || 'CSV'}</span><span><strong>{item.name}</strong><small>{item.rowCount.toLocaleString()} rows · {item.columnCount} columns{item.worksheetName ? ` · ${item.worksheetName}` : ''}</small></span><Icon name="arrow" size={15} /></button>)}</div> : <div className="dataset-state"><span className="dataset-state-icon"><Icon name="grid" size={22} /></span><strong>No ready datasets yet</strong><p>Upload a dataset and select an Excel worksheet before handling missing values.</p><button className="button button-soft" type="button" onClick={onNavigateToDatasets}>Go to datasets</button></div>}</div></section>
  if (error && !analysis) return <section className="missing-page"><div className="dataset-state profiling-state"><span className="dataset-state-icon"><Icon name="shield" size={22} /></span><strong>Missing-value analysis unavailable</strong><p>{error}</p><button className="button button-soft" type="button" onClick={onNavigateToDatasets}>Back to datasets</button></div></section>
  if (!analysis) return null

  const missingColumns = analysis.columns.filter((column) => column.hasMissing)
  const completeColumns = analysis.columns.filter((column) => !column.hasMissing)
  return <section className="missing-page"><div className="missing-heading"><div><div className="eyebrow"><span className="eyebrow-line" /> Data preparation workspace</div><h1>Missing values<span>.</span></h1><p>{analysis.dataset.name}{analysis.dataset.worksheetName ? ` · ${analysis.dataset.worksheetName}` : ''} · Inspect first, then create a clean copy.</p></div><button className="button button-soft" type="button" onClick={onNavigateToDatasets}>Change dataset</button></div>
    {(error || notice) && <div className={`dataset-notice ${error ? 'dataset-notice-error' : 'dataset-notice-success'}`} role="status"><Icon name={error ? 'shield' : 'check'} size={15} /><span>{error || notice}</span><button type="button" onClick={() => { setError(''); setNotice('') }} aria-label="Dismiss notification">×</button></div>}
    {analysis.dataset.worksheets?.length > 1 && <div className="missing-context dashboard-panel"><span className="panel-kicker">SELECTED WORKSHEET</span><label htmlFor="missing-worksheet-select"><span>{analysis.dataset.worksheetName || 'Worksheet'}</span><select id="missing-worksheet-select" value={analysis.dataset.worksheetName || ''} onChange={changeWorksheet} disabled={worksheetSaving}>{analysis.dataset.worksheets.map((worksheet) => <option key={worksheet} value={worksheet}>{worksheet}</option>)}</select></label>{worksheetSaving && <small>Processing worksheet…</small>}</div>}
    <div className="missing-stat-grid"><div className="missing-stat-card"><span className="panel-kicker">TOTAL MISSING</span><strong>{analysis.totalMissingValues.toLocaleString()}</strong><small>Null, empty or whitespace cells</small></div><div className="missing-stat-card"><span className="panel-kicker">AFFECTED ROWS</span><strong>{analysis.affectedRows.toLocaleString()}</strong><small>Rows with at least one missing cell</small></div><div className="missing-stat-card"><span className="panel-kicker">MISSING PERCENTAGE</span><strong>{formatProfileValue(analysis.missingPercentage)}%</strong><small>Of all dataset cells</small></div><div className="missing-stat-card"><span className="panel-kicker">COMPLETE COLUMNS</span><strong>{completeColumns.length}</strong><small>Columns without missing values</small></div></div>
    {analysis.totalMissingValues === 0 && <div className="missing-no-gaps"><Icon name="check" size={18} /><div><strong>No missing values detected</strong><span>This dataset is already complete. No cleaning operation is required.</span></div></div>}
    <section className="dashboard-panel missing-table-panel"><div className="panel-heading"><div><span className="panel-kicker">COLUMN-BY-COLUMN REVIEW</span><h2>Choose how to handle gaps</h2></div><div className="missing-table-actions"><button className="text-button" type="button" onClick={selectAllApplicable} disabled={!missingColumns.length}>Select all applicable</button><button className="text-button" type="button" onClick={clearSelection} disabled={!selectedOperations.length}>Clear</button></div></div><p className="missing-table-intro">Select one method per column. Preview calculates the expected result without touching the uploaded file.</p><div className="missing-table-wrap"><table className="missing-table"><thead><tr><th>Use</th><th>Column</th><th>Type</th><th>Missing</th><th>Method</th><th>Custom value</th></tr></thead><tbody>{analysis.columns.map((column) => { const operation = operations[column.name] || { method: 'none', value: '' }; return <tr key={column.name} className={!column.hasMissing ? 'is-complete' : ''}><td><input type="checkbox" checked={operation.method !== 'none'} onChange={(event) => toggleColumn(column, event.target.checked)} disabled={!column.hasMissing} aria-label={`Select ${column.name}`} /></td><td><strong>{column.name}</strong></td><td><span className={`profile-type profile-type-${column.dataType}`}>{column.dataType}</span></td><td><strong>{column.missingCount}</strong><small>{formatProfileValue(column.missingPercentage)}%</small></td><td><select value={operation.method} onChange={(event) => changeOperation(column, event.target.value)} disabled={!column.hasMissing}>{methodOptions(column).map(([value, label]) => <option value={value} key={value}>{label}</option>)}</select></td><td>{operation.method === 'custom' ? <input className="missing-custom-input" type="text" value={operation.value} onChange={(event) => changeOperation(column, 'custom', event.target.value)} placeholder="Replacement" disabled={!column.hasMissing} /> : <span className="missing-custom-placeholder">{operation.method === 'none' ? '—' : 'Calculated automatically'}</span>}</td></tr> })}</tbody></table></div><div className="missing-action-bar"><span>{selectedOperations.length ? `${selectedOperations.length} column${selectedOperations.length === 1 ? '' : 's'} selected` : 'No cleaning methods selected'}</span><div><button className="button button-soft" type="button" onClick={previewChanges} disabled={!selectedOperations.length || action !== ''}>{action === 'preview' ? 'Preparing preview…' : 'Preview changes'}</button></div></div></section>
    {preview && <section className="dashboard-panel missing-preview-panel"><div className="panel-heading"><div><span className="panel-kicker">BEFORE / AFTER PREVIEW</span><h2>Review the proposed changes</h2></div><button className="text-button" type="button" onClick={() => { invalidatePreview(); setNotice('') }}>Cancel</button></div><div className="cleaning-impact-summary"><span><b>{preview.before.rowCount.toLocaleString()}</b> source rows</span><span><b>{preview.after.rowCount.toLocaleString()}</b> proposed rows</span><span><b>{preview.rowsRemoved.toLocaleString()}</b> rows removed</span><span><b>{preview.operations.length}</b> columns selected</span></div><div className="missing-operation-list">{preview.operations.map((operation) => <span key={operation.column}><b>{operation.column}</b> &middot; {operation.method}{operation.value ? ` &middot; ${operation.value}` : ''}</span>)}</div><CleaningPreviewComparison before={preview.sampleBefore} after={preview.sampleAfter} removedIndexes={preview.operations.some((item) => item.method === 'remove') ? preview.sampleBefore.rows.map((row,index) => preview.operations.some((item) => item.method === 'remove' && (row[preview.sampleBefore.columns.indexOf(item.column)] == null || String(row[preview.sampleBefore.columns.indexOf(item.column)]).trim() === '')) ? index : -1).filter((index) => index >= 0) : []} /><CleaningConfirmation confirmed={confirmed} onChange={setConfirmed} onConfirm={applyChanges} onCancel={() => { invalidatePreview(); setNotice('') }} applying={action === 'apply'} /></section>}
    {finalResult && <CleaningFinalResult result={finalResult} changedValues={finalResult.preview.totalTransformedValues ?? finalResult.preview.totalConvertedValues ?? finalResult.preview.valuesCapped ?? Math.max(0, (finalResult.preview.before?.totalMissingValues || 0) - (finalResult.preview.after?.totalMissingValues || 0))} affectedRows={finalResult.preview.before?.affectedRows !== undefined ? Math.max(0, finalResult.preview.before.affectedRows - (finalResult.preview.after?.affectedRows || 0)) : (finalResult.preview.rowsRemoved ?? finalResult.preview.before?.affectedRowCount ?? 0)} affectedColumns={finalResult.preview.selectedColumns?.length ?? finalResult.preview.conversions?.length ?? finalResult.preview.operations?.length ?? finalResult.preview.transformations?.length ?? 0} operation="Missing value handling" onView={setViewingCleaned} onDownload={downloadCleaned} downloading={action === `download-${finalResult.cleanedDataset.id}`} />}
    <section className="dashboard-panel cleaned-list-panel"><div className="panel-heading"><div><span className="panel-kicker">CLEANED COPIES</span><h2>Prepared versions</h2></div><span className="source-count">{cleanedVersions.length} {cleanedVersions.length === 1 ? 'version' : 'versions'}</span></div>{cleanedVersions.length ? <div className="cleaned-version-list">{cleanedVersions.map((version) => <div className="cleaned-version-row" key={version.id}><span className="dataset-file-icon">{version.format?.toUpperCase()}</span><div><strong>{version.name}</strong><small>{version.rowCount.toLocaleString()} rows · {version.columnCount} columns · {formatDatasetDate(version.createdAt)}</small></div><div className="cleaned-version-actions"><button className="table-action" type="button" onClick={() => setViewingCleaned(version)}>View preview</button><button className="table-action" type="button" onClick={() => downloadCleaned(version)} disabled={action === `download-${version.id}`}>{action === `download-${version.id}` ? 'Downloading…' : 'Download'}</button></div></div>)}</div> : <div className="cleaned-empty"><span>No cleaned copies yet.</span><small>Preview and apply a method above to create a separate artifact.</small></div>}</section>
    {viewingCleaned && <div className="preview-overlay" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setViewingCleaned(null) }}><section className="preview-dialog" role="dialog" aria-modal="true" aria-labelledby="cleaned-preview-title"><div className="preview-dialog-head"><div><span className="panel-kicker">CLEANED DATASET · {viewingCleaned.format?.toUpperCase()}</span><h2 id="cleaned-preview-title">{viewingCleaned.name}</h2><p>{viewingCleaned.rowCount.toLocaleString()} rows · {viewingCleaned.columnCount} columns{viewingCleaned.worksheetName ? ` · ${viewingCleaned.worksheetName}` : ''}</p></div><button className="preview-close" type="button" onClick={() => setViewingCleaned(null)} aria-label="Close cleaned preview">×</button></div><div className="preview-table-wrap"><table className="preview-table"><thead><tr>{viewingCleaned.columns.map((column) => <th key={column}>{column}</th>)}</tr></thead><tbody>{viewingCleaned.preview?.map((row, rowIndex) => <tr key={rowIndex}>{viewingCleaned.columns.map((column, columnIndex) => <td key={column}>{row[columnIndex] || '—'}</td>)}</tr>)}</tbody></table></div></section></div>}
  </section>
}
function DuplicateDetection({ dataset, onSelectDataset, onNavigateToDatasets, onLogout }) {
  const token = localStorage.getItem('insightflow_token')
  const [availableDatasets, setAvailableDatasets] = useState([])
  const [analysis, setAnalysis] = useState(null)
  const [cleanedVersions, setCleanedVersions] = useState([])
  const [selectedColumns, setSelectedColumns] = useState([])
  const [method, setMethod] = useState('keep-first')
  const review = useCleaningReview({ selectedColumns, method })
  const { preview, savePreview, invalidatePreview, confirmed, setConfirmed, canApply } = review
  const [finalResult, setFinalResult] = useState(null)
  const [viewingCleaned, setViewingCleaned] = useState(null)
  const [loading, setLoading] = useState(Boolean(dataset))
  const [action, setAction] = useState('')
  const [worksheetSaving, setWorksheetSaving] = useState(false)
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')

  const readResponse = useCallback(async (response) => {
    const data = await response.json().catch(() => ({}))
    if (response.status === 401) { onLogout(); throw new Error('Your session has expired. Please sign in again.') }
    if (!response.ok) throw new Error(data.message || 'Something went wrong')
    return data
  }, [onLogout])

  useEffect(() => {
    let cancelled = false
    async function load() {
      setLoading(true)
      setError('')
      setNotice('')
      invalidatePreview()
      setFinalResult(null)
      setSelectedColumns([])
      try {
        if (!dataset) {
          const response = await fetch(DATASETS_URL, { headers: { Authorization: `Bearer ${token}` } })
          const data = await readResponse(response)
          if (!cancelled) setAvailableDatasets((data.datasets || []).filter((item) => item.status === 'ready'))
          return
        }
        const [analysisResponse, cleanedResponse] = await Promise.all([
          fetch(`${DATASETS_URL}/${dataset.id}/duplicates/analyse`, { method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body: JSON.stringify({}) }),
          fetch(`${DATASETS_URL}/${dataset.id}/cleaned`, { headers: { Authorization: `Bearer ${token}` } }),
        ])
        const analysisData = await readResponse(analysisResponse)
        const cleanedData = await readResponse(cleanedResponse)
        if (!cancelled) {
          setAnalysis(analysisData.analysis)
          setSelectedColumns(analysisData.analysis.columns.map((column) => column.name))
          setCleanedVersions((cleanedData.cleanedDatasets || []).filter((item) => item.operationType === 'duplicates'))
        }
      } catch (loadError) {
        if (!cancelled) setError(loadError.message || 'Unable to load duplicate analysis')
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    load()
    return () => { cancelled = true }
  }, [dataset, invalidatePreview, readResponse, token])

  async function refreshAnalysis(columns) {
    setAction('analyse')
    setError('')
    invalidatePreview()
    try {
      const response = await fetch(`${DATASETS_URL}/${dataset.id}/duplicates/analyse`, { method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ columns }) })
      const data = await readResponse(response)
      setAnalysis(data.analysis)
    } catch (analysisError) {
      setError(analysisError.message || 'Unable to analyze selected columns')
    } finally {
      setAction('')
    }
  }

  function toggleColumn(name, checked) {
    const next = checked ? [...selectedColumns, name] : selectedColumns.filter((column) => column !== name)
    if (!next.length) return setError('Select at least one column for duplicate detection.')
    setSelectedColumns(next)
    refreshAnalysis(next)
  }

  function selectAllColumns() {
    const next = analysis.columns.map((column) => column.name)
    setSelectedColumns(next)
    refreshAnalysis(next)
  }

  async function previewChanges() {
    if (!analysis?.duplicateGroupCount) return setError('No duplicate groups were found for the selected columns.')
    setAction('preview')
    setError('')
    try {
      const response = await fetch(`${DATASETS_URL}/${dataset.id}/duplicates/preview`, { method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ columns: selectedColumns, method }) })
      const data = await readResponse(response)
      savePreview(data.preview)
    } catch (previewError) {
      setError(previewError.message || 'Unable to preview duplicate removal')
    } finally {
      setAction('')
    }
  }

  async function applyChanges() {
    if (!canApply) return setError('Preview duplicate removal before applying it.')
    setAction('apply')
    setError('')
    try {
      const response = await fetch(`${DATASETS_URL}/${dataset.id}/duplicates`, { method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ columns: selectedColumns, method }) })
      const data = await readResponse(response)
      setCleanedVersions((current) => [data.cleanedDataset, ...current])
      setNotice(`${data.cleanedDataset.name} was created without changing the original dataset.`)
      setFinalResult({ preview: data.duplicateCleaning, cleanedDataset: data.cleanedDataset, sourceDataset: dataset, removedIndexes: (data.duplicateCleaning.sampleDuplicateGroups || []).flatMap((group) => { const indexes = group.rowIndices || []; return method === 'keep-first' ? indexes.slice(1) : method === 'keep-last' ? indexes.slice(0, -1) : indexes }).filter((index) => index < (data.duplicateCleaning.sampleBefore?.rows?.length || 0)) })
      invalidatePreview()
    } catch (applyError) {
      setError(applyError.message || 'Unable to remove duplicate records')
    } finally {
      setAction('')
    }
  }

  async function changeWorksheet(event) {
    const worksheet = event.target.value
    setWorksheetSaving(true)
    setError('')
    try {
      const response = await fetch(`${DATASETS_URL}/${dataset.id}/worksheet`, { method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ worksheet }) })
      const data = await readResponse(response)
      onSelectDataset(data.dataset)
    } catch (worksheetError) {
      setError(worksheetError.message || 'Unable to process this worksheet')
    } finally {
      setWorksheetSaving(false)
    }
  }

  async function downloadCleaned(version) {
    setAction(`download-${version.id}`)
    setError('')
    try {
      const response = await fetch(`${API_ROOT}${version.downloadUrl}`, { headers: { Authorization: `Bearer ${token}` } })
      if (response.status === 401) { onLogout(); throw new Error('Your session has expired. Please sign in again.') }
      if (!response.ok) { const data = await response.json().catch(() => ({})); throw new Error(data.message || 'Unable to download the cleaned dataset') }
      const blobUrl = URL.createObjectURL(await response.blob())
      const link = document.createElement('a')
      link.href = blobUrl
      link.download = version.name
      document.body.appendChild(link)
      link.click()
      link.remove()
      URL.revokeObjectURL(blobUrl)
    } catch (downloadError) {
      setError(downloadError.message || 'Unable to download the cleaned dataset')
    } finally {
      setAction('')
    }
  }

  if (loading) return <section className="duplicate-page"><div className="dataset-state profiling-state"><span className="dataset-loader" /><strong>Finding duplicate records</strong><p>Comparing the selected worksheet without changing your original data.</p></div></section>
  if (!dataset) return <section className="duplicate-page"><div className="dataset-heading"><div><div className="eyebrow"><span className="eyebrow-line" /> Data preparation workspace</div><h1>Duplicate detection<span>.</span></h1><p>Choose a ready dataset to find repeated records and create a clean copy.</p></div></div><div className="duplicate-picker dashboard-panel"><span className="panel-kicker">SELECT A DATASET</span>{availableDatasets.length ? <div className="profiling-dataset-list">{availableDatasets.map((item) => <button className="profiling-dataset-option" type="button" key={item.id} onClick={() => onSelectDataset(item)}><span className="dataset-file-icon">{item.format?.toUpperCase() || 'CSV'}</span><span><strong>{item.name}</strong><small>{item.rowCount.toLocaleString()} rows · {item.columnCount} columns{item.worksheetName ? ` · ${item.worksheetName}` : ''}</small></span><Icon name="arrow" size={15} /></button>)}</div> : <div className="dataset-state"><span className="dataset-state-icon"><Icon name="grid" size={22} /></span><strong>No ready datasets yet</strong><p>Upload a dataset and select an Excel worksheet before detecting duplicates.</p><button className="button button-soft" type="button" onClick={onNavigateToDatasets}>Go to datasets</button></div>}</div></section>
  if (error && !analysis) return <section className="duplicate-page"><div className="dataset-state profiling-state"><span className="dataset-state-icon"><Icon name="shield" size={22} /></span><strong>Duplicate analysis unavailable</strong><p>{error}</p><button className="button button-soft" type="button" onClick={onNavigateToDatasets}>Back to datasets</button></div></section>
  if (!analysis) return null

  const selectedIndexes = selectedColumns.map((name) => analysis.columns.find((column) => column.name === name)?.index).filter((index) => index !== undefined)
  const duplicateVersions = cleanedVersions.filter((version) => version.operationType === 'duplicates')
  return <section className="duplicate-page"><div className="duplicate-heading"><div><div className="eyebrow"><span className="eyebrow-line" /> Data preparation workspace</div><h1>Duplicate detection<span>.</span></h1><p>{analysis.dataset.name}{analysis.dataset.worksheetName ? ` · ${analysis.dataset.worksheetName}` : ''} · Find repetition, preserve intent, and keep the raw file unchanged.</p></div><button className="button button-soft" type="button" onClick={onNavigateToDatasets}>Change dataset</button></div>
    {(error || notice) && <div className={`dataset-notice ${error ? 'dataset-notice-error' : 'dataset-notice-success'}`} role="status"><Icon name={error ? 'shield' : 'check'} size={15} /><span>{error || notice}</span><button type="button" onClick={() => { setError(''); setNotice('') }} aria-label="Dismiss notification">×</button></div>}
    {analysis.dataset.worksheets?.length > 1 && <div className="duplicate-context dashboard-panel"><span className="panel-kicker">SELECTED WORKSHEET</span><label htmlFor="duplicate-worksheet-select"><span>{analysis.dataset.worksheetName || 'Worksheet'}</span><select id="duplicate-worksheet-select" value={analysis.dataset.worksheetName || ''} onChange={changeWorksheet} disabled={worksheetSaving}>{analysis.dataset.worksheets.map((worksheet) => <option key={worksheet} value={worksheet}>{worksheet}</option>)}</select></label>{worksheetSaving && <small>Processing worksheet…</small>}</div>}
    <div className="duplicate-stat-grid"><div className="duplicate-stat-card"><span className="panel-kicker">DUPLICATE GROUPS</span><strong>{analysis.duplicateGroupCount.toLocaleString()}</strong><small>Repeated key combinations</small></div><div className="duplicate-stat-card"><span className="panel-kicker">DUPLICATE ROWS</span><strong>{analysis.duplicateRowCount.toLocaleString()}</strong><small>Occurrences beyond first</small></div><div className="duplicate-stat-card"><span className="panel-kicker">UNIQUE RECORDS</span><strong>{analysis.uniqueRecordCount.toLocaleString()}</strong><small>Unique selected-key records</small></div><div className="duplicate-stat-card"><span className="panel-kicker">ROWS IN GROUPS</span><strong>{analysis.duplicateRecordCount.toLocaleString()}</strong><small>All records belonging to groups</small></div></div>
    {!analysis.duplicateGroupCount && <div className="duplicate-no-gaps"><Icon name="check" size={18} /><div><strong>No duplicates detected</strong><span>The selected columns contain no repeated records.</span></div></div>}
    <section className="dashboard-panel duplicate-columns-panel"><div className="panel-heading"><div><span className="panel-kicker">MATCHING COLUMNS</span><h2>Define a duplicate record</h2></div><button className="text-button" type="button" onClick={selectAllColumns}>Select all columns</button></div><p className="duplicate-intro">A record is considered duplicate when every selected column matches. Changing the selection recalculates the groups.</p><div className="duplicate-column-grid">{analysis.columns.map((column) => <label key={column.name} className="duplicate-column-option"><input type="checkbox" checked={selectedColumns.includes(column.name)} onChange={(event) => toggleColumn(column.name, event.target.checked)} disabled={action !== ''} /><span><strong>{column.name}</strong><small>Column {column.index + 1}</small></span></label>)}</div></section>
    <section className="dashboard-panel duplicate-groups-panel"><div className="panel-heading"><div><span className="panel-kicker">DUPLICATE GROUPS</span><h2>Matching records</h2></div><span className="source-count">{analysis.groups.length}{analysis.groupsTruncated ? '+' : ''} shown</span></div>{analysis.groups.length ? <div className="duplicate-group-list">{analysis.groups.map((group, groupIndex) => <div className="duplicate-group-card" key={groupIndex}><div className="duplicate-group-head"><strong>Group {groupIndex + 1}</strong><span>Rows {group.rowIndices.map((index) => index + 1).join(', ')}</span></div><div className="duplicate-record-table"><table className="preview-table"><thead><tr>{selectedColumns.map((column) => <th key={column}>{column}</th>)}</tr></thead><tbody>{group.rows.map((row, rowIndex) => <tr key={rowIndex}>{selectedIndexes.map((index) => <td key={index}>{row[index] || '—'}</td>)}</tr>)}</tbody></table></div></div>)}</div> : <div className="duplicate-empty"><span>Select different columns or continue with the clean dataset.</span></div>}</section>
    <section className="dashboard-panel duplicate-action-panel"><div className="duplicate-method-row"><div><span className="panel-kicker">REMOVAL METHOD</span><h2>Choose what to retain</h2></div><select value={method} onChange={(event) => { setMethod(event.target.value); invalidatePreview() }} disabled={!analysis.duplicateGroupCount || action !== ''}><option value="keep-first">Keep first occurrence</option><option value="keep-last">Keep last occurrence</option><option value="remove-all">Remove all duplicate records</option></select></div><div className="duplicate-method-note">{method === 'remove-all' ? 'Every row belonging to a duplicate group will be removed.' : `One row per duplicate group will be retained, using the ${method === 'keep-first' ? 'first' : 'last'} occurrence.`}</div><div className="duplicate-action-bar"><span>{selectedColumns.length} column{selectedColumns.length === 1 ? '' : 's'} selected</span><div><button className="button button-soft" type="button" onClick={previewChanges} disabled={!analysis.duplicateGroupCount || action !== ''}>{action === 'preview' ? 'Preparing preview…' : 'Preview changes'}</button></div></div></section>
    {preview && <section className="dashboard-panel duplicate-preview-panel"><div className="panel-heading"><div><span className="panel-kicker">BEFORE / AFTER PREVIEW</span><h2>Review duplicate removal</h2></div><button className="text-button" type="button" onClick={() => { invalidatePreview(); setNotice('') }}>Cancel</button></div><div className="cleaning-impact-summary"><span><b>{preview.before.rowCount.toLocaleString()}</b> source rows</span><span><b>{preview.after.rowCount.toLocaleString()}</b> proposed rows</span><span><b>{preview.rowsRemoved.toLocaleString()}</b> duplicate rows removed</span><span><b>{preview.selectedColumns.length}</b> columns compared</span></div><div className="duplicate-selection-note"><b>Selected columns:</b> {preview.selectedColumns.join(' ? ')} <span>&middot; {preview.method}</span></div><CleaningPreviewComparison before={preview.sampleBefore} after={preview.sampleAfter} removedIndexes={preview.sampleDuplicateGroups.flatMap((group) => { const indexes = group.rowIndices || []; return preview.method === 'keep-first' ? indexes.slice(1) : preview.method === 'keep-last' ? indexes.slice(0, -1) : indexes }).filter((index) => index < preview.sampleBefore.rows.length)} /><CleaningConfirmation confirmed={confirmed} onChange={setConfirmed} onConfirm={applyChanges} onCancel={() => { invalidatePreview(); setNotice('') }} applying={action === 'apply'} /></section>}
    {finalResult && <CleaningFinalResult result={finalResult} changedValues={finalResult.preview.totalTransformedValues ?? finalResult.preview.totalConvertedValues ?? finalResult.preview.valuesCapped ?? Math.max(0, (finalResult.preview.before?.totalMissingValues || 0) - (finalResult.preview.after?.totalMissingValues || 0))} affectedRows={finalResult.preview.rowsRemoved ?? finalResult.preview.before?.affectedRowCount ?? 0} affectedColumns={finalResult.preview.selectedColumns?.length ?? finalResult.preview.conversions?.length ?? finalResult.preview.operations?.length ?? finalResult.preview.transformations?.length ?? 0} operation="Duplicate removal" onView={setViewingCleaned} onDownload={downloadCleaned} downloading={action === `download-${finalResult.cleanedDataset.id}`} />}
    <section className="dashboard-panel duplicate-history-panel"><div className="panel-heading"><div><span className="panel-kicker">DUPLICATE CLEANING HISTORY</span><h2>Prepared versions</h2></div><span className="source-count">{duplicateVersions.length} {duplicateVersions.length === 1 ? 'version' : 'versions'}</span></div>{duplicateVersions.length ? <div className="cleaned-version-list">{duplicateVersions.map((version) => <div className="cleaned-version-row" key={version.id}><span className="dataset-file-icon">{version.format?.toUpperCase()}</span><div><strong>{version.name}</strong><small>{version.rowCount.toLocaleString()} rows · {version.duplicateDetails?.method || 'duplicate removal'} · {formatDatasetDate(version.createdAt)}</small></div><div className="cleaned-version-actions"><button className="table-action" type="button" onClick={() => setViewingCleaned(version)}>View preview</button><button className="table-action" type="button" onClick={() => downloadCleaned(version)} disabled={action === `download-${version.id}`}>{action === `download-${version.id}` ? 'Downloading…' : 'Download'}</button></div></div>)}</div> : <div className="cleaned-empty"><span>No duplicate-cleaned copies yet.</span><small>Preview and apply a removal method to create a separate artifact.</small></div>}</section>
    {viewingCleaned && <div className="preview-overlay" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setViewingCleaned(null) }}><section className="preview-dialog" role="dialog" aria-modal="true" aria-labelledby="duplicate-cleaned-preview-title"><div className="preview-dialog-head"><div><span className="panel-kicker">CLEANED DATASET · {viewingCleaned.format?.toUpperCase()}</span><h2 id="duplicate-cleaned-preview-title">{viewingCleaned.name}</h2><p>{viewingCleaned.rowCount.toLocaleString()} rows · {viewingCleaned.columnCount} columns{viewingCleaned.worksheetName ? ` · ${viewingCleaned.worksheetName}` : ''}</p></div><button className="preview-close" type="button" onClick={() => setViewingCleaned(null)} aria-label="Close cleaned preview">×</button></div><div className="preview-table-wrap"><table className="preview-table"><thead><tr>{viewingCleaned.columns.map((column) => <th key={column}>{column}</th>)}</tr></thead><tbody>{viewingCleaned.preview?.map((row, rowIndex) => <tr key={rowIndex}>{viewingCleaned.columns.map((column, columnIndex) => <td key={column}>{row[columnIndex] || '—'}</td>)}</tr>)}</tbody></table></div></section></div>}
  </section>
}
function TypeCorrection({ dataset, onSelectDataset, onNavigateToDatasets, onLogout }) {
  const token = localStorage.getItem('insightflow_token')
  const [availableDatasets, setAvailableDatasets] = useState([])
  const [analysis, setAnalysis] = useState(null)
  const [cleanedVersions, setCleanedVersions] = useState([])
  const [conversions, setConversions] = useState({})
  const review = useCleaningReview(conversions)
  const { preview, savePreview, invalidatePreview, confirmed, setConfirmed, canApply } = review
  const [finalResult, setFinalResult] = useState(null)
  const [viewingCleaned, setViewingCleaned] = useState(null)
  const [loading, setLoading] = useState(Boolean(dataset))
  const [action, setAction] = useState('')
  const [worksheetSaving, setWorksheetSaving] = useState(false)
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')

  const readResponse = useCallback(async (response) => {
    const data = await response.json().catch(() => ({}))
    if (response.status === 401) { onLogout(); throw new Error('Your session has expired. Please sign in again.') }
    if (!response.ok) throw new Error(data.message || 'Something went wrong')
    return data
  }, [onLogout])

  useEffect(() => {
    let cancelled = false
    async function load() {
      setLoading(true)
      setError('')
      setNotice('')
      invalidatePreview()
      setFinalResult(null)
      setConversions({})
      try {
        if (!dataset) {
          const response = await fetch(DATASETS_URL, { headers: { Authorization: `Bearer ${token}` } })
          const data = await readResponse(response)
          if (!cancelled) setAvailableDatasets((data.datasets || []).filter((item) => item.status === 'ready'))
          return
        }
        const [analysisResponse, cleanedResponse] = await Promise.all([
          fetch(`${DATASETS_URL}/${dataset.id}/type-correction`, { headers: { Authorization: `Bearer ${token}` } }),
          fetch(`${DATASETS_URL}/${dataset.id}/cleaned`, { headers: { Authorization: `Bearer ${token}` } }),
        ])
        const analysisData = await readResponse(analysisResponse)
        const cleanedData = await readResponse(cleanedResponse)
        if (!cancelled) {
          setAnalysis(analysisData.analysis)
          setConversions(Object.fromEntries(analysisData.analysis.columns.map((column) => [column.name, { enabled: true, targetType: column.suggestedType, invalidHandling: 'keep-original' }])))
          setCleanedVersions((cleanedData.cleanedDatasets || []).filter((item) => item.operationType === 'type-correction'))
        }
      } catch (loadError) {
        if (!cancelled) setError(loadError.message || 'Unable to load data type analysis')
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    load()
    return () => { cancelled = true }
  }, [dataset, invalidatePreview, readResponse, token])

  function updateConversion(column, field, value) {
    invalidatePreview()
    setConversions((current) => ({ ...current, [column.name]: { ...(current[column.name] || { enabled: true, targetType: column.suggestedType, invalidHandling: 'keep-original' }), [field]: value } }))
  }

  function selectAllColumns() {
    invalidatePreview()
    setConversions((current) => Object.fromEntries(analysis.columns.map((column) => [column.name, { ...(current[column.name] || {}), enabled: true }])))
  }

  function clearSelection() {
    invalidatePreview()
    setConversions((current) => Object.fromEntries(analysis.columns.map((column) => [column.name, { ...(current[column.name] || {}), enabled: false }])))
  }

  const selectedConversions = analysis?.columns.filter((column) => conversions[column.name]?.enabled).map((column) => ({ column: column.name, targetType: conversions[column.name].targetType, invalidHandling: conversions[column.name].invalidHandling })) || []

  async function previewChanges() {
    if (!selectedConversions.length) return setError('Select at least one column and target type.')
    setAction('preview')
    setError('')
    try {
      const response = await fetch(`${DATASETS_URL}/${dataset.id}/type-correction/preview`, { method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ conversions: selectedConversions }) })
      const data = await readResponse(response)
      savePreview(data.preview)
    } catch (previewError) {
      setError(previewError.message || 'Unable to preview type corrections')
    } finally {
      setAction('')
    }
  }

  async function applyChanges() {
    if (!canApply) return setError('Preview the type corrections before applying them.')
    setAction('apply')
    setError('')
    try {
      const response = await fetch(`${DATASETS_URL}/${dataset.id}/type-correction`, { method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ conversions: selectedConversions }) })
      const data = await readResponse(response)
      setCleanedVersions((current) => [data.cleanedDataset, ...current])
      setNotice(`${data.cleanedDataset.name} was created without changing the original dataset.`)
      setFinalResult({ preview: data.typeCorrection, cleanedDataset: data.cleanedDataset, sourceDataset: dataset })
      invalidatePreview()
    } catch (applyError) {
      setError(applyError.message || 'Unable to apply type corrections')
    } finally {
      setAction('')
    }
  }

  async function changeWorksheet(event) {
    const worksheet = event.target.value
    setWorksheetSaving(true)
    setError('')
    try {
      const response = await fetch(`${DATASETS_URL}/${dataset.id}/worksheet`, { method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ worksheet }) })
      const data = await readResponse(response)
      onSelectDataset(data.dataset)
    } catch (worksheetError) {
      setError(worksheetError.message || 'Unable to process this worksheet')
    } finally {
      setWorksheetSaving(false)
    }
  }

  async function downloadCleaned(version) {
    setAction(`download-${version.id}`)
    setError('')
    try {
      const response = await fetch(`${API_ROOT}${version.downloadUrl}`, { headers: { Authorization: `Bearer ${token}` } })
      if (response.status === 401) { onLogout(); throw new Error('Your session has expired. Please sign in again.') }
      if (!response.ok) { const data = await response.json().catch(() => ({})); throw new Error(data.message || 'Unable to download the corrected dataset') }
      const blobUrl = URL.createObjectURL(await response.blob())
      const link = document.createElement('a')
      link.href = blobUrl
      link.download = version.name
      document.body.appendChild(link)
      link.click()
      link.remove()
      URL.revokeObjectURL(blobUrl)
    } catch (downloadError) {
      setError(downloadError.message || 'Unable to download the corrected dataset')
    } finally {
      setAction('')
    }
  }

  if (loading) return <section className="type-page"><div className="dataset-state profiling-state"><span className="dataset-loader" /><strong>Reading column types</strong><p>Checking values without changing your original data.</p></div></section>
  if (!dataset) return <section className="type-page"><div className="dataset-heading"><div><div className="eyebrow"><span className="eyebrow-line" /> Data preparation workspace</div><h1>Data types<span>.</span></h1><p>Choose a ready dataset to correct inconsistent column types safely.</p></div></div><div className="type-picker dashboard-panel"><span className="panel-kicker">SELECT A DATASET</span>{availableDatasets.length ? <div className="profiling-dataset-list">{availableDatasets.map((item) => <button className="profiling-dataset-option" type="button" key={item.id} onClick={() => onSelectDataset(item)}><span className="dataset-file-icon">{item.format?.toUpperCase() || 'CSV'}</span><span><strong>{item.name}</strong><small>{item.rowCount.toLocaleString()} rows · {item.columnCount} columns{item.worksheetName ? ` · ${item.worksheetName}` : ''}</small></span><Icon name="arrow" size={15} /></button>)}</div> : <div className="dataset-state"><span className="dataset-state-icon"><Icon name="grid" size={22} /></span><strong>No ready datasets yet</strong><p>Upload a dataset and select an Excel worksheet before correcting types.</p><button className="button button-soft" type="button" onClick={onNavigateToDatasets}>Go to datasets</button></div>}</div></section>
  if (error && !analysis) return <section className="type-page"><div className="dataset-state profiling-state"><span className="dataset-state-icon"><Icon name="shield" size={22} /></span><strong>Type analysis unavailable</strong><p>{error}</p><button className="button button-soft" type="button" onClick={onNavigateToDatasets}>Back to datasets</button></div></section>
  if (!analysis) return null

  const correctedVersions = cleanedVersions.filter((version) => version.operationType === 'type-correction')
  return <section className="type-page"><div className="type-heading"><div><div className="eyebrow"><span className="eyebrow-line" /> Data preparation workspace</div><h1>Data type correction<span>.</span></h1><p>{analysis.dataset.name}{analysis.dataset.worksheetName ? ` · ${analysis.dataset.worksheetName}` : ''} · Normalize values while keeping every invalid value visible and accounted for.</p></div><button className="button button-soft" type="button" onClick={onNavigateToDatasets}>Change dataset</button></div>
    {(error || notice) && <div className={`dataset-notice ${error ? 'dataset-notice-error' : 'dataset-notice-success'}`} role="status"><Icon name={error ? 'shield' : 'check'} size={15} /><span>{error || notice}</span><button type="button" onClick={() => { setError(''); setNotice('') }} aria-label="Dismiss notification">×</button></div>}
    {analysis.dataset.worksheets?.length > 1 && <div className="type-context dashboard-panel"><span className="panel-kicker">SELECTED WORKSHEET</span><label htmlFor="type-worksheet-select"><span>{analysis.dataset.worksheetName || 'Worksheet'}</span><select id="type-worksheet-select" value={analysis.dataset.worksheetName || ''} onChange={changeWorksheet} disabled={worksheetSaving}>{analysis.dataset.worksheets.map((worksheet) => <option key={worksheet} value={worksheet}>{worksheet}</option>)}</select></label>{worksheetSaving && <small>Processing worksheet…</small>}</div>}
    <div className="type-stat-grid"><div className="type-stat-card"><span className="panel-kicker">ROWS REVIEWED</span><strong>{analysis.totalRows.toLocaleString()}</strong><small>Values checked per column</small></div><div className="type-stat-card"><span className="panel-kicker">COLUMNS</span><strong>{analysis.totalColumns}</strong><small>Available for correction</small></div><div className="type-stat-card"><span className="panel-kicker">TARGET TYPES</span><strong>5</strong><small>Integer · decimal · date · boolean · text</small></div><div className="type-stat-card"><span className="panel-kicker">SELECTED</span><strong>{selectedConversions.length}</strong><small>Columns in next preview</small></div></div>
    <section className="dashboard-panel type-table-panel"><div className="panel-heading"><div><span className="panel-kicker">COLUMN TYPE REVIEW</span><h2>Choose target types</h2></div><div className="type-table-actions"><button className="text-button" type="button" onClick={selectAllColumns}>Select all</button><button className="text-button" type="button" onClick={clearSelection}>Clear</button></div></div><p className="type-intro">Invalid values are counted before conversion. Choose whether each invalid value stays as-is or becomes an empty cell.</p><div className="type-table-wrap"><table className="type-table"><thead><tr><th>Use</th><th>Column</th><th>Current type</th><th>Suggested</th><th>Target type</th><th>Invalid values</th></tr></thead><tbody>{analysis.columns.map((column) => { const conversion = conversions[column.name] || { enabled: false, targetType: column.suggestedType, invalidHandling: 'keep-original' }; return <tr key={column.name}><td><input type="checkbox" checked={conversion.enabled} onChange={(event) => updateConversion(column, 'enabled', event.target.checked)} disabled={action !== ''} aria-label={`Select ${column.name}`} /></td><td><strong>{column.name}</strong></td><td><span className={`profile-type profile-type-${column.currentType}`}>{column.currentType}</span></td><td><span className="type-suggestion">{column.suggestedType}</span></td><td><select value={conversion.targetType} onChange={(event) => updateConversion(column, 'targetType', event.target.value)} disabled={!conversion.enabled || action !== ''}><option value="integer">Integer</option><option value="decimal">Decimal</option><option value="date">Date</option><option value="boolean">Boolean</option><option value="text">Text</option></select></td><td><select value={conversion.invalidHandling} onChange={(event) => updateConversion(column, 'invalidHandling', event.target.value)} disabled={!conversion.enabled || action !== ''}><option value="keep-original">Keep original</option><option value="empty">Replace with empty</option></select></td></tr> })}</tbody></table></div><div className="type-action-bar"><span>{selectedConversions.length ? `${selectedConversions.length} column${selectedConversions.length === 1 ? '' : 's'} selected` : 'No columns selected'}</span><div><button className="button button-soft" type="button" onClick={previewChanges} disabled={!selectedConversions.length || action !== ''}>{action === 'preview' ? 'Preparing preview…' : 'Preview changes'}</button></div></div></section>
    {preview && <section className="dashboard-panel type-preview-panel"><div className="panel-heading"><div><span className="panel-kicker">BEFORE / AFTER PREVIEW</span><h2>Review type corrections</h2></div><button className="text-button" type="button" onClick={() => { invalidatePreview(); setNotice('') }}>Cancel</button></div><div className="cleaning-impact-summary"><span><b>{dataset.rowCount.toLocaleString()}</b> source / proposed rows</span><span><b>{dataset.columnCount.toLocaleString()}</b> source / proposed columns</span><span><b>{preview.totalConvertedValues.toLocaleString()}</b> values converted</span><span><b>{preview.totalInvalidValues.toLocaleString()}</b> invalid values</span><span><b>{preview.conversions.length}</b> columns selected</span></div><div className="type-conversion-results">{preview.conversions.map((conversion) => <span key={conversion.column}><b>{conversion.column}</b> &middot; {conversion.currentType} &rarr; {conversion.targetType} &middot; {conversion.validCount} valid &middot; {conversion.invalidCount} invalid &middot; {conversion.invalidHandling}</span>)}</div>{preview.invalidSamples.length > 0 && <div className="type-invalid-list"><span className="panel-kicker">INVALID VALUE SAMPLES</span>{preview.invalidSamples.map((sample,index) => <span key={index}>Row {sample.rowNumber} &middot; <b>{sample.column}</b> ? {sample.value}</span>)}</div>}<CleaningPreviewComparison before={preview.sampleBefore} after={preview.sampleAfter} /><CleaningConfirmation confirmed={confirmed} onChange={setConfirmed} onConfirm={applyChanges} onCancel={() => { invalidatePreview(); setNotice('') }} applying={action === 'apply'} /></section>}
    {finalResult && <CleaningFinalResult result={finalResult} changedValues={finalResult.preview.totalTransformedValues ?? finalResult.preview.totalConvertedValues ?? finalResult.preview.valuesCapped ?? Math.max(0, (finalResult.preview.before?.totalMissingValues || 0) - (finalResult.preview.after?.totalMissingValues || 0))} affectedRows={finalResult.preview.rowsRemoved ?? finalResult.preview.before?.affectedRowCount ?? 0} affectedColumns={finalResult.preview.selectedColumns?.length ?? finalResult.preview.conversions?.length ?? finalResult.preview.operations?.length ?? finalResult.preview.transformations?.length ?? 0} operation="Data type correction" onView={setViewingCleaned} onDownload={downloadCleaned} downloading={action === `download-${finalResult.cleanedDataset.id}`} />}
    <section className="dashboard-panel type-history-panel"><div className="panel-heading"><div><span className="panel-kicker">TYPE-CORRECTION HISTORY</span><h2>Prepared versions</h2></div><span className="source-count">{correctedVersions.length} {correctedVersions.length === 1 ? 'version' : 'versions'}</span></div>{correctedVersions.length ? <div className="cleaned-version-list">{correctedVersions.map((version) => <div className="cleaned-version-row" key={version.id}><span className="dataset-file-icon">{version.format?.toUpperCase()}</span><div><strong>{version.name}</strong><small>{version.rowCount.toLocaleString()} rows · {version.typeCorrectionDetails?.totalInvalidValues || 0} invalid handled · {formatDatasetDate(version.createdAt)}</small></div><div className="cleaned-version-actions"><button className="table-action" type="button" onClick={() => setViewingCleaned(version)}>View preview</button><button className="table-action" type="button" onClick={() => downloadCleaned(version)} disabled={action === `download-${version.id}`}>{action === `download-${version.id}` ? 'Downloading…' : 'Download'}</button></div></div>)}</div> : <div className="cleaned-empty"><span>No corrected copies yet.</span><small>Preview and apply a target type to create a separate artifact.</small></div>}</section>
    {viewingCleaned && <div className="preview-overlay" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setViewingCleaned(null) }}><section className="preview-dialog" role="dialog" aria-modal="true" aria-labelledby="type-cleaned-preview-title"><div className="preview-dialog-head"><div><span className="panel-kicker">CORRECTED DATASET · {viewingCleaned.format?.toUpperCase()}</span><h2 id="type-cleaned-preview-title">{viewingCleaned.name}</h2><p>{viewingCleaned.rowCount.toLocaleString()} rows · {viewingCleaned.columnCount} columns{viewingCleaned.worksheetName ? ` · ${viewingCleaned.worksheetName}` : ''}</p></div><button className="preview-close" type="button" onClick={() => setViewingCleaned(null)} aria-label="Close corrected preview">×</button></div><div className="preview-table-wrap"><table className="preview-table"><thead><tr>{viewingCleaned.columns.map((column) => <th key={column}>{column}</th>)}</tr></thead><tbody>{viewingCleaned.preview?.map((row, rowIndex) => <tr key={rowIndex}>{viewingCleaned.columns.map((column, columnIndex) => <td key={column}>{row[columnIndex] || '—'}</td>)}</tr>)}</tbody></table></div></section></div>}
  </section>
}
function OutlierDetection({ dataset, onSelectDataset, onNavigateToDatasets, onLogout }) {
  const token = localStorage.getItem('insightflow_token')
  const [availableDatasets, setAvailableDatasets] = useState([])
  const [analysis, setAnalysis] = useState(null)
  const [cleanedVersions, setCleanedVersions] = useState([])
  const [selectedColumns, setSelectedColumns] = useState([])
  const [method, setMethod] = useState('iqr')
  const [threshold, setThreshold] = useState('3')
  const [handling, setHandling] = useState('keep')
  const review = useCleaningReview({ selectedColumns, method, threshold, handling })
  const { preview, savePreview, invalidatePreview, confirmed, setConfirmed, canApply } = review
  const [finalResult, setFinalResult] = useState(null)
  const [viewingCleaned, setViewingCleaned] = useState(null)
  const [loading, setLoading] = useState(Boolean(dataset))
  const [action, setAction] = useState('')
  const [worksheetSaving, setWorksheetSaving] = useState(false)
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')

  const readResponse = useCallback(async (response) => {
    const data = await response.json().catch(() => ({}))
    if (response.status === 401) { onLogout(); throw new Error('Your session has expired. Please sign in again.') }
    if (!response.ok) throw new Error(data.message || 'Something went wrong')
    return data
  }, [onLogout])

  useEffect(() => {
    let cancelled = false
    async function load() {
      setLoading(true)
      setError('')
      setNotice('')
      invalidatePreview()
      setFinalResult(null)
      setSelectedColumns([])
      try {
        if (!dataset) {
          const response = await fetch(DATASETS_URL, { headers: { Authorization: `Bearer ${token}` } })
          const data = await readResponse(response)
          if (!cancelled) setAvailableDatasets((data.datasets || []).filter((item) => item.status === 'ready'))
          return
        }
        const [analysisResponse, cleanedResponse] = await Promise.all([
          fetch(`${DATASETS_URL}/${dataset.id}/outliers/analyse`, { method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ method: 'iqr' }) }),
          fetch(`${DATASETS_URL}/${dataset.id}/cleaned`, { headers: { Authorization: `Bearer ${token}` } }),
        ])
        const analysisData = await readResponse(analysisResponse)
        const cleanedData = await readResponse(cleanedResponse)
        if (!cancelled) {
          setAnalysis(analysisData.analysis)
          setSelectedColumns(analysisData.analysis.numericColumns || [])
          setCleanedVersions((cleanedData.cleanedDatasets || []).filter((item) => item.operationType === 'outliers'))
        }
      } catch (loadError) {
        if (!cancelled) setError(loadError.message || 'Unable to load outlier analysis')
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    load()
    return () => { cancelled = true }
  }, [dataset, invalidatePreview, readResponse, token])

  async function refreshAnalysis(nextMethod = method, nextThreshold = threshold, nextColumns = selectedColumns) {
    setAction('analyse')
    setError('')
    invalidatePreview()
    try {
      const body = { method: nextMethod, columns: nextColumns }
      if (nextMethod === 'z-score') body.threshold = nextThreshold
      const response = await fetch(`${DATASETS_URL}/${dataset.id}/outliers/analyse`, { method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
      const data = await readResponse(response)
      setAnalysis(data.analysis)
    } catch (analysisError) {
      setError(analysisError.message || 'Unable to analyze selected columns')
    } finally {
      setAction('')
    }
  }

  function toggleColumn(name, checked) {
    const next = checked ? [...selectedColumns, name] : selectedColumns.filter((column) => column !== name)
    if (!next.length) return setError('Select at least one numerical column.')
    setSelectedColumns(next)
    refreshAnalysis(method, threshold, next)
  }

  function selectAllColumns() {
    const next = analysis.numericColumns || []
    setSelectedColumns(next)
    refreshAnalysis(method, threshold, next)
  }

  async function previewChanges() {
    if (!selectedColumns.length) return setError('Select at least one numerical column.')
    setAction('preview')
    setError('')
    try {
      const body = { columns: selectedColumns, method, handling }
      if (method === 'z-score') body.threshold = threshold
      const response = await fetch(`${DATASETS_URL}/${dataset.id}/outliers/preview`, { method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
      const data = await readResponse(response)
      savePreview(data.preview)
    } catch (previewError) {
      setError(previewError.message || 'Unable to preview outlier handling')
    } finally {
      setAction('')
    }
  }

  async function applyChanges() {
    if (!canApply) return setError('Preview outlier handling before applying it.')
    setAction('apply')
    setError('')
    try {
      const body = { columns: selectedColumns, method, handling }
      if (method === 'z-score') body.threshold = threshold
      const response = await fetch(`${DATASETS_URL}/${dataset.id}/outliers`, { method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
      const data = await readResponse(response)
      setCleanedVersions((current) => [data.cleanedDataset, ...current])
      setNotice(`${data.cleanedDataset.name} was created without changing the original dataset.`)
      setFinalResult({ preview: data.outlierCleaning, cleanedDataset: data.cleanedDataset, sourceDataset: dataset, removedIndexes: handling === 'remove' ? [...new Set((data.outlierCleaning.outlierSamples || []).map((item) => item.rowNumber - 2))].filter((index) => index >= 0 && index < (data.outlierCleaning.sampleBefore?.rows?.length || 0)) : [] })
      invalidatePreview()
    } catch (applyError) {
      setError(applyError.message || 'Unable to apply outlier handling')
    } finally {
      setAction('')
    }
  }

  async function changeWorksheet(event) {
    const worksheet = event.target.value
    setWorksheetSaving(true)
    setError('')
    try {
      const response = await fetch(`${DATASETS_URL}/${dataset.id}/worksheet`, { method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ worksheet }) })
      const data = await readResponse(response)
      onSelectDataset(data.dataset)
    } catch (worksheetError) {
      setError(worksheetError.message || 'Unable to process this worksheet')
    } finally {
      setWorksheetSaving(false)
    }
  }

  async function downloadCleaned(version) {
    setAction(`download-${version.id}`)
    setError('')
    try {
      const response = await fetch(`${API_ROOT}${version.downloadUrl}`, { headers: { Authorization: `Bearer ${token}` } })
      if (response.status === 401) { onLogout(); throw new Error('Your session has expired. Please sign in again.') }
      if (!response.ok) { const data = await response.json().catch(() => ({})); throw new Error(data.message || 'Unable to download the cleaned dataset') }
      const blobUrl = URL.createObjectURL(await response.blob())
      const link = document.createElement('a')
      link.href = blobUrl
      link.download = version.name
      document.body.appendChild(link)
      link.click()
      link.remove()
      URL.revokeObjectURL(blobUrl)
    } catch (downloadError) {
      setError(downloadError.message || 'Unable to download the cleaned dataset')
    } finally {
      setAction('')
    }
  }

  if (loading) return <section className="outlier-page"><div className="dataset-state profiling-state"><span className="dataset-loader" /><strong>Analyzing numerical columns</strong><p>Calculating statistical boundaries without changing your original data.</p></div></section>
  if (!dataset) return <section className="outlier-page"><div className="dataset-heading"><div><div className="eyebrow"><span className="eyebrow-line" /> Data preparation workspace</div><h1>Outlier detection<span>.</span></h1><p>Choose a ready dataset to inspect unusual numerical values safely.</p></div></div><div className="outlier-picker dashboard-panel"><span className="panel-kicker">SELECT A DATASET</span>{availableDatasets.length ? <div className="profiling-dataset-list">{availableDatasets.map((item) => <button className="profiling-dataset-option" type="button" key={item.id} onClick={() => onSelectDataset(item)}><span className="dataset-file-icon">{item.format?.toUpperCase() || 'CSV'}</span><span><strong>{item.name}</strong><small>{item.rowCount.toLocaleString()} rows · {item.columnCount} columns{item.worksheetName ? ` · ${item.worksheetName}` : ''}</small></span><Icon name="arrow" size={15} /></button>)}</div> : <div className="dataset-state"><span className="dataset-state-icon"><Icon name="grid" size={22} /></span><strong>No ready datasets yet</strong><p>Upload a dataset and select an Excel worksheet before detecting outliers.</p><button className="button button-soft" type="button" onClick={onNavigateToDatasets}>Go to datasets</button></div>}</div></section>
  if (error && !analysis) return <section className="outlier-page"><div className="dataset-state profiling-state"><span className="dataset-state-icon"><Icon name="shield" size={22} /></span><strong>Outlier analysis unavailable</strong><p>{error}</p><button className="button button-soft" type="button" onClick={onNavigateToDatasets}>Back to datasets</button></div></section>
  if (!analysis) return null

  const totalValidValues = analysis.columns.reduce((total, column) => total + column.validCount, 0)
  const outlierVersions = cleanedVersions.filter((version) => version.operationType === 'outliers')
  return <section className="outlier-page"><div className="outlier-heading"><div><div className="eyebrow"><span className="eyebrow-line" /> Data preparation workspace</div><h1>Outlier detection<span>.</span></h1><p>{analysis.dataset.name}{analysis.dataset.worksheetName ? ` · ${analysis.dataset.worksheetName}` : ''} · Understand unusual values before deciding how to handle them.</p></div><button className="button button-soft" type="button" onClick={onNavigateToDatasets}>Change dataset</button></div>
    {(error || notice) && <div className={`dataset-notice ${error ? 'dataset-notice-error' : 'dataset-notice-success'}`} role="status"><Icon name={error ? 'shield' : 'check'} size={15} /><span>{error || notice}</span><button type="button" onClick={() => { setError(''); setNotice('') }} aria-label="Dismiss notification">×</button></div>}
    {analysis.dataset.worksheets?.length > 1 && <div className="outlier-context dashboard-panel"><span className="panel-kicker">SELECTED WORKSHEET</span><label htmlFor="outlier-worksheet-select"><span>{analysis.dataset.worksheetName || 'Worksheet'}</span><select id="outlier-worksheet-select" value={analysis.dataset.worksheetName || ''} onChange={changeWorksheet} disabled={worksheetSaving}>{analysis.dataset.worksheets.map((worksheet) => <option key={worksheet} value={worksheet}>{worksheet}</option>)}</select></label>{worksheetSaving && <small>Processing worksheet…</small>}</div>}
    <div className="outlier-stat-grid"><div className="outlier-stat-card"><span className="panel-kicker">NUMERICAL COLUMNS</span><strong>{analysis.numericColumns.length}</strong><small>Available for analysis</small></div><div className="outlier-stat-card"><span className="panel-kicker">VALID VALUES</span><strong>{totalValidValues.toLocaleString()}</strong><small>Across selected columns</small></div><div className="outlier-stat-card"><span className="panel-kicker">OUTLIER VALUES</span><strong>{analysis.outlierValueCount.toLocaleString()}</strong><small>Values beyond boundaries</small></div><div className="outlier-stat-card"><span className="panel-kicker">AFFECTED ROWS</span><strong>{analysis.affectedRowCount.toLocaleString()}</strong><small>Rows containing outliers</small></div></div>
    {!analysis.numericColumns.length && <div className="outlier-empty"><Icon name="check" size={18} /><div><strong>No numerical columns detected</strong><span>Use Data Type Correction first if a column should be numeric.</span></div></div>}
    <section className="dashboard-panel outlier-settings-panel"><div className="panel-heading"><div><span className="panel-kicker">DETECTION SETTINGS</span><h2>Choose the statistical lens</h2></div><button className="text-button" type="button" onClick={selectAllColumns} disabled={!analysis.numericColumns.length}>Select all numerical</button></div><div className="outlier-settings-grid"><label><span>Method</span><select value={method} onChange={(event) => { const value = event.target.value; setMethod(value); refreshAnalysis(value, threshold, selectedColumns) }} disabled={!analysis.numericColumns.length || action !== ''}><option value="iqr">IQR · 1.5× range</option><option value="z-score">Z-Score</option></select></label><label><span>Z-Score threshold</span><input type="number" min="0.1" max="20" step="0.1" value={threshold} onChange={(event) => { setThreshold(event.target.value); invalidatePreview() }} onBlur={() => { if (method === 'z-score') refreshAnalysis(method, threshold, selectedColumns) }} disabled={method !== 'z-score' || action !== ''} /></label><label><span>Handling action</span><select value={handling} onChange={(event) => { setHandling(event.target.value); invalidatePreview() }} disabled={!analysis.numericColumns.length || action !== ''}><option value="keep">Keep unchanged</option><option value="remove">Remove affected rows</option><option value="cap">Cap at boundaries</option></select></label></div><p className="outlier-method-note">{method === 'iqr' ? 'IQR uses Q1 − 1.5×IQR and Q3 + 1.5×IQR as the lower and upper boundaries.' : `Z-Score flags values more than ${threshold || '3'} standard deviations from the mean.`}</p><div className="outlier-column-grid">{analysis.numericColumns.map((column) => <label className="outlier-column-option" key={column}><input type="checkbox" checked={selectedColumns.includes(column)} onChange={(event) => toggleColumn(column, event.target.checked)} disabled={action !== ''} /><span><strong>{column}</strong><small>Numerical column</small></span></label>)}</div></section>
    <section className="dashboard-panel outlier-stats-panel"><div className="panel-heading"><div><span className="panel-kicker">COLUMN STATISTICS</span><h2>Detection boundaries</h2></div><span className="source-count">{analysis.columns.length} selected</span></div>{analysis.columns.length ? <div className="outlier-stats-table-wrap"><table className="outlier-stats-table"><thead><tr><th>Column</th><th>Valid</th><th>Outliers</th><th>Min / Max</th><th>Thresholds</th></tr></thead><tbody>{analysis.columns.map((column) => <tr key={column.column}><td><strong>{column.column}</strong></td><td>{column.validCount.toLocaleString()}</td><td><strong>{column.outlierCount.toLocaleString()}</strong><small>{formatProfileValue(column.outlierPercentage)}%</small></td><td>{formatProfileValue(column.minimum)} / {formatProfileValue(column.maximum)}</td><td>{method === 'iqr' ? <span>Q1 {formatProfileValue(column.q1)} · Q3 {formatProfileValue(column.q3)}<br />IQR {formatProfileValue(column.iqr)} · [{formatProfileValue(column.lowerBound)}, {formatProfileValue(column.upperBound)}]</span> : <span>Mean {formatProfileValue(column.mean)} · SD {formatProfileValue(column.standardDeviation)}<br />[{formatProfileValue(column.lowerBound)}, {formatProfileValue(column.upperBound)}]</span>}</td></tr>)}</tbody></table></div> : <div className="outlier-empty-inline">Select numerical columns to calculate boundaries.</div>}</section>
    <section className="dashboard-panel outlier-values-panel"><div className="panel-heading"><div><span className="panel-kicker">DETECTED VALUES</span><h2>Outlier records</h2></div><span className="source-count">{analysis.outlierValues.length}{analysis.outlierValues.length === 100 ? '+' : ''} shown</span></div>{analysis.outlierValues.length ? <div className="outlier-values-table-wrap"><table className="outlier-values-table"><thead><tr><th>Row</th><th>Column</th><th>Value</th><th>Boundary</th><th>Side</th></tr></thead><tbody>{analysis.outlierValues.map((item, index) => <tr key={`${item.rowNumber}-${item.column}-${index}`}><td>{item.rowNumber}</td><td><strong>{item.column}</strong></td><td>{formatProfileValue(item.value)}</td><td>{formatProfileValue(item.boundary)}</td><td><span className="outlier-side">{item.direction}</span></td></tr>)}</tbody></table></div> : <div className="outlier-empty-inline">No outlier values detected with the current method and columns.</div>}</section>
    <div className="outlier-action-row"><span>{selectedColumns.length} column{selectedColumns.length === 1 ? '' : 's'} selected · {method === 'iqr' ? 'IQR' : 'Z-Score'} · {handling === 'keep' ? 'keep unchanged' : handling === 'remove' ? 'remove rows' : 'cap values'}</span><div><button className="button button-soft" type="button" onClick={previewChanges} disabled={!selectedColumns.length || action !== '' || !analysis.outlierValueCount}>{action === 'preview' ? 'Preparing preview…' : 'Preview changes'}</button></div></div>
    {preview && <section className="dashboard-panel outlier-preview-panel"><div className="panel-heading"><div><span className="panel-kicker">BEFORE / AFTER PREVIEW</span><h2>Review outlier handling</h2></div><button className="text-button" type="button" onClick={() => { invalidatePreview(); setNotice('') }}>Cancel</button></div><div className="cleaning-impact-summary"><span><b>{preview.before.rowCount.toLocaleString()}</b> source rows</span><span><b>{preview.after.rowCount.toLocaleString()}</b> proposed rows</span><span><b>{preview.before.outlierValueCount.toLocaleString()}</b> outlier values</span><span><b>{preview.rowsRemoved.toLocaleString()}</b> rows removed</span><span><b>{preview.valuesCapped.toLocaleString()}</b> values capped</span></div><div className="outlier-selection-note"><b>{preview.method === 'iqr' ? 'IQR' : 'Z-Score'}</b> &middot; threshold {formatProfileValue(preview.threshold)} &middot; {preview.handling} &middot; <b>{preview.selectedColumns.join(' ? ')}</b></div><CleaningPreviewComparison before={preview.sampleBefore} after={preview.sampleAfter} removedIndexes={preview.handling === 'remove' ? [...new Set(preview.outlierSamples.map((item) => item.rowNumber - 2))].filter((index) => index >= 0 && index < preview.sampleBefore.rows.length) : []} /><CleaningConfirmation confirmed={confirmed} onChange={setConfirmed} onConfirm={applyChanges} onCancel={() => { invalidatePreview(); setNotice('') }} applying={action === 'apply'} /></section>}
    {finalResult && <CleaningFinalResult result={finalResult} changedValues={finalResult.preview.totalTransformedValues ?? finalResult.preview.totalConvertedValues ?? finalResult.preview.valuesCapped ?? Math.max(0, (finalResult.preview.before?.totalMissingValues || 0) - (finalResult.preview.after?.totalMissingValues || 0))} affectedRows={finalResult.preview.rowsRemoved ?? finalResult.preview.before?.affectedRowCount ?? 0} affectedColumns={finalResult.preview.selectedColumns?.length ?? finalResult.preview.conversions?.length ?? finalResult.preview.operations?.length ?? finalResult.preview.transformations?.length ?? 0} operation="Outlier handling" onView={setViewingCleaned} onDownload={downloadCleaned} downloading={action === `download-${finalResult.cleanedDataset.id}`} />}
    <section className="dashboard-panel outlier-history-panel"><div className="panel-heading"><div><span className="panel-kicker">OUTLIER CLEANING HISTORY</span><h2>Prepared versions</h2></div><span className="source-count">{outlierVersions.length} {outlierVersions.length === 1 ? 'version' : 'versions'}</span></div>{outlierVersions.length ? <div className="cleaned-version-list">{outlierVersions.map((version) => <div className="cleaned-version-row" key={version.id}><span className="dataset-file-icon">{version.format?.toUpperCase()}</span><div><strong>{version.name}</strong><small>{version.rowCount.toLocaleString()} rows · {version.outlierDetails?.method || 'outlier handling'} · {version.outlierDetails?.handling || 'keep'} · {formatDatasetDate(version.createdAt)}</small></div><div className="cleaned-version-actions"><button className="table-action" type="button" onClick={() => setViewingCleaned(version)}>View preview</button><button className="table-action" type="button" onClick={() => downloadCleaned(version)} disabled={action === `download-${version.id}`}>{action === `download-${version.id}` ? 'Downloading…' : 'Download'}</button></div></div>)}</div> : <div className="cleaned-empty"><span>No outlier-cleaned copies yet.</span><small>Preview and apply an action to create a separate artifact.</small></div>}</section>
    {viewingCleaned && <div className="preview-overlay" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setViewingCleaned(null) }}><section className="preview-dialog" role="dialog" aria-modal="true" aria-labelledby="outlier-cleaned-preview-title"><div className="preview-dialog-head"><div><span className="panel-kicker">OUTLIER CLEANED DATASET · {viewingCleaned.format?.toUpperCase()}</span><h2 id="outlier-cleaned-preview-title">{viewingCleaned.name}</h2><p>{viewingCleaned.rowCount.toLocaleString()} rows · {viewingCleaned.columnCount} columns{viewingCleaned.worksheetName ? ` · ${viewingCleaned.worksheetName}` : ''}</p></div><button className="preview-close" type="button" onClick={() => setViewingCleaned(null)} aria-label="Close cleaned preview">×</button></div><div className="preview-table-wrap"><table className="preview-table"><thead><tr>{viewingCleaned.columns.map((column) => <th key={column}>{column}</th>)}</tr></thead><tbody>{viewingCleaned.preview?.map((row, rowIndex) => <tr key={rowIndex}>{viewingCleaned.columns.map((column, columnIndex) => <td key={column}>{row[columnIndex] || '—'}</td>)}</tr>)}</tbody></table></div></section></div>}
  </section>
}
function DataTransformation({ dataset, onSelectDataset, onNavigateToDatasets, onLogout }) {
  const token = localStorage.getItem('insightflow_token')
  const [availableDatasets, setAvailableDatasets] = useState([])
  const [analysis, setAnalysis] = useState(null)
  const [cleanedVersions, setCleanedVersions] = useState([])
  const [selections, setSelections] = useState({})
  const review = useCleaningReview(selections)
  const { preview, savePreview, invalidatePreview, confirmed, setConfirmed, canApply } = review
  const [finalResult, setFinalResult] = useState(null)
  const [viewingCleaned, setViewingCleaned] = useState(null)
  const [loading, setLoading] = useState(Boolean(dataset))
  const [action, setAction] = useState('')
  const [worksheetSaving, setWorksheetSaving] = useState(false)
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')

  const readResponse = useCallback(async (response) => {
    const data = await response.json().catch(() => ({}))
    if (response.status === 401) { onLogout(); throw new Error('Your session has expired. Please sign in again.') }
    if (!response.ok) throw new Error(data.message || 'Something went wrong')
    return data
  }, [onLogout])

  useEffect(() => {
    let cancelled = false
    async function load() {
      setLoading(true)
      setError('')
      setNotice('')
      invalidatePreview()
      setAnalysis(null)
      try {
        if (!dataset) {
          const response = await fetch(DATASETS_URL, { headers: { Authorization: `Bearer ${token}` } })
          const data = await readResponse(response)
          if (!cancelled) setAvailableDatasets((data.datasets || []).filter((item) => item.status === 'ready'))
          return
        }
        const [analysisResponse, cleanedResponse] = await Promise.all([
          fetch(`${DATASETS_URL}/${dataset.id}/transformations`, { headers: { Authorization: `Bearer ${token}` } }),
          fetch(`${DATASETS_URL}/${dataset.id}/cleaned`, { headers: { Authorization: `Bearer ${token}` } }),
        ])
        const analysisData = await readResponse(analysisResponse)
        const cleanedData = await readResponse(cleanedResponse)
        if (!cancelled) {
          setAnalysis(analysisData.analysis)
          setSelections(Object.fromEntries(analysisData.analysis.columns.map((column) => [column.name, { enabled: false, method: column.supportedMethods[0] || '' }])))
          setCleanedVersions((cleanedData.cleanedDatasets || []).filter((item) => item.operationType === 'transformation'))
        }
      } catch (loadError) {
        if (!cancelled) setError(loadError.message || 'Unable to load transformation candidates')
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    load()
    return () => { cancelled = true }
  }, [dataset, invalidatePreview, readResponse, token])

  function updateSelection(column, field, value) {
    invalidatePreview()
    setSelections((current) => ({ ...current, [column.name]: { ...(current[column.name] || { enabled: false, method: column.supportedMethods[0] || '' }), [field]: value } }))
  }

  function setAllEnabled(enabled) {
    invalidatePreview()
    setSelections((current) => Object.fromEntries(analysis.columns.map((column) => [column.name, { ...(current[column.name] || {}), enabled: enabled && column.supportedMethods.length > 0 }])))
  }

  const selectedTransformations = analysis?.columns.filter((column) => selections[column.name]?.enabled).map((column) => ({ column: column.name, method: selections[column.name].method })) || []

  async function previewChanges() {
    if (!selectedTransformations.length) return setError('Select at least one supported column and transformation.')
    setAction('preview')
    setError('')
    try {
      const response = await fetch(`${DATASETS_URL}/${dataset.id}/transformations/preview`, { method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ transformations: selectedTransformations }) })
      const data = await readResponse(response)
      savePreview(data.preview)
    } catch (previewError) {
      setError(previewError.message || 'Unable to preview transformations')
    } finally {
      setAction('')
    }
  }

  async function applyChanges() {
    if (!canApply) return setError('Review and confirm the latest preview before applying it.')
    setAction('apply')
    setError('')
    try {
      const response = await fetch(`${DATASETS_URL}/${dataset.id}/transformations`, { method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ transformations: selectedTransformations }) })
      const data = await readResponse(response)
      setCleanedVersions((current) => [data.cleanedDataset, ...current])
      setNotice(`${data.cleanedDataset.name} was created without changing the original dataset.`)
      setFinalResult({ preview: data.transformation, cleanedDataset: data.cleanedDataset, sourceDataset: dataset })
      invalidatePreview()
    } catch (applyError) {
      setError(applyError.message || 'Unable to apply transformations')
    } finally {
      setAction('')
    }
  }

  async function changeWorksheet(event) {
    const worksheet = event.target.value
    setWorksheetSaving(true)
    setError('')
    try {
      const response = await fetch(`${DATASETS_URL}/${dataset.id}/worksheet`, { method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ worksheet }) })
      const data = await readResponse(response)
      onSelectDataset(data.dataset)
    } catch (worksheetError) {
      setError(worksheetError.message || 'Unable to process this worksheet')
    } finally {
      setWorksheetSaving(false)
    }
  }

  async function downloadCleaned(version) {
    setAction(`download-${version.id}`)
    setError('')
    try {
      const response = await fetch(`${API_ROOT}${version.downloadUrl}`, { headers: { Authorization: `Bearer ${token}` } })
      if (response.status === 401) { onLogout(); throw new Error('Your session has expired. Please sign in again.') }
      if (!response.ok) { const data = await response.json().catch(() => ({})); throw new Error(data.message || 'Unable to download the transformed dataset') }
      const blobUrl = URL.createObjectURL(await response.blob())
      const link = document.createElement('a')
      link.href = blobUrl
      link.download = version.name
      document.body.appendChild(link)
      link.click()
      link.remove()
      URL.revokeObjectURL(blobUrl)
    } catch (downloadError) {
      setError(downloadError.message || 'Unable to download the transformed dataset')
    } finally {
      setAction('')
    }
  }

  if (loading) return <section className="transform-page"><div className="dataset-state profiling-state"><span className="dataset-loader" /><strong>Inspecting transformation candidates</strong><p>Detecting numerical and categorical columns without changing your original data.</p></div></section>
  if (!dataset) return <section className="transform-page"><div className="dataset-heading"><div><div className="eyebrow"><span className="eyebrow-line" /> Data preparation workspace</div><h1>Data transformation<span>.</span></h1><p>Choose a ready dataset to prepare numerical and categorical features.</p></div></div><div className="transform-picker dashboard-panel"><span className="panel-kicker">SELECT A DATASET</span>{availableDatasets.length ? <div className="profiling-dataset-list">{availableDatasets.map((item) => <button className="profiling-dataset-option" type="button" key={item.id} onClick={() => onSelectDataset(item)}><span className="dataset-file-icon">{item.format?.toUpperCase() || 'CSV'}</span><span><strong>{item.name}</strong><small>{item.rowCount.toLocaleString()} rows · {item.columnCount} columns{item.worksheetName ? ` · ${item.worksheetName}` : ''}</small></span><Icon name="arrow" size={15} /></button>)}</div> : <div className="dataset-state"><span className="dataset-state-icon"><Icon name="grid" size={22} /></span><strong>No ready datasets yet</strong><p>Upload a dataset and select an Excel worksheet before transforming data.</p><button className="button button-soft" type="button" onClick={onNavigateToDatasets}>Go to datasets</button></div>}</div></section>
  if (error && !analysis) return <section className="transform-page"><div className="dataset-state profiling-state"><span className="dataset-state-icon"><Icon name="shield" size={22} /></span><strong>Transformation analysis unavailable</strong><p>{error}</p><button className="button button-soft" type="button" onClick={onNavigateToDatasets}>Back to datasets</button></div></section>
  if (!analysis) return null

  const candidates = analysis.columns.filter((column) => column.supportedMethods.length)
  const numericCount = analysis.numericalColumns.length
  const categoricalCount = analysis.categoricalColumns.length
  const transformedVersions = cleanedVersions.filter((version) => version.operationType === 'transformation')
  const methodLabel = (method) => ({ 'min-max': 'Min-Max normalization', 'z-score': 'Z-Score standardization', log: 'Natural log', 'one-hot': 'One-hot encoding', label: 'Label encoding' }[method] || method)

  return <section className="transform-page"><div className="transform-heading"><div><div className="eyebrow"><span className="eyebrow-line" /> Data preparation workspace</div><h1>Data transformation<span>.</span></h1><p>{analysis.dataset.name}{analysis.dataset.worksheetName ? ` · ${analysis.dataset.worksheetName}` : ''} · Prepare features with transparent, reversible transformations.</p></div><button className="button button-soft" type="button" onClick={onNavigateToDatasets}>Change dataset</button></div>
    {(error || notice) && <div className={`dataset-notice ${error ? 'dataset-notice-error' : 'dataset-notice-success'}`} role="status"><Icon name={error ? 'shield' : 'check'} size={15} /><span>{error || notice}</span><button type="button" onClick={() => { setError(''); setNotice('') }} aria-label="Dismiss notification">×</button></div>}
    {analysis.dataset.worksheets?.length > 1 && <div className="transform-context dashboard-panel"><span className="panel-kicker">SELECTED WORKSHEET</span><label htmlFor="transform-worksheet-select"><span>{analysis.dataset.worksheetName || 'Worksheet'}</span><select id="transform-worksheet-select" value={analysis.dataset.worksheetName || ''} onChange={changeWorksheet} disabled={worksheetSaving}>{analysis.dataset.worksheets.map((worksheet) => <option key={worksheet} value={worksheet}>{worksheet}</option>)}</select></label>{worksheetSaving && <small>Processing worksheet…</small>}</div>}
    <div className="transform-stat-grid"><div className="transform-stat-card"><span className="panel-kicker">NUMERICAL COLUMNS</span><strong>{numericCount}</strong><small>Available for scaling and logs</small></div><div className="transform-stat-card"><span className="panel-kicker">CATEGORICAL COLUMNS</span><strong>{categoricalCount}</strong><small>Available for encoding</small></div><div className="transform-stat-card"><span className="panel-kicker">ROWS REVIEWED</span><strong>{analysis.totalRows.toLocaleString()}</strong><small>Values checked safely</small></div><div className="transform-stat-card"><span className="panel-kicker">SELECTED</span><strong>{selectedTransformations.length}</strong><small>Columns in next preview</small></div></div>
    {!candidates.length && <div className="transform-empty"><Icon name="check" size={18} /><div><strong>No suitable columns detected</strong><span>This worksheet has no non-empty numerical or categorical columns available for transformation.</span></div></div>}
    <section className="dashboard-panel transform-table-panel"><div className="panel-heading"><div><span className="panel-kicker">FEATURE PREPARATION</span><h2>Choose transformations</h2></div><div className="transform-table-actions"><button className="text-button" type="button" onClick={() => setAllEnabled(true)} disabled={!candidates.length}>Select all</button><button className="text-button" type="button" onClick={() => setAllEnabled(false)}>Clear</button></div></div><p className="transform-intro">Numeric transformations preserve missing cells. Log transformation keeps zero and negative values unchanged and reports them as invalid. One-hot encoding preserves the original category column and appends binary features.</p><div className="transform-table-wrap"><table className="transform-table"><thead><tr><th>Use</th><th>Column</th><th>Detected type</th><th>Values</th><th>Method</th><th>Details</th></tr></thead><tbody>{analysis.columns.map((column) => { const selection = selections[column.name] || { enabled: false, method: '' }; return <tr key={column.name} className={!column.supportedMethods.length ? 'is-unsupported' : ''}><td><input type="checkbox" checked={selection.enabled} onChange={(event) => updateSelection(column, 'enabled', event.target.checked)} disabled={!column.supportedMethods.length || action !== ''} aria-label={`Select ${column.name}`} /></td><td><strong>{column.name}</strong></td><td><span className={`profile-type profile-type-${column.sourceType}`}>{column.sourceType}</span></td><td>{column.validCount.toLocaleString()} valid <small>{column.missingCount.toLocaleString()} missing</small></td><td><select value={selection.method} onChange={(event) => updateSelection(column, 'method', event.target.value)} disabled={!selection.enabled || action !== ''}>{column.supportedMethods.map((method) => <option value={method} key={method}>{methodLabel(method)}</option>)}</select></td><td>{column.sourceType === 'numeric' ? <span>{formatProfileValue(column.minimum)} to {formatProfileValue(column.maximum)}<small>Mean {formatProfileValue(column.mean)} · SD {formatProfileValue(column.standardDeviation)}</small></span> : column.sourceType === 'categorical' ? <span>{column.uniqueCount.toLocaleString()} categories{column.uniqueCount > 50 ? <small className="transform-warning">One-hot limited to 50</small> : ''}</span> : <span>Not suitable</span>}</td></tr> })}</tbody></table></div><div className="transform-action-bar"><span>{selectedTransformations.length ? `${selectedTransformations.length} column${selectedTransformations.length === 1 ? '' : 's'} selected` : 'No columns selected'}</span><div><button className="button button-soft" type="button" onClick={previewChanges} disabled={!selectedTransformations.length || action !== ''}>{action === 'preview' ? 'Preparing preview…' : 'Preview transformation'}</button></div></div></section>
    {preview && <section className="dashboard-panel transform-preview-panel"><div className="panel-heading"><div><span className="panel-kicker">BEFORE / AFTER PREVIEW</span><h2>Review transformed values</h2></div><button className="text-button" type="button" onClick={() => { invalidatePreview(); setNotice('') }}>Cancel</button></div><div className="cleaning-impact-summary"><span><b>{dataset.rowCount.toLocaleString()}</b> source / proposed rows</span><span><b>{preview.sampleBefore.columns.length.toLocaleString()} / {preview.sampleAfter.columns.length.toLocaleString()}</b> source / proposed columns</span><span><b>{preview.totalTransformedValues.toLocaleString()}</b> values transformed</span><span><b>{preview.totalInvalidValues.toLocaleString()}</b> invalid values kept</span><span><b>{preview.generatedColumns.length}</b> generated columns</span><span><b>{preview.transformations.length}</b> columns selected</span></div>{preview.warnings.length > 0 && <div className="transform-warning-list"><span className="panel-kicker">WARNINGS</span>{preview.warnings.map((warning,index) => <span key={index}>{warning}</span>)}</div>}<div className="transform-detail-list">{preview.transformations.map((item) => <span key={item.column}><b>{item.column}</b> &middot; {methodLabel(item.method)} &middot; {item.transformedCount} transformed &middot; {item.invalidCount} invalid &middot; {item.categoryCount || 0} categories</span>)}</div>{preview.transformations.some((item) => item.mapping?.length) && <div className="transform-mappings"><span className="panel-kicker">CATEGORY MAPPINGS</span>{preview.transformations.filter((item) => item.mapping?.length).map((item) => <div key={item.column}><strong>{item.column}</strong>{item.mapping.map((mapping) => <span key={mapping.category}>{mapping.category}  &rarr; {mapping.label === null ? mapping.generatedColumn : mapping.label}</span>)}</div>)}</div>}<CleaningPreviewComparison before={preview.sampleBefore} after={preview.sampleAfter} /><CleaningConfirmation confirmed={confirmed} onChange={setConfirmed} onConfirm={applyChanges} onCancel={() => { invalidatePreview(); setNotice('') }} applying={action === 'apply'} /></section>}
    {finalResult && <CleaningFinalResult result={finalResult} changedValues={finalResult.preview.totalTransformedValues ?? finalResult.preview.totalConvertedValues ?? finalResult.preview.valuesCapped ?? Math.max(0, (finalResult.preview.before?.totalMissingValues || 0) - (finalResult.preview.after?.totalMissingValues || 0))} affectedRows={finalResult.preview.rowsRemoved ?? finalResult.preview.before?.affectedRowCount ?? 0} affectedColumns={finalResult.preview.selectedColumns?.length ?? finalResult.preview.conversions?.length ?? finalResult.preview.operations?.length ?? finalResult.preview.transformations?.length ?? 0} operation="Data transformation" onView={setViewingCleaned} onDownload={downloadCleaned} downloading={action === `download-${finalResult.cleanedDataset.id}`} />}
    <section className="dashboard-panel transform-history-panel"><div className="panel-heading"><div><span className="panel-kicker">TRANSFORMATION HISTORY</span><h2>Prepared versions</h2></div><span className="source-count">{transformedVersions.length} {transformedVersions.length === 1 ? 'version' : 'versions'}</span></div>{transformedVersions.length ? <div className="cleaned-version-list">{transformedVersions.map((version) => <div className="cleaned-version-row" key={version.id}><span className="dataset-file-icon">{version.format?.toUpperCase()}</span><div><strong>{version.name}</strong><small>{version.rowCount.toLocaleString()} rows · {version.transformationDetails?.generatedColumns?.length || 0} generated columns · {formatDatasetDate(version.createdAt)}</small></div><div className="cleaned-version-actions"><button className="table-action" type="button" onClick={() => setViewingCleaned(version)}>View preview</button><button className="table-action" type="button" onClick={() => downloadCleaned(version)} disabled={action === `download-${version.id}`}>{action === `download-${version.id}` ? 'Downloading…' : 'Download'}</button></div></div>)}</div> : <div className="cleaned-empty"><span>No transformed copies yet.</span><small>Preview and apply a transformation to create a separate artifact.</small></div>}</section>
    {viewingCleaned && <div className="preview-overlay" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setViewingCleaned(null) }}><section className="preview-dialog" role="dialog" aria-modal="true" aria-labelledby="transform-cleaned-preview-title"><div className="preview-dialog-head"><div><span className="panel-kicker">TRANSFORMED DATASET · {viewingCleaned.format?.toUpperCase()}</span><h2 id="transform-cleaned-preview-title">{viewingCleaned.name}</h2><p>{viewingCleaned.rowCount.toLocaleString()} rows · {viewingCleaned.columnCount} columns{viewingCleaned.worksheetName ? ` · ${viewingCleaned.worksheetName}` : ''}</p></div><button className="preview-close" type="button" onClick={() => setViewingCleaned(null)} aria-label="Close transformed preview">×</button></div><div className="preview-table-wrap"><table className="preview-table"><thead><tr>{viewingCleaned.columns.map((column) => <th key={column}>{column}</th>)}</tr></thead><tbody>{viewingCleaned.preview?.map((row, rowIndex) => <tr key={rowIndex}>{viewingCleaned.columns.map((column, columnIndex) => <td key={column}>{row[columnIndex] || '—'}</td>)}</tr>)}</tbody></table></div></section></div>}
  </section>
}
function CleanedDatasetExport({ onLogout, onNavigateToDatasets }) {
  const token = localStorage.getItem('insightflow_token')
  const [datasets, setDatasets] = useState([])
  const [datasetId, setDatasetId] = useState('')
  const [versions, setVersions] = useState([])
  const [versionId, setVersionId] = useState('')
  const [selectedVersion, setSelectedVersion] = useState(null)
  const [format, setFormat] = useState('csv')
  const [scope, setScope] = useState('worksheet')
  const [loading, setLoading] = useState(true)
  const [previewLoading, setPreviewLoading] = useState(false)
  const [downloading, setDownloading] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const readResponse = useCallback(async (response) => {
    const data = await response.json().catch(() => ({}))
    if (response.status === 401) { onLogout(); throw new Error('Your session has expired. Please sign in again.') }
    if (!response.ok) throw new Error(data.message || 'Something went wrong')
    return data
  }, [onLogout])

  useEffect(() => {
    let cancelled = false
    async function loadDatasets() {
      setLoading(true)
      setError('')
      try {
        const response = await fetch(DATASETS_URL, { headers: { Authorization: `Bearer ${token}` } })
        const data = await readResponse(response)
        const ready = (data.datasets || []).filter((item) => item.status === 'ready')
        if (!cancelled) {
          setDatasets(ready)
          if (ready.length) setDatasetId(ready[0].id)
        }
      } catch (loadError) {
        if (!cancelled) setError(loadError.message || 'Unable to load your datasets')
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    loadDatasets()
    return () => { cancelled = true }
  }, [readResponse, token])

  useEffect(() => {
    let cancelled = false
    async function loadVersions() {
      setVersions([])
      setVersionId('')
      setSelectedVersion(null)
      setNotice('')
      if (!datasetId) return
      setLoading(true)
      setError('')
      try {
        const response = await fetch(`${DATASETS_URL}/${datasetId}/cleaned`, { headers: { Authorization: `Bearer ${token}` } })
        const data = await readResponse(response)
        const available = data.cleanedDatasets || []
        if (!cancelled) {
          setVersions(available)
          if (available.length) setVersionId(available[0].id)
        }
      } catch (loadError) {
        if (!cancelled) setError(loadError.message || 'Unable to load cleaned versions')
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    loadVersions()
    return () => { cancelled = true }
  }, [datasetId, readResponse, token])

  useEffect(() => {
    let cancelled = false
    async function loadVersionPreview() {
      setSelectedVersion(null)
      setNotice('')
      if (!datasetId || !versionId) return
      setPreviewLoading(true)
      setError('')
      try {
        const response = await fetch(`${DATASETS_URL}/${datasetId}/cleaned/${versionId}`, { headers: { Authorization: `Bearer ${token}` } })
        const data = await readResponse(response)
        if (!cancelled) {
          const version = { ...data.cleanedDataset, sourceStats: data.sourceStats }
          setSelectedVersion(version)
          setFormat(version.format || 'csv')
          setScope(version.format === 'csv' ? 'worksheet' : 'workbook')
        }
      } catch (loadError) {
        if (!cancelled) setError(loadError.message || 'Unable to load this cleaned version')
      } finally {
        if (!cancelled) setPreviewLoading(false)
      }
    }
    loadVersionPreview()
    return () => { cancelled = true }
  }, [datasetId, versionId, readResponse, token])

  const dataset = datasets.find((item) => item.id === datasetId)

  function describeOperations(version) {
    if (!version) return []
    const entries = []
    if (version.operations?.length) version.operations.forEach((operation) => entries.push(`${operation.column}: ${operation.method}${operation.value ? ` (${operation.value})` : ''}`))
    if (version.duplicateDetails) entries.push(`Duplicates: ${version.duplicateDetails.method || 'handled'} on ${(version.duplicateDetails.selectedColumns || []).join(', ') || 'selected columns'}; ${version.duplicateDetails.rowsRemoved || 0} rows removed`)
    if (version.typeCorrectionDetails?.columns?.length) version.typeCorrectionDetails.columns.forEach((item) => entries.push(`${item.column}: ${item.currentType} → ${item.targetType}; ${item.convertedCount} converted, ${item.invalidCount} invalid`))
    if (version.outlierDetails) entries.push(`Outliers: ${version.outlierDetails.method} (${version.outlierDetails.threshold}) · ${version.outlierDetails.handling} · ${(version.outlierDetails.selectedColumns || []).join(', ')}`)
    if (version.transformationDetails?.transformations?.length) version.transformationDetails.transformations.forEach((item) => entries.push(`${item.column}: ${item.method}${item.generatedColumns?.length ? ` → ${item.generatedColumns.join(', ')}` : ''}`))
    if (!entries.length && version.operationType === 'missing-values') entries.push('Missing values: ' + ((version.operations || []).length ? 'handled by selected column methods' : 'cleaned version created'))
    return entries.length ? entries : ['No operation details were saved for this version.']
  }

  async function downloadExport() {
    if (!selectedVersion) return setError('Select a cleaned version before exporting.')
    setDownloading(true)
    setError('')
    setNotice('')
    try {
      const query = new URLSearchParams({ format, scope })
      const response = await fetch(`${DATASETS_URL}/${datasetId}/cleaned/${versionId}/export?${query.toString()}`, { headers: { Authorization: `Bearer ${token}` } })
      if (response.status === 401) { onLogout(); throw new Error('Your session has expired. Please sign in again.') }
      if (!response.ok) { const data = await response.json().catch(() => ({})); throw new Error(data.message || 'Unable to export this cleaned version') }
      const blob = await response.blob()
      if (!blob.size) throw new Error('The export file was empty. No download was started.')
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = `${(selectedVersion.name || 'cleaned-dataset').replace(/\.[^.]+$/, '')}.${format}`
      document.body.appendChild(link)
      link.click()
      link.remove()
      URL.revokeObjectURL(url)
      setNotice(`${link.download} was generated and downloaded.`)
    } catch (downloadError) {
      setError(downloadError.message || 'Unable to export this cleaned version')
    } finally {
      setDownloading(false)
    }
  }

  if (loading && !datasets.length) return <section className="export-page"><div className="dataset-state profiling-state"><span className="dataset-loader" /><strong>Loading your export library</strong><p>Finding datasets and their prepared versions.</p></div></section>

  return <section className="export-page"><div className="export-heading"><div><div className="eyebrow"><span className="eyebrow-line" /> Data preparation workspace</div><h1>Cleaned dataset export<span>.</span></h1><p>Review each prepared version, compare its shape with the source, and export the selected sheet or full workbook.</p></div><button className="button button-soft" type="button" onClick={onNavigateToDatasets}>Manage datasets</button></div>
    {(error || notice) && <div className={`dataset-notice ${error ? 'dataset-notice-error' : 'dataset-notice-success'}`} role="status"><Icon name={error ? 'shield' : 'check'} size={15} /><span>{error || notice}</span><button type="button" onClick={() => { setError(''); setNotice('') }} aria-label="Dismiss notification">×</button></div>}
    {datasets.length > 0 && <div className="export-selectors dashboard-panel"><label><span className="panel-kicker">DATASET</span><select value={datasetId} onChange={(event) => setDatasetId(event.target.value)}>{datasets.map((item) => <option value={item.id} key={item.id}>{item.name}</option>)}</select></label><label><span className="panel-kicker">CLEANED VERSION</span><select value={versionId} onChange={(event) => setVersionId(event.target.value)} disabled={!versions.length || loading}>{versions.map((version) => <option value={version.id} key={version.id}>{version.name} · {formatDatasetDate(version.createdAt)}</option>)}</select></label></div>}
    {!datasets.length && !loading ? <div className="dashboard-panel export-empty"><span className="dataset-state-icon"><Icon name="grid" size={22} /></span><strong>No datasets are available</strong><p>Upload a dataset and create a cleaned version before exporting.</p><button className="button button-soft" type="button" onClick={onNavigateToDatasets}>Go to datasets</button></div> : null}
    {dataset && !versions.length && !loading && <div className="dashboard-panel export-empty"><span className="dataset-state-icon"><Icon name="grid" size={22} /></span><strong>No cleaned versions yet</strong><p>{dataset.name} has no saved cleaning versions. Run a preparation step and apply it first.</p></div>}
    {versions.length > 0 && <>
      <section className="dashboard-panel export-versions-panel"><div className="panel-heading"><div><span className="panel-kicker">CLEANING HISTORY</span><h2>Available versions</h2></div><span className="source-count">{versions.length} {versions.length === 1 ? 'version' : 'versions'}</span></div><div className="export-version-grid">{versions.map((version, index) => <button className={`export-version-card ${version.id === versionId ? 'selected' : ''}`} type="button" key={version.id} onClick={() => setVersionId(version.id)}><span className="export-version-top"><span className="dataset-file-icon">{version.format?.toUpperCase()}</span><small>VERSION {versions.length - index}</small></span><strong>{version.name}</strong><span>{formatDatasetDate(version.createdAt)} · {version.rowCount.toLocaleString()} rows · {version.columnCount} columns</span><small>{version.worksheetName ? `Worksheet: ${version.worksheetName}` : 'CSV dataset'} · {version.operationType || 'cleaning'}</small></button>)}</div></section>
      {previewLoading ? <div className="dashboard-panel export-preview-loading"><span className="dataset-loader" /><strong>Loading selected version</strong><p>Retrieving its preview and operation history.</p></div> : selectedVersion && <>
        <div className="export-stat-grid"><div className="export-stat-card"><span className="panel-kicker">SOURCE ROWS</span><strong>{selectedVersion.sourceStats?.rowCount?.toLocaleString() ?? dataset?.rowCount?.toLocaleString() ?? '—'}</strong><small>{selectedVersion.sourceStats?.columnCount ?? dataset?.columnCount ?? '—'} original columns</small></div><div className="export-stat-card"><span className="panel-kicker">CLEANED ROWS</span><strong>{selectedVersion.rowCount.toLocaleString()}</strong><small>{selectedVersion.columnCount} cleaned columns</small></div><div className="export-stat-card"><span className="panel-kicker">SOURCE FILE SIZE</span><strong>{formatFileSize(selectedVersion.sourceStats?.size ?? dataset?.size ?? 0)}</strong><small>Original upload preserved</small></div><div className="export-stat-card"><span className="panel-kicker">CLEANED FILE SIZE</span><strong>{formatFileSize(selectedVersion.size)}</strong><small>Stored {selectedVersion.format?.toUpperCase()} artifact</small></div></div>
        <div className="export-compare-note">{selectedVersion.rowCount - (selectedVersion.sourceStats?.rowCount ?? dataset?.rowCount ?? 0) === 0 ? 'Row count matches the source worksheet.' : `${Math.abs(selectedVersion.rowCount - (selectedVersion.sourceStats?.rowCount ?? dataset?.rowCount ?? 0)).toLocaleString()} ${selectedVersion.rowCount < (selectedVersion.sourceStats?.rowCount ?? dataset?.rowCount ?? 0) ? 'fewer' : 'more'} rows than the source worksheet.`}</div>
        <section className="dashboard-panel export-preview-panel"><div className="panel-heading"><div><span className="panel-kicker">SELECTED VERSION PREVIEW</span><h2>{selectedVersion.name}</h2><p>Version {selectedVersion.id} · Source file {dataset?.name || 'unknown'} · Created {formatDatasetDate(selectedVersion.createdAt)}{selectedVersion.worksheetName ? ` · Worksheet ${selectedVersion.worksheetName}` : ''}</p></div><span className="dataset-file-icon">{selectedVersion.format?.toUpperCase()}</span></div><div className="export-operation-list"><span className="panel-kicker">APPLIED OPERATIONS</span>{describeOperations(selectedVersion).map((operation, index) => <span key={`${index}-${operation}`}>{operation}</span>)}</div><div className="preview-table-wrap"><table className="preview-table"><thead><tr>{selectedVersion.columns.map((column) => <th key={column}>{column}</th>)}</tr></thead><tbody>{selectedVersion.preview?.length ? selectedVersion.preview.slice(0, 10).map((row, rowIndex) => <tr key={rowIndex}>{selectedVersion.columns.map((column, columnIndex) => <td key={column}>{row[columnIndex] || '—'}</td>)}</tr>) : <tr><td className="preview-empty" colSpan={selectedVersion.columns.length || 1}>This cleaned version has no data rows.</td></tr>}</tbody></table></div></section>
        <section className="dashboard-panel export-options-panel"><div className="panel-heading"><div><span className="panel-kicker">DOWNLOAD OPTIONS</span><h2>Choose an export</h2></div></div><div className="export-option-grid"><label><span>File format</span><select value={format} onChange={(event) => { setFormat(event.target.value); if (event.target.value === 'csv') setScope('worksheet') }}><option value="csv">CSV</option><option value="xlsx">XLSX</option><option value="xls">XLS</option></select></label><label><span>Content</span><select value={scope} onChange={(event) => setScope(event.target.value)}><option value="worksheet">Selected worksheet only</option><option value="workbook" disabled={format === 'csv' || selectedVersion.format === 'csv'}>Complete workbook</option></select></label><div className="export-scope-note">{scope === 'workbook' ? 'Exports every worksheet stored in this cleaned workbook, preserving worksheet names where supported.' : `Exports ${selectedVersion.worksheetName || 'the cleaned data'} as a single ${format.toUpperCase()} file.`}</div></div><div className="export-action-row"><span>Filename will use the selected version name with a .{format} extension.</span><button className="button button-primary" type="button" onClick={downloadExport} disabled={!selectedVersion || downloading || previewLoading}>{downloading ? 'Generating download…' : `Download ${format.toUpperCase()}`}</button></div></section>
      </>}
    </>}
  </section>
}

function Dashboard({ user, theme, onToggleTheme, onLogout, onNavigate }) {
  const [activeSection, setActiveSection] = useState('Overview')
  const [profileTarget, setProfileTarget] = useState(null)
  const [missingTarget, setMissingTarget] = useState(null)
  const [duplicateTarget, setDuplicateTarget] = useState(null)
  const [typeTarget, setTypeTarget] = useState(null)
  const [outlierTarget, setOutlierTarget] = useState(null)
  const [transformationTarget, setTransformationTarget] = useState(null)
  const navItems = [
    { label: 'Overview', icon: 'grid' },
    { label: 'Datasets', icon: 'grid' },
    { label: 'Data Profiling', icon: 'chart' },
    { label: 'Missing Values', icon: 'shield' },
    { label: 'Duplicate Detection', icon: 'grid' },
    { label: 'Data Type Correction', icon: 'chart' },
    { label: 'Outlier Detection', icon: 'chart' },
    { label: 'Data Transformation', icon: 'chart' },
    { label: 'Cleaned Dataset Export', icon: 'grid' },
    { label: 'Data Analysis', icon: 'chart' },
    { label: 'Analytics', icon: 'chart' },
    { label: 'AI Analyst', icon: 'spark' },
    { label: 'ML Forecasting', icon: 'chart' },
    { label: 'Anomaly Detection', icon: 'shield' },
    { label: 'Reports', icon: 'grid' },
    { label: 'Settings', icon: 'grid' },
  ]
  const firstName = user?.name?.split(' ')[0] || 'there'
  const isOverview = activeSection === 'Overview'
  const functionalModules = new Set(['Overview', 'Datasets', 'Data Profiling', 'Missing Values', 'Duplicate Detection', 'Data Type Correction', 'Outlier Detection', 'Data Transformation', 'Cleaned Dataset Export', 'Data Analysis', 'Analytics', 'AI Analyst', 'ML Forecasting', 'Anomaly Detection', 'Reports'])

  return <div className="dashboard-app-shell">
    <aside className="dashboard-sidebar">
      <div className="sidebar-head"><Brand compact onClick={() => onNavigate('home')} /><span className="sidebar-version">v1.0</span></div>
      <div className="sidebar-caption">Workspace</div>
      <nav className="dashboard-nav" aria-label="Dashboard navigation">
         {navItems.map((item) => <button className={activeSection === item.label ? 'active' : ''} key={item.label} type="button" onClick={() => { setActiveSection(item.label); if (item.label === 'Data Profiling') setProfileTarget(null); if (item.label === 'Missing Values') setMissingTarget(null); if (item.label === 'Duplicate Detection') setDuplicateTarget(null); if (item.label === 'Data Type Correction') setTypeTarget(null); if (item.label === 'Outlier Detection') setOutlierTarget(null); if (item.label === 'Data Transformation') setTransformationTarget(null) }}><Icon name={item.icon} size={17} /><span>{item.label}</span>{!functionalModules.has(item.label) && <small>SOON</small>}</button>)}
      </nav>
      <div className="sidebar-bottom">
        <div className="workspace-status"><span className="status-pulse" /><div><strong>Workspace secure</strong><small>All systems normal</small></div></div>
        <div className="sidebar-user"><span className="sidebar-avatar">{user?.name?.slice(0, 1).toUpperCase() || 'A'}</span><div><strong>{user?.name || 'Account'}</strong><small>{user?.email || 'Personal workspace'}</small></div><button type="button" onClick={onLogout} aria-label="Log out"><Icon name="arrow" size={15} /></button></div>
      </div>
    </aside>
    <main className="dashboard-workspace">
      <header className="dashboard-topbar"><div className="dashboard-breadcrumb"><span>Workspace</span><b>/</b>{activeSection}</div><div className="dashboard-top-actions"><button className="dashboard-link-button" type="button" onClick={() => onNavigate('home')}>View site <Icon name="arrow" size={14} /></button><ThemeToggle theme={theme} onToggle={onToggleTheme} /><button className="dashboard-profile" type="button" onClick={() => setActiveSection('Overview')}><span>{user?.name?.slice(0, 1).toUpperCase() || 'A'}</span><Icon name="chevron" size={13} /></button></div></header>
      <div className="dashboard-content">
        {isOverview ? <><div className="dashboard-heading"><div><div className="eyebrow"><span className="eyebrow-line" /> Private workspace</div><h1>Good morning, {firstName}<span>.</span></h1><p>Your decision workspace, distilled into the signals that matter.</p></div><div className="dashboard-heading-actions"><button className="dashboard-date" type="button">Last 30 days <Icon name="chevron" size={13} /></button><button className="button button-primary dashboard-add" type="button" disabled title="Available in a future release"><Icon name="plus" size={17} /> Add signal</button></div></div><div className="dashboard-data-note"><Icon name="spark" size={14} /> Preview workspace · KPI and chart values are sample placeholders for Day 1.</div><div className="kpi-grid"><section className="kpi-card kpi-featured"><div className="kpi-label">CLARITY SCORE <b>● LIVE</b></div><div className="kpi-value-row"><strong>86</strong><span>/ 100</span><div className="kpi-ring"><svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="42" /><circle className="ring-progress" cx="50" cy="50" r="42" /></svg><span>86%</span></div></div><div className="kpi-foot"><span className="positive">↑ 12.8%</span><span>vs last month</span></div></section><section className="kpi-card"><div className="kpi-label">ACTIVE SIGNALS <Icon name="grid" size={15} /></div><strong className="kpi-number">24</strong><div className="kpi-foot"><span className="positive">↑ 6</span><span>new this week</span></div><div className="kpi-sparkline"><i /><i /><i /><i /><i /><i /><i /><i /></div></section><section className="kpi-card"><div className="kpi-label">MOMENTUM <Icon name="spark" size={15} /></div><strong className="kpi-number">+28.4<span>%</span></strong><div className="kpi-foot"><span className="positive">↑ 4.2%</span><span>from last cycle</span></div><div className="momentum-bar"><span /></div></section><section className="kpi-card"><div className="kpi-label">FOCUS TIME <Icon name="chart" size={15} /></div><strong className="kpi-number">18<span>h</span></strong><div className="kpi-foot"><span className="positive">↑ 2.4h</span><span>this week</span></div><div className="focus-dots"><i /><i /><i /><i /><i /><i /><i /></div></section></div><div className="dashboard-main-grid"><section className="dashboard-panel signal-panel"><div className="panel-heading"><div><span className="panel-kicker">SIGNAL ACTIVITY</span><h2>What’s moving</h2></div><button className="panel-menu" type="button" aria-label="More signal activity options">•••</button></div><div className="panel-chart"><div className="chart-y-axis"><span>100</span><span>75</span><span>50</span><span>25</span><span>0</span></div><div className="placeholder-chart"><div className="chart-guides"><i /><i /><i /><i /><i /></div><svg viewBox="0 0 700 210" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="workspaceGradient" x1="0" x2="1"><stop offset="0" stopColor="#8351f3" /><stop offset="1" stopColor="#ef70d0" /></linearGradient><linearGradient id="workspaceArea" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#9a5eff" stopOpacity=".25" /><stop offset="1" stopColor="#9a5eff" stopOpacity="0" /></linearGradient></defs><path d="M0 176 C40 165 59 141 91 153S138 170 167 119 218 145 249 112 290 129 330 93 372 108 405 65 450 92 483 73 524 88 556 45 605 66 700 21 V210 H0Z" fill="url(#workspaceArea)" /><path d="M0 176 C40 165 59 141 91 153S138 170 167 119 218 145 249 112 290 129 330 93 372 108 405 65 450 92 483 73 524 88 556 45 605 66 700 21" fill="none" stroke="url(#workspaceGradient)" strokeWidth="3" strokeLinecap="round" /></svg></div></div><div className="panel-chart-footer"><div className="chart-legend"><span><i className="legend-purple" /> Focus</span><span><i className="legend-pink" /> Momentum</span></div><span className="chart-placeholder-label">Chart placeholder</span><div className="chart-days"><span>Mon</span><span>Tue</span><span>Wed</span><span>Thu</span><span>Fri</span><span>Sat</span><span>Sun</span></div></div></section><section className="dashboard-panel priority-panel"><div className="panel-heading"><div><span className="panel-kicker">NEXT BEST ACTION</span><h2>Worth your attention</h2></div><span className="action-status"><i /> Ready</span></div><div className="priority-card"><span className="priority-icon"><Icon name="spark" size={21} /></span><span className="priority-tag">RECOMMENDATION PLACEHOLDER</span><h3>Review Q3 growth<br />opportunities</h3><p>A future AI Analyst module will surface your highest-impact next move here.</p><button className="text-button" type="button" disabled>Open recommendation <Icon name="arrow" size={15} /></button></div><div className="priority-divider" /><div className="mini-stat"><span className="mini-stat-icon"><Icon name="shield" size={16} /></span><div><strong>Workspace health</strong><small>Placeholder check · no live monitoring</small></div><b>Good</b></div></section></div><div className="dashboard-bottom-grid"><section className="dashboard-panel insights-panel"><div className="panel-heading"><div><span className="panel-kicker">RECENT INSIGHTS</span><h2>Worth a closer look</h2></div><button className="panel-link" type="button" disabled>View all <Icon name="arrow" size={14} /></button></div><div className="insight-row"><span className="mini-signal purple"><Icon name="chart" size={16} /></span><div><strong>Conversion signal increased</strong><small>Marketing · Sample insight</small></div><span className="signal-value">+18.2%</span></div><div className="insight-row"><span className="mini-signal pink"><Icon name="spark" size={16} /></span><div><strong>New customer pattern found</strong><small>Revenue · Sample insight</small></div><span className="signal-value">High</span></div><div className="insight-row"><span className="mini-signal blue"><Icon name="shield" size={16} /></span><div><strong>Runway remains healthy</strong><small>Finance · Sample insight</small></div><span className="signal-value">Stable</span></div></section><section className="dashboard-panel sources-panel"><div className="panel-heading"><div><span className="panel-kicker">DATA SOURCES</span><h2>Connected workspace</h2></div><span className="source-count">0 connected</span></div><div className="empty-source"><span><Icon name="grid" size={23} /></span><strong>No data sources yet</strong><p>Dataset connections will be available in a future build.</p><button className="button button-soft" type="button" disabled>Connect source</button></div></section></div></> : activeSection === 'Datasets' ? <DatasetManagement onLogout={onLogout} onOpenProfile={(dataset) => { setProfileTarget(dataset); setActiveSection('Data Profiling') }} /> : activeSection === 'Data Profiling' ? <DataProfiling dataset={profileTarget} onSelectDataset={setProfileTarget} onNavigateToDatasets={() => setActiveSection('Datasets')} onLogout={onLogout} /> : activeSection === 'Missing Values' ? <MissingValueHandling dataset={missingTarget} onSelectDataset={setMissingTarget} onNavigateToDatasets={() => setActiveSection('Datasets')} onLogout={onLogout} /> : activeSection === 'Duplicate Detection' ? <DuplicateDetection dataset={duplicateTarget} onSelectDataset={setDuplicateTarget} onNavigateToDatasets={() => setActiveSection('Datasets')} onLogout={onLogout} /> : activeSection === 'Data Type Correction' ? <TypeCorrection dataset={typeTarget} onSelectDataset={setTypeTarget} onNavigateToDatasets={() => setActiveSection('Datasets')} onLogout={onLogout} /> : activeSection === 'Outlier Detection' ? <OutlierDetection dataset={outlierTarget} onSelectDataset={setOutlierTarget} onNavigateToDatasets={() => setActiveSection('Datasets')} onLogout={onLogout} /> : activeSection === 'Data Transformation' ? <DataTransformation dataset={transformationTarget} onSelectDataset={setTransformationTarget} onNavigateToDatasets={() => setActiveSection('Datasets')} onLogout={onLogout} /> : activeSection === 'Cleaned Dataset Export' ? <CleanedDatasetExport onLogout={onLogout} onNavigateToDatasets={() => setActiveSection('Datasets')} /> : activeSection === 'Data Analysis' || activeSection === 'Analytics' ? <ChartBuilder onLogout={onLogout} /> : activeSection === 'AI Analyst' ? <AIAnalyst onLogout={onLogout} /> : activeSection === 'ML Forecasting' ? <ForecastingModule onLogout={onLogout} /> : activeSection === 'Anomaly Detection' ? <AnomalyDetectionModule onLogout={onLogout} /> : activeSection === 'Reports' ? <ReportsModule onLogout={onLogout} /> : <section className="dashboard-panel module-placeholder"><div className="module-placeholder-icon"><Icon name={navItems.find((item) => item.label === activeSection)?.icon || 'grid'} size={26} /></div><span className="panel-kicker">DAY 1 WORKSPACE</span><h1>{activeSection}</h1><p>This module is scaffolded for your workspace. Data connections, analysis, AI, forecasting, anomaly detection and reports will be implemented in a later phase.</p><span className="module-badge">COMING SOON</span></section>}
      </div>
    </main>
  </div>
}

function App() {
  const [view, setView] = useState('home')
  const [authMode, setAuthMode] = useState('login')
  const [theme, setTheme] = useState(() => localStorage.getItem('insightflow_theme') || 'dark')
  const [user, setUser] = useState(null)
  const [authLoading, setAuthLoading] = useState(true)
  useEffect(() => { document.documentElement.dataset.theme = theme; localStorage.setItem('insightflow_theme', theme) }, [theme])
  useEffect(() => {
    let cancelled = false
    async function verifySession() {
      const token = localStorage.getItem('insightflow_token')
      if (!token) { setAuthLoading(false); return }
      try {
        const response = await fetch(`${API_URL}/me`, { headers: { Authorization: `Bearer ${token}` } })
        if (!response.ok) throw new Error('Invalid session')
        const data = await response.json()
        if (!cancelled) setUser(data.user)
      } catch {
        localStorage.removeItem('insightflow_token')
        if (!cancelled) setUser(null)
      } finally {
        if (!cancelled) setAuthLoading(false)
      }
    }
    verifySession()
    return () => { cancelled = true }
  }, [])
  function navigate(nextView) { if (nextView === 'dashboard' && (authLoading || !user)) { if (authLoading) setView('home'); else { setAuthMode('login'); setView('auth') }; return } setView(nextView) }
  function toggleTheme() { setTheme((current) => current === 'dark' ? 'light' : 'dark') }
  function logout() {
    const token = localStorage.getItem('insightflow_token')
    localStorage.removeItem('insightflow_token')
    setUser(null)
    setAuthMode('login')
    setView('auth')
    if (token) fetch(`${API_URL}/logout`, { method: 'POST', headers: { Authorization: `Bearer ${token}` } }).catch(() => {})
  }
  if (view === 'welcome') return <WelcomeScreen onEnter={() => setView('home')} />
  if (view === 'auth') return <AuthPage mode={authMode} setMode={setAuthMode} theme={theme} onToggleTheme={toggleTheme} onNavigate={navigate} onAuth={(nextUser) => { setUser(nextUser); setView('dashboard') }} />
  if (view === 'dashboard' && authLoading) return <main className="welcome-screen"><div className="welcome-content"><div className="welcome-eyebrow"><span className="live-dot" /> Checking your session</div></div></main>
  if (view === 'dashboard' && !user) return <AuthPage mode="login" setMode={setAuthMode} theme={theme} onToggleTheme={toggleTheme} onNavigate={navigate} onAuth={(nextUser) => { setUser(nextUser); setView('dashboard') }} />
  if (view === 'dashboard') return <Dashboard user={user} theme={theme} onToggleTheme={toggleTheme} onLogout={logout} onNavigate={navigate} />
  return <HomePage user={user} theme={theme} onToggleTheme={toggleTheme} onNavigate={navigate} onLogout={logout} />
}

export default App


