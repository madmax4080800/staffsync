import React from 'react';
import { Link } from 'react-router-dom';
import { useSelector } from 'react-redux';
import {
  Layers,
  Clock,
  CalendarDays,
  BarChart3,
  ShieldCheck,
  GraduationCap,
  BellRing,
  ArrowRight,
  CheckCircle2,
} from 'lucide-react';
import { getDashboardPathByRole } from '../components/ProtectedRoute';

const features = [
  {
    icon: Clock,
    title: 'Smart Attendance Tracking',
    desc: 'One-click check-in/out with automatic half-day detection, compound unique indexing, and team-wide visibility.',
    color: '#6366f1',
  },
  {
    icon: CalendarDays,
    title: 'Streamlined Leave Workflows',
    desc: 'Sick, casual, and paid leave requests with instant manager/HR review and automated employee notifications.',
    color: '#14b8a6',
  },
  {
    icon: BarChart3,
    title: 'HR Analytics Pipelines',
    desc: 'Live MongoDB aggregation pipelines powering department headcount, attendance rates, and leave breakdowns.',
    color: '#38bdf8',
  },
  {
    icon: GraduationCap,
    title: 'Training & Growth Programs',
    desc: 'Managers assign upskilling programs, track milestones, and calibrate employee performance scores (0–100).',
    color: '#f59e0b',
  },
  {
    icon: BellRing,
    title: 'Targeted Announcements',
    desc: 'Broadcast company updates to all staff, employees, or managers with automatic in-app alert delivery.',
    color: '#a78bfa',
  },
  {
    icon: ShieldCheck,
    title: 'Role-Based Security',
    desc: 'JWT Bearer auth, bcrypt password hashing, express-validator guards, and isolated Employee / Manager / HR portals.',
    color: '#22c55e',
  },
];

const LandingPage = () => {
  const { isAuthenticated, user } = useSelector((state) => state.auth);

  return (
    <div className="ss-hero">
      <nav
        className="container py-3 d-flex align-items-center justify-content-between"
        style={{ borderBottom: '1px solid var(--ss-border)' }}
      >
        <div className="d-flex align-items-center gap-2">
          <span className="ss-brand-mark">
            <Layers size={19} />
          </span>
          <span className="ss-brand-name">StaffSync</span>
        </div>

        <div className="d-flex align-items-center gap-2">
          {isAuthenticated && user ? (
            <Link to={getDashboardPathByRole(user.role)} className="btn btn-ss-primary d-inline-flex align-items-center gap-2">
              Open Dashboard <ArrowRight size={16} />
            </Link>
          ) : (
            <>
              <Link to="/login" className="btn btn-ss-ghost">
                Sign In
              </Link>
              <Link to="/register" className="btn btn-ss-primary">
                Get Started
              </Link>
            </>
          )}
        </div>
      </nav>

      <header className="container py-5 my-lg-4">
        <div className="row align-items-center g-5">
          <div className="col-lg-7">
            <span className="ss-badge ss-badge-primary mb-3">
              Modern Workforce Operations Platform
            </span>
            <h1
              className="fw-bold mb-3"
              style={{ fontSize: 'clamp(2.2rem, 4.5vw, 3.6rem)', letterSpacing: '-0.03em', lineHeight: 1.12 }}
            >
              People operations, <span style={{ color: '#818cf8' }}>synchronized</span> in one command center.
            </h1>
            <p className="mb-4" style={{ fontSize: '1.08rem', color: 'var(--ss-text-secondary)', maxWidth: 600 }}>
              StaffSync unifies attendance tracking, leave approvals, performance reviews, training programs,
              company announcements, and MongoDB-powered HR analytics across Employee, Manager, and HR portals.
            </p>
            <div className="d-flex flex-wrap gap-3">
              <Link to="/login" className="btn btn-ss-primary btn-lg d-inline-flex align-items-center gap-2 px-4">
                Launch Workspace <ArrowRight size={18} />
              </Link>
              <Link to="/register" className="btn btn-ss-ghost btn-lg px-4">
                Create Employee Account
              </Link>
            </div>
            <div className="d-flex flex-wrap gap-4 mt-4 pt-2" style={{ color: 'var(--ss-text-secondary)', fontSize: '0.86rem' }}>
              <span className="d-inline-flex align-items-center gap-2">
                <CheckCircle2 size={16} color="#22c55e" /> Role-Based Access Control
              </span>
              <span className="d-inline-flex align-items-center gap-2">
                <CheckCircle2 size={16} color="#22c55e" /> Real-time Notifications
              </span>
              <span className="d-inline-flex align-items-center gap-2">
                <CheckCircle2 size={16} color="#22c55e" /> Paginated REST APIs
              </span>
            </div>
          </div>

          <div className="col-lg-5">
            <div className="ss-card p-4">
              <div className="d-flex align-items-center justify-content-between mb-3">
                <span className="fw-semibold">Demo Credentials</span>
                <span className="ss-badge ss-badge-accent">Seeded Data</span>
              </div>
              <p style={{ fontSize: '0.84rem', color: 'var(--ss-text-secondary)' }}>
                After running <code>npm run seed</code> inside <code>server/</code>, explore each role portal
                with password <code>Password123!</code>:
              </p>
              <div className="d-flex flex-column gap-2 mt-3">
                {[
                  { role: 'HR Admin', email: 'hr@staffsync.com', badge: 'ss-badge-accent' },
                  { role: 'Manager', email: 'manager1@staffsync.com', badge: 'ss-badge-warning' },
                  { role: 'Employee', email: 'emp1@staffsync.com', badge: 'ss-badge-primary' },
                ].map((acc) => (
                  <div
                    key={acc.email}
                    className="d-flex align-items-center justify-content-between px-3 py-2 rounded-3"
                    style={{ background: 'rgba(15, 23, 42, 0.7)', border: '1px solid var(--ss-border)' }}
                  >
                    <span className="font-monospace" style={{ fontSize: '0.82rem' }}>
                      {acc.email}
                    </span>
                    <span className={`ss-badge ${acc.badge}`}>{acc.role}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </header>

      <section className="container py-5">
        <div className="row g-4">
          {features.map((f) => {
            const Icon = f.icon;
            return (
              <div className="col-md-6 col-lg-4" key={f.title}>
                <div className="ss-kpi">
                  <div
                    className="ss-kpi-icon mb-3"
                    style={{ background: `${f.color}22`, color: f.color }}
                  >
                    <Icon size={21} />
                  </div>
                  <h5 className="fw-semibold mb-2" style={{ fontSize: '1.02rem' }}>
                    {f.title}
                  </h5>
                  <p className="mb-0" style={{ fontSize: '0.86rem', color: 'var(--ss-text-secondary)' }}>
                    {f.desc}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <footer className="container py-4 text-center" style={{ borderTop: '1px solid var(--ss-border)', color: 'var(--ss-text-muted)', fontSize: '0.82rem' }}>
        StaffSync — Modern Human Resource Management Solution · Built with the MERN Stack
      </footer>
    </div>
  );
};

export default LandingPage;
