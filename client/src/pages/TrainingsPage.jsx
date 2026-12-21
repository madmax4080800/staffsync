import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Alert, Col, Form, Modal, Row } from 'react-bootstrap';
import { GraduationCap, Plus, Pencil, Trash2, Users } from 'lucide-react';
import PaginationControls from '../components/PaginationControls';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';
import {
  fetchTrainings,
  createTraining,
  updateTraining,
  deleteTraining,
} from '../store/slices/trainingSlice';
import { fetchEmployees, fetchManagers } from '../store/slices/employeeSlice';

const statusBadge = {
  upcoming: 'ss-badge-primary',
  ongoing: 'ss-badge-warning',
  completed: 'ss-badge-success',
};

const emptyForm = {
  title: '',
  description: '',
  startDate: '',
  endDate: '',
  status: 'upcoming',
  assignedEmployees: [],
  managerId: '',
};

const TrainingsPage = () => {
  const dispatch = useDispatch();
  const { user } = useSelector((state) => state.auth);
  const { items, pagination, loading, error } = useSelector((state) => state.trainings);
  const { items: employees, managers } = useSelector((state) => state.employees);

  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [notice, setNotice] = useState(null);

  const canManage = user?.role === 'manager' || user?.role === 'hr';

  useEffect(() => {
    dispatch(fetchTrainings({ page, limit: 8, status: statusFilter || undefined }));
  }, [dispatch, page, statusFilter]);

  useEffect(() => {
    if (canManage) {
      dispatch(fetchEmployees({ page: 1, limit: 50 }));
      if (user?.role === 'hr') {
        dispatch(fetchManagers({ page: 1, limit: 50 }));
      }
    }
  }, [dispatch, canManage, user]);

  const openCreate = () => {
    setEditing(null);
    setForm({ ...emptyForm, managerId: managers[0]?._id || '' });
    setShowModal(true);
  };

  const openEdit = (t) => {
    setEditing(t);
    setForm({
      title: t.title,
      description: t.description,
      startDate: t.startDate ? t.startDate.slice(0, 10) : '',
      endDate: t.endDate ? t.endDate.slice(0, 10) : '',
      status: t.status,
      assignedEmployees: (t.assignedEmployees || []).map((e) => e._id || e),
      managerId: t.managerId?._id || '',
    });
    setShowModal(true);
  };

  const toggleEmployee = (empId) => {
    setForm((prev) => {
      const exists = prev.assignedEmployees.includes(empId);
      return {
        ...prev,
        assignedEmployees: exists
          ? prev.assignedEmployees.filter((id) => id !== empId)
          : [...prev.assignedEmployees, empId],
      };
    });
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setNotice(null);
    if (editing) {
      const res = await dispatch(updateTraining({ id: editing._id, payload: form }));
      if (updateTraining.fulfilled.match(res)) {
        setShowModal(false);
        setNotice({ type: 'success', text: 'Training program updated.' });
      } else {
        setNotice({ type: 'danger', text: res.payload || 'Failed to update training.' });
      }
    } else {
      const res = await dispatch(createTraining(form));
      if (createTraining.fulfilled.match(res)) {
        setShowModal(false);
        setNotice({ type: 'success', text: 'Training program created and assignees notified.' });
      } else {
        setNotice({ type: 'danger', text: res.payload || 'Failed to create training.' });
      }
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this training program?')) return;
    const res = await dispatch(deleteTraining(id));
    if (deleteTraining.fulfilled.match(res)) {
      setNotice({ type: 'info', text: 'Training program removed.' });
    }
  };

  return (
    <div>
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-3 mb-4">
        <div>
          <h1 className="ss-page-title">Training Programs</h1>
          <p className="ss-page-subtitle">
            {canManage
              ? 'Create programs, track progress, and assign employees to upskilling tracks'
              : 'Programs assigned to you by your manager'}
          </p>
        </div>
        {canManage && (
          <button
            type="button"
            className="btn btn-ss-primary d-inline-flex align-items-center gap-2"
            onClick={openCreate}
          >
            <Plus size={17} /> New Training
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
            <GraduationCap size={18} color="#5eead4" />
            <h6 className="mb-0 fw-semibold">Curriculum &amp; Assignments</h6>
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
            <option value="upcoming">Upcoming</option>
            <option value="ongoing">Ongoing</option>
            <option value="completed">Completed</option>
          </Form.Select>
        </div>

        {loading ? (
          <LoadingSpinner label="Loading trainings..." />
        ) : items.length === 0 ? (
          <EmptyState
            icon={GraduationCap}
            title="No trainings found"
            description="Training programs will appear here once assigned or created."
          />
        ) : (
          <>
            <div className="ss-card-body">
              <Row className="g-3">
                {items.map((t) => (
                  <Col md={6} key={t._id}>
                    <div
                      className="p-3 p-sm-4 rounded-3 h-100 d-flex flex-column"
                      style={{
                        background: 'rgba(15, 23, 42, 0.55)',
                        border: '1px solid var(--ss-border)',
                      }}
                    >
                      <div className="d-flex justify-content-between align-items-start gap-2 mb-2">
                        <span className={`ss-badge ${statusBadge[t.status] || 'ss-badge-info'}`}>
                          {t.status}
                        </span>
                        {canManage && (
                          <div className="d-flex gap-1">
                            <button
                              type="button"
                              className="btn btn-sm btn-ss-ghost p-1 px-2"
                              onClick={() => openEdit(t)}
                              title="Edit"
                            >
                              <Pencil size={13} />
                            </button>
                            <button
                              type="button"
                              className="btn btn-sm btn-outline-danger p-1 px-2"
                              onClick={() => handleDelete(t._id)}
                              title="Delete"
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>
                        )}
                      </div>

                      <h6 className="fw-semibold mb-2">{t.title}</h6>
                      <p
                        className="mb-3 flex-grow-1"
                        style={{ fontSize: '0.85rem', color: 'var(--ss-text-secondary)' }}
                      >
                        {t.description}
                      </p>

                      <div
                        className="pt-2 d-flex flex-wrap justify-content-between align-items-center gap-2"
                        style={{ borderTop: '1px solid var(--ss-border)', fontSize: '0.78rem', color: 'var(--ss-text-muted)' }}
                      >
                        <span>
                          {new Date(t.startDate).toLocaleDateString()} –{' '}
                          {new Date(t.endDate).toLocaleDateString()}
                        </span>
                        <span className="d-inline-flex align-items-center gap-1">
                          <Users size={13} /> {t.assignedEmployees?.length || 0} enrolled
                        </span>
                      </div>
                    </div>
                  </Col>
                ))}
              </Row>
            </div>
            <PaginationControls pagination={pagination} onPageChange={setPage} />
          </>
        )}
      </div>

      {/* Create / Edit Training Modal */}
      <Modal show={showModal} onHide={() => setShowModal(false)} centered size="lg">
        <Form onSubmit={handleSave}>
          <Modal.Header closeButton>
            <Modal.Title style={{ fontSize: '1.08rem' }}>
              {editing ? 'Edit Training Program' : 'Create Training Program'}
            </Modal.Title>
          </Modal.Header>
          <Modal.Body>
            <Row className="g-3">
              <Col md={8}>
                <Form.Label>Title</Form.Label>
                <Form.Control
                  required
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                />
              </Col>
              <Col md={4}>
                <Form.Label>Status</Form.Label>
                <Form.Select
                  value={form.status}
                  onChange={(e) => setForm({ ...form, status: e.target.value })}
                >
                  <option value="upcoming">Upcoming</option>
                  <option value="ongoing">Ongoing</option>
                  <option value="completed">Completed</option>
                </Form.Select>
              </Col>
              <Col md={6}>
                <Form.Label>Start Date</Form.Label>
                <Form.Control
                  type="date"
                  required
                  value={form.startDate}
                  onChange={(e) => setForm({ ...form, startDate: e.target.value })}
                />
              </Col>
              <Col md={6}>
                <Form.Label>End Date</Form.Label>
                <Form.Control
                  type="date"
                  required
                  value={form.endDate}
                  onChange={(e) => setForm({ ...form, endDate: e.target.value })}
                />
              </Col>
              {user?.role === 'hr' && !editing && (
                <Col xs={12}>
                  <Form.Label>Lead Manager</Form.Label>
                  <Form.Select
                    required
                    value={form.managerId}
                    onChange={(e) => setForm({ ...form, managerId: e.target.value })}
                  >
                    <option value="">Select manager...</option>
                    {managers.map((m) => (
                      <option key={m._id} value={m._id}>
                        {m.userId?.name} ({m.department})
                      </option>
                    ))}
                  </Form.Select>
                </Col>
              )}
              <Col xs={12}>
                <Form.Label>Description</Form.Label>
                <Form.Control
                  as="textarea"
                  rows={3}
                  required
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                />
              </Col>
              <Col xs={12}>
                <Form.Label>Assign Employees ({form.assignedEmployees.length} selected)</Form.Label>
                <div
                  className="p-2 rounded-3 d-flex flex-column gap-1"
                  style={{
                    maxHeight: 170,
                    overflowY: 'auto',
                    background: '#0f172a',
                    border: '1px solid var(--ss-border)',
                  }}
                >
                  {employees.length === 0 ? (
                    <span className="p-2" style={{ fontSize: '0.82rem', color: 'var(--ss-text-muted)' }}>
                      No employees available to assign.
                    </span>
                  ) : (
                    employees.map((emp) => (
                      <Form.Check
                        key={emp._id}
                        type="checkbox"
                        id={`emp-chk-${emp._id}`}
                        checked={form.assignedEmployees.includes(emp._id)}
                        onChange={() => toggleEmployee(emp._id)}
                        label={
                          <span style={{ fontSize: '0.85rem' }}>
                            {emp.userId?.name}{' '}
                            <span style={{ color: 'var(--ss-text-muted)' }}>
                              ({emp.empCode} · {emp.department})
                            </span>
                          </span>
                        }
                      />
                    ))
                  )}
                </div>
              </Col>
            </Row>
          </Modal.Body>
          <Modal.Footer>
            <button type="button" className="btn btn-ss-ghost" onClick={() => setShowModal(false)}>
              Cancel
            </button>
            <button type="submit" className="btn btn-ss-primary">
              {editing ? 'Save Changes' : 'Create & Notify'}
            </button>
          </Modal.Footer>
        </Form>
      </Modal>
    </div>
  );
};

export default TrainingsPage;
