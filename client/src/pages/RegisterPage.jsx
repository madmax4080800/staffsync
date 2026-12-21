import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { Alert, Col, Form, Row, Spinner } from 'react-bootstrap';
import { Layers, UserPlus } from 'lucide-react';
import { registerUser, clearAuthError } from '../store/slices/authSlice';
import { getDashboardPathByRole } from '../components/ProtectedRoute';

const RegisterPage = () => {
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    department: 'Engineering',
    designation: 'Software Engineer',
    phone: '',
  });
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { loading, error, isAuthenticated, user } = useSelector((state) => state.auth);

  useEffect(() => {
    dispatch(clearAuthError());
  }, [dispatch]);

  useEffect(() => {
    if (isAuthenticated && user) {
      navigate(getDashboardPathByRole(user.role), { replace: true });
    }
  }, [isAuthenticated, user, navigate]);

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    await dispatch(registerUser(form));
  };

  return (
    <div className="ss-auth-wrap">
      <div className="ss-card p-4 p-sm-5 w-100" style={{ maxWidth: 520 }}>
        <div className="text-center mb-4">
          <Link to="/" className="d-inline-flex align-items-center gap-2 mb-3">
            <span className="ss-brand-mark">
              <Layers size={19} />
            </span>
            <span className="ss-brand-name">StaffSync</span>
          </Link>
          <h4 className="fw-bold mb-1">Create your account</h4>
          <p style={{ fontSize: '0.86rem', color: 'var(--ss-text-secondary)' }}>
            Self-registration provisions an Employee profile. Managers &amp; HR are added by HR Admin.
          </p>
        </div>

        {error && (
          <Alert variant="danger" className="py-2 px-3" style={{ fontSize: '0.85rem' }}>
            {error}
          </Alert>
        )}

        <Form onSubmit={handleSubmit}>
          <Row className="g-3">
            <Col sm={12}>
              <Form.Label>Full Name</Form.Label>
              <Form.Control
                name="name"
                placeholder="Jordan Taylor"
                value={form.name}
                onChange={handleChange}
                required
              />
            </Col>
            <Col sm={12}>
              <Form.Label>Work Email</Form.Label>
              <Form.Control
                type="email"
                name="email"
                placeholder="jordan@staffsync.com"
                value={form.email}
                onChange={handleChange}
                required
              />
            </Col>
            <Col sm={12}>
              <Form.Label>Password</Form.Label>
              <Form.Control
                type="password"
                name="password"
                placeholder="At least 6 characters"
                minLength={6}
                value={form.password}
                onChange={handleChange}
                required
              />
            </Col>
            <Col sm={6}>
              <Form.Label>Department</Form.Label>
              <Form.Control
                name="department"
                value={form.department}
                onChange={handleChange}
                required
              />
            </Col>
            <Col sm={6}>
              <Form.Label>Designation</Form.Label>
              <Form.Control
                name="designation"
                value={form.designation}
                onChange={handleChange}
                required
              />
            </Col>
            <Col sm={12}>
              <Form.Label>Phone (optional)</Form.Label>
              <Form.Control
                name="phone"
                placeholder="+1 555-0199"
                value={form.phone}
                onChange={handleChange}
              />
            </Col>
          </Row>

          <button
            type="submit"
            disabled={loading}
            className="btn btn-ss-primary w-100 py-2 mt-4 d-flex align-items-center justify-content-center gap-2"
          >
            {loading ? <Spinner size="sm" animation="border" /> : <UserPlus size={17} />}
            {loading ? 'Creating account...' : 'Create Account'}
          </button>
        </Form>

        <p className="text-center mt-4 mb-0" style={{ fontSize: '0.84rem', color: 'var(--ss-text-secondary)' }}>
          Already have an account?{' '}
          <Link to="/login" style={{ color: '#a5b4fc', fontWeight: 500 }}>
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
};

export default RegisterPage;
