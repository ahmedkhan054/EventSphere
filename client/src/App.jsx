import { useEffect, useState, useCallback, useRef } from 'react';
import { createPortal } from 'react-dom';
import { BrowserRouter, Routes, Route, Navigate, Link } from 'react-router-dom';
import { io } from 'socket.io-client';
import { api, getToken, getUser, setAuth, clearAuth } from './api';
import Sidebar from './components/Sidebar';
import Logo from './components/Logo';
import Icon from './components/Icon';
import './index.css';

/* ============ TOASTS ============ */
function ToastHost({ toasts }) {
  return (
    <div className="toast-container">
      {toasts.map((t) => (
        <div key={t.id} className={`toast toast-${t.type}`}>
          <Icon
            name={t.type === 'success' ? 'check' : t.type === 'error' ? 'x' : 'bell'}
            size={16}
          />
          <span>{t.message}</span>
        </div>
      ))}
    </div>
  );
}

/* ============ STATUS BADGE ============ */
function StatusBadge({ status }) {
  const map = {
    pending: { label: 'Pending', icon: 'clock' },
    approved: { label: 'Approved', icon: 'check' },
    rejected: { label: 'Rejected', icon: 'x' },
    cancelled: { label: 'Cancelled', icon: 'x' },
  };
  const cfg = map[status] || map.pending;
  return (
    <span className={`status-badge status-${status || 'pending'}`}>
      <Icon name={cfg.icon} size={13} />
      {cfg.label}
    </span>
  );
}

/* ============ EVENT DETAIL MODAL ============ */
function EventModal({ event, onClose, onRegister, canRegister, isRegistered, isLoading }) {
  useEffect(() => {
    if (!event) return;
    const original = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = original;
    };
  }, [event]);

  if (!event) return null;

  return createPortal(
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <button className="modal-close" onClick={onClose}>
          <Icon name="x" size={18} />
        </button>

        <div className="modal-head">
          <span className="badge">{event.theme || 'Event'}</span>
          <h2 className="event-title modal-title">{event.title}</h2>
        </div>

        {event.status === 'cancelled' && (
          <div className="cancelled-banner">
            <Icon name="x" size={18} />
            <div>
              <strong>⚠ This Event Has Been Cancelled</strong>
              <p>
                <b>Reason:</b> {event.cancelReason || 'No reason provided'}
              </p>
              {event.cancelledAt && (
                <p style={{ fontSize: '0.78rem', marginTop: 6, opacity: 0.8 }}>
                  Cancelled on {new Date(event.cancelledAt).toLocaleDateString()}
                </p>
              )}
            </div>
          </div>
        )}

        <div className="modal-body">
          <div className="modal-row">
            <Icon name="calendar" size={16} />
            <div>
              <small>Date & Time</small>
              <strong>{new Date(event.date).toLocaleString()}</strong>
            </div>
          </div>
          <div className="modal-row">
            <Icon name="pin" size={16} />
            <div>
              <small>Location</small>
              <strong>{event.location || 'To be announced'}</strong>
            </div>
          </div>

          {/* KEY PEOPLE - MAIN LOG */}
          {event.keyPeople && (
            <div className="modal-row">
              <Icon name="user" size={16} />
              <div>
                <small>Key People / Guests</small>
                <strong>{event.keyPeople}</strong>
              </div>
            </div>
          )}

          {event.description && (
            <div className="modal-section">
              <h4>About this event</h4>
              <p>{event.description}</p>
            </div>
          )}
        </div>

        <div className="modal-footer">
          {event.status === 'cancelled' ? (
            <span className="status-badge status-cancelled">
              <Icon name="x" size={13} /> Event Cancelled
            </span>
          ) : (
            canRegister &&
            (isRegistered ? (
              <span className="success-chip">
                <Icon name="check" size={14} /> Already Registered
              </span>
            ) : (
              <button
                className="btn btn-primary"
                onClick={() => onRegister(event._id)}
                disabled={isLoading}
              >
                {isLoading ? 'Registering…' : 'Register / Book'}
              </button>
            ))
          )}
          <button className="btn btn-ghost-dark" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}

/* ============ REGISTRATION DETAIL MODAL ============ */
function RegistrationDetailModal({ reg, type, onClose, onApprove, onReject }) {
  useEffect(() => {
    if (!reg) return;
    const original = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = original;
    };
  }, [reg]);

  if (!reg) return null;

  return createPortal(
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <button className="modal-close" onClick={onClose}>
          <Icon name="x" size={18} />
        </button>

        <div className="modal-head">
          <span className={`badge ${type === 'exhibitor' ? 'badge-company' : ''}`}>
            {type === 'exhibitor' ? 'Company Registration' : 'Attendee Registration'}
          </span>
          <h2 className="event-title modal-title">
            {type === 'exhibitor' ? reg.company || reg.user?.name : reg.user?.name}
          </h2>
          <StatusBadge status={reg.status} />
        </div>

        <div className="modal-body">
          <div className="modal-row">
            <Icon name="user" size={16} />
            <div>
              <small>Name</small>
              <strong>{reg.user?.name}</strong>
            </div>
          </div>
          <div className="modal-row">
            <Icon name="bell" size={16} />
            <div>
              <small>Email</small>
              <strong>{reg.user?.email}</strong>
            </div>
          </div>
          <div className="modal-row">
            <Icon name="calendar" size={16} />
            <div>
              <small>Event</small>
              <strong>{reg.event?.title}</strong>
            </div>
          </div>

          {type === 'exhibitor' && (
            <>
              {reg.products && (
                <div className="modal-section">
                  <h4>Products / Services</h4>
                  <p>{reg.products}</p>
                </div>
              )}
              {reg.description && (
                <div className="modal-section">
                  <h4>Company Description</h4>
                  <p>{reg.description}</p>
                </div>
              )}
              {reg.contactPhone && (
                <div className="modal-section">
                  <h4>Contact Phone</h4>
                  <p>{reg.contactPhone}</p>
                </div>
              )}
              {reg.staffInfo && (
                <div className="modal-section">
                  <h4>Staff Info</h4>
                  <p>{reg.staffInfo}</p>
                </div>
              )}
              {reg.logoUrl && (
                <div className="modal-section">
                  <h4>Company Logo</h4>
                  <p className="muted">{reg.logoUrl}</p>
                </div>
              )}
              {reg.booth && (
                <div className="modal-section">
                  <h4>Booth</h4>
                  <p>{reg.booth}</p>
                </div>
              )}
            </>
          )}
        </div>

        <div className="modal-footer">
          {reg.status !== 'approved' && (
            <button className="btn btn-primary" onClick={() => onApprove(reg._id, type)}>
              Approve
            </button>
          )}
          {reg.status !== 'rejected' && (
            <button className="btn btn-danger" onClick={() => onReject(reg._id, type)}>
              Reject
            </button>
          )}
          <button className="btn btn-ghost-dark" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}

/* ============ CANCEL EVENT MODAL ============ */
function CancelEventModal({ event, onClose, onConfirm, isLoading }) {
  const [reason, setReason] = useState('');

  useEffect(() => {
    if (!event) return;
    const original = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = original;
    };
  }, [event]);

  if (!event) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!reason.trim()) return;
    onConfirm(reason.trim());
  };

  return createPortal(
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card cancel-modal" onClick={(e) => e.stopPropagation()}>
        <button className="modal-close" onClick={onClose}>
          <Icon name="x" size={18} />
        </button>

        <div className="modal-head">
          <span className="badge badge-cancel">Cancel Event</span>
          <h2 className="event-title modal-title">{event.title}</h2>
          <p className="muted" style={{ margin: 0 }}>
            {new Date(event.date).toLocaleString()} • {event.location || 'TBA'}
          </p>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            <div className="cancel-warning">
              <Icon name="bell" size={18} />
              <p>
                This event will be marked as <b>cancelled</b>. All registered attendees and
                exhibitors will receive a notification with the reason below.
              </p>
            </div>

            <label className="cancel-label">
              Reason for cancellation
              <textarea
                className="cancel-textarea"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="e.g. Venue unavailable due to weather conditions"
                rows={4}
                required
                autoFocus
              />
            </label>
          </div>

          <div className="modal-footer">
            <button
              type="button"
              className="btn btn-ghost-dark"
              onClick={onClose}
              disabled={isLoading}
            >
              Keep Event
            </button>
            <button
              type="submit"
              className="btn btn-danger"
              disabled={isLoading || !reason.trim()}
            >
              {isLoading ? 'Cancelling…' : 'Confirm Cancellation'}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
}

/* ============ LOGIN ============ */
function Login({ onLogin, addToast }) {
  const [form, setForm] = useState({ email: '', password: '' });
  const [err, setErr] = useState('');

  const submit = async (e) => {
    e.preventDefault();
    setErr('');
    try {
      const d = await api('/auth/login', { method: 'POST', body: JSON.stringify(form) });
      onLogin(d.token, d.user);
      addToast(`Welcome back, ${d.user.name}!`, 'success');
    } catch (e) {
      setErr(e.message);
      addToast(e.message, 'error');
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <Logo size={72} />
        <h1>Welcome Back</h1>
        <p>Login to EventSphere Management</p>
        {err && <div className="error">{err}</div>}
        <form onSubmit={submit}>
          <label>
            Email
            <input
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              required
            />
          </label>
          <label>
            Password
            <input
              type="password"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              required
            />
          </label>
          <button className="btn btn-primary" type="submit">
            Login
          </button>
        </form>
        <p className="muted">
          New here? <Link to="/register">Create account</Link>
        </p>
      </div>
    </div>
  );
}

/* ============ REGISTER ============ */
function Register({ onLogin, addToast }) {
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    role: 'attendee',
    company: '',
  });
  const [err, setErr] = useState('');

  const submit = async (e) => {
    e.preventDefault();
    setErr('');
    try {
      const d = await api('/auth/register', { method: 'POST', body: JSON.stringify(form) });
      onLogin(d.token, d.user);
      addToast('Account created successfully!', 'success');
    } catch (e) {
      setErr(e.message);
      addToast(e.message, 'error');
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <Logo size={72} />
        <h1>Create Account</h1>
        <p>Join EventSphere</p>
        {err && <div className="error">{err}</div>}
        <form onSubmit={submit}>
          <label>
            Full Name
            <input
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              required
            />
          </label>
          <label>
            Email
            <input
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              required
            />
          </label>
          <label>
            Password
            <input
              type="password"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              required
            />
          </label>
          <label>
            Role
            <select
              value={form.role}
              onChange={(e) => setForm({ ...form, role: e.target.value })}
            >
              <option value="attendee">Attendee</option>
              <option value="exhibitor">Exhibitor</option>
              <option value="admin">Admin / Organizer</option>
            </select>
          </label>
          {form.role === 'exhibitor' && (
            <label>
              Company
              <input
                value={form.company}
                onChange={(e) => setForm({ ...form, company: e.target.value })}
              />
            </label>
          )}
          <button className="btn btn-primary" type="submit">
            Register
          </button>
        </form>
        <p className="muted">
          Already have an account? <Link to="/login">Login</Link>
        </p>
      </div>
    </div>
  );
}

/* ============ ADMIN PENDING PANEL ============ */
function AdminPendingPanel({ addToast, onUpdate }) {
  const [exhibitors, setExhibitors] = useState([]);
  const [attendees, setAttendees] = useState([]);
  const [detail, setDetail] = useState(null);

  const load = useCallback(async () => {
    try {
      const [ex, at] = await Promise.all([
        api('/admin/exhibitors'),
        api('/admin/attendees'),
      ]);
      setExhibitors(ex);
      setAttendees(at);
    } catch (e) {
      console.error(e);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const approve = async (id, type) => {
    const url =
      type === 'exhibitor'
        ? `/admin/exhibitors/${id}/approve`
        : `/admin/registrations/${id}/approve`;
    await api(url, { method: 'PUT' });
    addToast('Approved', 'success');
    setDetail(null);
    load();
    if (onUpdate) onUpdate();
  };

  const reject = async (id, type) => {
    const url =
      type === 'exhibitor'
        ? `/admin/exhibitors/${id}/reject`
        : `/admin/registrations/${id}/reject`;
    await api(url, { method: 'PUT' });
    addToast('Rejected', 'error');
    setDetail(null);
    load();
    if (onUpdate) onUpdate();
  };

  const pendingEx = exhibitors.filter((e) => e.status === 'pending');
  const pendingAt = attendees.filter((a) => a.status === 'pending');

  return (
    <>
      <section className="panel pending-panel">
        <h2>
          <Icon name="store" size={20} /> Company / Exhibitor Requests
          {pendingEx.length > 0 && <span className="panel-count">{pendingEx.length}</span>}
        </h2>
        {pendingEx.length === 0 ? (
          <p className="muted">No pending company requests.</p>
        ) : (
          pendingEx.map((r) => (
            <div
              className="list-row clickable"
              key={r._id}
              onClick={() => setDetail({ reg: r, type: 'exhibitor' })}
            >
              <div>
                <strong>{r.company || r.user?.name}</strong>
                <p className="muted">
                  {r.user?.email} • {r.event?.title}
                </p>
              </div>
              <div className="row-actions">
                <StatusBadge status={r.status} />
                <button
                  className="btn btn-primary"
                  onClick={(e) => {
                    e.stopPropagation();
                    approve(r._id, 'exhibitor');
                  }}
                >
                  Approve
                </button>
                <button
                  className="btn btn-danger"
                  onClick={(e) => {
                    e.stopPropagation();
                    reject(r._id, 'exhibitor');
                  }}
                >
                  Reject
                </button>
              </div>
            </div>
          ))
        )}
      </section>

      <section className="panel pending-panel">
        <h2>
          <Icon name="ticket" size={20} /> Attendee Registrations
          {pendingAt.length > 0 && <span className="panel-count">{pendingAt.length}</span>}
        </h2>
        {pendingAt.length === 0 ? (
          <p className="muted">No pending attendee registrations.</p>
        ) : (
          pendingAt.map((r) => (
            <div
              className="list-row clickable"
              key={r._id}
              onClick={() => setDetail({ reg: r, type: 'attendee' })}
            >
              <div>
                <strong>{r.user?.name}</strong>
                <p className="muted">
                  {r.user?.email} • {r.event?.title}
                </p>
              </div>
              <div className="row-actions">
                <StatusBadge status={r.status} />
                <button
                  className="btn btn-primary"
                  onClick={(e) => {
                    e.stopPropagation();
                    approve(r._id, 'attendee');
                  }}
                >
                  Approve
                </button>
                <button
                  className="btn btn-danger"
                  onClick={(e) => {
                    e.stopPropagation();
                    reject(r._id, 'attendee');
                  }}
                >
                  Reject
                </button>
              </div>
            </div>
          ))
        )}
      </section>

      {detail && (
        <RegistrationDetailModal
          reg={detail.reg}
          type={detail.type}
          onClose={() => setDetail(null)}
          onApprove={approve}
          onReject={reject}
        />
      )}
    </>
  );
}

/* ============ DASHBOARD ============ */
function Dashboard({ user, events, registrations, onSelectEvent, addToast, onAdminUpdate, onDeleteRegistration }) {
  const upcoming = events.filter((e) => new Date(e.date) >= new Date());
  const myEventIds = registrations.map((r) => r.event?._id);

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <h1>Dashboard</h1>
          <p>Welcome back, {user.name}</p>
        </div>
        <Logo size={56} />
      </header>

      {user.role === 'admin' && (
        <AdminPendingPanel addToast={addToast} onUpdate={onAdminUpdate} />
      )}

      <div className="stats-grid">
        <div className="stat-card">
          <Icon name="calendar" size={22} />
          <h3>{events.length}</h3>
          <p>Total Events</p>
        </div>
        <div className="stat-card">
          <Icon name="ticket" size={22} />
          <h3>{registrations.length}</h3>
          <p>My Registrations</p>
        </div>
        <div className="stat-card">
          <Icon name="clock" size={22} />
          <h3>{upcoming.length}</h3>
          <p>Upcoming Events</p>
        </div>
      </div>

      {/* EVENTS HAPPENING — Only UPCOMING (past auto-hidden) */}
      <section className="panel">
        <h2>Events Happening</h2>
        {upcoming.length === 0 ? (
          <div className="empty-state">
            <Icon name="calendar" size={40} />
            <p>No upcoming events right now.</p>
          </div>
        ) : (
          <div className="card-grid">
            {upcoming.slice(0, 6).map((e) => {
              const isCancelled = e.status === 'cancelled';
              const registered = myEventIds.includes(e._id);
              return (
                <div
                  className={`event-card clickable ${isCancelled ? 'cancelled-card' : ''}`}
                  key={e._id}
                  onClick={() => onSelectEvent(e)}
                >
                  {isCancelled && <div className="cancelled-ribbon">Cancelled</div>}

                  <span className={`badge ${isCancelled ? 'badge-cancelled-tag' : ''}`}>
                    {isCancelled ? (
                      <>
                        <Icon name="x" size={11} /> Cancelled
                      </>
                    ) : (
                      e.theme || 'General'
                    )}
                  </span>

                  <h3 className="event-title">{e.title}</h3>
                  <p>
                    <Icon name="calendar" size={13} />{' '}
                    {new Date(e.date).toLocaleDateString()}
                  </p>
                  <p>
                    <Icon name="pin" size={13} /> {e.location || 'TBA'}
                  </p>

                  {e.keyPeople && (
                    <p>
                      <Icon name="user" size={13} /> {e.keyPeople}
                    </p>
                  )}

                  {isCancelled && (
                    <div className="cancelled-note">
                      <Icon name="x" size={13} />
                      <span>
                        <b>Cancelled</b> — {e.cancelReason || 'No reason provided'}
                      </span>
                    </div>
                  )}

                  <div className="card-footer">
                    {registered && !isCancelled && (
                      <span className="success-chip">
                        <Icon name="check" size={12} /> Registered
                      </span>
                    )}
                    <span className="tap-hint">Details →</span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* MY REGISTERED EVENTS — Now with Delete button + Cancelled styling */}
      <section className="panel">
        <h2>My Registered Events</h2>
        {registrations.length === 0 ? (
          <div className="empty-state">
            <Icon name="ticket" size={40} />
            <p>No registrations yet.</p>
          </div>
        ) : (
          <div className="card-grid">
            {registrations.map((r) => (
              <div
                className={`event-card clickable ${
                  r.event?.status === 'cancelled' ? 'cancelled-card' : ''
                }`}
                key={r._id}
                onClick={() => r.event && onSelectEvent(r.event)}
              >
                {r.event?.status === 'cancelled' && (
                  <div className="cancelled-ribbon">Cancelled</div>
                )}

                <h3 className="event-title">{r.event?.title || 'Event'}</h3>
                <p>
                  <Icon name="calendar" size={13} />{' '}
                  {r.event?.date ? new Date(r.event.date).toLocaleDateString() : '—'}
                </p>
                <p>
                  <Icon name="pin" size={13} /> {r.event?.location || '—'}
                </p>

                {r.event?.keyPeople && (
                  <p>
                    <Icon name="user" size={13} /> {r.event.keyPeople}
                  </p>
                )}

                {r.event?.status === 'cancelled' && (
                  <div className="cancelled-note">
                    <Icon name="x" size={13} />
                    <span>
                      <b>Event Cancelled</b> — {r.event.cancelReason || 'No reason provided'}
                    </span>
                  </div>
                )}

                <div className="card-footer">
                  <StatusBadge
                    status={r.event?.status === 'cancelled' ? 'cancelled' : r.status}
                  />
                  <div className="footer-actions">
                    <button
                      className="btn-delete-reg"
                      onClick={(e) => {
                        e.stopPropagation();
                        onDeleteRegistration?.(r._id, r.event?.title || 'this event');
                      }}
                      title="Cancel this registration"
                    >
                      <Icon name="trash" size={13} />
                      Delete
                    </button>
                    <span className="tap-hint">Details →</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

/* ============ EVENTS PAGE ============ */
function Events({ user, events, registrations, onSelectEvent }) {
  return (
    <div className="page">
      <header className="page-head">
        <h1>All Events</h1>
      </header>
      {events.length === 0 ? (
        <div className="empty-state">
          <Icon name="calendar" size={48} />
          <h3>No events available</h3>
          <p>Admin ke add kiye gaye events yahan turant show honge.</p>
        </div>
      ) : (
        <div className="card-grid">
          {events.map((e) => {
            const isCancelled = e.status === 'cancelled';
            const registered = registrations.some((r) => r.event?._id === e._id);
            return (
              <div
                className={`event-card clickable ${isCancelled ? 'cancelled-card' : ''}`}
                key={e._id}
                onClick={() => onSelectEvent(e)}
              >
                {isCancelled && <div className="cancelled-ribbon">Cancelled</div>}

                <span className={`badge ${isCancelled ? 'badge-cancelled-tag' : ''}`}>
                  {isCancelled ? (
                    <>
                      <Icon name="x" size={11} /> Cancelled
                    </>
                  ) : (
                    e.theme || 'Event'
                  )}
                </span>

                <h3 className="event-title">{e.title}</h3>
                <p>
                  <Icon name="calendar" size={13} /> {new Date(e.date).toLocaleString()}
                </p>
                <p>
                  <Icon name="pin" size={13} /> {e.location || 'TBA'}
                </p>

                {e.keyPeople && (
                  <p>
                    <Icon name="user" size={13} /> {e.keyPeople}
                  </p>
                )}

                <p className="muted">{e.description}</p>

                {isCancelled && (
                  <div className="cancelled-note">
                    <Icon name="x" size={13} />
                    <span>
                      <b>Cancelled</b> — {e.cancelReason || 'No reason provided'}
                    </span>
                  </div>
                )}

                <div className="card-footer">
                  {registered && !isCancelled && (
                    <span className="success-chip">
                      <Icon name="check" size={12} /> Registered
                    </span>
                  )}
                  <span className="tap-hint">Details →</span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

/* ============ MY REGISTRATIONS ============ */
function MyRegistrations({ registrations, onSelectEvent, onDeleteRegistration }) {
  return (
    <div className="page">
      <header className="page-head">
        <h1>My Registrations</h1>
      </header>
      {registrations.length === 0 ? (
        <div className="empty-state">
          <Icon name="ticket" size={48} />
          <p>No registrations yet.</p>
        </div>
      ) : (
        <div className="card-grid">
          {registrations.map((r) => (
            <div
              className={`event-card clickable ${
                r.event?.status === 'cancelled' ? 'cancelled-card' : ''
              }`}
              key={r._id}
              onClick={() => r.event && onSelectEvent(r.event)}
            >
              {r.event?.status === 'cancelled' && (
                <div className="cancelled-ribbon">Cancelled</div>
              )}

              <h3 className="event-title">{r.event?.title || 'Event'}</h3>
              <p>
                <Icon name="calendar" size={13} />{' '}
                {r.event?.date ? new Date(r.event.date).toLocaleString() : '—'}
              </p>
              <p>
                <Icon name="pin" size={13} /> {r.event?.location || '—'}
              </p>

              {r.event?.keyPeople && (
                <p>
                  <Icon name="user" size={13} /> {r.event.keyPeople}
                </p>
              )}

              {r.event?.status === 'cancelled' && (
                <div className="cancelled-note">
                  <Icon name="x" size={13} />
                  <span>
                    <b>Event Cancelled</b> — {r.event.cancelReason || 'No reason provided'}
                  </span>
                </div>
              )}

              <div className="card-footer">
                <StatusBadge
                  status={r.event?.status === 'cancelled' ? 'cancelled' : r.status}
                />
                <div className="footer-actions">
                  <button
                    className="btn-delete-reg"
                    onClick={(e) => {
                      e.stopPropagation();
                      onDeleteRegistration?.(r._id, r.event?.title || 'this event');
                    }}
                    title="Cancel this registration"
                  >
                    <Icon name="trash" size={13} />
                    Delete
                  </button>
                  <span className="tap-hint">Details →</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/* ============ SCHEDULE ============ */
function Schedule({ events, onSelectEvent }) {
  const [bookmarks, setBookmarks] = useState(() =>
    JSON.parse(localStorage.getItem('bookmarks') || '[]')
  );

  const toggle = (id) => {
    const next = bookmarks.includes(id)
      ? bookmarks.filter((b) => b !== id)
      : [...bookmarks, id];
    setBookmarks(next);
    localStorage.setItem('bookmarks', JSON.stringify(next));
  };

  return (
    <div className="page">
      <header className="page-head">
        <h1>Schedule</h1>
      </header>
      {events.length === 0 ? (
        <div className="empty-state">
          <Icon name="clock" size={48} />
          <p>No sessions scheduled yet.</p>
        </div>
      ) : (
        <div className="timeline">
          {events.map((e) => (
            <div className="timeline-item" key={e._id}>
              <div className="time-dot" />
              <div
                className={`timeline-card clickable ${
                  e.status === 'cancelled' ? 'cancelled-card' : ''
                }`}
                onClick={() => onSelectEvent(e)}
              >
                {e.status === 'cancelled' && (
                  <div className="cancelled-ribbon">Cancelled</div>
                )}

                <h3 className="event-title">{e.title}</h3>

                {e.status === 'cancelled' && (
                  <div className="cancelled-note" style={{ marginBottom: 8 }}>
                    <Icon name="x" size={13} />
                    <span>
                      <b>Cancelled</b> — {e.cancelReason || 'No reason provided'}
                    </span>
                  </div>
                )}

                <p>
                  <Icon name="calendar" size={13} /> {new Date(e.date).toLocaleString()}
                </p>
                <p>
                  <Icon name="pin" size={13} /> {e.location || 'TBA'}
                </p>

                {e.keyPeople && (
                  <p>
                    <Icon name="user" size={13} /> {e.keyPeople}
                  </p>
                )}

                <div className="card-footer">
                  <button
                    className="btn btn-ghost-dark"
                    onClick={(ev) => {
                      ev.stopPropagation();
                      toggle(e._id);
                    }}
                  >
                    {bookmarks.includes(e._id) ? '★ Bookmarked' : '☆ Bookmark'}
                  </button>
                  <span className="tap-hint">Details →</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/* ============ FEEDBACK ============ */
function FeedbackPage({ addToast }) {
  const [msg, setMsg] = useState('');
  const [type, setType] = useState('suggestion');

  const submit = async (e) => {
    e.preventDefault();
    try {
      await api('/attendee/feedback', {
        method: 'POST',
        body: JSON.stringify({ message: msg, type }),
      });
      setMsg('');
      addToast('Feedback submitted successfully!', 'success');
    } catch (e) {
      addToast(e.message, 'error');
    }
  };

  return (
    <div className="page">
      <header className="page-head">
        <h1>Feedback & Support</h1>
      </header>
      <form className="panel form" onSubmit={submit}>
        <label>
          Type
          <select value={type} onChange={(e) => setType(e.target.value)}>
            <option value="suggestion">Suggestion</option>
            <option value="issue">Issue</option>
          </select>
        </label>
        <label>
          Message
          <textarea value={msg} onChange={(e) => setMsg(e.target.value)} required rows={4} />
        </label>
        <button className="btn btn-primary">Submit</button>
      </form>
    </div>
  );
}

/* ============ ADMIN PANEL ============ */
function AdminPanel({ events, refresh, addToast }) {
  const [form, setForm] = useState({
    title: '',
    date: '',
    location: '',
    description: '',
    theme: '',
    keyPeople: '',
  });
  const [analytics, setAnalytics] = useState({
    events: 0,
    exhibitors: 0,
    attendees: 0,
    pendingExhibitors: 0,
    pendingAttendees: 0,
  });
  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelling, setCancelling] = useState(false);

  const loadStats = useCallback(async () => {
    try {
      setAnalytics(await api('/admin/analytics'));
    } catch (e) {
      console.error(e);
    }
  }, []);

  useEffect(() => {
    loadStats();
  }, [loadStats]);

  const createEvent = async (e) => {
    e.preventDefault();
    try {
      await api('/events', { method: 'POST', body: JSON.stringify(form) });
      setForm({
        title: '',
        date: '',
        location: '',
        description: '',
        theme: '',
        keyPeople: '',
      });
      refresh();
      addToast('Event created successfully!', 'success');
    } catch (e) {
      addToast(e.message, 'error');
    }
  };

  const cancelEvent = async (reason) => {
    if (!cancelTarget) return;
    setCancelling(true);
    try {
      await api(`/events/${cancelTarget._id}/cancel`, {
        method: 'PUT',
        body: JSON.stringify({ reason }),
      });
      refresh();
      addToast('Event cancelled. All registered users notified.', 'info');
      setCancelTarget(null);
    } catch (e) {
      addToast(e.message, 'error');
    } finally {
      setCancelling(false);
    }
  };

  const reactivateEvent = async (id) => {
    if (!confirm('Reactivate this cancelled event?')) return;
    try {
      await api(`/events/${id}/reactivate`, { method: 'PUT' });
      refresh();
      addToast('Event reactivated.', 'success');
    } catch (e) {
      addToast(e.message, 'error');
    }
  };

  const removeEvent = async (id) => {
    if (!confirm('Delete this event?')) return;
    await api(`/events/${id}`, { method: 'DELETE' });
    refresh();
    addToast('Event deleted.', 'info');
  };

  return (
    <div className="page">
      <header className="page-head">
        <h1>Admin Panel</h1>
      </header>

      <div className="stats-grid">
        <div className="stat-card">
          <Icon name="calendar" size={22} />
          <h3>{analytics.events}</h3>
          <p>Events</p>
        </div>
        <div className="stat-card">
          <Icon name="store" size={22} />
          <h3>{analytics.exhibitors}</h3>
          <p>Exhibitors</p>
        </div>
        <div className="stat-card">
          <Icon name="user" size={22} />
          <h3>{analytics.attendees}</h3>
          <p>Attendees</p>
        </div>
        <div className="stat-card highlight-stat">
          <Icon name="bell" size={22} />
          <h3>
            {(analytics.pendingExhibitors || 0) + (analytics.pendingAttendees || 0)}
          </h3>
          <p>Pending Requests</p>
        </div>
      </div>

      <section className="panel">
        <h2>
          <Icon name="plus" size={18} /> Create Event
        </h2>
        <form className="form" onSubmit={createEvent}>
          <label>
            Event Title
            <input
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              required
            />
          </label>
          <label>
            Date
            <input
              type="datetime-local"
              value={form.date}
              onChange={(e) => setForm({ ...form, date: e.target.value })}
              required
            />
          </label>
          <label>
            Location
            <input
              value={form.location}
              onChange={(e) => setForm({ ...form, location: e.target.value })}
            />
          </label>
          <label>
            Theme
            <input
              value={form.theme}
              onChange={(e) => setForm({ ...form, theme: e.target.value })}
            />
          </label>
          <label>
            Key People / Guests (Main Log)
            <input
              value={form.keyPeople}
              onChange={(e) => setForm({ ...form, keyPeople: e.target.value })}
              placeholder="e.g. Ali Khan (CEO), Sara Ahmed (CTO)"
            />
          </label>
          <label>
            Description
            <textarea
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              rows={3}
            />
          </label>
          <button className="btn btn-primary">Add Event</button>
        </form>
      </section>

      <section className="panel">
        <h2>Manage Events</h2>
        {events.length === 0 ? (
          <p className="muted">No events created yet.</p>
        ) : (
          <div className="card-grid">
            {events.map((e) => (
              <div
                className={`event-card ${e.status === 'cancelled' ? 'cancelled-card' : ''}`}
                key={e._id}
              >
                <h3 className="event-title">{e.title}</h3>
                <p>{new Date(e.date).toLocaleString()}</p>
                {e.keyPeople && (
                  <p>
                    <Icon name="user" size={13} /> {e.keyPeople}
                  </p>
                )}

                {e.status === 'cancelled' ? (
                  <>
                    <div className="cancelled-note" style={{ marginBottom: 8 }}>
                      <Icon name="x" size={13} />
                      <span>
                        <b>Cancelled</b> — {e.cancelReason}
                      </span>
                    </div>
                    <button
                      className="btn btn-ghost-dark"
                      onClick={() => reactivateEvent(e._id)}
                    >
                      Reactivate
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      className="btn btn-warning"
                      onClick={() => setCancelTarget(e)}
                    >
                      <Icon name="x" size={14} /> Cancel Event
                    </button>
                    <button
                      className="btn btn-danger"
                      onClick={() => removeEvent(e._id)}
                    >
                      <Icon name="trash" size={14} /> Delete
                    </button>
                  </>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      {cancelTarget && (
        <CancelEventModal
          event={cancelTarget}
          onClose={() => setCancelTarget(null)}
          onConfirm={cancelEvent}
          isLoading={cancelling}
        />
      )}
    </div>
  );
}

/* ============ EXHIBITOR PORTAL ============ */
function ExhibitorPortal({ events, refresh, addToast }) {
  const [form, setForm] = useState({
    eventId: '',
    company: '',
    products: '',
    documents: '',
    logoUrl: '',
    description: '',
    contactPhone: '',
    staffInfo: '',
  });
  const [booth, setBooth] = useState('');

  const submit = async (e) => {
    e.preventDefault();
    try {
      await api('/exhibitor/register', { method: 'POST', body: JSON.stringify(form) });
      addToast('Application submitted! Status: Pending', 'success');
      refresh();
    } catch (e) {
      addToast(e.message, 'error');
    }
  };

  const reserve = async () => {
    if (!form.eventId) return addToast('Select an event first', 'error');
    if (!booth) return addToast('Enter booth number', 'error');
    try {
      await api('/exhibitor/reserve-booth', {
        method: 'POST',
        body: JSON.stringify({ eventId: form.eventId, boothNumber: booth }),
      });
      addToast('Booth reserved successfully!', 'success');
      setBooth('');
    } catch (e) {
      addToast(e.message, 'error');
    }
  };

  return (
    <div className="page">
      <header className="page-head">
        <h1>Exhibitor Portal</h1>
      </header>

      <section className="panel">
        <h2>
          <Icon name="store" size={18} /> Register for Expo
        </h2>
        <form className="form" onSubmit={submit}>
          <label>
            Event
            <select
              value={form.eventId}
              onChange={(e) => setForm({ ...form, eventId: e.target.value })}
              required
            >
              <option value="">Select event</option>
              {events.map((ev) => (
                <option key={ev._id} value={ev._id}>
                  {ev.title}
                </option>
              ))}
            </select>
          </label>
          <label>
            Company Name
            <input
              value={form.company}
              onChange={(e) => setForm({ ...form, company: e.target.value })}
              required
            />
          </label>
          <label>
            Products / Services
            <input
              value={form.products}
              onChange={(e) => setForm({ ...form, products: e.target.value })}
              placeholder="e.g. Electronics, Gadgets, Software"
            />
          </label>
          <label>
            Company Description
            <textarea
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              rows={3}
              placeholder="Brief about your company..."
            />
          </label>
          <label>
            Contact Phone
            <input
              value={form.contactPhone}
              onChange={(e) => setForm({ ...form, contactPhone: e.target.value })}
              placeholder="+92 300 0000000"
            />
          </label>
          <label>
            Staff Info
            <input
              value={form.staffInfo}
              onChange={(e) => setForm({ ...form, staffInfo: e.target.value })}
              placeholder="Names / number of staff at booth"
            />
          </label>
          <label>
            Logo URL
            <input
              value={form.logoUrl}
              onChange={(e) => setForm({ ...form, logoUrl: e.target.value })}
              placeholder="https://..."
            />
          </label>
          <label>
            Documents (URL / Description)
            <input
              value={form.documents}
              onChange={(e) => setForm({ ...form, documents: e.target.value })}
            />
          </label>
          <button className="btn btn-primary">Submit Application</button>
        </form>
      </section>

      <section className="panel">
        <h2>
          <Icon name="pin" size={18} /> Booth Reservation
        </h2>
        <p className="muted" style={{ marginTop: 0 }}>
          Reserve your stall in the expo. Example: <code>A-12</code>, <code>B-5</code>.
        </p>
        <div className="inline-form">
          <input
            placeholder="Booth No. (e.g. A-12)"
            value={booth}
            onChange={(e) => setBooth(e.target.value)}
          />
          <button className="btn btn-primary" onClick={reserve}>
            Reserve Booth
          </button>
        </div>
      </section>
    </div>
  );
}

/* ============ LAYOUT ============ */
function Layout({ user, onLogout, badges, children }) {
  return (
    <div className="app-shell">
      <Sidebar user={user} onLogout={onLogout} badges={badges} />
      <main className="main-content">{children}</main>
    </div>
  );
}

/* ============ APP (main) ============ */
export default function App() {
  const [user, setUser] = useState(getUser());
  const [events, setEvents] = useState([]);
  const [registrations, setRegistrations] = useState([]);
  const [toasts, setToasts] = useState([]);
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [registeringId, setRegisteringId] = useState(null);
  const [badges, setBadges] = useState({});
  const prevRegsRef = useRef([]);

  const addToast = useCallback((message, type = 'success') => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4000);
  }, []);

  const addToastRef = useRef(addToast);
  addToastRef.current = addToast;

  const fetchEvents = useCallback(async () => {
    try {
      setEvents(await api('/events'));
    } catch (e) {
      console.error(e);
    }
  }, []);

  const fetchRegistrations = useCallback(async () => {
    if (!getToken()) return;
    try {
      const regs = await api('/attendee/registrations');
      regs.forEach((newReg) => {
        const old = prevRegsRef.current.find((r) => r._id === newReg._id);
        if (old && old.status !== newReg.status && newReg.status !== 'pending') {
          addToastRef.current(
            `Registration ${newReg.status}: ${newReg.event?.title || 'Event'}`,
            newReg.status === 'approved' ? 'success' : 'error'
          );
        }
      });
      prevRegsRef.current = regs;
      setRegistrations(regs);
    } catch (e) {
      console.error(e);
    }
  }, []);

  const fetchBadges = useCallback(async () => {
    if (getUser()?.role !== 'admin') return;
    try {
      const s = await api('/admin/analytics');
      setBadges({
        '/admin': (s.pendingExhibitors || 0) + (s.pendingAttendees || 0),
      });
    } catch (e) {
      console.error(e);
    }
  }, []);

  useEffect(() => {
    fetchEvents();
    fetchRegistrations();
    fetchBadges();
  }, [fetchEvents, fetchRegistrations, fetchBadges]);

  useEffect(() => {
    if (!user) return;
    const socket = io('http://localhost:5000');
    socket.on('eventsUpdated', fetchEvents);
    socket.on('boothsUpdated', () => {
      fetchEvents();
      fetchRegistrations();
    });
    socket.on('dataUpdated', () => {
      fetchEvents();
      fetchRegistrations();
      fetchBadges();
    });
    socket.on('eventCancelled', (data) => {
      const isReg = prevRegsRef.current.some(
        (r) => r.event?._id === data.eventId || r.event === data.eventId
      );
      if (isReg) {
        addToastRef.current(
          `❌ Event Cancelled: "${data.title}" — Reason: ${data.reason}`,
          'error'
        );
      }
    });
    return () => socket.disconnect();
  }, [user, fetchEvents, fetchRegistrations, fetchBadges]);

  const handleLogin = (token, u) => {
    setAuth(token, u);
    setUser(u);
    fetchRegistrations();
    fetchBadges();
  };

  const handleLogout = () => {
    clearAuth();
    setUser(null);
    setRegistrations([]);
    setBadges({});
    prevRegsRef.current = [];
  };

  const handleRegisterEvent = async (eventId) => {
    const ev = events.find((e) => e._id === eventId);
    if (ev?.status === 'cancelled') {
      addToast('This event is cancelled. Cannot register.', 'error');
      return;
    }
    setRegisteringId(eventId);
    try {
      await api('/attendee/register-event', {
        method: 'POST',
        body: JSON.stringify({ eventId }),
      });
      await fetchRegistrations();
      addToast('Registration submitted! Status: Pending', 'success');
      setSelectedEvent(null);
    } catch (e) {
      addToast(e.message, 'error');
    } finally {
      setRegisteringId(null);
    }
  };

  const handleDeleteRegistration = async (registrationId, eventTitle) => {
    if (
      !window.confirm(
        `Cancel your registration for "${eventTitle}"? This will free up your spot.`
      )
    )
      return;
    try {
      await api(`/attendee/registrations/${registrationId}`, { method: 'DELETE' });
      await fetchRegistrations();
      addToast('Registration cancelled. Your spot is now free.', 'success');
    } catch (e) {
      addToast(e.message, 'error');
    }
  };

  const selectEvent = (e) => setSelectedEvent(e);
  const isRegistered = (id) => registrations.some((r) => r.event?._id === id);

  return (
    <BrowserRouter>
      <ToastHost toasts={toasts} />

      {selectedEvent && (
        <EventModal
          event={selectedEvent}
          onClose={() => setSelectedEvent(null)}
          onRegister={handleRegisterEvent}
          canRegister={user?.role === 'attendee'}
          isRegistered={isRegistered(selectedEvent._id)}
          isLoading={registeringId === selectedEvent._id}
        />
      )}

      <Routes>
        <Route
          path="/login"
          element={
            user ? (
              <Navigate to="/dashboard" />
            ) : (
              <Login onLogin={handleLogin} addToast={addToast} />
            )
          }
        />
        <Route
          path="/register"
          element={
            user ? (
              <Navigate to="/dashboard" />
            ) : (
              <Register onLogin={handleLogin} addToast={addToast} />
            )
          }
        />

        <Route
          path="/*"
          element={
            user ? (
              <Layout user={user} onLogout={handleLogout} badges={badges}>
                <Routes>
                  <Route
                    path="/dashboard"
                    element={
                      <Dashboard
                        user={user}
                        events={events}
                        registrations={registrations}
                        onSelectEvent={selectEvent}
                        addToast={addToast}
                        onAdminUpdate={fetchBadges}
                        onDeleteRegistration={handleDeleteRegistration}
                      />
                    }
                  />
                  <Route
                    path="/events"
                    element={
                      <Events
                        user={user}
                        events={events}
                        registrations={registrations}
                        onSelectEvent={selectEvent}
                      />
                    }
                  />
                  <Route
                    path="/registrations"
                    element={
                      <MyRegistrations
                        registrations={registrations}
                        onSelectEvent={selectEvent}
                        onDeleteRegistration={handleDeleteRegistration}
                      />
                    }
                  />
                  <Route
                    path="/schedule"
                    element={<Schedule events={events} onSelectEvent={selectEvent} />}
                  />
                  <Route path="/feedback" element={<FeedbackPage addToast={addToast} />} />

                  {user.role === 'admin' && (
                    <Route
                      path="/admin"
                      element={
                        <AdminPanel
                          events={events}
                          refresh={fetchEvents}
                          addToast={addToast}
                        />
                      }
                    />
                  )}
                  {user.role === 'exhibitor' && (
                    <Route
                      path="/exhibitor"
                      element={
                        <ExhibitorPortal
                          events={events}
                          refresh={fetchEvents}
                          addToast={addToast}
                        />
                      }
                    />
                  )}

                  <Route path="*" element={<Navigate to="/dashboard" />} />
                </Routes>
              </Layout>
            ) : (
              <Navigate to="/login" />
            )
          }
        />
      </Routes>
    </BrowserRouter>
  );
}