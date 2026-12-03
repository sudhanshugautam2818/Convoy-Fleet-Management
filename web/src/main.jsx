import React, { useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import './styles.css';

const demoVehicles = [
  { id: 1, regNo: 'KA 03 MN 4821', make: 'Tata', type: 'Ace Gold', odometer: 48210, status: 'available' },
  { id: 2, regNo: 'KA 05 AB 7194', make: 'Ashok Leyland', type: 'Dost+', odometer: 32180, status: 'on_trip' },
  { id: 3, regNo: 'KA 51 CD 2086', make: 'Mahindra', type: 'Bolero Pik-Up', odometer: 67540, status: 'in_service' },
  { id: 4, regNo: 'KA 03 EF 5502', make: 'Tata', type: 'Intra V30', odometer: 21890, status: 'available' },
  { id: 5, regNo: 'KA 04 GH 9137', make: 'Eicher', type: 'Pro 2049', odometer: 90320, status: 'available' },
  { id: 6, regNo: 'KA 53 JK 6701', make: 'Mahindra', type: 'Jeeto', odometer: 14760, status: 'available' },
  { id: 7, regNo: 'KA 02 LM 3648', make: 'Tata', type: 'Ace Gold', odometer: 55880, status: 'on_trip' },
  { id: 8, regNo: 'KA 41 NP 8210', make: 'Ashok Leyland', type: 'Dost+', odometer: 40120, status: 'available' },
];
const demoTrips = [
  { id: 1, vehicleId: 2, from: 'Bengaluru', to: 'Mysuru', date: '2026-11-30', startOdo: 32105, endOdo: '', driver: 'Ravi Kumar', status: 'In progress' },
  { id: 2, vehicleId: 7, from: 'Whitefield', to: 'Tumakuru', date: '2026-11-30', startOdo: 55810, endOdo: '', driver: 'Arun Das', status: 'In progress' },
  { id: 3, vehicleId: 1, from: 'Bengaluru', to: 'Hosur', date: '2026-11-29', startOdo: 48112, endOdo: 48210, driver: 'Ravi Kumar', status: 'Completed' },
  { id: 4, vehicleId: 4, from: 'Peenya', to: 'Mangaluru', date: '2026-11-28', startOdo: 21640, endOdo: 21890, driver: 'Imran Khan', status: 'Completed' },
];
const demoJobs = [
  { id: 1, vehicleId: 3, kind: 'Scheduled service', notes: 'Oil change, brake inspection', status: 'open', createdAt: '2026-11-29' },
  { id: 2, vehicleId: 5, kind: 'Tyre replacement', notes: 'Rear left tyre wear', status: 'open', createdAt: '2026-11-28' },
  { id: 3, vehicleId: 8, kind: 'Electrical', notes: 'Check battery terminals', status: 'open', createdAt: '2026-11-27' },
];
const demoFuel = [
  { id: 1, vehicleId: 1, litres: 32, cost: 3200, odometer: 48210, date: '2026-11-30' },
  { id: 2, vehicleId: 2, litres: 45, cost: 4500, odometer: 32080, date: '2026-11-29' },
  { id: 3, vehicleId: 7, litres: 28, cost: 2800, odometer: 55810, date: '2026-11-29' },
];
const demoAlerts = [
  { id: 1, kind: 'Service due', detail: 'KA 51 CD 2086 · 5,240 km since last service', level: 'warning' },
  { id: 2, kind: 'Open job', detail: 'KA 03 MN 4821 · Scheduled service', level: 'neutral' },
  { id: 3, kind: 'Service due', detail: 'KA 04 GH 9137 · Service interval reached', level: 'warning' },
];
const demoAudit = [
  { id: 1, action: 'Trip logged', detail: 'Ravi Kumar started a trip · KA 05 AB 7194', createdAt: '2026-11-30T09:42:00' },
  { id: 2, action: 'Fuel recorded', detail: '32 L · KA 03 MN 4821', createdAt: '2026-11-30T08:15:00' },
  { id: 3, action: 'Service job opened', detail: 'Scheduled service · KA 51 CD 2086', createdAt: '2026-11-29T16:30:00' },
  { id: 4, action: 'Vehicle updated', detail: 'KA 03 EF 5502 marked available', createdAt: '2026-11-29T14:05:00' },
];

const navItems = [
  { label: 'Overview', icon: 'grid' }, { label: 'Vehicles', icon: 'truck' }, { label: 'Trips', icon: 'route' },
  { label: 'Service jobs', icon: 'wrench' }, { label: 'Fuel log', icon: 'fuel' }, { label: 'Alerts', icon: 'bell' }, { label: 'Audit trail', icon: 'list' },
];
function Icon({ name, size = 18 }) {
  const paths = {
    grid: <><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></>,
    truck: <><path d="M3 6h11v11H3zM14 10h4l3 3v4h-7z"/><circle cx="7.5" cy="18" r="1.8"/><circle cx="18" cy="18" r="1.8"/></>,
    route: <><circle cx="6" cy="18" r="2"/><circle cx="18" cy="6" r="2"/><path d="M8 18h3a4 4 0 0 0 4-4V10a4 4 0 0 1 4-4"/></>,
    wrench: <><path d="M14.7 6.3a5 5 0 0 0-6.4 6.4L3 18l3 3 5.3-5.3a5 5 0 0 0 6.4-6.4L14 12l-3-3z"/></>,
    fuel: <><path d="M4 21V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v17M4 21h12M8 6h4v5H8zM16 8h2l2 2v6a2 2 0 0 0 4 0v-5l-2-2"/></>,
    bell: <><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/></>,
    list: <><path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/></>,
    search: <><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></>,
    plus: <path d="M12 5v14M5 12h14"/>,
    arrow: <path d="M5 12h14m-6-6 6 6-6 6"/>,
    chevron: <path d="m9 18 6-6-6-6"/>,
    clock: <><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></>,
    check: <path d="m5 12 4 4L19 6"/>,
    more: <><circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/></>,
  };
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name] || paths.grid}</svg>;
}
const formatNum = n => Number(n || 0).toLocaleString('en-IN');
const numericValue = value => value === '' ? '' : Number(value);
const localDate = () => new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);
const dateLabel = value => value ? new Date(value).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—';
const vehicleFor = (vehicles, id) => vehicles.find(v => String(v.id) === String(id))?.regNo || `Vehicle #${id}`;
const statusText = s => ({ available: 'Available', on_trip: 'On trip', in_service: 'In service', open: 'Open', completed: 'Completed' }[s] || s || '—');

async function request(path, token, options = {}) {
  const response = await fetch(`/api${path}`, { ...options, headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}), ...options.headers } });
  if (!response.ok) {
    let message = `${response.status} ${response.statusText}`;
    try { message = (await response.json()).error || message; } catch { /* use HTTP status */ }
    const error = new Error(message); error.status = response.status; throw error;
  }
  return response.status === 204 ? null : response.json();
}
function App() {
  const [page, setPage] = useState('Overview');
  const [token, setToken] = useState(() => sessionStorage.getItem('convoy-token') || '');
  const [user, setUser] = useState(() => { try { return JSON.parse(sessionStorage.getItem('convoy-user') || 'null'); } catch { return null; } });
  const [live, setLive] = useState(false);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [loginError, setLoginError] = useState('');
  const [login, setLogin] = useState({ username: '', password: '' });
  const [vehicles, setVehicles] = useState([]), [trips, setTrips] = useState([]), [jobs, setJobs] = useState([]), [fuel, setFuel] = useState([]), [alerts, setAlerts] = useState([]), [audit, setAudit] = useState([]);
  const [query, setQuery] = useState('');
  const [dialog, setDialog] = useState('');
  const [form, setForm] = useState({});

  async function refresh(auth = token, role = user?.role) {
    if (!auth || auth === 'demo-session') { setLive(false); return; }
    setLoading(true);
    try {
      const session = await request('/me', auth);
      setUser(session.user); sessionStorage.setItem('convoy-user', JSON.stringify(session.user));
      role = session.user.role;
      const paths = ['vehicles', 'trips', 'fuel', 'alerts', ...(role !== 'driver' ? ['service-jobs'] : []), ...(role === 'officer' ? ['audit'] : [])];
      const results = await Promise.all(paths.map(path => request(`/${path}`, auth)));
      const data = Object.fromEntries(paths.map((path, i) => [path, results[i]]));
      const a = data.alerts || {};
      setVehicles(data.vehicles || []); setTrips(data.trips || []); setJobs(data['service-jobs'] || []); setFuel(data.fuel || []);
      setAlerts([...(a.dueForService || []), ...(a.openJobs || [])]); setAudit(data.audit || []); setLive(true);
      setNotice('');
    } catch (error) {
      if (error.status === 401) { signOut(); setLoginError('Your session expired. Please sign in again.'); return; }
      setLive(false); setNotice(`Could not refresh fleet data: ${error.message}`);
    } finally { setLoading(false); }
  }
  useEffect(() => { refresh(); }, [token]);
  async function submitLogin(event) {
    event.preventDefault(); setBusy(true); setLoginError('');
    try {
      const result = await request('/auth/login', '', { method: 'POST', body: JSON.stringify(login) });
      setToken(result.token); setUser(result.user); sessionStorage.setItem('convoy-token', result.token); sessionStorage.setItem('convoy-user', JSON.stringify(result.user)); localStorage.removeItem('convoy-token'); localStorage.removeItem('convoy-user');
    } catch (error) { setLoginError(error.message === 'Invalid username or password' ? error.message : 'Unable to sign in. Check the API connection and try again.'); }
    finally { setBusy(false); }
  }
  function enterDemo() {
    const demoUser = { username: 'Demo officer', role: 'officer' };
    setToken('demo-session'); setUser(demoUser); setLive(false);
    setVehicles(demoVehicles); setTrips(demoTrips); setJobs(demoJobs); setFuel(demoFuel); setAlerts(demoAlerts); setAudit(demoAudit);
    sessionStorage.setItem('convoy-token', 'demo-session'); sessionStorage.setItem('convoy-user', JSON.stringify(demoUser));
    setNotice('Demo mode — fictional sample data');
  }
  function signOut() { setToken(''); setUser(null); setLive(false); sessionStorage.removeItem('convoy-token'); sessionStorage.removeItem('convoy-user'); localStorage.removeItem('convoy-token'); localStorage.removeItem('convoy-user'); }
  async function saveRecord(event) {
    event.preventDefault(); setBusy(true);
    const route = dialog === 'complete' ? `/service-jobs/${form.jobId}/complete` : { vehicle: '/vehicles', trip: '/trips', job: '/service-jobs', fuel: '/fuel' }[dialog];
    const payload = { ...form }; delete payload.jobId;
    try { await request(route, token, { method: 'POST', body: JSON.stringify(payload) }); await refresh(token, user?.role); setNotice(dialog === 'complete' ? 'Service job completed' : 'Record saved successfully'); setDialog(''); }
    catch (error) {
      if (error.status === 401) { signOut(); setLoginError('Your session expired. Please sign in again.'); }
      else setNotice(`Could not save record: ${error.message}`);
    }
    finally { setBusy(false); }
  }
  const filteredVehicles = useMemo(() => vehicles.filter(v => `${v.regNo} ${v.make} ${v.type} ${v.status}`.toLowerCase().includes(query.toLowerCase())), [vehicles, query]);
  const counts = { available: vehicles.filter(v => v.status === 'available').length, onTrip: vehicles.filter(v => v.status === 'on_trip').length, inService: vehicles.filter(v => v.status === 'in_service').length, due: alerts.filter(a => (a.kind || a.type || '').toLowerCase().includes('service')).length, openJobs: jobs.filter(j => j.status !== 'completed' && j.status !== 'complete').length };
  const visibleNav = navItems.filter(item => !(user?.role === 'driver' && item.label === 'Service jobs') && !(user?.role !== 'officer' && item.label === 'Audit trail'));

  if (!token) return <Login login={login} setLogin={setLogin} submitLogin={submitLogin} busy={busy} error={loginError} enterDemo={enterDemo} />;
  return <div className="app-shell">
    <aside className="sidebar">
      <a className="brand" href="#overview" onClick={() => setPage('Overview')}><span className="brand-mark"><Icon name="route" size={21}/></span><span><b>convoy</b><small>FLEET OPERATIONS</small></span></a>
      <div className="workspace"><span className="workspace-avatar">N</span><span><b>Northstar Logistics</b><small>Operations workspace</small></span><span className="workspace-dots"><Icon name="more" size={17}/></span></div>
      <div className="nav-label">WORKSPACE</div>
      <nav>{visibleNav.map(item => <button key={item.label} className={`nav-item ${page === item.label ? 'active' : ''}`} onClick={() => { setPage(item.label); setQuery(''); }}><Icon name={item.icon}/><span>{item.label}</span>{item.label === 'Alerts' && counts.due > 0 && <i className="nav-count">{counts.due}</i>}</button>)}</nav>
      <div className="sidebar-bottom"><div className="help-card"><span className="help-icon">?</span><span><b>Need a hand?</b><small>Visit the help center</small></span><Icon name="chevron" size={15}/></div><div className="profile"><div className="profile-avatar">{(user?.username || user?.name || 'O').slice(0,1).toUpperCase()}</div><span className="profile-info"><b>{user?.username || user?.name || 'Officer'}</b><small>{user?.role || 'officer'}</small></span><button className="icon-button profile-more" aria-label="Sign out" onClick={signOut}><Icon name="more"/></button></div></div>
    </aside>
    <main className="main-area">
      <header className="topbar"><div className="breadcrumbs"><span>Workspace</span><Icon name="chevron" size={14}/><b>{page}</b></div><div className="top-actions"><div className="api-status"><span className={`status-dot ${live ? 'green' : 'amber'}`}/>{live ? 'Connected' : token === 'demo-session' ? 'Demo mode' : 'Offline'}</div><span className="top-divider"/><span className="today">{new Date().toLocaleDateString('en-IN', { weekday: 'long', day: '2-digit', month: 'short', year: 'numeric' })}</span><button className="icon-button top-bell" aria-label="Alerts" onClick={() => setPage('Alerts')}><Icon name="bell"/><i/></button><div className="top-avatar">{(user?.username || 'O').slice(0,1).toUpperCase()}</div></div></header>
      <div className="content">
        {loading && <div className="notice" role="status">Loading fleet data…</div>}
        {notice && <div className="notice"><span>{notice}</span><button onClick={() => setNotice('')} aria-label="Dismiss">×</button></div>}
        {page === 'Overview' && <Overview counts={counts} vehicles={vehicles} trips={trips} jobs={jobs} fuel={fuel} alerts={alerts} onNavigate={setPage} />}
        {page === 'Vehicles' && <Vehicles vehicles={filteredVehicles} query={query} setQuery={setQuery} canAdd={live && user?.role === 'officer'} open={() => { setForm({}); setDialog('vehicle'); }} />}
        {page === 'Trips' && <Trips trips={trips} vehicles={vehicles} canAdd={live && user?.role === 'driver'} open={() => { setForm({}); setDialog('trip'); }} />}
        {page === 'Service jobs' && <Jobs jobs={jobs} vehicles={vehicles} canAdd={live && ['officer','mechanic'].includes(user?.role)} canComplete={live && ['officer','mechanic'].includes(user?.role)} open={() => { setForm({}); setDialog('job'); }} onComplete={jobId => { setForm({ jobId }); setDialog('complete'); }} />}
        {page === 'Fuel log' && <Fuel fuel={fuel} vehicles={vehicles} canAdd={live && ['officer','driver'].includes(user?.role)} open={() => { setForm({}); setDialog('fuel'); }} />}
        {page === 'Alerts' && <Alerts alerts={alerts} vehicles={vehicles} />}
        {page === 'Audit trail' && <Audit audit={audit} />}
      </div>
    </main>
    {dialog && <RecordDialog kind={dialog} form={form} setForm={setForm} vehicles={vehicles} close={() => setDialog('')} save={saveRecord} busy={busy} />}
  </div>;
}
function Login({ login, setLogin, submitLogin, busy, error, enterDemo }) {
  return <div className="login-screen"><div className="login-panel"><div className="login-brand"><span className="brand-mark"><Icon name="route" size={22}/></span><span><b>convoy</b><small>FLEET OPERATIONS</small></span></div><div className="login-copy"><div className="eyebrow"><span/> OPERATIONS CONSOLE</div><h1>Every vehicle.<br/><em>In motion.</em></h1><p>One clear view of your fleet, trips, and maintenance. Built to keep the work moving.</p></div><form className="login-form" onSubmit={submitLogin}><label>Username<input autoComplete="username" value={login.username} onChange={e => setLogin({ ...login, username: e.target.value })} placeholder="e.g. officer1" required/></label><label>Password<input type="password" autoComplete="current-password" value={login.password} onChange={e => setLogin({ ...login, password: e.target.value })} placeholder="Enter your password" required/></label>{error && <div className="login-error">{error}</div>}<button className="primary-button login-submit" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}<Icon name="arrow" size={17}/></button><button type="button" className="demo-login" onClick={enterDemo}>Continue with demo data <span>→</span></button><div className="login-foot"><span>Protected operations access</span><span>v1.0</span></div></form></div><div className="login-visual"><div className="visual-orbit orbit-one"/><div className="visual-orbit orbit-two"/><div className="map-grid"/><div className="visual-route"><span className="route-line"/><span className="route-point point-a"/><span className="route-point point-b"/><span className="route-point point-c"/><span className="map-tag tag-one">BENGALURU</span><span className="map-tag tag-two">MYSURU</span><span className="map-tag tag-three">HOSUR</span></div><div className="floating-card fleet-card"><span className="tiny-label">FLEET STATUS</span><strong>08 <small>vehicles</small></strong><div className="fleet-bars"><i/><i/><i/><i/><i/><i/><i/><i/></div><span className="fleet-caption"><b>06 active</b> across 3 routes</span></div><div className="floating-card trip-card"><span className="trip-indicator"/><span><small>ACTIVE TRIP</small><b>KA 05 AB 7194</b></span><Icon name="arrow" size={15}/></div><div className="visual-caption">CONNECTED OPERATIONS <span>•</span> BUILT FOR THE ROAD</div></div></div>;
}
function PageHeading({ eyebrow, title, subtitle, action, actionLabel, onAction }) { return <div className="page-heading"><div><div className="eyebrow"><span/>{eyebrow}</div><h1>{title}</h1><p>{subtitle}</p></div>{action && <button className="primary-button" onClick={onAction}><Icon name="plus" size={17}/>{actionLabel}</button>}</div>; }
function MetricCard({ label, value, detail, icon, tone, change }) { return <article className="metric-card"><div className={`metric-icon ${tone}`}><Icon name={icon} size={19}/></div><div className="metric-change">{change}</div><span className="metric-label">{label}</span><strong className="metric-value">{value}</strong><span className="metric-detail">{detail}</span></article>; }
function Overview({ counts, vehicles, trips, jobs, fuel, alerts, onNavigate }) {
  const now = new Date();
  const today = now.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: '2-digit' }).toUpperCase();
  const greeting = now.getHours() < 12 ? 'Good morning' : now.getHours() < 18 ? 'Good afternoon' : 'Good evening';
  const latestTrips = trips.slice(0, 4); const latestAlerts = alerts.slice(0, 3);
  return <><PageHeading eyebrow={today} title={greeting} subtitle="Here’s what’s happening across your fleet today." actionLabel="Log a trip" action onAction={() => onNavigate('Trips')}/><div className="metrics-grid"><MetricCard label="Available vehicles" value={counts.available} detail="Ready for dispatch" icon="truck" tone="amber" change={<span className="change-positive">Fleet status</span>}/><MetricCard label="On the road" value={counts.onTrip} detail="Currently on active trips" icon="route" tone="blue" change={<span className="change-neutral">Live</span>}/><MetricCard label="In service" value={counts.inService} detail="Under maintenance" icon="wrench" tone="purple" change={<span className="change-neutral">Current jobs</span>}/><MetricCard label="Service due" value={counts.due} detail="Needs your attention" icon="bell" tone="red" change={<span className="change-alert">Action needed</span>}/></div><div className="overview-grid"><section className="panel activity-panel"><div className="panel-heading"><div><h2>Recent trips</h2><p>Latest activity across your fleet</p></div><button className="text-button" onClick={() => onNavigate('Trips')}>View all <Icon name="arrow" size={15}/></button></div><div className="table-wrap"><table><thead><tr><th>VEHICLE</th><th>ROUTE</th><th>DRIVER</th><th>DATE</th><th>STATUS</th></tr></thead><tbody>{latestTrips.map(t => <tr key={t.id}><td><b className="vehicle-code">{vehicleFor(vehicles, t.vehicleId)}</b></td><td><span className="route-cell">{t.from}<i>→</i>{t.to}</span></td><td>{t.driver || 'Driver'}</td><td>{dateLabel(t.date)}</td><td><span className={`pill ${t.status === 'Completed' ? 'pill-muted' : 'pill-blue'}`}><i/>{t.status || 'In progress'}</span></td></tr>)}</tbody></table></div><div className="table-mobile-list">{latestTrips.map(t => <div className="mobile-row" key={t.id}><div><b>{vehicleFor(vehicles, t.vehicleId)}</b><span>{t.from} → {t.to}</span></div><span className={`pill ${t.status === 'Completed' ? 'pill-muted' : 'pill-blue'}`}>{t.status}</span></div>)}</div></section><section className="panel alert-panel"><div className="panel-heading"><div><h2>Needs attention</h2><p>{alerts.length} items require a look</p></div><button className="icon-button" aria-label="Open alerts" onClick={() => onNavigate('Alerts')}><Icon name="arrow" size={16}/></button></div><div className="attention-list">{latestAlerts.map((alert, i) => <div className="attention-item" key={alert.id || i}><span className={`attention-mark ${alert.level === 'warning' ? 'warn' : ''}`}><Icon name={alert.level === 'warning' ? 'clock' : 'wrench'} size={16}/></span><span className="attention-copy"><b>{alert.kind || alert.type || 'Fleet alert'}</b><small>{alert.detail || alert.message || alert.description}</small></span><Icon name="chevron" size={16}/></div>)}</div><button className="all-alerts" onClick={() => onNavigate('Alerts')}>Review all alerts <Icon name="arrow" size={15}/></button></section><section className="panel fleet-panel"><div className="panel-heading"><div><h2>Fleet overview</h2><p>Vehicle status at a glance</p></div><button className="text-button" onClick={() => onNavigate('Vehicles')}>All vehicles <Icon name="arrow" size={15}/></button></div><div className="fleet-overview"><div className="donut" style={{ '--available': `${vehicles.length ? (counts.available / vehicles.length) * 100 : 0}%` }}><div><b>{vehicles.length}</b><small>vehicles</small></div></div><div className="fleet-legend"><span><i className="legend-dot available-dot"/>Available<b>{counts.available}</b></span><span><i className="legend-dot trip-dot"/>On trip<b>{counts.onTrip}</b></span><span><i className="legend-dot service-dot"/>In service<b>{counts.inService}</b></span></div></div></section><section className="panel fuel-panel"><div className="panel-heading"><div><h2>Fuel activity</h2><p>Recorded fleet spend</p></div><button className="text-button" onClick={() => onNavigate('Fuel log')}>View log <Icon name="arrow" size={15}/></button></div><div className="fuel-total"><span>Total recorded</span><b>₹{formatNum(fuel.reduce((sum, f) => sum + Number(f.cost || 0), 0))}</b><small>{fuel.length} fill-ups recorded</small></div><div className="recent-fuel-list">{fuel.slice(0, 3).map(entry => <div className="recent-fuel-row" key={entry.id}><span>{vehicleFor(vehicles, entry.vehicleId)}<small>{dateLabel(entry.date)}</small></span><b>₹{formatNum(entry.cost)}</b></div>)}{!fuel.length && <p className="empty-note">No fuel entries recorded yet.</p>}</div></section></div></>;
}
function TablePage({ children }) { return <div className="panel table-page"><div className="table-wrap"><table>{children}</table></div></div>; }
function Vehicles({ vehicles, query, setQuery, canAdd, open }) { return <><PageHeading eyebrow="FLEET MANAGEMENT" title="Vehicles" subtitle={`${vehicles.length} vehicles in your fleet`} actionLabel="Add vehicle" action={canAdd} onAction={open}/><div className="list-toolbar"><div className="search-box"><Icon name="search" size={17}/><input value={query} onChange={e => setQuery(e.target.value)} placeholder="Search vehicles…"/></div></div><TablePage><thead><tr><th>VEHICLE</th><th>MAKE & MODEL</th><th>ODOMETER</th><th>STATUS</th></tr></thead><tbody>{vehicles.map(v => <tr key={v.id}><td><span className="vehicle-cell-icon"><Icon name="truck" size={17}/></span><b className="vehicle-code">{v.regNo}</b></td><td>{v.make} <span className="muted">{v.type}</span></td><td>{formatNum(v.odometer)} km</td><td><span className={`pill ${v.status === 'available' ? 'pill-green' : v.status === 'on_trip' ? 'pill-blue' : 'pill-amber'}`}><i/>{statusText(v.status)}</span></td></tr>)}</tbody></TablePage><div className="table-footer">Showing <b>{vehicles.length ? 1 : 0}–{vehicles.length}</b> of <b>{vehicles.length}</b> vehicles</div></>; }
function Trips({ trips, vehicles, canAdd, open }) { return <><PageHeading eyebrow="ROUTE ACTIVITY" title="Trips" subtitle="Track every journey from departure to arrival." actionLabel="Log a trip" action={canAdd} onAction={open}/><div className="quick-stats"><span><i className="status-dot blue"/> {trips.filter(t => !['Completed','completed'].includes(t.status)).length} active trips</span><span><Icon name="clock" size={15}/> Current records</span></div><TablePage><thead><tr><th>VEHICLE</th><th>ROUTE</th><th>ODOMETER</th><th>DRIVER</th><th>DATE</th><th>STATUS</th></tr></thead><tbody>{trips.map(t => <tr key={t.id}><td><b className="vehicle-code">{vehicleFor(vehicles, t.vehicleId)}</b></td><td><span className="route-cell">{t.from || t.fromPlace}<i>→</i>{t.to || t.toPlace}</span></td><td>{formatNum(t.startOdo)} <span className="muted">→ {t.endOdo === '' || t.endOdo == null ? '—' : formatNum(t.endOdo)}</span></td><td>{t.driver || '—'}</td><td>{dateLabel(t.date)}</td><td><span className={`pill ${t.status === 'Completed' || t.status === 'completed' ? 'pill-muted' : 'pill-blue'}`}><i/>{t.status || (t.closedAt ? 'Completed' : 'In progress')}</span></td></tr>)}</tbody></TablePage></>; }
function Jobs({ jobs, vehicles, canAdd, canComplete, open, onComplete }) { return <><PageHeading eyebrow="MAINTENANCE" title="Service jobs" subtitle="Keep maintenance moving and vehicles road-ready." actionLabel="New service job" action={canAdd} onAction={open}/><div className="job-summary"><span className="job-summary-icon"><Icon name="wrench"/></span><span><b>{jobs.filter(j => !['completed','complete'].includes(j.status)).length} open jobs</b><small>Across your fleet</small></span></div><div className="job-grid">{jobs.map((job, i) => <article className="job-card" key={job.id}><div className="job-card-top"><span className={`job-type-icon job-tone-${i % 3}`}><Icon name="wrench" size={18}/></span><span className={`pill ${job.status === 'completed' || job.status === 'complete' ? 'pill-green' : 'pill-amber'}`}><i/>{statusText(job.status)}</span></div><span className="job-category">{job.kind || job.type || 'Maintenance'}</span><h3>{job.notes || job.description || 'Scheduled vehicle maintenance'}</h3><div className="job-vehicle"><span className="vehicle-cell-icon"><Icon name="truck" size={15}/></span><b>{vehicleFor(vehicles, job.vehicleId)}</b></div><div className="job-card-footer"><span><Icon name="clock" size={14}/>{dateLabel(job.createdAt || job.date)}</span>{canComplete && job.status === 'open' && <button type="button" className="secondary-button" onClick={() => onComplete(job.id)}>Complete job</button>}</div></article>)}</div></>; }
function Fuel({ fuel, vehicles, canAdd, open }) { return <><PageHeading eyebrow="FUEL & COSTS" title="Fuel log" subtitle="Track fuel consumption and spend across your fleet." actionLabel="Record fill-up" action={canAdd} onAction={open}/><div className="metrics-grid fuel-metrics"><MetricCard label="Total spend" value={`₹${formatNum(fuel.reduce((s, f) => s + Number(f.cost || 0), 0))}`} detail="Recorded fuel costs" icon="fuel" tone="amber" change={<span className="change-neutral">All records</span>}/><MetricCard label="Fuel volume" value={`${formatNum(fuel.reduce((s, f) => s + Number(f.litres || 0), 0))} L`} detail="Total litres recorded" icon="fuel" tone="blue" change={<span className="change-neutral">All records</span>}/><MetricCard label="Fill-ups" value={fuel.length} detail="Across available records" icon="list" tone="purple" change={<span className="change-neutral">All records</span>}/><MetricCard label="Avg. cost / L" value={`₹${fuel.length ? Math.round(fuel.reduce((s, f) => s + Number(f.cost || 0), 0) / fuel.reduce((s, f) => s + Number(f.litres || 0), 0)) : 0}`} detail="Based on recorded entries" icon="fuel" tone="green" change={<span className="change-positive">Calculated</span>}/></div><TablePage><thead><tr><th>DATE</th><th>VEHICLE</th><th>VOLUME</th><th>COST</th><th>ODOMETER</th></tr></thead><tbody>{fuel.map(f => <tr key={f.id}><td>{dateLabel(f.date || f.createdAt)}</td><td><b className="vehicle-code">{vehicleFor(vehicles, f.vehicleId)}</b></td><td>{f.litres} L</td><td><b>₹{formatNum(f.cost)}</b></td><td>{formatNum(f.odometer)} km</td></tr>)}</tbody></TablePage></>; }
function Alerts({ alerts, vehicles }) { return <><PageHeading eyebrow="FLEET HEALTH" title="Alerts" subtitle="Service reminders and items that need attention."/><div className="alert-summary"><span className="alert-summary-number">{alerts.length}</span><span><b>Items need attention</b><small>Review these to keep your fleet moving.</small></span></div><div className="alert-list-full">{alerts.map((a, i) => <article className="alert-row" key={a.id || i}><span className={`attention-mark ${a.level === 'warning' || (a.kind || '').toLowerCase().includes('service') ? 'warn' : ''}`}><Icon name={(a.kind || '').toLowerCase().includes('service') ? 'clock' : 'wrench'} size={17}/></span><div><span className="alert-kind">{a.kind || a.type || 'Fleet alert'}</span><p>{a.detail || a.message || a.description || vehicleFor(vehicles, a.vehicleId)}</p><small>{a.reason === 'odometer' ? `${formatNum(a.odometer)} km odometer` : a.createdAt ? dateLabel(a.createdAt) : 'Service attention recommended'}</small></div></article>)}</div></>; }
function auditDescription(event) {
  let details = {};
  try { details = typeof event.details === 'string' ? JSON.parse(event.details) : event.details || {}; } catch { /* keep the event summary */ }
  const entity = (event.entity || 'record').replaceAll('_', ' ');
  const subject = details.regNo || details.kind || (details.fromPlace && details.toPlace ? `${details.fromPlace} → ${details.toPlace}` : '');
  const identity = `${entity}${event.entityId ? ` #${event.entityId}` : ''}`;
  return [event.username && `by ${event.username}`, identity, subject].filter(Boolean).join(' · ');
}
function Audit({ audit }) { return <><PageHeading eyebrow="ACCOUNTABILITY" title="Audit trail" subtitle="A record of changes and activity across your workspace."/><div className="audit-note"><span className="audit-lock">✓</span><span><b>Append-only activity log</b><small>Every mutation is recorded with a timestamp for accountability.</small></span></div><div className="panel audit-panel">{audit.map((event, i) => <div className="audit-row" key={event.id || i}><div className="audit-timeline"><span className="audit-dot"/>{i < audit.length - 1 && <i/>}</div><div className="audit-event"><div><b>{(event.action || event.event || 'Activity recorded').replace(/^./, c => c.toUpperCase())}</b><p>{event.detail || event.description || auditDescription(event)}</p></div><time>{event.createdAt ? new Date(event.createdAt).toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }) : 'Recently'}</time></div></div>)}</div></>; }
function RecordDialog({ kind, form, setForm, vehicles, close, save, busy }) {
  const labels = { vehicle: ['Add vehicle', 'Register a vehicle in your fleet'], trip: ['Log a trip', 'Record a journey for a vehicle'], job: ['Create service job', 'Add a maintenance job to the queue'], fuel: ['Record fuel', 'Add a fuel fill-up'], complete: ['Complete service job', 'Record the final cost and completion notes'] }[kind];
  const update = (key, value) => setForm({ ...form, [key]: value });
  return <div className="modal-backdrop" onMouseDown={e => e.target === e.currentTarget && close()}><form className="modal" onSubmit={save}><div className="modal-head"><div><div className="eyebrow"><span/> FLEET OPERATIONS</div><h2>{labels[0]}</h2><p>{labels[1]}</p></div><button type="button" className="icon-button modal-close" onClick={close}>×</button></div><div className="modal-fields">{kind === 'vehicle' && <><Field label="Registration number"><input required value={form.regNo || ''} onChange={e => update('regNo', e.target.value)} placeholder="KA 03 MN 4821"/></Field><div className="field-pair"><Field label="Make"><input required value={form.make || ''} onChange={e => update('make', e.target.value)} placeholder="Tata"/></Field><Field label="Model / type"><input required value={form.type || ''} onChange={e => update('type', e.target.value)} placeholder="Ace Gold"/></Field></div><div className="field-pair"><Field label="Odometer (km)"><input type="number" min="0" required value={form.odometer ?? ''} onChange={e => update('odometer', numericValue(e.target.value))}/></Field><Field label="Status"><select value={form.status || 'available'} onChange={e => update('status', e.target.value)}><option value="available">Available</option><option value="in_service">In service</option></select></Field></div></>}
      {kind === 'trip' && <><Field label="Vehicle"><select required value={form.vehicleId || ''} onChange={e => { const id = Number(e.target.value); update('vehicleId', id); const vehicle = vehicles.find(v => v.id === id); if (vehicle) setForm(prev => ({ ...prev, vehicleId: id, startOdo: vehicle.odometer })); }}><option value="">Select vehicle</option>{vehicles.filter(v => v.status === 'available').map(v => <option key={v.id} value={v.id}>{v.regNo} · {v.make} · {formatNum(v.odometer)} km</option>)}</select></Field><div className="field-pair"><Field label="From"><input maxLength="120" required value={form.from || ''} onChange={e => update('from', e.target.value)} placeholder="Origin"/></Field><Field label="To"><input maxLength="120" required value={form.to || ''} onChange={e => update('to', e.target.value)} placeholder="Destination"/></Field></div><div className="field-pair"><Field label="Start odometer (km)"><input type="number" min="0" step="0.1" required value={form.startOdo ?? ''} onChange={e => update('startOdo', numericValue(e.target.value))}/></Field><Field label="End odometer (km)"><input type="number" min={form.startOdo ?? 0} step="0.1" required value={form.endOdo ?? ''} onChange={e => update('endOdo', numericValue(e.target.value))}/></Field></div><Field label="Trip date"><input type="date" required value={form.date || localDate()} onChange={e => update('date', e.target.value)}/></Field></>}
      {kind === 'job' && <><Field label="Vehicle"><select required value={form.vehicleId || ''} onChange={e => update('vehicleId', Number(e.target.value))}><option value="">Select vehicle</option>{vehicles.map(v => <option key={v.id} value={v.id}>{v.regNo} · {v.make}</option>)}</select></Field><Field label="Service type"><input required value={form.kind || ''} onChange={e => update('kind', e.target.value)} placeholder="e.g. Scheduled service"/></Field><Field label="Notes"><textarea rows="3" value={form.notes || ''} onChange={e => update('notes', e.target.value)} placeholder="Describe the work needed"/></Field></>}
      {kind === 'complete' && <><Field label="Final cost (₹)"><input type="number" min="0" step="0.01" required value={form.cost ?? ''} onChange={e => update('cost', numericValue(e.target.value))}/></Field><Field label="Completion notes"><textarea rows="3" value={form.notes || ''} onChange={e => update('notes', e.target.value)} placeholder="Work completed or follow-up details"/></Field></>}
      {kind === 'fuel' && <><Field label="Vehicle"><select required value={form.vehicleId || ''} onChange={e => update('vehicleId', Number(e.target.value))}><option value="">Select vehicle</option>{vehicles.map(v => <option key={v.id} value={v.id}>{v.regNo} · {v.make}</option>)}</select></Field><div className="field-pair"><Field label="Volume (litres)"><input type="number" min="0.1" step="0.1" required value={form.litres ?? ''} onChange={e => update('litres', numericValue(e.target.value))}/></Field><Field label="Total cost (₹)"><input type="number" min="0" required value={form.cost ?? ''} onChange={e => update('cost', numericValue(e.target.value))}/></Field></div><Field label="Odometer (km)"><input type="number" min="0" required value={form.odometer ?? ''} onChange={e => update('odometer', numericValue(e.target.value))}/></Field></>}
    </div><div className="modal-actions"><button type="button" className="secondary-button" onClick={close}>Cancel</button><button className="primary-button" disabled={busy}>{busy ? 'Saving…' : 'Save record'}<Icon name="arrow" size={15}/></button></div></form></div>;
}
function Field({ label, children }) { return <label className="field-label">{label}{children}</label>; }

createRoot(document.getElementById('root')).render(<React.StrictMode><App/></React.StrictMode>);
