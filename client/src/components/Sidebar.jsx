import { NavLink } from 'react-router-dom';
import Logo from './Logo';
import Icon from './Icon';

const MENUS = {
  admin: [
    { to: '/dashboard', label: 'Dashboard', icon: 'dashboard' },
    { to: '/events', label: 'Events', icon: 'calendar' },
    { to: '/schedule', label: 'Schedule', icon: 'clock' },
    { to: '/admin', label: 'Admin Panel', icon: 'admin' },
    { to: '/feedback', label: 'Feedback', icon: 'feedback' },
  ],
  exhibitor: [
    { to: '/dashboard', label: 'Dashboard', icon: 'dashboard' },
    { to: '/events', label: 'Events', icon: 'calendar' },
    { to: '/registrations', label: 'My Registrations', icon: 'ticket' },
    { to: '/exhibitor', label: 'Exhibitor Portal', icon: 'store' },
    { to: '/schedule', label: 'Schedule', icon: 'clock' },
    { to: '/feedback', label: 'Feedback', icon: 'feedback' },
  ],
  // Exhibitors removed for attendee ✅
  attendee: [
    { to: '/dashboard', label: 'Dashboard', icon: 'dashboard' },
    { to: '/events', label: 'Events', icon: 'calendar' },
    { to: '/registrations', label: 'My Registrations', icon: 'ticket' },
    { to: '/schedule', label: 'Schedule', icon: 'clock' },
    { to: '/feedback', label: 'Feedback', icon: 'feedback' },
  ],
};

export default function Sidebar({ user, onLogout, badges = {} }) {
  const items = MENUS[user?.role] || MENUS.attendee;
  const totalBadge = Object.values(badges).reduce((a, b) => a + (b || 0), 0);

  return (
    <aside className="sidebar">
      <div className="brand">
        <Logo size={46} />
        <div>
          <h2>EventSphere</h2>
          <span>Management</span>
        </div>
      </div>

      <nav className="nav">
        {items.map((item) => {
          const count = badges[item.to] || 0;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
            >
              <span className="nav-icon">
                <Icon name={item.icon} size={18} />
              </span>
              <span className="nav-label">{item.label}</span>
              {count > 0 && <span className="nav-badge">{count}</span>}
            </NavLink>
          );
        })}
      </nav>

      <div className="sidebar-footer">
        <div className="user-chip">
          <span className="avatar">{user?.name?.[0]?.toUpperCase() || 'U'}</span>
          <div>
            <strong>{user?.name}</strong>
            <small>{user?.role}</small>
          </div>
        </div>
        <button className="btn btn-ghost logout-btn" onClick={onLogout}>
          <Icon name="logout" size={16} />
          Logout
        </button>
      </div>
    </aside>
  );
}