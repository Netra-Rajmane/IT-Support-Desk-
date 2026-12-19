import { useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { createProblem } from '../api/problemApi';
import { useAuth } from '../context/AuthContext';
import { CATEGORIES } from '../utils/constants';
import { ArrowLeftIcon } from '../components/Icons';

const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

const CreateProblemPage = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const fileInputRef = useRef(null);

  const [form, setForm] = useState({
    title: '',
    category: 'Hardware',
    description: '',
  });
  const [errors, setErrors] = useState({});
  const [apiError, setApiError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Before-photo state
  const [photoFile, setPhotoFile] = useState(null);
  const [photoPreview, setPhotoPreview] = useState('');
  const [photoError, setPhotoError] = useState('');

  const validate = () => {
    const next = {};
    const title = form.title.trim();
    const description = form.description.trim();

    if (!title || title.length < 5) {
      next.title = 'Problem title must be at least 5 characters.';
    } else if (title.length > 120) {
      next.title = 'Problem title cannot exceed 120 characters.';
    }

    if (!CATEGORIES.includes(form.category)) {
      next.category = 'Please choose a valid category.';
    }

    if (!description || description.length < 10) {
      next.description = 'Description must be at least 10 characters.';
    } else if (description.length > 2000) {
      next.description = 'Description cannot exceed 2000 characters.';
    }

    return next;
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: '' }));
    if (apiError) setApiError('');
  };

  const handlePhotoChange = (e) => {
    const file = e.target.files?.[0];
    setPhotoError('');

    if (!file) {
      setPhotoFile(null);
      setPhotoPreview('');
      return;
    }

    if (!ALLOWED_TYPES.includes(file.type)) {
      setPhotoError('Only JPG, JPEG, PNG and WEBP images are allowed.');
      setPhotoFile(null);
      setPhotoPreview('');
      e.target.value = '';
      return;
    }

    if (file.size > MAX_SIZE_BYTES) {
      setPhotoError('Image must be 5 MB or smaller.');
      setPhotoFile(null);
      setPhotoPreview('');
      e.target.value = '';
      return;
    }

    setPhotoFile(file);
    setPhotoPreview(URL.createObjectURL(file));
  };

  const removePhoto = () => {
    setPhotoFile(null);
    setPhotoPreview('');
    setPhotoError('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const validationErrors = validate();
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setSubmitting(true);
    setApiError('');

    try {
      // Single request: the before photo travels WITH the creation payload
      // and is stored into the beforePhoto field server-side.
      const data = await createProblem(
        {
          title: form.title.trim(),
          category: form.category,
          description: form.description.trim(),
        },
        photoFile || undefined
      );

      const newProblem = data.problem;

      navigate(`/problems/${newProblem._id}`, {
        state: {
          flashMessage: `Problem ${newProblem.problemId} submitted successfully${photoFile ? ' with before photo' : ''}.`,
        },
      });
    } catch (err) {
      const serverErrors = err.response?.data?.errors;
      if (serverErrors) setErrors(serverErrors);
      setApiError(err.response?.data?.message || 'Unable to submit problem report.');
      // Keep the selected photo in state so the employee can retry the
      // submission without re-choosing the file.
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="page-container page-narrow">
      <Link to="/" className="back-link">
        <ArrowLeftIcon size={16} />
        <span>Back to Dashboard</span>
      </Link>

      <div className="page-header">
        <div>
          <h1 className="page-title">Report an IT Problem</h1>
          <p className="page-subtitle">
            Provide clear details so IT support can diagnose and resolve your
            issue quickly.
          </p>
        </div>
      </div>

      <div className="card card-padded">
        <div className="form-auto-meta">
          <div>
            <span className="meta-label">Reported By</span>
            <span className="meta-value">{user?.name}</span>
          </div>
          <div>
            <span className="meta-label">Initial Status</span>
            <span className="meta-value">Pending</span>
          </div>
          <div>
            <span className="meta-label">Priority</span>
            <span className="meta-value">Unassigned</span>
          </div>
          <div>
            <span className="meta-label">Problem ID</span>
            <span className="meta-value">Assigned automatically</span>
          </div>
        </div>

        {apiError && (
          <div className="alert alert-error" role="alert">
            {apiError}
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate className="form-stack">
          <div className="form-group">
            <label htmlFor="title">
              Problem Title <span className="required">*</span>
            </label>
            <input
              id="title"
              name="title"
              type="text"
              className={`form-control ${errors.title ? 'input-error' : ''}`}
              placeholder="e.g., Office Wi-Fi keeps disconnecting on laptop"
              value={form.title}
              onChange={handleChange}
              maxLength={120}
            />
            {errors.title && <span className="field-error">{errors.title}</span>}
          </div>

          <div className="form-group">
            <label htmlFor="category">
              Category <span className="required">*</span>
            </label>
            <select
              id="category"
              name="category"
              className={`form-control ${errors.category ? 'input-error' : ''}`}
              value={form.category}
              onChange={handleChange}
            >
              {CATEGORIES.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </select>
            {errors.category ? (
              <span className="field-error">{errors.category}</span>
            ) : (
              <span className="field-hint">
                Priority is set to Unassigned and assigned by IT Support Staff after review.
              </span>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="description">
              Description <span className="required">*</span>
            </label>
            <textarea
              id="description"
              name="description"
              rows={6}
              className={`form-control ${errors.description ? 'input-error' : ''}`}
              placeholder="Describe what happened, any error messages you saw, and what you were doing when the issue occurred."
              value={form.description}
              onChange={handleChange}
              maxLength={2000}
            />
            <div className="field-hint-row">
              {errors.description ? (
                <span className="field-error">{errors.description}</span>
              ) : (
                <span className="field-hint">
                  Minimum 10 characters. Include location or device details if relevant.
                </span>
              )}
              <span className="char-counter">{form.description.length}/2000</span>
            </div>
          </div>

          {/* ── Before Photo Upload (Optional) ── */}
          <div className="form-group">
            <label htmlFor="before-photo">
              Upload Before Photo (Optional)
            </label>
            <span className="field-hint" style={{ marginBottom: 6 }}>
              Attach a photo showing the issue. It is submitted together with this report.
              JPG, JPEG, PNG or WEBP · max 5 MB.
            </span>

            {!photoPreview ? (
              <div
                className="photo-upload-zone"
                role="button"
                tabIndex={0}
                aria-label="Choose a before photo"
                onClick={() => fileInputRef.current?.click()}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    fileInputRef.current?.click();
                  }
                }}
              >
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none"
                  stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"
                  strokeLinejoin="round" aria-hidden="true">
                  <rect x="3" y="3" width="18" height="18" rx="2" />
                  <circle cx="8.5" cy="8.5" r="1.5" />
                  <polyline points="21 15 16 10 5 21" />
                </svg>
                <span className="photo-upload-zone-text">
                  Click to choose a photo
                </span>
                <span className="photo-upload-zone-hint">
                  JPG, JPEG, PNG, WEBP · up to 5 MB
                </span>
              </div>
            ) : (
              <div className="photo-preview-container">
                <img
                  src={photoPreview}
                  alt="Before photo preview"
                  className="photo-preview-img"
                />
                <div className="photo-preview-meta">
                  <span className="photo-preview-name">{photoFile.name}</span>
                  <span className="photo-preview-size">
                    {(photoFile.size / 1024 / 1024).toFixed(2)} MB
                  </span>
                </div>
                <button
                  type="button"
                  className="btn btn-danger-outline btn-sm"
                  onClick={removePhoto}
                >
                  Remove Photo
                </button>
                <span className="field-hint">
                  You can remove this photo or choose a different one before submitting.
                </span>
              </div>
            )}

            {/* Real file input — sibling of the zone, never nested in a label.
                Opened explicitly via ref.click() when the zone is clicked. */}
            <input
              ref={fileInputRef}
              id="before-photo"
              type="file"
              name="photo"
              accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
              className="photo-input-hidden"
              onChange={handlePhotoChange}
            />

            {photoError && (
              <span className="field-error">{photoError}</span>
            )}
          </div>

          <div className="form-actions">
            <Link to="/" className="btn btn-secondary">
              Cancel
            </Link>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={submitting}
            >
              {submitting ? 'Submitting...' : 'Submit Problem'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CreateProblemPage;
