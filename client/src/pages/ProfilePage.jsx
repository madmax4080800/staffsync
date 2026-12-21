import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Alert, Col, Form, Row, Spinner } from 'react-bootstrap';
import { UserCircle, Save, Mail, Phone, MapPin, Building2, BadgeCheck } from 'lucide-react';
import { fetchCurrentUser, updateMyProfile } from '../store/slices/authSlice';

const ProfilePage = () => {
  const dispatch = useDispatch();
  const { user, profile, loading, error } = useSelector((state) => state.auth);

  const [form, setForm] = useState({ name: '', phone: '', address: '' });
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    dispatch(fetchCurrentUser());
  }, [dispatch]);

  useEffect(() => {
    setForm({
      name: user?.name || '',
      phone: profile?.phone || '',
      address: profile?.address || '',
    });
  }, [user, profile]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaved(false);
    const res = await dispatch(updateMyProfile(form));
    if (updateMyProfile.fulfilled.match(res)) {
      setSaved(true);
    }
  };

  return (
    <div>
      <div className="mb-4">
        <h1 className="ss-page-title">My Profile</h1>
        <p className="ss-page-subtitle">View your role details and update your contact information</p>
      </div>

      <Row className="g-4">
        <Col lg={4}>
          <div className="ss-card p-4 text-center">
            <div
              className="ss-avatar mx-auto mb-3"
              style={{ width: 76, height: 76, fontSize: '1.6rem' }}
            >
              {user?.name
                ? user.name
                    .split(' ')
                    .map((n) => n[0])
                    .join('')
                    .slice(0, 2)
                    .toUpperCase()
                : 'U'}
            </div>
            <h5 className="fw-bold mb-1">{user?.name}</h5>
            <div className="mb-3" style={{ fontSize: '0.86rem', color: 'var(--ss-text-secondary)' }}>
              {profile?.designation || (user?.role === 'hr' ? 'Human Resources Admin' : 'Department Manager')}
            </div>
            <span className="ss-badge ss-badge-primary mb-4">
              <BadgeCheck size={14} /> {user?.role}
            </span>

            <div
              className="text-start pt-3 d-flex flex-column gap-2"
              style={{ borderTop: '1px solid var(--ss-border)', fontSize: '0.84rem' }}
            >
              <div className="d-flex align-items-center gap-2" style={{ color: 'var(--ss-text-secondary)' }}>
                <Mail size={15} /> <span className="text-truncate">{user?.email}</span>
              </div>
              {profile?.department && (
                <div className="d-flex align-items-center gap-2" style={{ color: 'var(--ss-text-secondary)' }}>
                  <Building2 size={15} /> <span>{profile.department}</span>
                </div>
              )}
              {profile?.empCode && (
                <div className="d-flex align-items-center gap-2" style={{ color: 'var(--ss-text-secondary)' }}>
                  <UserCircle size={15} /> <span className="font-monospace">{profile.empCode}</span>
                </div>
              )}
              {profile?.phone && (
                <div className="d-flex align-items-center gap-2" style={{ color: 'var(--ss-text-secondary)' }}>
                  <Phone size={15} /> <span>{profile.phone}</span>
                </div>
              )}
              {profile?.address && (
                <div className="d-flex align-items-start gap-2" style={{ color: 'var(--ss-text-secondary)' }}>
                  <MapPin size={15} className="mt-1 flex-shrink-0" /> <span>{profile.address}</span>
                </div>
              )}
            </div>
          </div>
        </Col>

        <Col lg={8}>
          <div className="ss-card">
            <div className="ss-card-header">
              <h6 className="mb-0 fw-semibold">Edit Personal Details</h6>
            </div>
            <div className="ss-card-body">
              {saved && (
                <Alert variant="success" className="py-2 px-3" style={{ fontSize: '0.85rem' }}>
                  Profile updated successfully.
                </Alert>
              )}
              {error && (
                <Alert variant="danger" className="py-2 px-3" style={{ fontSize: '0.85rem' }}>
                  {error}
                </Alert>
              )}

              <Form onSubmit={handleSubmit}>
                <Row className="g-3">
                  <Col md={6}>
                    <Form.Label>Full Name</Form.Label>
                    <Form.Control
                      value={form.name}
                      onChange={(e) => setForm({ ...form, name: e.target.value })}
                      required
                    />
                  </Col>
                  <Col md={6}>
                    <Form.Label>Email (read-only)</Form.Label>
                    <Form.Control value={user?.email || ''} disabled />
                  </Col>
                  {user?.role === 'employee' && (
                    <>
                      <Col md={6}>
                        <Form.Label>Phone Number</Form.Label>
                        <Form.Control
                          placeholder="+1 555-0100"
                          value={form.phone}
                          onChange={(e) => setForm({ ...form, phone: e.target.value })}
                        />
                      </Col>
                      <Col md={6}>
                        <Form.Label>Date of Joining</Form.Label>
                        <Form.Control
                          value={
                            profile?.dateOfJoining
                              ? new Date(profile.dateOfJoining).toLocaleDateString()
                              : '—'
                          }
                          disabled
                        />
                      </Col>
                      <Col xs={12}>
                        <Form.Label>Residential Address</Form.Label>
                        <Form.Control
                          as="textarea"
                          rows={3}
                          placeholder="Street, City, State"
                          value={form.address}
                          onChange={(e) => setForm({ ...form, address: e.target.value })}
                        />
                      </Col>
                    </>
                  )}
                </Row>

                <div className="mt-4 d-flex justify-content-end">
                  <button
                    type="submit"
                    disabled={loading}
                    className="btn btn-ss-primary d-inline-flex align-items-center gap-2"
                  >
                    {loading ? <Spinner size="sm" /> : <Save size={16} />}
                    Save Changes
                  </button>
                </div>
              </Form>
            </div>
          </div>
        </Col>
      </Row>
    </div>
  );
};

export default ProfilePage;
