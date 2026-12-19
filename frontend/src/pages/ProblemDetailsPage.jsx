import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import {
  deleteProblem,
  fetchPhotoObjectUrl,
  fetchProblemById,
  updateProblem,
  updateProblemPriority,
  updateProblemStatus,
  uploadAfterPhoto,
  uploadBeforePhoto,
} from '../api/problemApi';
import { useAuth } from '../context/AuthContext';
import {
  ASSIGNABLE_PRIORITIES,
  CATEGORIES,
  STATUSES,
  formatDateTime,
} from '../utils/constants';
import { PriorityBadge, StatusBadge } from '../components/StatusBadge';
import Loader from '../components/Loader';
import ConfirmModal from '../components/ConfirmModal';
import {
  ArrowLeftIcon,
  CheckCircleIcon,
  EditIcon,
  TrashIcon,
} from '../components/Icons';

const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

/* ── authenticated image renderer ──────────────────────────────────────────
   Stored photo URLs point at endpoints that require the JWT, which an
   <img> tag cannot send. This component pulls the bytes through the axios
   client (Authorization header attached by its interceptor) and renders the
   resulting object URL, revoking it on change/unmount. Falls back to a
   readable message instead of a broken image if loading fails. */
const AuthorizedPhotoImg = ({ photo, className, alt }) => {
  const [src, setSrc] = useState('');
  const [failed, setFailed] = useState(false);
  const photoUrl = photo?.url || '';

  useEffect(() => {
    let active = true;
    let objectUrl = '';
    setFailed(false);
    setSrc('');

    if (!photoUrl) return () => {};

    fetchPhotoObjectUrl(photoUrl)
      .then((url) => {
        if (!active) {
          URL.revokeObjectURL(url);
          return;
        }
        objectUrl = url;
        setSrc(url);
      })
      .catch(() => {
        if (active) setFailed(true);
      });

    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [photoUrl]);

  if (failed) {
    return (
      <span className="photo-load-error">
        Photo could not be loaded. You may not have access, or the session expired.
      </span>
    );
  }
  if (!src) return null;
  return <img src={src} alt={alt} className={className} />;
};

/* ── small inline photo-upload widget ─────────────────────────────────────── */
const PhotoUploadWidget = ({ label, hint, onUpload, uploading, uploadError }) => {
  const fileInputRef = useRef(null);
  const [preview, setPreview] = useState('');
  const [file, setFile] = useState(null);
  const [localError, setLocalError] = useState('');

  const handleChange = (e) => {
    const f = e.target.files?.[0];
    setLocalError('');
    if (!f) { setFile(null); setPreview(''); return; }

    if (!ALLOWED_TYPES.includes(f.type)) {
      setLocalError('Only JPG, JPEG, PNG and WEBP images are allowed.');
      setFile(null); setPreview(''); e.target.value = ''; return;
    }
    if (f.size > MAX_SIZE_BYTES) {
      setLocalError('Image must be 5 MB or smaller.');
      setFile(null); setPreview(''); e.target.value = ''; return;
    }
    setFile(f);
    setPreview(URL.createObjectURL(f));
  };

  const handleRemove = () => {
    setFile(null); setPreview(''); setLocalError('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleSubmit = async () => {
    if (!file) return;
    // onUpload throws on failure — keep the selection and preview in that
    // case so the user can retry the Upload without re-picking the file.
    try {
      await onUpload(file);
      setFile(null); setPreview('');
      if (fileInputRef.current) fileInputRef.current.value = '';
    } catch {
      /* selection retained; the failure reason renders via uploadError */
    }
  };

  return (
    <div className="photo-upload-widget">
      {!preview ? (
        <div
          className="photo-upload-zone photo-upload-zone-sm"
          role="button"
          tabIndex={0}
          aria-label={label}
          onClick={() => fileInputRef.current?.click()}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              fileInputRef.current?.click();
            }
          }}
        >
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none"
            stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"
            strokeLinejoin="round" aria-hidden="true">
            <rect x="3" y="3" width="18" height="18" rx="2" />
            <circle cx="8.5" cy="8.5" r="1.5" />
            <polyline points="21 15 16 10 5 21" />
          </svg>
          <span className="photo-upload-zone-text">{label}</span>
          {hint && <span className="photo-upload-zone-hint">{hint}</span>}
        </div>
      ) : (
        <div className="photo-preview-container">
          <img src={preview} alt="Upload preview" className="photo-preview-img" />
          <div className="photo-preview-meta">
            <span className="photo-preview-name">{file.name}</span>
            <span className="photo-preview-size">
              {(file.size / 1024 / 1024).toFixed(2)} MB
            </span>
          </div>
          <div className="photo-preview-actions">
            <button type="button" className="btn btn-danger-outline btn-sm" onClick={handleRemove}>
              Remove
            </button>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              disabled={uploading}
              onClick={handleSubmit}
            >
              {uploading ? 'Uploading...' : 'Save Photo'}
            </button>
          </div>
        </div>
      )}

      {/* Real file input — sibling of the zone, not nested in a label.
          Opened explicitly via ref.click() from the zone above. */}
      <input
        ref={fileInputRef}
        type="file"
        name="photo"
        accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
        className="photo-input-hidden"
        onChange={handleChange}
      />

      {(localError || uploadError) && (
        <span className="field-error">{localError || uploadError}</span>
      )}
    </div>
  );
};

/* ── Photo display card (renders ONLY real database photo records) ─────────── */
const PhotoDisplay = ({ photo, label, onEnlarge }) => {
  // Treat a missing record OR a record without a usable url as "not
  // uploaded" — never fabricate an image or metadata in its place.
  const hasPhoto = Boolean(photo && typeof photo.url === 'string' && photo.url);

  if (!hasPhoto) {
    return (
      <div className="photo-slot">
        <div className="photo-slot-label">{label}</div>
        <div className="photo-slot-frame">
          <div className="photo-empty">
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none"
              stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"
              strokeLinejoin="round" aria-hidden="true">
              <rect x="3" y="3" width="18" height="18" rx="2" />
              <circle cx="8.5" cy="8.5" r="1.5" />
              <polyline points="21 15 16 10 5 21" />
            </svg>
            <span>No {label.toLowerCase()} uploaded yet</span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="photo-slot">
      <div className="photo-slot-label">{label}</div>
      <div className="photo-slot-frame">
        <button
          type="button"
          className="photo-thumb-btn"
          onClick={() => onEnlarge(photo)}
          title="Click to enlarge"
          aria-label={`Enlarge ${label}`}
        >
          <AuthorizedPhotoImg photo={photo} alt={label} className="photo-thumb" />
          <div className="photo-thumb-overlay">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none"
              stroke="currentColor" strokeWidth="2" strokeLinecap="round"
              strokeLinejoin="round" aria-hidden="true">
              <circle cx="11" cy="11" r="7" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
              <line x1="11" y1="8" x2="11" y2="14" />
              <line x1="8" y1="11" x2="14" y2="11" />
            </svg>
          </div>
        </button>
      </div>
      {(photo.uploadedBy?.name || photo.uploadedAt) && (
        <div className="photo-meta">
          {photo.uploadedBy?.name && <span>By {photo.uploadedBy.name}</span>}
          {photo.uploadedAt && <span>{formatDateTime(photo.uploadedAt)}</span>}
        </div>
      )}
    </div>
  );
};

/* ── Lightbox ────────────────────────────────────────────────────────────── */
const Lightbox = ({ photo, label, onClose }) => {
  if (!photo) return null;
  return (
    <div
      className="lightbox-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={`Enlarged ${label}`}
      onClick={onClose}
    >
      <div className="lightbox-inner" onClick={(e) => e.stopPropagation()}>
        <button
          type="button"
          className="lightbox-close"
          onClick={onClose}
          aria-label="Close enlarged photo"
        >
          ×
        </button>
        <AuthorizedPhotoImg photo={photo} alt={label} className="lightbox-img" />
        <p className="lightbox-caption">
          <strong>{label}</strong>
          {photo.uploadedBy?.name ? ` · uploaded by ${photo.uploadedBy.name}` : ''}
          {photo.uploadedAt ? ` · ${formatDateTime(photo.uploadedAt)}` : ''}
        </p>
      </div>
    </div>
  );
};

/* ══════════════════════════════════════════════════════════════════════════
   Main Page Component
═══════════════════════════════════════════════════════════════════════════ */
const ProblemDetailsPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { user, isSupport } = useAuth();

  const [problem, setProblem] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(location.state?.flashMessage || '');

  // Support workflow state (status + resolution notes only)
  const [selectedStatus, setSelectedStatus] = useState('Pending');
  const [resolutionNotes, setResolutionNotes] = useState('');
  const [savingWorkflow, setSavingWorkflow] = useState(false);

  // Dedicated priority state (IT Support Staff only)
  const [selectedPriority, setSelectedPriority] = useState('Unassigned');
  const [savingPriority, setSavingPriority] = useState(false);

  // Edit details state (title, category, description — no priority)
  const [editing, setEditing] = useState(false);
  const [editForm, setEditForm] = useState({
    title: '',
    category: 'Hardware',
    description: '',
  });
  const [editErrors, setEditErrors] = useState({});
  const [savingEdit, setSavingEdit] = useState(false);

  // Delete state
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  // Photo upload state
  const [uploadingBefore, setUploadingBefore] = useState(false);
  const [uploadingAfter, setUploadingAfter] = useState(false);
  const [beforeUploadError, setBeforeUploadError] = useState('');
  const [afterUploadError, setAfterUploadError] = useState('');

  // Lightbox state
  const [lightboxPhoto, setLightboxPhoto] = useState(null);
  const [lightboxLabel, setLightboxLabel] = useState('');

  const loadProblem = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchProblemById(id);
      const item = data.problem;
      setProblem(item);
      setSelectedStatus(item.status);
      setSelectedPriority(item.priority || 'Unassigned');
      setResolutionNotes(item.resolutionNotes || '');
      setEditForm({
        title: item.title,
        category: item.category,
        description: item.description,
      });
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to load problem details.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => { loadProblem(); }, [loadProblem]);

  // Close lightbox on Escape
  useEffect(() => {
    const handleKey = (e) => { if (e.key === 'Escape') setLightboxPhoto(null); };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, []);

  // Normalize both ids to strings before comparing. reportedBy._id arrives
  // as a Mongoose ObjectId (populated) while user._id is a serialized string —
  // strict equality between them is always false without this coercion.
  const reportedById = problem?.reportedBy
    ? String(problem.reportedBy._id || problem.reportedBy)
    : '';
  const currentUserId = user?._id ? String(user._id) : '';
  const isOwner = Boolean(problem && user && reportedById === currentUserId);
  const canEdit = Boolean(isSupport || (isOwner && problem?.status === 'Pending'));
  const canDelete = Boolean(isSupport || (isOwner && problem?.status === 'Pending'));
  // Permanent Before Photo lock: the owner may upload or replace the Before
  // Photo only while the ticket is still Pending. Once IT Support sets
  // In Progress or Completed, the control disappears and a lock notice is
  // shown instead. The backend independently returns 403 for such attempts,
  // so this gating is UX on top of enforced security.
  const canUploadBefore = Boolean(isOwner && problem?.status === 'Pending');
  const isBeforeLocked = Boolean(isOwner && problem?.status !== 'Pending');

  const openLightbox = (photo, label) => {
    setLightboxPhoto(photo);
    setLightboxLabel(label);
  };

  /* ── Workflow (status + notes) ── */
  const handleWorkflowSave = async (e, overrideStatus) => {
    if (e) e.preventDefault();
    const targetStatus = overrideStatus || selectedStatus;
    setSavingWorkflow(true);
    setError('');
    setSuccess('');
    try {
      const data = await updateProblemStatus(problem._id, {
        status: targetStatus,
        resolutionNotes: resolutionNotes.trim(),
      });
      setProblem(data.problem);
      setSelectedStatus(data.problem.status);
      setSelectedPriority(data.problem.priority || 'Unassigned');
      setResolutionNotes(data.problem.resolutionNotes || '');
      setSuccess(data.message || 'Problem updated successfully.');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update problem.');
    } finally {
      setSavingWorkflow(false);
    }
  };

  /* ── Priority ── */
  const handlePrioritySave = async (e) => {
    e.preventDefault();
    if (!ASSIGNABLE_PRIORITIES.includes(selectedPriority)) {
      setError('Please select a valid priority before saving.');
      return;
    }
    setSavingPriority(true);
    setError('');
    setSuccess('');
    try {
      const data = await updateProblemPriority(problem._id, selectedPriority);
      setProblem(data.problem);
      setSelectedPriority(data.problem.priority || 'Unassigned');
      setSuccess(data.message || `Priority updated to ${selectedPriority}.`);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update priority.');
    } finally {
      setSavingPriority(false);
    }
  };

  /* ── Edit details ── */
  const validateEdit = () => {
    const next = {};
    if (!editForm.title.trim() || editForm.title.trim().length < 5)
      next.title = 'Title must be at least 5 characters.';
    if (!editForm.description.trim() || editForm.description.trim().length < 10)
      next.description = 'Description must be at least 10 characters.';
    return next;
  };

  const handleEditSave = async (e) => {
    e.preventDefault();
    const validationErrors = validateEdit();
    if (Object.keys(validationErrors).length > 0) { setEditErrors(validationErrors); return; }
    setSavingEdit(true);
    setError('');
    setSuccess('');
    try {
      const data = await updateProblem(problem._id, {
        title: editForm.title.trim(),
        category: editForm.category,
        description: editForm.description.trim(),
      });
      setProblem(data.problem);
      setSelectedPriority(data.problem.priority || 'Unassigned');
      setEditing(false);
      setEditErrors({});
      setSuccess('Problem details updated successfully.');
    } catch (err) {
      if (err.response?.data?.errors) setEditErrors(err.response.data.errors);
      setError(err.response?.data?.message || 'Failed to update problem details.');
    } finally {
      setSavingEdit(false);
    }
  };

  /* ── Before-photo upload (owner only) ── */
  const handleBeforeUpload = async (file) => {
    setUploadingBefore(true);
    setBeforeUploadError('');
    setError('');
    setSuccess('');
    try {
      await uploadBeforePhoto(problem._id, file);
      // Refresh the ticket from the backend so the rendered photo record,
      // uploader name, and upload date come straight from MongoDB.
      await loadProblem();
      setSuccess('Before photo uploaded successfully.');
    } catch (err) {
      setBeforeUploadError(err.response?.data?.message || 'Failed to upload before photo.');
      throw err;
    } finally {
      setUploadingBefore(false);
    }
  };

  /* ── After-photo upload (support only) ── */
  const handleAfterUpload = async (file) => {
    setUploadingAfter(true);
    setAfterUploadError('');
    setError('');
    setSuccess('');
    try {
      await uploadAfterPhoto(problem._id, file);
      // Refresh from the backend — afterPhoto updates while beforePhoto is
      // preserved server-side; the re-fetch renders both from MongoDB.
      await loadProblem();
      setSuccess('After photo uploaded successfully.');
    } catch (err) {
      setAfterUploadError(err.response?.data?.message || 'Failed to upload after photo.');
      throw err;
    } finally {
      setUploadingAfter(false);
    }
  };

  /* ── Delete ── */
  const handleDelete = async () => {
    setDeleting(true);
    setError('');
    try {
      await deleteProblem(problem._id);
      navigate('/', { replace: true });
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to delete problem.');
      setConfirmDeleteOpen(false);
      setDeleting(false);
    }
  };

  /* ══ Render ══ */
  if (loading) {
    return (
      <div className="page-container">
        <Loader label="Loading problem details..." />
      </div>
    );
  }

  if (!problem) {
    return (
      <div className="page-container page-narrow">
        <Link to="/" className="back-link">
          <ArrowLeftIcon size={16} /><span>Back to Dashboard</span>
        </Link>
        <div className="card card-padded">
          <div className="alert alert-error" role="alert">
            {error || 'Problem not found.'}
          </div>
          <Link to="/" className="btn btn-primary">Return to Dashboard</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="page-container">
      <Link to="/" className="back-link">
        <ArrowLeftIcon size={16} /><span>Back to Dashboard</span>
      </Link>

      <div className="page-header">
        <div>
          <div className="detail-id-row">
            <span className="detail-id-chip">{problem.problemId}</span>
            <StatusBadge status={problem.status} />
            <PriorityBadge priority={problem.priority} />
          </div>
          <h1 className="page-title">{problem.title}</h1>
        </div>

        <div className="header-actions">
          {canEdit && !editing && (
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => {
                setEditForm({
                  title: problem.title,
                  category: problem.category,
                  description: problem.description,
                });
                setEditErrors({});
                setEditing(true);
              }}
            >
              <EditIcon size={16} /><span>Edit Details</span>
            </button>
          )}
          {canDelete && (
            <button
              type="button"
              className="btn btn-danger-outline"
              onClick={() => setConfirmDeleteOpen(true)}
            >
              <TrashIcon size={16} /><span>Delete</span>
            </button>
          )}
        </div>
      </div>

      {success && (
        <div className="alert alert-success" role="status">
          <span>{success}</span>
          <button type="button" className="alert-dismiss" onClick={() => setSuccess('')} aria-label="Dismiss">
            &times;
          </button>
        </div>
      )}

      {error && (
        <div className="alert alert-error" role="alert">
          <span>{error}</span>
        </div>
      )}

      <div className="detail-grid">
        {/* ── Main column ── */}
        <div className="detail-main-col">

          {/* Description / Edit form */}
          <div className="card card-padded">
            {editing ? (
              <form onSubmit={handleEditSave} noValidate className="form-stack">
                <h2 className="section-title">Edit Problem Details</h2>

                <div className="form-group">
                  <label htmlFor="edit-title">Problem Title</label>
                  <input
                    id="edit-title"
                    type="text"
                    className={`form-control ${editErrors.title ? 'input-error' : ''}`}
                    value={editForm.title}
                    onChange={(e) => setEditForm((p) => ({ ...p, title: e.target.value }))}
                  />
                  {editErrors.title && <span className="field-error">{editErrors.title}</span>}
                </div>

                <div className="form-group">
                  <label htmlFor="edit-category">Category</label>
                  <select
                    id="edit-category"
                    className="form-control"
                    value={editForm.category}
                    onChange={(e) => setEditForm((p) => ({ ...p, category: e.target.value }))}
                  >
                    {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>

                <div className="form-group">
                  <label htmlFor="edit-description">Description</label>
                  <textarea
                    id="edit-description"
                    rows={6}
                    className={`form-control ${editErrors.description ? 'input-error' : ''}`}
                    value={editForm.description}
                    onChange={(e) => setEditForm((p) => ({ ...p, description: e.target.value }))}
                  />
                  {editErrors.description && <span className="field-error">{editErrors.description}</span>}
                </div>

                <div className="form-actions">
                  <button type="button" className="btn btn-secondary" onClick={() => setEditing(false)} disabled={savingEdit}>
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-primary" disabled={savingEdit}>
                    {savingEdit ? 'Saving...' : 'Save Changes'}
                  </button>
                </div>
              </form>
            ) : (
              <>
                <h2 className="section-title">Problem Description</h2>
                <p className="detail-description">{problem.description}</p>
              </>
            )}
          </div>

          {/* Resolution Notes */}
          <div className="card card-padded">
            <h2 className="section-title">Resolution Notes</h2>
            {problem.resolutionNotes ? (
              <div className="resolution-box"><p>{problem.resolutionNotes}</p></div>
            ) : (
              <p className="muted-text">
                {problem.status === 'Completed'
                  ? 'No resolution notes were provided for this problem.'
                  : 'No resolution notes yet. IT support staff will add notes here as they investigate or resolve this problem.'}
              </p>
            )}
          </div>

          {/* ── Problem Evidence ── */}
          <div className="card card-padded">
            <h2 className="section-title">Problem Evidence</h2>
            <p className="section-subtitle">
              Before photo shows the reported issue. After photo confirms the fix.
            </p>

            <div className="evidence-grid">
              {/* Before photo */}
              <div className="evidence-col">
                <PhotoDisplay
                  photo={problem.beforePhoto}
                  label="Before Photo"
                  onEnlarge={(p) => openLightbox(p, 'Before Photo')}
                />
                {canUploadBefore && (
                  <div className="evidence-upload-area">
                    <p className="field-hint" style={{ marginBottom: 8 }}>
                      {problem.beforePhoto
                        ? 'Replace your before photo.'
                        : 'Upload a photo showing the issue.'}
                    </p>
                    <PhotoUploadWidget
                      label={problem.beforePhoto ? 'Replace Before Photo' : 'Upload Before Photo'}
                      hint="JPG, PNG or WEBP · max 5 MB"
                      onUpload={handleBeforeUpload}
                      uploading={uploadingBefore}
                      uploadError={beforeUploadError}
                    />
                  </div>
                )}
                {isBeforeLocked && (
                  <div className="photo-lock-note" role="note">
                    Before Photo is locked because support work has started.
                  </div>
                )}
              </div>

              {/* After photo */}
              <div className="evidence-col">
                <PhotoDisplay
                  photo={problem.afterPhoto}
                  label="After Photo"
                  onEnlarge={(p) => openLightbox(p, 'After Photo')}
                />
                {isSupport && (
                  <div className="evidence-upload-area">
                    <p className="field-hint" style={{ marginBottom: 8 }}>
                      {problem.afterPhoto
                        ? 'Replace the after photo to update the resolution proof.'
                        : 'An after photo is required before marking the ticket as Completed.'}
                    </p>
                    <PhotoUploadWidget
                      label={problem.afterPhoto ? 'Replace After Photo' : 'Upload After Photo'}
                      hint="JPG, PNG or WEBP · max 5 MB"
                      onUpload={handleAfterUpload}
                      uploading={uploadingAfter}
                      uploadError={afterUploadError}
                    />
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* ── IT Support Management panels ── */}
          {isSupport && (
            <>
              {/* Priority */}
              <div className="card card-padded support-panel">
                <h2 className="section-title">Assign Priority</h2>
                <p className="section-subtitle">
                  Set or update the priority level. Employees can view but cannot change it.
                </p>
                <form onSubmit={handlePrioritySave} className="form-stack">
                  <div className="form-group">
                    <label htmlFor="priority-select">Problem Priority</label>
                    <select
                      id="priority-select"
                      className="form-control"
                      value={selectedPriority}
                      onChange={(e) => setSelectedPriority(e.target.value)}
                    >
                      {selectedPriority === 'Unassigned' && (
                        <option value="Unassigned" disabled>
                          Unassigned — select a priority...
                        </option>
                      )}
                      {ASSIGNABLE_PRIORITIES.map((p) => (
                        <option key={p} value={p}>{p}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-actions">
                    <button
                      type="submit"
                      className="btn btn-primary"
                      disabled={savingPriority || !ASSIGNABLE_PRIORITIES.includes(selectedPriority)}
                    >
                      {savingPriority ? 'Saving...' : 'Save Priority'}
                    </button>
                  </div>
                </form>
              </div>

              {/* Status + Notes */}
              <div className="card card-padded support-panel">
                <h2 className="section-title">IT Support Management</h2>
                <p className="section-subtitle">
                  Update status and record resolution notes.
                  {!problem.afterPhoto && (
                    <span className="after-photo-warning">
                      {' '}Upload an after photo above before marking as Completed.
                    </span>
                  )}
                </p>

                <form onSubmit={handleWorkflowSave} className="form-stack">
                  <div className="form-group">
                    <label htmlFor="status-select">Problem Status</label>
                    <select
                      id="status-select"
                      className="form-control"
                      value={selectedStatus}
                      onChange={(e) => setSelectedStatus(e.target.value)}
                    >
                      {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                    </select>
                    {selectedStatus === 'Completed' && !problem.afterPhoto && (
                      <span className="field-error">
                        An after photo is required before marking as Completed.
                      </span>
                    )}
                  </div>

                  <div className="form-group">
                    <label htmlFor="resolution-notes">Resolution Notes</label>
                    <textarea
                      id="resolution-notes"
                      rows={4}
                      className="form-control"
                      placeholder="Document troubleshooting steps, root cause, or how the issue was fixed..."
                      value={resolutionNotes}
                      onChange={(e) => setResolutionNotes(e.target.value)}
                      maxLength={2000}
                    />
                    <span className="char-counter">{resolutionNotes.length}/2000</span>
                  </div>

                  <div className="form-actions">
                    {problem.status !== 'Completed' && (
                      <button
                        type="button"
                        className="btn btn-success"
                        disabled={savingWorkflow || !problem.afterPhoto}
                        title={!problem.afterPhoto ? 'Upload an after photo first' : ''}
                        onClick={() => handleWorkflowSave(null, 'Completed')}
                      >
                        <CheckCircleIcon size={16} /><span>Mark as Completed</span>
                      </button>
                    )}
                    <button type="submit" className="btn btn-primary" disabled={savingWorkflow}>
                      {savingWorkflow ? 'Saving...' : 'Save Update'}
                    </button>
                  </div>
                </form>
              </div>
            </>
          )}
        </div>

        {/* ── Sidebar ── */}
        <aside className="detail-side-col">
          <div className="card card-padded">
            <h2 className="section-title">Ticket Metadata</h2>
            <dl className="meta-list">
              <div className="meta-item">
                <dt>Problem ID</dt>
                <dd className="mono">{problem.problemId}</dd>
              </div>
              <div className="meta-item">
                <dt>Status</dt>
                <dd><StatusBadge status={problem.status} /></dd>
              </div>
              <div className="meta-item">
                <dt>Priority</dt>
                <dd><PriorityBadge priority={problem.priority} /></dd>
              </div>
              <div className="meta-item">
                <dt>Category</dt>
                <dd><span className="category-chip">{problem.category}</span></dd>
              </div>
              <div className="meta-item">
                <dt>Before Photo</dt>
                <dd>
                  {problem.beforePhoto ? (
                    <span className="photo-status-uploaded">
                      <svg width="13" height="13" viewBox="0 0 24 24" fill="none"
                        stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"
                        strokeLinejoin="round" aria-hidden="true">
                        <polyline points="20 6 9 17 4 12" />
                      </svg>
                      Uploaded
                    </span>
                  ) : (
                    <span className="photo-status-missing">Not uploaded yet</span>
                  )}
                </dd>
              </div>
              <div className="meta-item">
                <dt>After Photo</dt>
                <dd>
                  {problem.afterPhoto ? (
                    <span className="photo-status-uploaded">
                      <svg width="13" height="13" viewBox="0 0 24 24" fill="none"
                        stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"
                        strokeLinejoin="round" aria-hidden="true">
                        <polyline points="20 6 9 17 4 12" />
                      </svg>
                      Uploaded
                    </span>
                  ) : (
                    <span className="photo-status-missing">Not uploaded yet</span>
                  )}
                </dd>
              </div>
              <div className="meta-item">
                <dt>Reported By</dt>
                <dd>
                  <div className="reporter-info">
                    {problem.reportedBy?.name && <strong>{problem.reportedBy.name}</strong>}
                    {problem.reportedBy?.email && <span>{problem.reportedBy.email}</span>}
                  </div>
                </dd>
              </div>
              <div className="meta-item">
                <dt>Created Date</dt>
                <dd>{formatDateTime(problem.createdAt)}</dd>
              </div>
              <div className="meta-item">
                <dt>Last Updated</dt>
                <dd>{formatDateTime(problem.updatedAt)}</dd>
              </div>
            </dl>
          </div>

          {!isSupport && problem.status !== 'Pending' && (
            <div className="info-note">
              This problem is currently <strong>{problem.status}</strong>, so
              details can no longer be edited or deleted. Contact IT support if
              you need changes.
            </div>
          )}
        </aside>
      </div>

      {/* Lightbox */}
      <Lightbox
        photo={lightboxPhoto}
        label={lightboxLabel}
        onClose={() => setLightboxPhoto(null)}
      />

      <ConfirmModal
        open={confirmDeleteOpen}
        title="Delete IT Problem"
        message={`Are you sure you want to permanently delete ${problem.problemId} ("${problem.title}")? This action cannot be undone.`}
        confirmText="Delete Problem"
        danger
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setConfirmDeleteOpen(false)}
      />
    </div>
  );
};

export default ProblemDetailsPage;
