import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Alert, Col, Form, Modal, Row, Table } from 'react-bootstrap';
import { CalendarDays, Plus, Check, X, Trash2 } from 'lucide-react';
import PaginationControls from '../components/PaginationControls';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';
import { fetchLeaves, applyLeave, reviewLeave, deleteLeave } from '../store/slices/leaveSlice';

const statusBadge = {
  pending: 'ss-badge-warning',
  approved: 'ss-badge-success',
  rejected: 'ss-badge-danger',
};

const LeavesPage = () => {
  const dispatch = useDispatch();
  const { user } = useSelector((state) => state.auth);
  const { items, pagination, loading, error } = useSelector((state) => state.leaves);

  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [notice, setNotice] = useState(null);
  const [form, setForm] = useState({
    leaveType: 'casual',
    startDate: '',
    endDate: '',
    reason: '',
  });

  const scope = user?.role === 'hr' ? 'hr' : user?.role === 'manager' ? 'team' : 'my';

  useEffect(() => {
    dispatch(
      fetchLeaves({
        scope,
        params: { page, limit: 10, status: statusFilter || undefined },
      })
    );
  }, [dispatch, scope, page, statusFilter]);

  const handleApply = async (e) => {
    e.preventDefault();
    setNotice(null);
    const res = await dispatch(applyLeave(form));
    if (applyLeave.fulfilled.match(res)) {
      setShowModal(false);
      setForm({ leaveType: 'casual', startDate: '', endDate: '', reason: '' });
      setNotice({ type: 'success', text: 'Leave request submitted successfully.' });
    } else {
      setNotice({ type: 'danger', text: res.payload || 'Failed to submit leave request.' });
    }
  };

  const handleReview = async (id, status) => {
    const res = await dispatch(reviewLeave({ id, status }));
    if (reviewLeave.fulfilled.match(res)) {
      setNotice({
        type: status === 'approved' ? 'success' : 'warning',
        text: `Leave request ${status}. Notification sent to employee.`,
      });
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Remove this leave request?')) return;
    const res = await dispatch(deleteLeave(id));
    if (deleteLeave.fulfilled.match(res)) {
      setNotice({ type: 'info', text: 'Leave request removed.' });
    }
  };

  return (
    <div>
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-3 mb-4">
        <div>
          <h1 className="ss-page-title">Leave Management</h1>
          <p className="ss-page-subtitle">
            {scope === 'my'
              ? 'Submit new leave requests and track approval status'
              : 'Review and process leave requests with instant notifications'}
          </p>
        </div>

        {user?.role === 'employee' && (
          <button
            type="button"
            className="btn btn-ss-primary d-inline-flex align-items-center gap-2"
            onClick={() => setShowModal(true)}
          >
            <Plus size={17} /> Apply for Leave
          </button>
        )}
      </div>

      {(notice || error) && (
        <Alert
          variant={error ? 'danger' : notice.type}
          dismissible
          onClose={() => setNotice(null)}
          className="py-2 px-3 mb-3"
          style={{ fontSize: '0.86rem' }}
        >
          {error || notice.text}
        </Alert>
      )}

      <div className="ss-card">
        <div className="ss-card-header">
          <div className="d-flex align-items-center gap-2">
            <CalendarDays size={18} color="#fcd34d" />
            <h6 className="mb-0 fw-semibold">Leave Requests</h6>
          </div>

          <Form.Select
            size="sm"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            style={{ width: 150 }}
          >
            <option value="">All Statuses</option>
            <option value="pending">Pending</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
          </Form.Select>
        </div>

        {loading ? (
          <LoadingSpinner label="Loading leave requests..." />
        ) : items.length === 0 ? (
          <EmptyState
            icon={CalendarDays}
            title="No leave requests found"
            description={
              scope === 'my'
                ? 'Click "Apply for Leave" to submit your first request.'
                : 'No leave requests match the selected filter.'
            }
          />
        ) : (
          <>
            <div className="table-responsive">
              <Table className="ss-table" hover>
                <thead>
                  <tr>
                    {scope !== 'my' && <th>Employee</th>}
                    <th>Type</th>
                    <th>Dates</th>
                    <th>Reason</th>
                    <th>Status</th>
                    <th>Reviewed By</th>
                    <th className="text-end">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((l) => (
                    <tr key={l._id}>
                      {scope !== 'my' && (
                        <td>
                          <div className="fw-semibold">{l.employeeId?.userId?.name || '—'}</div>
                          <div style={{ fontSize: '0.74rem', color: 'var(--ss-text-muted)' }}>
                            {l.employeeId?.department}
                          </div>
                        </td>
                      )}
                      <td>
                        <span className="ss-badge ss-badge-info">{l.leaveType}</span>
                      </td>
                      <td style={{ whiteSpace: 'nowrap', fontSize: '0.84rem' }}>
                        {new Date(l.startDate).toLocaleDateString()} –{' '}
                        {new Date(l.endDate).toLocaleDateString()}
                      </td>
                      <td style={{ maxWidth: 260, color: 'var(--ss-text-secondary)' }}>{l.reason}</td>
                      <td>
                        <span className={`ss-badge ${statusBadge[l.status] || 'ss-badge-info'}`}>
                          {l.status}
                        </span>
                      </td>
                      <td style={{ color: 'var(--ss-text-secondary)', fontSize: '0.84rem' }}>
                        {l.reviewedBy?.name || '—'}
                      </td>
                      <td className="text-end">
                        <div className="d-inline-flex gap-1">
                          {(scope === 'team' || scope === 'hr') && l.status === 'pending' && (
                            <>
                              <button
                                type="button"
                                className="btn btn-sm btn-success p-1 px-2"
                                title="Approve"
                                onClick={() => handleReview(l._id, 'approved')}
                              >
                                <Check size={14} />
                              </button>
                              <button
                                type="button"
                                className="btn btn-sm btn-outline-danger p-1 px-2"
                                title="Reject"
                                onClick={() => handleReview(l._id, 'rejected')}
                              >
                                <X size={14} />
                              </button>
                            </>
                          )}
                          {((scope === 'my' && l.status === 'pending') || scope === 'hr') && (
                            <button
                              type="button"
                              className="btn btn-sm btn-ss-ghost p-1 px-2"
                              title="Delete"
                              onClick={() => handleDelete(l._id)}
                            >
                              <Trash2 size={14} />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            </div>
            <PaginationControls pagination={pagination} onPageChange={setPage} />
          </>
        )}
      </div>

      {/* Apply Leave Modal */}
      <Modal show={showModal} onHide={() => setShowModal(false)} centered>
        <Form onSubmit={handleApply}>
          <Modal.Header closeButton>
            <Modal.Title style={{ fontSize: '1.08rem' }}>Apply for Leave</Modal.Title>
          </Modal.Header>
          <Modal.Body>
            <Row className="g-3">
              <Col xs={12}>
                <Form.Label>Leave Type</Form.Label>
                <Form.Select
                  value={form.leaveType}
                  onChange={(e) => setForm({ ...form, leaveType: e.target.value })}
                >
                  <option value="casual">Casual Leave</option>
                  <option value="sick">Sick Leave</option>
                  <option value="paid">Paid Leave</option>
                </Form.Select>
              </Col>
              <Col sm={6}>
                <Form.Label>Start Date</Form.Label>
                <Form.Control
                  type="date"
                  required
                  value={form.startDate}
                  onChange={(e) => setForm({ ...form, startDate: e.target.value })}
                />
              </Col>
              <Col sm={6}>
                <Form.Label>End Date</Form.Label>
                <Form.Control
                  type="date"
                  required
                  value={form.endDate}
                  onChange={(e) => setForm({ ...form, endDate: e.target.value })}
                />
              </Col>
              <Col xs={12}>
                <Form.Label>Reason</Form.Label>
                <Form.Control
                  as="textarea"
                  rows={3}
                  minLength={3}
                  required
                  placeholder="Briefly explain your leave request..."
                  value={form.reason}
                  onChange={(e) => setForm({ ...form, reason: e.target.value })}
                />
              </Col>
            </Row>
          </Modal.Body>
          <Modal.Footer>
            <button type="button" className="btn btn-ss-ghost" onClick={() => setShowModal(false)}>
              Cancel
            </button>
            <button type="submit" className="btn btn-ss-primary">
              Submit Request
            </button>
          </Modal.Footer>
        </Form>
      </Modal>
    </div>
  );
};

export default LeavesPage;
