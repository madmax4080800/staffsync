import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Alert, Col, Form, Modal, Row } from 'react-bootstrap';
import { Megaphone, Plus, Trash2, Pencil } from 'lucide-react';
import PaginationControls from '../components/PaginationControls';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';
import {
  fetchAnnouncements,
  createAnnouncement,
  updateAnnouncement,
  deleteAnnouncement,
} from '../store/slices/announcementSlice';

const roleBadge = {
  all: 'ss-badge-accent',
  employee: 'ss-badge-primary',
  manager: 'ss-badge-warning',
};

const AnnouncementsPage = () => {
  const dispatch = useDispatch();
  const { user } = useSelector((state) => state.auth);
  const { items, pagination, loading, error } = useSelector((state) => state.announcements);

  const [page, setPage] = useState(1);
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ title: '', content: '', targetRole: 'all' });
  const [notice, setNotice] = useState(null);

  const isHR = user?.role === 'hr';

  useEffect(() => {
    dispatch(fetchAnnouncements({ page, limit: 8 }));
  }, [dispatch, page]);

  const openCreate = () => {
    setEditing(null);
    setForm({ title: '', content: '', targetRole: 'all' });
    setShowModal(true);
  };

  const openEdit = (a) => {
    setEditing(a);
    setForm({ title: a.title, content: a.content, targetRole: a.targetRole });
    setShowModal(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setNotice(null);
    if (editing) {
      const res = await dispatch(updateAnnouncement({ id: editing._id, payload: form }));
      if (updateAnnouncement.fulfilled.match(res)) {
        setShowModal(false);
        setNotice({ type: 'success', text: 'Announcement updated.' });
      }
    } else {
      const res = await dispatch(createAnnouncement(form));
      if (createAnnouncement.fulfilled.match(res)) {
        setShowModal(false);
        setNotice({
          type: 'success',
          text: 'Announcement published and target roles have been notified.',
        });
      }
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this announcement?')) return;
    const res = await dispatch(deleteAnnouncement(id));
    if (deleteAnnouncement.fulfilled.match(res)) {
      setNotice({ type: 'info', text: 'Announcement deleted.' });
    }
  };

  return (
    <div>
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-3 mb-4">
        <div>
          <h1 className="ss-page-title">Company Announcements</h1>
          <p className="ss-page-subtitle">
            {isHR
              ? 'Publish broadcasts and automatically notify targeted roles'
              : 'Stay updated with the latest HR and leadership updates'}
          </p>
        </div>

        {isHR && (
          <button
            type="button"
            className="btn btn-ss-primary d-inline-flex align-items-center gap-2"
            onClick={openCreate}
          >
            <Plus size={17} /> Post Announcement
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
            <Megaphone size={18} color="#818cf8" />
            <h6 className="mb-0 fw-semibold">Broadcast Feed</h6>
          </div>
          <span className="ss-badge ss-badge-primary">{pagination.total} total</span>
        </div>

        {loading ? (
          <LoadingSpinner label="Loading announcements..." />
        ) : items.length === 0 ? (
          <EmptyState
            icon={Megaphone}
            title="No announcements published"
            description="New company updates will appear here."
          />
        ) : (
          <>
            <div className="ss-card-body d-flex flex-column gap-3">
              {items.map((a) => (
                <div
                  key={a._id}
                  className="p-3 p-sm-4 rounded-3"
                  style={{ background: 'rgba(15, 23, 42, 0.55)', border: '1px solid var(--ss-border)' }}
                >
                  <div className="d-flex flex-wrap justify-content-between align-items-start gap-2 mb-2">
                    <div>
                      <h5 className="fw-semibold mb-1" style={{ fontSize: '1.04rem' }}>
                        {a.title}
                      </h5>
                      <div style={{ fontSize: '0.78rem', color: 'var(--ss-text-muted)' }}>
                        Posted by {a.postedBy?.name || 'HR'} ·{' '}
                        {new Date(a.createdAt).toLocaleString()}
                      </div>
                    </div>
                    <div className="d-flex align-items-center gap-2">
                      <span className={`ss-badge ${roleBadge[a.targetRole] || 'ss-badge-info'}`}>
                        Audience: {a.targetRole}
                      </span>
                      {isHR && (
                        <>
                          <button
                            type="button"
                            className="btn btn-sm btn-ss-ghost p-1 px-2"
                            onClick={() => openEdit(a)}
                            title="Edit"
                          >
                            <Pencil size={14} />
                          </button>
                          <button
                            type="button"
                            className="btn btn-sm btn-outline-danger p-1 px-2"
                            onClick={() => handleDelete(a._id)}
                            title="Delete"
                          >
                            <Trash2 size={14} />
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                  <p className="mb-0" style={{ fontSize: '0.9rem', color: 'var(--ss-text-secondary)', lineHeight: 1.6 }}>
                    {a.content}
                  </p>
                </div>
              ))}
            </div>
            <PaginationControls pagination={pagination} onPageChange={setPage} />
          </>
        )}
      </div>

      {/* Create / Edit Modal */}
      <Modal show={showModal} onHide={() => setShowModal(false)} centered>
        <Form onSubmit={handleSave}>
          <Modal.Header closeButton>
            <Modal.Title style={{ fontSize: '1.08rem' }}>
              {editing ? 'Edit Announcement' : 'New Announcement'}
            </Modal.Title>
          </Modal.Header>
          <Modal.Body>
            <Row className="g-3">
              <Col xs={12}>
                <Form.Label>Title</Form.Label>
                <Form.Control
                  required
                  minLength={3}
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                />
              </Col>
              <Col xs={12}>
                <Form.Label>Target Audience</Form.Label>
                <Form.Select
                  value={form.targetRole}
                  onChange={(e) => setForm({ ...form, targetRole: e.target.value })}
                >
                  <option value="all">All Users</option>
                  <option value="employee">Employees Only</option>
                  <option value="manager">Managers Only</option>
                </Form.Select>
              </Col>
              <Col xs={12}>
                <Form.Label>Message</Form.Label>
                <Form.Control
                  as="textarea"
                  rows={4}
                  required
                  minLength={5}
                  value={form.content}
                  onChange={(e) => setForm({ ...form, content: e.target.value })}
                />
              </Col>
            </Row>
          </Modal.Body>
          <Modal.Footer>
            <button type="button" className="btn btn-ss-ghost" onClick={() => setShowModal(false)}>
              Cancel
            </button>
            <button type="submit" className="btn btn-ss-primary">
              {editing ? 'Update' : 'Publish & Notify'}
            </button>
          </Modal.Footer>
        </Form>
      </Modal>
    </div>
  );
};

export default AnnouncementsPage;
