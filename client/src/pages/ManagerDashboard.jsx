import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { Alert, Col, Form, Modal, Row, Table } from 'react-bootstrap';
import {
  Users,
  CalendarDays,
  GraduationCap,
  TrendingUp,
  Check,
  X,
  Star,
  ArrowRight,
} from 'lucide-react';
import KpiCard from '../components/KpiCard';
import EmptyState from '../components/EmptyState';
import { fetchMyTeam, updatePerformanceScore } from '../store/slices/employeeSlice';
import { fetchLeaves, reviewLeave } from '../store/slices/leaveSlice';
import { fetchTrainings } from '../store/slices/trainingSlice';

const ManagerDashboard = () => {
  const dispatch = useDispatch();
  const { myTeam } = useSelector((state) => state.employees);
  const { items: teamLeaves } = useSelector((state) => state.leaves);
  const { items: trainings } = useSelector((state) => state.trainings);

  const [scoreTarget, setScoreTarget] = useState(null);
  const [newScore, setNewScore] = useState(80);
  const [notice, setNotice] = useState(null);

  useEffect(() => {
    dispatch(fetchMyTeam());
    dispatch(fetchLeaves({ scope: 'team', params: { page: 1, limit: 10 } }));
    dispatch(fetchTrainings({ page: 1, limit: 10 }));
  }, [dispatch]);

  const members = myTeam?.teamMembers || [];
  const pendingLeaves = teamLeaves.filter((l) => l.status === 'pending');
  const avgScore =
    members.length > 0
      ? (members.reduce((sum, m) => sum + (m.performanceScore || 0), 0) / members.length).toFixed(1)
      : '—';

  const handleReviewLeave = async (id, status) => {
    const res = await dispatch(reviewLeave({ id, status }));
    if (reviewLeave.fulfilled.match(res)) {
      setNotice({
        type: status === 'approved' ? 'success' : 'warning',
        text: `Leave request ${status}. The employee has been notified.`,
      });
    }
  };

  const openScoreModal = (member) => {
    setScoreTarget(member);
    setNewScore(member.performanceScore ?? 75);
  };

  const handleSaveScore = async (e) => {
    e.preventDefault();
    if (!scoreTarget) return;
    const res = await dispatch(
      updatePerformanceScore({ id: scoreTarget._id, performanceScore: Number(newScore) })
    );
    if (updatePerformanceScore.fulfilled.match(res)) {
      setNotice({
        type: 'success',
        text: `Updated performance score for ${scoreTarget.userId?.name || scoreTarget.empCode}.`,
      });
      setScoreTarget(null);
    }
  };

  return (
    <div>
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-3 mb-4">
        <div>
          <h1 className="ss-page-title">Manager Dashboard</h1>
          <p className="ss-page-subtitle">
            {myTeam?.department ? `${myTeam.department} Department` : 'Team Overview'} · Manage
            performance, leaves, and trainings
          </p>
        </div>
        <Link to="/trainings" className="btn btn-ss-primary d-inline-flex align-items-center gap-2">
          <GraduationCap size={17} /> Manage Trainings
        </Link>
      </div>

      {notice && (
        <Alert
          variant={notice.type}
          dismissible
          onClose={() => setNotice(null)}
          className="py-2 px-3 mb-4"
          style={{ fontSize: '0.86rem' }}
        >
          {notice.text}
        </Alert>
      )}

      <Row className="g-3 mb-4">
        <Col sm={6} xl={3}>
          <KpiCard
            label="Team Members"
            value={members.length}
            subtitle={myTeam?.department || 'Direct reports'}
            icon={Users}
            variant="primary"
          />
        </Col>
        <Col sm={6} xl={3}>
          <KpiCard
            label="Pending Leaves"
            value={pendingLeaves.length}
            subtitle="Awaiting your review"
            icon={CalendarDays}
            variant="warning"
          />
        </Col>
        <Col sm={6} xl={3}>
          <KpiCard
            label="Avg Performance"
            value={avgScore === '—' ? '—' : `${avgScore}`}
            subtitle="Scale: 0–100"
            icon={TrendingUp}
            variant="accent"
          />
        </Col>
        <Col sm={6} xl={3}>
          <KpiCard
            label="Training Programs"
            value={trainings.length}
            subtitle={`${trainings.filter((t) => t.status === 'ongoing').length} ongoing`}
            icon={GraduationCap}
            variant="info"
          />
        </Col>
      </Row>

      <Row className="g-4">
        {/* Team Members & Performance */}
        <Col xl={7}>
          <div className="ss-card h-100">
            <div className="ss-card-header">
              <h6 className="mb-0 fw-semibold">Team Roster &amp; Performance</h6>
              <span className="ss-badge ss-badge-primary">{members.length} members</span>
            </div>
            {members.length === 0 ? (
              <EmptyState
                icon={Users}
                title="No team members assigned"
                description="Ask HR to assign employees to your team."
              />
            ) : (
              <div className="table-responsive">
                <Table className="ss-table" hover>
                  <thead>
                    <tr>
                      <th>Employee</th>
                      <th>Code</th>
                      <th>Designation</th>
                      <th>Score</th>
                      <th className="text-end">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {members.map((m) => (
                      <tr key={m._id}>
                        <td>
                          <div className="fw-semibold">{m.userId?.name}</div>
                          <div style={{ fontSize: '0.76rem', color: 'var(--ss-text-muted)' }}>
                            {m.userId?.email}
                          </div>
                        </td>
                        <td className="font-monospace" style={{ fontSize: '0.82rem' }}>
                          {m.empCode}
                        </td>
                        <td>{m.designation}</td>
                        <td>
                          <div className="d-flex align-items-center gap-2">
                            <div className="ss-progress-track" style={{ width: 64 }}>
                              <div
                                className="ss-progress-fill"
                                style={{
                                  width: `${m.performanceScore || 0}%`,
                                  background:
                                    m.performanceScore >= 85
                                      ? 'var(--ss-success)'
                                      : m.performanceScore >= 65
                                        ? 'var(--ss-warning)'
                                        : 'var(--ss-danger)',
                                }}
                              />
                            </div>
                            <span className="fw-semibold" style={{ fontSize: '0.84rem' }}>
                              {m.performanceScore}
                            </span>
                          </div>
                        </td>
                        <td className="text-end">
                          <button
                            type="button"
                            className="btn btn-sm btn-ss-ghost d-inline-flex align-items-center gap-1"
                            onClick={() => openScoreModal(m)}
                          >
                            <Star size={14} /> Rate
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </Table>
              </div>
            )}
          </div>
        </Col>

        {/* Pending Leave Approvals */}
        <Col xl={5}>
          <div className="ss-card h-100">
            <div className="ss-card-header">
              <h6 className="mb-0 fw-semibold">Leave Approvals Queue</h6>
              <Link
                to="/leaves"
                className="d-inline-flex align-items-center gap-1"
                style={{ fontSize: '0.8rem', color: '#a5b4fc' }}
              >
                All leaves <ArrowRight size={14} />
              </Link>
            </div>
            <div className="ss-card-body d-flex flex-column gap-3">
              {pendingLeaves.length === 0 ? (
                <EmptyState
                  icon={CalendarDays}
                  title="All caught up"
                  description="No pending leave requests from your team."
                />
              ) : (
                pendingLeaves.map((leave) => (
                  <div
                    key={leave._id}
                    className="p-3 rounded-3"
                    style={{ background: 'rgba(15, 23, 42, 0.55)', border: '1px solid var(--ss-border)' }}
                  >
                    <div className="d-flex justify-content-between align-items-start gap-2 mb-1">
                      <div>
                        <div className="fw-semibold" style={{ fontSize: '0.9rem' }}>
                          {leave.employeeId?.userId?.name || 'Employee'}
                        </div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--ss-text-muted)' }}>
                          {new Date(leave.startDate).toLocaleDateString()} –{' '}
                          {new Date(leave.endDate).toLocaleDateString()}
                        </div>
                      </div>
                      <span className="ss-badge ss-badge-warning">{leave.leaveType}</span>
                    </div>
                    <p className="mb-3" style={{ fontSize: '0.82rem', color: 'var(--ss-text-secondary)' }}>
                      {leave.reason}
                    </p>
                    <div className="d-flex gap-2">
                      <button
                        type="button"
                        className="btn btn-sm btn-success flex-grow-1 d-inline-flex align-items-center justify-content-center gap-1"
                        onClick={() => handleReviewLeave(leave._id, 'approved')}
                      >
                        <Check size={15} /> Approve
                      </button>
                      <button
                        type="button"
                        className="btn btn-sm btn-outline-danger flex-grow-1 d-inline-flex align-items-center justify-content-center gap-1"
                        onClick={() => handleReviewLeave(leave._id, 'rejected')}
                      >
                        <X size={15} /> Reject
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </Col>
      </Row>

      {/* Update Performance Score Modal */}
      <Modal show={Boolean(scoreTarget)} onHide={() => setScoreTarget(null)} centered>
        <Form onSubmit={handleSaveScore}>
          <Modal.Header closeButton>
            <Modal.Title style={{ fontSize: '1.05rem' }}>
              Update Performance Score
            </Modal.Title>
          </Modal.Header>
          <Modal.Body>
            <p style={{ fontSize: '0.88rem', color: 'var(--ss-text-secondary)' }}>
              Adjust score for <strong style={{ color: 'var(--ss-text)' }}>{scoreTarget?.userId?.name}</strong> (0–100).
            </p>
            <Form.Label className="d-flex justify-content-between">
              <span>Performance Score</span>
              <strong style={{ color: '#a5b4fc' }}>{newScore} / 100</strong>
            </Form.Label>
            <Form.Range
              min={0}
              max={100}
              value={newScore}
              onChange={(e) => setNewScore(Number(e.target.value))}
            />
            <Form.Control
              type="number"
              min={0}
              max={100}
              value={newScore}
              onChange={(e) => setNewScore(Math.min(100, Math.max(0, Number(e.target.value))))}
              className="mt-2"
            />
          </Modal.Body>
          <Modal.Footer>
            <button type="button" className="btn btn-ss-ghost" onClick={() => setScoreTarget(null)}>
              Cancel
            </button>
            <button type="submit" className="btn btn-ss-primary">
              Save Score
            </button>
          </Modal.Footer>
        </Form>
      </Modal>
    </div>
  );
};

export default ManagerDashboard;
