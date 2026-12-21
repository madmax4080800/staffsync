import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Alert, Col, Form, Modal, Nav, Row, Tab, Table } from 'react-bootstrap';
import {
  Users,
  Briefcase,
  Activity,
  CalendarDays,
  Plus,
  Pencil,
  Trash2,
  Search,
  BarChart3,
} from 'lucide-react';
import KpiCard from '../components/KpiCard';
import PaginationControls from '../components/PaginationControls';
import EmptyState from '../components/EmptyState';
import LoadingSpinner from '../components/LoadingSpinner';
import {
  fetchAnalytics,
  fetchEmployees,
  fetchManagers,
  createEmployee,
  updateEmployee,
  deleteEmployee,
  createManager,
  deleteManager,
} from '../store/slices/employeeSlice';

const emptyEmployeeForm = {
  name: '',
  email: '',
  password: 'Password123!',
  empCode: '',
  department: 'Engineering',
  designation: '',
  managerId: '',
  phone: '',
  address: '',
  performanceScore: 80,
};

const emptyManagerForm = {
  name: '',
  email: '',
  password: 'Password123!',
  department: 'Engineering',
};

const HrDashboard = () => {
  const dispatch = useDispatch();
  const { items: employees, pagination, managers, analytics, loading } = useSelector(
    (state) => state.employees
  );

  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [activeTab, setActiveTab] = useState('employees');
  const [notice, setNotice] = useState(null);

  // Employee modal state
  const [showEmpModal, setShowEmpModal] = useState(false);
  const [editingEmp, setEditingEmp] = useState(null);
  const [empForm, setEmpForm] = useState(emptyEmployeeForm);

  // Manager modal state
  const [showMgrModal, setShowMgrModal] = useState(false);
  const [mgrForm, setMgrForm] = useState(emptyManagerForm);

  useEffect(() => {
    dispatch(fetchAnalytics());
    dispatch(fetchManagers({ page: 1, limit: 50 }));
  }, [dispatch]);

  useEffect(() => {
    dispatch(fetchEmployees({ page, limit: 8, search: search.trim() || undefined }));
  }, [dispatch, page, search]);

  const openCreateEmployee = () => {
    setEditingEmp(null);
    setEmpForm(emptyEmployeeForm);
    setShowEmpModal(true);
  };

  const openEditEmployee = (emp) => {
    setEditingEmp(emp);
    setEmpForm({
      name: emp.userId?.name || '',
      email: emp.userId?.email || '',
      password: '',
      empCode: emp.empCode || '',
      department: emp.department || '',
      designation: emp.designation || '',
      managerId: emp.managerId?._id || '',
      phone: emp.phone || '',
      address: emp.address || '',
      performanceScore: emp.performanceScore ?? 75,
    });
    setShowEmpModal(true);
  };

  const handleSaveEmployee = async (e) => {
    e.preventDefault();
    setNotice(null);
    if (editingEmp) {
      const { password, ...rest } = empForm;
      const res = await dispatch(
        updateEmployee({
          id: editingEmp._id,
          payload: { ...rest, performanceScore: Number(rest.performanceScore), managerId: rest.managerId || null },
        })
      );
      if (updateEmployee.fulfilled.match(res)) {
        setShowEmpModal(false);
        setNotice({ type: 'success', text: 'Employee updated successfully.' });
        dispatch(fetchAnalytics());
        dispatch(fetchManagers({ page: 1, limit: 50 }));
      } else {
        setNotice({ type: 'danger', text: res.payload || 'Failed to update employee.' });
      }
    } else {
      const res = await dispatch(
        createEmployee({
          ...empForm,
          performanceScore: Number(empForm.performanceScore),
          managerId: empForm.managerId || null,
        })
      );
      if (createEmployee.fulfilled.match(res)) {
        setShowEmpModal(false);
        setNotice({ type: 'success', text: 'Employee created successfully.' });
        dispatch(fetchAnalytics());
        dispatch(fetchManagers({ page: 1, limit: 50 }));
      } else {
        setNotice({ type: 'danger', text: res.payload || 'Failed to create employee.' });
      }
    }
  };

  const handleDeleteEmployee = async (emp) => {
    if (!window.confirm(`Delete employee ${emp.userId?.name || emp.empCode}?`)) return;
    const res = await dispatch(deleteEmployee(emp._id));
    if (deleteEmployee.fulfilled.match(res)) {
      setNotice({ type: 'info', text: 'Employee removed.' });
      dispatch(fetchAnalytics());
    }
  };

  const handleSaveManager = async (e) => {
    e.preventDefault();
    const res = await dispatch(createManager(mgrForm));
    if (createManager.fulfilled.match(res)) {
      setShowMgrModal(false);
      setMgrForm(emptyManagerForm);
      setNotice({ type: 'success', text: 'Manager created successfully.' });
      dispatch(fetchAnalytics());
    } else {
      setNotice({ type: 'danger', text: res.payload || 'Failed to create manager.' });
    }
  };

  const handleDeleteManager = async (mgr) => {
    if (!window.confirm(`Delete manager ${mgr.userId?.name}? Team members will be unassigned.`)) return;
    const res = await dispatch(deleteManager(mgr._id));
    if (deleteManager.fulfilled.match(res)) {
      setNotice({ type: 'info', text: 'Manager removed.' });
      dispatch(fetchAnalytics());
      dispatch(fetchEmployees({ page, limit: 8 }));
    }
  };

  const summary = analytics?.summary || {};
  const deptStats = analytics?.headcountByDepartment || [];
  const maxDeptCount = Math.max(1, ...deptStats.map((d) => d.count));
  const leaveByType = analytics?.leaveBreakdown?.byType || [];
  const leaveByStatus = analytics?.leaveBreakdown?.byStatus || {};

  return (
    <div>
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-3 mb-4">
        <div>
          <h1 className="ss-page-title">HR Analytics &amp; Administration</h1>
          <p className="ss-page-subtitle">
            Real-time workforce metrics powered by MongoDB Aggregation Pipelines
          </p>
        </div>
        <div className="d-flex gap-2">
          <button
            type="button"
            className="btn btn-ss-ghost d-inline-flex align-items-center gap-2"
            onClick={() => setShowMgrModal(true)}
          >
            <Plus size={16} /> Add Manager
          </button>
          <button
            type="button"
            className="btn btn-ss-primary d-inline-flex align-items-center gap-2"
            onClick={openCreateEmployee}
          >
            <Plus size={16} /> Add Employee
          </button>
        </div>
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

      {/* KPI Cards */}
      <Row className="g-3 mb-4">
        <Col sm={6} xl={3}>
          <KpiCard
            label="Total Employees"
            value={summary.totalEmployees ?? 0}
            subtitle={`${summary.activeUsers ?? 0} active platform users`}
            icon={Users}
            variant="primary"
          />
        </Col>
        <Col sm={6} xl={3}>
          <KpiCard
            label="Managers"
            value={summary.totalManagers ?? 0}
            subtitle={`${deptStats.length} active departments`}
            icon={Briefcase}
            variant="accent"
          />
        </Col>
        <Col sm={6} xl={3}>
          <KpiCard
            label="Attendance Rate"
            value={`${summary.attendanceRate ?? 0}%`}
            subtitle={`${summary.totalAttendanceRecords ?? 0} records aggregated`}
            icon={Activity}
            variant="success"
          />
        </Col>
        <Col sm={6} xl={3}>
          <KpiCard
            label="Pending Leaves"
            value={summary.pendingLeaves ?? 0}
            subtitle={`${summary.approvedLeaves ?? 0} approved · ${summary.rejectedLeaves ?? 0} rejected`}
            icon={CalendarDays}
            variant="warning"
          />
        </Col>
      </Row>

      {/* Analytics Row */}
      <Row className="g-4 mb-4">
        <Col lg={7}>
          <div className="ss-card h-100">
            <div className="ss-card-header">
              <div className="d-flex align-items-center gap-2">
                <BarChart3 size={18} color="#818cf8" />
                <h6 className="mb-0 fw-semibold">Headcount &amp; Avg Score by Department</h6>
              </div>
              <span className="ss-badge ss-badge-info">Aggregation</span>
            </div>
            <div className="ss-card-body">
              {deptStats.length === 0 ? (
                <p className="mb-0" style={{ color: 'var(--ss-text-muted)', fontSize: '0.88rem' }}>
                  No department data available yet.
                </p>
              ) : (
                <div className="d-flex flex-column gap-3">
                  {deptStats.map((d) => (
                    <div key={d.department}>
                      <div className="d-flex justify-content-between align-items-center mb-1">
                        <span className="fw-medium" style={{ fontSize: '0.9rem' }}>
                          {d.department}
                        </span>
                        <span style={{ fontSize: '0.8rem', color: 'var(--ss-text-secondary)' }}>
                          <strong style={{ color: 'var(--ss-text)' }}>{d.count}</strong> staff · Avg{' '}
                          <strong style={{ color: '#5eead4' }}>{d.avgPerformance}</strong>/100
                        </span>
                      </div>
                      <div className="ss-progress-track">
                        <div
                          className="ss-progress-fill"
                          style={{
                            width: `${(d.count / maxDeptCount) * 100}%`,
                            background: 'linear-gradient(90deg, #6366f1 0%, #14b8a6 100%)',
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </Col>

        <Col lg={5}>
          <div className="ss-card h-100">
            <div className="ss-card-header">
              <h6 className="mb-0 fw-semibold">Leave Breakdown</h6>
              <span className="ss-badge ss-badge-warning">Live Stats</span>
            </div>
            <div className="ss-card-body">
              <div className="row g-2 mb-4">
                {[
                  { label: 'Pending', value: leaveByStatus.pending ?? 0, color: '#fcd34d' },
                  { label: 'Approved', value: leaveByStatus.approved ?? 0, color: '#86efac' },
                  { label: 'Rejected', value: leaveByStatus.rejected ?? 0, color: '#fca5a5' },
                ].map((s) => (
                  <Col xs={4} key={s.label}>
                    <div
                      className="text-center p-2 rounded-3"
                      style={{ background: 'rgba(15, 23, 42, 0.6)', border: '1px solid var(--ss-border)' }}
                    >
                      <div className="fw-bold fs-4" style={{ color: s.color, fontVariantNumeric: 'tabular-nums' }}>
                        {s.value}
                      </div>
                      <div style={{ fontSize: '0.73rem', color: 'var(--ss-text-secondary)' }}>
                        {s.label}
                      </div>
                    </div>
                  </Col>
                ))}
              </div>

              <div className="mb-2" style={{ fontSize: '0.78rem', color: 'var(--ss-text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                By Leave Category
              </div>
              {leaveByType.length === 0 ? (
                <div style={{ fontSize: '0.84rem', color: 'var(--ss-text-muted)' }}>No leave records.</div>
              ) : (
                <div className="d-flex flex-column gap-2">
                  {leaveByType.map((lt) => (
                    <div
                      key={lt.leaveType}
                      className="d-flex justify-content-between align-items-center px-3 py-2 rounded-3"
                      style={{ background: 'rgba(15, 23, 42, 0.5)', border: '1px solid var(--ss-border)' }}
                    >
                      <span className="text-capitalize fw-medium" style={{ fontSize: '0.88rem' }}>
                        {lt.leaveType} Leave
                      </span>
                      <span className="ss-badge ss-badge-primary">{lt.count}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </Col>
      </Row>

      {/* Directory Tabs */}
      <div className="ss-card">
        <Tab.Container activeKey={activeTab} onSelect={(k) => setActiveTab(k)}>
          <div className="ss-card-header">
            <Nav variant="pills" className="gap-2">
              <Nav.Item>
                <Nav.Link eventKey="employees" className="py-1 px-3" style={{ fontSize: '0.86rem' }}>
                  Employees ({pagination.total})
                </Nav.Link>
              </Nav.Item>
              <Nav.Item>
                <Nav.Link eventKey="managers" className="py-1 px-3" style={{ fontSize: '0.86rem' }}>
                  Managers ({managers.length})
                </Nav.Link>
              </Nav.Item>
            </Nav>

            {activeTab === 'employees' && (
              <div className="position-relative" style={{ minWidth: 240 }}>
                <Search
                  size={15}
                  style={{
                    position: 'absolute',
                    left: 11,
                    top: '50%',
                    transform: 'translateY(-50%)',
                    color: 'var(--ss-text-muted)',
                  }}
                />
                <Form.Control
                  size="sm"
                  placeholder="Search name, code, dept..."
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setPage(1);
                  }}
                  style={{ paddingLeft: 34 }}
                />
              </div>
            )}
          </div>

          <Tab.Content>
            <Tab.Pane eventKey="employees">
              {loading ? (
                <LoadingSpinner label="Loading employees..." />
              ) : employees.length === 0 ? (
                <EmptyState
                  icon={Users}
                  title="No employees found"
                  description="Try adjusting your search or add a new employee."
                />
              ) : (
                <>
                  <div className="table-responsive">
                    <Table className="ss-table" hover>
                      <thead>
                        <tr>
                          <th>Employee</th>
                          <th>Code</th>
                          <th>Department</th>
                          <th>Designation</th>
                          <th>Manager</th>
                          <th>Score</th>
                          <th className="text-end">Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {employees.map((emp) => (
                          <tr key={emp._id}>
                            <td>
                              <div className="fw-semibold">{emp.userId?.name}</div>
                              <div style={{ fontSize: '0.75rem', color: 'var(--ss-text-muted)' }}>
                                {emp.userId?.email}
                              </div>
                            </td>
                            <td className="font-monospace" style={{ fontSize: '0.82rem' }}>
                              {emp.empCode}
                            </td>
                            <td>{emp.department}</td>
                            <td>{emp.designation}</td>
                            <td style={{ color: 'var(--ss-text-secondary)' }}>
                              {emp.managerId?.userId?.name || '—'}
                            </td>
                            <td>
                              <span
                                className={`ss-badge ${
                                  emp.performanceScore >= 85
                                    ? 'ss-badge-success'
                                    : emp.performanceScore >= 65
                                      ? 'ss-badge-warning'
                                      : 'ss-badge-danger'
                                }`}
                              >
                                {emp.performanceScore}
                              </span>
                            </td>
                            <td className="text-end">
                              <div className="d-inline-flex gap-1">
                                <button
                                  type="button"
                                  className="btn btn-sm btn-ss-ghost p-1 px-2"
                                  title="Edit Employee"
                                  onClick={() => openEditEmployee(emp)}
                                >
                                  <Pencil size={14} />
                                </button>
                                <button
                                  type="button"
                                  className="btn btn-sm btn-outline-danger p-1 px-2"
                                  title="Delete Employee"
                                  onClick={() => handleDeleteEmployee(emp)}
                                >
                                  <Trash2 size={14} />
                                </button>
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
            </Tab.Pane>

            <Tab.Pane eventKey="managers">
              {managers.length === 0 ? (
                <EmptyState icon={Briefcase} title="No managers found" />
              ) : (
                <div className="table-responsive">
                  <Table className="ss-table" hover>
                    <thead>
                      <tr>
                        <th>Manager</th>
                        <th>Department</th>
                        <th>Team Size</th>
                        <th>Status</th>
                        <th className="text-end">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {managers.map((mgr) => (
                        <tr key={mgr._id}>
                          <td>
                            <div className="fw-semibold">{mgr.userId?.name}</div>
                            <div style={{ fontSize: '0.75rem', color: 'var(--ss-text-muted)' }}>
                              {mgr.userId?.email}
                            </div>
                          </td>
                          <td>{mgr.department}</td>
                          <td>
                            <span className="ss-badge ss-badge-primary">
                              {mgr.teamMembers?.length || 0} members
                            </span>
                          </td>
                          <td>
                            <span
                              className={`ss-badge ${
                                mgr.userId?.isActive ? 'ss-badge-success' : 'ss-badge-danger'
                              }`}
                            >
                              {mgr.userId?.isActive ? 'Active' : 'Inactive'}
                            </span>
                          </td>
                          <td className="text-end">
                            <button
                              type="button"
                              className="btn btn-sm btn-outline-danger p-1 px-2"
                              title="Delete Manager"
                              onClick={() => handleDeleteManager(mgr)}
                            >
                              <Trash2 size={14} />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </Table>
                </div>
              )}
            </Tab.Pane>
          </Tab.Content>
        </Tab.Container>
      </div>

      {/* Add/Edit Employee Modal */}
      <Modal show={showEmpModal} onHide={() => setShowEmpModal(false)} centered size="lg">
        <Form onSubmit={handleSaveEmployee}>
          <Modal.Header closeButton>
            <Modal.Title style={{ fontSize: '1.08rem' }}>
              {editingEmp ? 'Edit Employee' : 'Add New Employee'}
            </Modal.Title>
          </Modal.Header>
          <Modal.Body>
            <Row className="g-3">
              <Col md={6}>
                <Form.Label>Full Name</Form.Label>
                <Form.Control
                  required
                  value={empForm.name}
                  onChange={(e) => setEmpForm({ ...empForm, name: e.target.value })}
                />
              </Col>
              <Col md={6}>
                <Form.Label>Email</Form.Label>
                <Form.Control
                  type="email"
                  required
                  value={empForm.email}
                  onChange={(e) => setEmpForm({ ...empForm, email: e.target.value })}
                />
              </Col>
              {!editingEmp && (
                <Col md={6}>
                  <Form.Label>Initial Password</Form.Label>
                  <Form.Control
                    type="password"
                    minLength={6}
                    value={empForm.password}
                    onChange={(e) => setEmpForm({ ...empForm, password: e.target.value })}
                  />
                </Col>
              )}
              <Col md={editingEmp ? 4 : 6}>
                <Form.Label>Employee Code</Form.Label>
                <Form.Control
                  required
                  placeholder="EMP-1010"
                  value={empForm.empCode}
                  onChange={(e) => setEmpForm({ ...empForm, empCode: e.target.value })}
                />
              </Col>
              <Col md={editingEmp ? 4 : 6}>
                <Form.Label>Department</Form.Label>
                <Form.Control
                  required
                  value={empForm.department}
                  onChange={(e) => setEmpForm({ ...empForm, department: e.target.value })}
                />
              </Col>
              <Col md={editingEmp ? 4 : 6}>
                <Form.Label>Designation</Form.Label>
                <Form.Control
                  required
                  value={empForm.designation}
                  onChange={(e) => setEmpForm({ ...empForm, designation: e.target.value })}
                />
              </Col>
              <Col md={6}>
                <Form.Label>Assigned Manager</Form.Label>
                <Form.Select
                  value={empForm.managerId}
                  onChange={(e) => setEmpForm({ ...empForm, managerId: e.target.value })}
                >
                  <option value="">Unassigned</option>
                  {managers.map((m) => (
                    <option key={m._id} value={m._id}>
                      {m.userId?.name} ({m.department})
                    </option>
                  ))}
                </Form.Select>
              </Col>
              <Col md={6}>
                <Form.Label>Performance Score (0–100)</Form.Label>
                <Form.Control
                  type="number"
                  min={0}
                  max={100}
                  value={empForm.performanceScore}
                  onChange={(e) => setEmpForm({ ...empForm, performanceScore: e.target.value })}
                />
              </Col>
              <Col md={6}>
                <Form.Label>Phone</Form.Label>
                <Form.Control
                  value={empForm.phone}
                  onChange={(e) => setEmpForm({ ...empForm, phone: e.target.value })}
                />
              </Col>
              <Col md={6}>
                <Form.Label>Address</Form.Label>
                <Form.Control
                  value={empForm.address}
                  onChange={(e) => setEmpForm({ ...empForm, address: e.target.value })}
                />
              </Col>
            </Row>
          </Modal.Body>
          <Modal.Footer>
            <button type="button" className="btn btn-ss-ghost" onClick={() => setShowEmpModal(false)}>
              Cancel
            </button>
            <button type="submit" className="btn btn-ss-primary">
              {editingEmp ? 'Save Changes' : 'Create Employee'}
            </button>
          </Modal.Footer>
        </Form>
      </Modal>

      {/* Add Manager Modal */}
      <Modal show={showMgrModal} onHide={() => setShowMgrModal(false)} centered>
        <Form onSubmit={handleSaveManager}>
          <Modal.Header closeButton>
            <Modal.Title style={{ fontSize: '1.08rem' }}>Add New Manager</Modal.Title>
          </Modal.Header>
          <Modal.Body>
            <Row className="g-3">
              <Col xs={12}>
                <Form.Label>Full Name</Form.Label>
                <Form.Control
                  required
                  value={mgrForm.name}
                  onChange={(e) => setMgrForm({ ...mgrForm, name: e.target.value })}
                />
              </Col>
              <Col xs={12}>
                <Form.Label>Email</Form.Label>
                <Form.Control
                  type="email"
                  required
                  value={mgrForm.email}
                  onChange={(e) => setMgrForm({ ...mgrForm, email: e.target.value })}
                />
              </Col>
              <Col xs={12}>
                <Form.Label>Initial Password</Form.Label>
                <Form.Control
                  type="password"
                  minLength={6}
                  required
                  value={mgrForm.password}
                  onChange={(e) => setMgrForm({ ...mgrForm, password: e.target.value })}
                />
              </Col>
              <Col xs={12}>
                <Form.Label>Department</Form.Label>
                <Form.Control
                  required
                  value={mgrForm.department}
                  onChange={(e) => setMgrForm({ ...mgrForm, department: e.target.value })}
                />
              </Col>
            </Row>
          </Modal.Body>
          <Modal.Footer>
            <button type="button" className="btn btn-ss-ghost" onClick={() => setShowMgrModal(false)}>
              Cancel
            </button>
            <button type="submit" className="btn btn-ss-primary">
              Create Manager
            </button>
          </Modal.Footer>
        </Form>
      </Modal>
    </div>
  );
};

export default HrDashboard;
