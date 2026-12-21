import React, { useEffect } from 'react';
import { Dropdown } from 'react-bootstrap';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { Bell, Menu, CheckCheck, Shield, Briefcase, User, Megaphone, CalendarDays, GraduationCap } from 'lucide-react';
import {
  fetchNotifications,
  markNotificationRead,
  markAllNotificationsRead,
} from '../store/slices/notificationSlice';
import { logout } from '../store/slices/authSlice';

const roleMeta = {
  hr: { label: 'HR Admin', badge: 'ss-badge-accent', icon: Shield },
  manager: { label: 'Manager', badge: 'ss-badge-warning', icon: Briefcase },
  employee: { label: 'Employee', badge: 'ss-badge-primary', icon: User },
};

const notifIcon = (type) => {
  switch (type) {
    case 'leave':
      return <CalendarDays size={15} style={{ color: '#fcd34d' }} />;
    case 'training':
      return <GraduationCap size={15} style={{ color: '#5eead4' }} />;
    default:
      return <Megaphone size={15} style={{ color: '#a5b4fc' }} />;
  }
};

const formatRelative = (iso) => {
  if (!iso) return '';
  const diffMs = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
};

const TopNavbar = ({ onToggleSidebar }) => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { user } = useSelector((state) => state.auth);
  const { items: notifications, unreadCount } = useSelector((state) => state.notifications);

  useEffect(() => {
    dispatch(fetchNotifications({ page: 1, limit: 10 }));
  }, [dispatch]);

  const role = roleMeta[user?.role] || roleMeta.employee;
  const RoleIcon = role.icon;

  return (
    <header className="ss-topbar">
      <div className="d-flex align-items-center gap-3 min-w-0">
        <button
          type="button"
          className="btn btn-sm btn-ss-ghost d-lg-none p-2"
          onClick={onToggleSidebar}
          aria-label="Toggle navigation"
        >
          <Menu size={18} />
        </button>
        <div className="min-w-0">
          <div className="fw-semibold text-truncate" style={{ fontSize: '0.96rem' }}>
            Welcome back, {user?.name?.split(' ')[0] || 'User'}
          </div>
          <div
            className="d-none d-sm-block"
            style={{ fontSize: '0.74rem', color: 'var(--ss-text-muted)' }}
          >
            {new Date().toLocaleDateString(undefined, {
              weekday: 'long',
              month: 'short',
              day: 'numeric',
              year: 'numeric',
            })}
          </div>
        </div>
      </div>

      <div className="d-flex align-items-center gap-2 gap-sm-3">
        <span className={`ss-badge ${role.badge}`}>
          <RoleIcon size={13} />
          <span className="d-none d-sm-inline">{role.label}</span>
          <span className="d-inline d-sm-none">{user?.role}</span>
        </span>

        {/* Notification Bell Dropdown */}
        <Dropdown align="end">
          <Dropdown.Toggle
            as="button"
            id="notifications-dropdown"
            className="btn btn-ss-ghost position-relative p-2 d-inline-flex align-items-center justify-content-center"
            style={{ border: '1px solid var(--ss-border)', lineHeight: 1 }}
          >
            <Bell size={18} />
            {unreadCount > 0 && (
              <span
                className="position-absolute top-0 start-100 translate-middle badge rounded-pill"
                style={{
                  backgroundColor: 'var(--ss-danger)',
                  fontSize: '0.64rem',
                  padding: '0.25rem 0.42rem',
                }}
              >
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </Dropdown.Toggle>

          <Dropdown.Menu className="ss-notif-menu">
            <div
              className="d-flex align-items-center justify-content-between px-3 py-2"
              style={{ borderBottom: '1px solid var(--ss-border)' }}
            >
              <span className="fw-semibold" style={{ fontSize: '0.86rem' }}>
                Notifications {unreadCount > 0 ? `(${unreadCount})` : ''}
              </span>
              {unreadCount > 0 && (
                <button
                  type="button"
                  className="btn btn-sm btn-link p-0 d-inline-flex align-items-center gap-1"
                  style={{ fontSize: '0.75rem', color: '#a5b4fc', textDecoration: 'none' }}
                  onClick={() => dispatch(markAllNotificationsRead())}
                >
                  <CheckCheck size={14} /> Mark all read
                </button>
              )}
            </div>

            <div style={{ maxHeight: 320, overflowY: 'auto' }}>
              {notifications.length === 0 ? (
                <div
                  className="text-center py-4 px-3"
                  style={{ fontSize: '0.84rem', color: 'var(--ss-text-muted)' }}
                >
                  You&apos;re all caught up!
                </div>
              ) : (
                notifications.map((n) => (
                  <div
                    key={n._id}
                    className={`ss-notif-item d-flex gap-2 align-items-start ${!n.isRead ? 'unread' : ''}`}
                    onClick={() => {
                      if (!n.isRead) dispatch(markNotificationRead(n._id));
                    }}
                  >
                    <div className="pt-1 flex-shrink-0">{notifIcon(n.type)}</div>
                    <div className="min-w-0 flex-grow-1">
                      <div style={{ fontSize: '0.82rem', color: 'var(--ss-text)', lineHeight: 1.35 }}>
                        {n.message}
                      </div>
                      <div
                        className="mt-1 d-flex align-items-center justify-content-between"
                        style={{ fontSize: '0.71rem', color: 'var(--ss-text-muted)' }}
                      >
                        <span className="text-capitalize">{n.type}</span>
                        <span>{formatRelative(n.createdAt)}</span>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </Dropdown.Menu>
        </Dropdown>

        {/* User menu */}
        <Dropdown align="end" className="d-none d-md-block">
          <Dropdown.Toggle
            as="button"
            className="btn p-0 border-0 bg-transparent d-flex align-items-center gap-2"
            id="user-menu-toggle"
          >
            <div className="ss-avatar" style={{ width: 34, height: 34, fontSize: '0.78rem' }}>
              {user?.name
                ? user.name
                    .split(' ')
                    .map((n) => n[0])
                    .join('')
                    .slice(0, 2)
                    .toUpperCase()
                : 'U'}
            </div>
          </Dropdown.Toggle>
          <Dropdown.Menu>
            <Dropdown.Item onClick={() => navigate('/profile')}>My Profile</Dropdown.Item>
            <Dropdown.Divider style={{ borderColor: 'var(--ss-border)' }} />
            <Dropdown.Item
              onClick={() => {
                dispatch(logout());
                navigate('/login');
              }}
              style={{ color: '#fca5a5' }}
            >
              Sign Out
            </Dropdown.Item>
          </Dropdown.Menu>
        </Dropdown>
      </div>
    </header>
  );
};

export default TopNavbar;
