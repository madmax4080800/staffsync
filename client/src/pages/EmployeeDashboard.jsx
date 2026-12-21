import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { Alert, Col, Row, Spinner } from 'react-bootstrap';
import {
  Clock,
  LogIn,
  LogOut,
  TrendingUp,
  CalendarDays,
  GraduationCap,
  Megaphone,
  ArrowRight,
} from 'lucide-react';
import KpiCard from '../components/KpiCard';
import { fetchTodayAttendance, checkIn, checkOut, fetchAttendance } from '../store/slices/attendanceSlice';
import { fetchLeaves } from '../store/slices/leaveSlice';
import { fetchAnnouncements } from '../store/slices/announcementSlice';
import { fetchTrainings } from '../store/slices/trainingSlice';

const EmployeeDashboard = () => {
  const dispatch = useDispatch();
  const { user, profile } = useSelector((state) => state.auth);
  const { today, items: attendanceItems, pagination: attPagination, actionLoading, error: attError } =
    useSelector((state) => state.attendance);
  const { items: leaves } = useSelector((state) => state.leaves);
  const { items: announcements } = useSelector((state) => state.announcements);
  const { items: trainings } = useSelector((state) => state.trainings);
  const [feedback, setFeedback] = useState(null);

  useEffect(() => {
    dispatch(fetchTodayAttendance());
    dispatch(fetchAttendance({ scope: 'my', params: { page: 1, limit: 5 } }));
    dispatch(fetchLeaves({ scope: 'my', params: { page: 1, limit: 5 } }));
    dispatch(fetchAnnouncements({ page: 1, limit: 4 }));
    dispatch(fetchTrainings({ page: 1, limit: 4 }));
  }, [dispatch]);

  const handleCheckIn = async () => {
    setFeedback(null);
    const res = await dispatch(checkIn());
    if (checkIn.fulfilled.match(res)) {
      setFeedback({ type: 'success', text: 'Checked in successfully! Have a productive day.' });
    }
  };

  const handleCheckOut = async () => {
    setFeedback(null);
    const res = await dispatch(checkOut());
    if (checkOut.fulfilled.match(res)) {
      setFeedback({ type: 'info', text: 'Checked out successfully. See you next time!' });
    }
  };

  const pendingLeaves = leaves.filter((l) => l.status === 'pending').length;
  const presentCount = attendanceItems.filter((a) => a.status === 'present').length;

  return (
    <div>
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-3 mb-4">
        <div>
          <h1 className="ss-page-title">Employee Dashboard</h1>
          <p className="ss-page-subtitle">
            {profile?.designation || 'Team Member'} · {profile?.department || 'General'}
            {profile?.empCode ? ` · ${profile.empCode}` : ''}
          </p>
        </div>

        <div className="d-flex align-items-center gap-2">
          {!today ? (
            <button
              type="button"
              disabled={actionLoading}
              onClick={handleCheckIn}
              className="btn btn-ss-primary d-inline-flex align-items-center gap-2"
            >
              {actionLoading ? <Spinner size="sm" /> : <LogIn size={17} />}
              Check In Now
            </button>
          ) : !today.checkOut ? (
            <button
              type="button"
              disabled={actionLoading}
              onClick={handleCheckOut}
              className="btn btn-warning fw-semibold d-inline-flex align-items-center gap-2"
            >
              {actionLoading ? <Spinner size="sm" /> : <LogOut size={17} />}
              Check Out
            </button>
          ) : (
            <span className="ss-badge ss-badge-success py-2 px-3">
              Shift Complete ({today.status})
            </span>
          )}
        </div>
      </div>

      {(feedback || attError) && (
        <Alert
          variant={attError ? 'danger' : feedback.type}
          dismissible
          onClose={() => setFeedback(null)}
          className="py-2 px-3 mb-4"
          style={{ fontSize: '0.86rem' }}
        >
          {attError || feedback.text}
        </Alert>
      )}

      {/* KPI Row */}
      <Row className="g-3 mb-4">
        <Col sm={6} xl={3}>
          <KpiCard
            label="Today's Status"
            value={today ? today.status.toUpperCase() : 'NOT IN'}
            subtitle={
              today?.checkIn
                ? `In: ${new Date(today.checkIn).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}${
                    today?.checkOut
                      ? ` · Out: ${new Date(today.checkOut).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`
                      : ''
                  }`
                : 'Click Check In to log attendance'
            }
            icon={Clock}
            variant={today ? 'success' : 'warning'}
          />
        </Col>
        <Col sm={6} xl={3}>
          <KpiCard
            label="Performance Score"
            value={`${profile?.performanceScore ?? 75}/100`}
            subtitle={
              profile?.managerId?.userId?.name
                ? `Manager: ${profile.managerId.userId.name}`
                : 'Assigned by your manager'
            }
            icon={TrendingUp}
            variant="accent"
          />
        </Col>
        <Col sm={6} xl={3}>
          <KpiCard
            label="Pending Leaves"
            value={pendingLeaves}
            subtitle={`${attPagination.total} total attendance days logged`}
            icon={CalendarDays}
            variant="warning"
          />
        </Col>
        <Col sm={6} xl={3}>
          <KpiCard
            label="Assigned Trainings"
            value={trainings.length}
            subtitle={`${presentCount} recent present check-ins`}
            icon={GraduationCap}
            variant="primary"
          />
        </Col>
      </Row>

      <Row className="g-4">
        {/* Recent Announcements */}
        <Col lg={6}>
          <div className="ss-card h-100">
            <div className="ss-card-header">
              <div className="d-flex align-items-center gap-2">
                <Megaphone size={18} color="#818cf8" />
                <h6 className="mb-0 fw-semibold">Latest Announcements</h6>
              </div>
              <Link
                to="/announcements"
                className="d-inline-flex align-items-center gap-1"
                style={{ fontSize: '0.8rem', color: '#a5b4fc' }}
              >
                View all <ArrowRight size={14} />
              </Link>
            </div>
            <div className="ss-card-body d-flex flex-column gap-3">
              {announcements.length === 0 ? (
                <p className="mb-0" style={{ color: 'var(--ss-text-muted)', fontSize: '0.88rem' }}>
                  No announcements yet.
                </p>
              ) : (
                announcements.map((a) => (
                  <div
                    key={a._id}
                    className="p-3 rounded-3"
                    style={{ background: 'rgba(15, 23, 42, 0.55)', border: '1px solid var(--ss-border)' }}
                  >
                    <div className="d-flex justify-content-between align-items-start gap-2 mb-1">
                      <div className="fw-semibold" style={{ fontSize: '0.92rem' }}>
                        {a.title}
                      </div>
                      <span className="ss-badge ss-badge-info">{a.targetRole}</span>
                    </div>
                    <p
                      className="mb-1"
                      style={{
                        fontSize: '0.82rem',
                        color: 'var(--ss-text-secondary)',
                        display: '-webkit-box',
                        WebkitLineClamp: 2,
                        WebkitBoxOrient: 'vertical',
                        overflow: 'hidden',
                      }}
                    >
                      {a.content}
                    </p>
                    <div style={{ fontSize: '0.73rem', color: 'var(--ss-text-muted)' }}>
                      {new Date(a.createdAt).toLocaleDateString()} · Posted by {a.postedBy?.name || 'HR'}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </Col>

        {/* Assigned Trainings */}
        <Col lg={6}>
          <div className="ss-card h-100">
            <div className="ss-card-header">
              <div className="d-flex align-items-center gap-2">
                <GraduationCap size={18} color="#5eead4" />
                <h6 className="mb-0 fw-semibold">My Training Programs</h6>
              </div>
              <Link
                to="/trainings"
                className="d-inline-flex align-items-center gap-1"
                style={{ fontSize: '0.8rem', color: '#a5b4fc' }}
              >
                View all <ArrowRight size={14} />
              </Link>
            </div>
            <div className="ss-card-body d-flex flex-column gap-3">
              {trainings.length === 0 ? (
                <p className="mb-0" style={{ color: 'var(--ss-text-muted)', fontSize: '0.88rem' }}>
                  You have no assigned training programs right now.
                </p>
              ) : (
                trainings.map((t) => (
                  <div
                    key={t._id}
                    className="p-3 rounded-3"
                    style={{ background: 'rgba(15, 23, 42, 0.55)', border: '1px solid var(--ss-border)' }}
                  >
                    <div className="d-flex justify-content-between align-items-start gap-2 mb-1">
                      <div className="fw-semibold" style={{ fontSize: '0.92rem' }}>
                        {t.title}
                      </div>
                      <span
                        className={`ss-badge ${
                          t.status === 'completed'
                            ? 'ss-badge-success'
                            : t.status === 'ongoing'
                              ? 'ss-badge-warning'
                              : 'ss-badge-primary'
                        }`}
                      >
                        {t.status}
                      </span>
                    </div>
                    <p
                      className="mb-1"
                      style={{
                        fontSize: '0.82rem',
                        color: 'var(--ss-text-secondary)',
                        display: '-webkit-box',
                        WebkitLineClamp: 2,
                        WebkitBoxOrient: 'vertical',
                        overflow: 'hidden',
                      }}
                    >
                      {t.description}
                    </p>
                    <div style={{ fontSize: '0.73rem', color: 'var(--ss-text-muted)' }}>
                      {new Date(t.startDate).toLocaleDateString()} – {new Date(t.endDate).toLocaleDateString()}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </Col>
      </Row>
    </div>
  );
};

export default EmployeeDashboard;
