import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Alert, Form, Spinner, Table } from 'react-bootstrap';
import { Clock, LogIn, LogOut } from 'lucide-react';
import PaginationControls from '../components/PaginationControls';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';
import {
  fetchAttendance,
  fetchTodayAttendance,
  checkIn,
  checkOut,
} from '../store/slices/attendanceSlice';

const statusBadge = {
  present: 'ss-badge-success',
  'half-day': 'ss-badge-warning',
  absent: 'ss-badge-danger',
};

const AttendancePage = () => {
  const dispatch = useDispatch();
  const { user } = useSelector((state) => state.auth);
  const { today, items, pagination, loading, actionLoading, error } = useSelector(
    (state) => state.attendance
  );

  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [feedback, setFeedback] = useState(null);

  const scope = user?.role === 'hr' ? 'hr' : user?.role === 'manager' ? 'team' : 'my';

  useEffect(() => {
    if (user?.role === 'employee') {
      dispatch(fetchTodayAttendance());
    }
  }, [dispatch, user]);

  useEffect(() => {
    dispatch(
      fetchAttendance({
        scope,
        params: {
          page,
          limit: 10,
          status: statusFilter || undefined,
          date: scope !== 'my' && dateFilter ? dateFilter : undefined,
        },
      })
    );
  }, [dispatch, scope, page, statusFilter, dateFilter]);

  const handleCheckIn = async () => {
    setFeedback(null);
    const res = await dispatch(checkIn());
    if (checkIn.fulfilled.match(res)) {
      setFeedback({ type: 'success', text: 'Checked in successfully.' });
    }
  };

  const handleCheckOut = async () => {
    setFeedback(null);
    const res = await dispatch(checkOut());
    if (checkOut.fulfilled.match(res)) {
      setFeedback({ type: 'info', text: 'Checked out successfully.' });
    }
  };

  return (
    <div>
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-3 mb-4">
        <div>
          <h1 className="ss-page-title">
            {scope === 'hr'
              ? 'Organization Attendance'
              : scope === 'team'
                ? 'Team Attendance'
                : 'My Attendance'}
          </h1>
          <p className="ss-page-subtitle">
            {scope === 'employee' || scope === 'my'
              ? 'Log your daily check-in and check-out times'
              : 'Monitor attendance status across records'}
          </p>
        </div>

        {user?.role === 'employee' && (
          <div className="d-flex gap-2 align-items-center">
            {!today ? (
              <button
                type="button"
                disabled={actionLoading}
                onClick={handleCheckIn}
                className="btn btn-ss-primary d-inline-flex align-items-center gap-2"
              >
                {actionLoading ? <Spinner size="sm" /> : <LogIn size={17} />}
                Check In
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
                Today Completed ({today.status})
              </span>
            )}
          </div>
        )}
      </div>

      {(feedback || error) && (
        <Alert
          variant={error ? 'danger' : feedback.type}
          dismissible
          onClose={() => setFeedback(null)}
          className="py-2 px-3 mb-3"
          style={{ fontSize: '0.86rem' }}
        >
          {error || feedback.text}
        </Alert>
      )}

      <div className="ss-card">
        <div className="ss-card-header">
          <div className="d-flex align-items-center gap-2">
            <Clock size={18} color="#818cf8" />
            <h6 className="mb-0 fw-semibold">Attendance History</h6>
          </div>

          <div className="d-flex flex-wrap gap-2">
            {scope !== 'my' && (
              <Form.Control
                size="sm"
                type="date"
                value={dateFilter}
                onChange={(e) => {
                  setDateFilter(e.target.value);
                  setPage(1);
                }}
                style={{ width: 160 }}
              />
            )}
            <Form.Select
              size="sm"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              style={{ width: 145 }}
            >
              <option value="">All Statuses</option>
              <option value="present">Present</option>
              <option value="half-day">Half-day</option>
              <option value="absent">Absent</option>
            </Form.Select>
          </div>
        </div>

        {loading ? (
          <LoadingSpinner label="Loading attendance logs..." />
        ) : items.length === 0 ? (
          <EmptyState
            icon={Clock}
            title="No attendance records"
            description="Records will appear here once employees check in."
          />
        ) : (
          <>
            <div className="table-responsive">
              <Table className="ss-table" hover>
                <thead>
                  <tr>
                    <th>Date</th>
                    {scope !== 'my' && <th>Employee</th>}
                    {scope === 'hr' && <th>Department</th>}
                    <th>Check In</th>
                    <th>Check Out</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((rec) => (
                    <tr key={rec._id}>
                      <td className="font-monospace" style={{ fontSize: '0.84rem' }}>
                        {rec.date}
                      </td>
                      {scope !== 'my' && (
                        <td>
                          <div className="fw-semibold">{rec.employeeId?.userId?.name || '—'}</div>
                          <div style={{ fontSize: '0.74rem', color: 'var(--ss-text-muted)' }}>
                            {rec.employeeId?.empCode}
                          </div>
                        </td>
                      )}
                      {scope === 'hr' && <td>{rec.employeeId?.department || '—'}</td>}
                      <td>
                        {rec.checkIn
                          ? new Date(rec.checkIn).toLocaleTimeString([], {
                              hour: '2-digit',
                              minute: '2-digit',
                            })
                          : '—'}
                      </td>
                      <td>
                        {rec.checkOut
                          ? new Date(rec.checkOut).toLocaleTimeString([], {
                              hour: '2-digit',
                              minute: '2-digit',
                            })
                          : '—'}
                      </td>
                      <td>
                        <span className={`ss-badge ${statusBadge[rec.status] || 'ss-badge-info'}`}>
                          {rec.status}
                        </span>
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
    </div>
  );
};

export default AttendancePage;
