import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { Alert, Form, Spinner } from 'react-bootstrap';
import { Layers, LogIn } from 'lucide-react';
import { loginUser, clearAuthError } from '../store/slices/authSlice';
import { getDashboardPathByRole } from '../components/ProtectedRoute';

const demoShortcuts = [
  { label: 'HR Admin', email: 'hr@staffsync.com' },
  { label: 'Manager', email: 'manager1@staffsync.com' },
  { label: 'Employee', email: 'emp1@staffsync.com' },
];

const LoginPage = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const { loading, error, isAuthenticated, user } = useSelector((state) => state.auth);

  useEffect(() => {
    dispatch(clearAuthError());
  }, [dispatch]);

  useEffect(() => {
    if (isAuthenticated && user) {
      const target = location.state?.from?.pathname || getDashboardPathByRole(user.role);
      navigate(target, { replace: true });
    }
  }, [isAuthenticated, user, navigate, location]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    await dispatch(loginUser({ email, password }));
  };

  return (
    <div className="ss-auth-wrap">
      <div className="ss-card p-4 p-sm-5 w-100" style={{ maxWidth: 460 }}>
        <div className="text-center mb-4">
          <Link to="/" className="d-inline-flex align-items-center gap-2 mb-3">
            <span className="ss-brand-mark">
              <Layers size={19} />
            </span>
            <span className="ss-brand-name">StaffSync</span>
          </Link>
          <h4 className="fw-bold mb-1">Sign in to your account</h4>
          <p style={{ fontSize: '0.86rem', color: 'var(--ss-text-secondary)' }}>
            Access your HR, Manager, or Employee workspace
          </p>
        </div>

        {error && (
          <Alert variant="danger" className="py-2 px-3" style={{ fontSize: '0.85rem' }}>
            {error}
          </Alert>
        )}

        <Form onSubmit={handleSubmit}>
          <Form.Group className="mb-3" controlId="loginEmail">
            <Form.Label>Email address</Form.Label>
            <Form.Control
              type="email"
              placeholder="you@staffsync.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoComplete="email"
            />
          </Form.Group>

          <Form.Group className="mb-4" controlId="loginPassword">
            <Form.Label>Password</Form.Label>
            <Form.Control
              type="password"
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              autoComplete="current-password"
            />
          </Form.Group>

          <button
            type="submit"
            disabled={loading}
            className="btn btn-ss-primary w-100 py-2 d-flex align-items-center justify-content-center gap-2"
          >
            {loading ? <Spinner size="sm" animation="border" /> : <LogIn size={17} />}
            {loading ? 'Signing in...' : 'Sign In'}
          </button>
        </Form>

        <div className="mt-4 pt-3" style={{ borderTop: '1px solid var(--ss-border)' }}>
          <div className="mb-2 text-center" style={{ fontSize: '0.76rem', color: 'var(--ss-text-muted)' }}>
            Quick-fill demo account (<code>Password123!</code>)
          </div>
          <div className="d-flex gap-2 justify-content-center flex-wrap">
            {demoShortcuts.map((d) => (
              <button
                key={d.email}
                type="button"
                className="btn btn-sm btn-ss-ghost"
                style={{ fontSize: '0.76rem' }}
                onClick={() => {
                  setEmail(d.email);
                  setPassword('Password123!');
                }}
              >
                {d.label}
              </button>
            ))}
          </div>
        </div>

        <p className="text-center mt-4 mb-0" style={{ fontSize: '0.84rem', color: 'var(--ss-text-secondary)' }}>
          New employee?{' '}
          <Link to="/register" style={{ color: '#a5b4fc', fontWeight: 500 }}>
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
};

export default LoginPage;
