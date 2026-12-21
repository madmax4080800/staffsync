import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import {
  LayoutDashboard,
  Clock,
  CalendarDays,
  Megaphone,
  GraduationCap,
  UserCircle,
  LogOut,
  X,
  Layers,
} from 'lucide-react';
import { logout } from '../store/slices/authSlice';
import { getDashboardPathByRole } from './ProtectedRoute';

const Sidebar = ({ isOpen, onClose }) => {
  const { user } = useSelector((state) => state.auth);
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const role = user?.role || 'employee';
  const dashboardPath = getDashboardPathByRole(role);

  const navItems = [
    { to: dashboardPath, label: 'Dashboard', icon: LayoutDashboard },
    { to: '/attendance', label: 'Attendance', icon: Clock },
    { to: '/leaves', label: 'Leave Requests', icon: CalendarDays },
    { to: '/announcements', label: 'Announcements', icon: Megaphone },
    { to: '/trainings', label: 'Trainings', icon: GraduationCap },
    { to: '/profile', label: 'My Profile', icon: UserCircle },
  ];

  const handleLogout = () => {
    dispatch(logout());
    navigate('/login');
  };

  return (
    <>
      {isOpen && <div className="ss-backdrop d-lg-none" onClick={onClose} />}
      <aside className={`ss-sidebar ${isOpen ? 'open' : ''}`}>
        <div className="ss-sidebar-brand justify-content-between">
          <div className="d-flex align-items-center gap-2">
            <span className="ss-brand-mark">
              <Layers size={19} />
            </span>
            <div>
              <div className="ss-brand-name">StaffSync</div>
              <div style={{ fontSize: '0.67rem', color: 'var(--ss-text-muted)', lineHeight: 1 }}>
                HR Management Suite
              </div>
            </div>
          </div>
          <button
            type="button"
            className="btn btn-sm btn-link text-secondary p-1 d-lg-none"
            onClick={onClose}
            aria-label="Close navigation"
          >
            <X size={20} />
          </button>
        </div>

        <nav className="ss-sidebar-nav">
          <div className="ss-nav-label">Workspace</div>
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={onClose}
                className={({ isActive }) => `ss-nav-link ${isActive ? 'active' : ''}`}
              >
                <Icon size={18} />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="ss-sidebar-footer">
          <div className="d-flex align-items-center gap-2 mb-3 px-1">
            <div className="ss-avatar">
              {user?.name
                ? user.name
                    .split(' ')
                    .map((n) => n[0])
                    .join('')
                    .slice(0, 2)
                    .toUpperCase()
                : 'U'}
            </div>
            <div className="min-w-0">
              <div className="text-truncate fw-semibold" style={{ fontSize: '0.86rem' }}>
                {user?.name}
              </div>
              <div
                className="text-truncate"
                style={{ fontSize: '0.73rem', color: 'var(--ss-text-muted)' }}
              >
                {user?.email}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="btn btn-ss-ghost w-100 d-flex align-items-center justify-content-center gap-2"
            style={{ fontSize: '0.84rem' }}
          >
            <LogOut size={16} /> Sign Out
          </button>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;
