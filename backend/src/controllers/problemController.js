const path = require('path');
const fs = require('fs');
const mongoose = require('mongoose');
const Problem = require('../models/Problem');
const {
  ROLES,
  CATEGORIES,
  ASSIGNABLE_PRIORITIES,
  PRIORITIES,
  STATUSES,
} = require('../utils/constants');
const { BEFORE_DIR, AFTER_DIR } = require('../middleware/uploadMiddleware');

const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const validateProblemFields = (
  { title, category, description, priority },
  { partial = false, validatePriority = false } = {}
) => {
  const errors = {};

  if (!partial || title !== undefined) {
    const cleanTitle = typeof title === 'string' ? title.trim() : '';
    if (!cleanTitle || cleanTitle.length < 5) {
      errors.title = 'Problem title must be at least 5 characters long.';
    } else if (cleanTitle.length > 120) {
      errors.title = 'Problem title cannot exceed 120 characters.';
    }
  }

  if (!partial || category !== undefined) {
    if (!category || !CATEGORIES.includes(category)) {
      errors.category = `Category must be one of: ${CATEGORIES.join(', ')}.`;
    }
  }

  if (!partial || description !== undefined) {
    const cleanDesc = typeof description === 'string' ? description.trim() : '';
    if (!cleanDesc || cleanDesc.length < 10) {
      errors.description = 'Description must be at least 10 characters long.';
    } else if (cleanDesc.length > 2000) {
      errors.description = 'Description cannot exceed 2000 characters.';
    }
  }

  if (validatePriority && priority !== undefined) {
    if (!ASSIGNABLE_PRIORITIES.includes(priority)) {
      errors.priority = `Priority must be one of: ${ASSIGNABLE_PRIORITIES.join(', ')}.`;
    }
  }

  return errors;
};

const getStatsForUser = async (user) => {
  const matchStage = user.role === ROLES.SUPPORT ? {} : { reportedBy: user._id };

  const grouped = await Problem.aggregate([
    { $match: matchStage },
    {
      $group: {
        _id: '$status',
        count: { $sum: 1 },
      },
    },
  ]);

  const stats = {
    total: 0,
    pending: 0,
    inProgress: 0,
    completed: 0,
  };

  for (const row of grouped) {
    stats.total += row.count;
    if (row._id === 'Pending') stats.pending = row.count;
    if (row._id === 'In Progress') stats.inProgress = row.count;
    if (row._id === 'Completed') stats.completed = row.count;
  }

  return stats;
};

const canViewProblem = (problem, user) => {
  if (user.role === ROLES.SUPPORT) return true;
  const ownerId = problem.reportedBy?._id
    ? problem.reportedBy._id.toString()
    : problem.reportedBy.toString();
  return ownerId === user._id.toString();
};

const findValidProblem = async (id, res) => {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    res.status(400).json({ message: 'Invalid problem ID format.' });
    return null;
  }

  const problem = await Problem.findById(id)
    .populate('reportedBy', 'name email role')
    .populate('beforePhoto.uploadedBy', 'name email role')
    .populate('afterPhoto.uploadedBy', 'name email role');

  if (!problem) {
    res.status(404).json({ message: 'Problem not found.' });
    return null;
  }

  return problem;
};

// @desc    Create a new IT problem (optionally with a before photo)
// @route   POST /api/problems
// @access  Private (Employee & Support)
//          Accepts JSON, or multipart/form-data with a "photo" field.
//          The photo is stored in beforePhoto in the same request.
const createProblem = async (req, res, next) => {
  try {
    const { title, category, description } = req.body;
    const errors = validateProblemFields(
      { title, category, description },
      { partial: false, validatePriority: false }
    );

    if (Object.keys(errors).length > 0) {
      // Discard the uploaded file if validation failed
      if (req.file) fs.unlink(req.file.path, () => {});
      return res.status(400).json({ message: 'Please fix the validation errors.', errors });
    }

    // Priority is always initialized as 'Unassigned' on creation.
    // Only IT Support Staff can assign or change problem priority later.
    const problem = await Problem.create({
      title: title.trim(),
      category,
      description: description.trim(),
      priority: 'Unassigned',
      status: 'Pending',
      reportedBy: req.user._id,
      resolutionNotes: '',
    });

    // Before photo travels with the creation request — never accepted as a
    // plain JSON field, only through the multer-validated file. The stored
    // url points at the ticket-scoped authenticated delivery endpoint,
    // which is only reachable for viewers allowed to see this ticket.
    if (req.file) {
      problem.beforePhoto = {
        filename: req.file.filename,
        url: `/api/problems/${problem._id}/photos/before`,
        uploadedBy: req.user._id,
        uploadedAt: new Date(),
      };
      await problem.save();
    }

    await problem.populate('reportedBy', 'name email role');
    await problem.populate('beforePhoto.uploadedBy', 'name email role');
    await problem.populate('afterPhoto.uploadedBy', 'name email role');

    return res.status(201).json({
      message: req.file
        ? 'Problem reported successfully with before photo.'
        : 'Problem reported successfully.',
      problem,
    });
  } catch (error) {
    if (req.file) fs.unlink(req.file.path, () => {});
    return next(error);
  }
};

// @desc    Get dashboard statistics scoped by role
// @route   GET /api/problems/stats
// @access  Private
const getProblemStats = async (req, res, next) => {
  try {
    const stats = await getStatsForUser(req.user);
    return res.status(200).json({ stats });
  } catch (error) {
    return next(error);
  }
};

// @desc    Get problems based on role with search & filters (newest first)
// @route   GET /api/problems
// @access  Private
const getProblems = async (req, res, next) => {
  try {
    const filter = {};

    if (req.user.role !== ROLES.SUPPORT) {
      filter.reportedBy = req.user._id;
    }

    const { search, category, priority, status } = req.query;

    if (typeof search === 'string' && search.trim() !== '') {
      filter.title = { $regex: escapeRegex(search.trim()), $options: 'i' };
    }

    if (typeof category === 'string' && category.trim() !== '') {
      if (!CATEGORIES.includes(category)) {
        return res.status(400).json({ message: 'Invalid category filter.' });
      }
      filter.category = category;
    }

    if (typeof priority === 'string' && priority.trim() !== '') {
      if (!PRIORITIES.includes(priority)) {
        return res.status(400).json({ message: 'Invalid priority filter.' });
      }
      filter.priority = priority;
    }

    if (typeof status === 'string' && status.trim() !== '') {
      if (!STATUSES.includes(status)) {
        return res.status(400).json({ message: 'Invalid status filter.' });
      }
      filter.status = status;
    }

    const [problems, stats] = await Promise.all([
      Problem.find(filter)
        .populate('reportedBy', 'name email role')
        .populate('beforePhoto.uploadedBy', 'name email role')
        .populate('afterPhoto.uploadedBy', 'name email role')
        .sort({ createdAt: -1 }),
      getStatsForUser(req.user),
    ]);

    return res.status(200).json({
      count: problems.length,
      stats,
      problems,
    });
  } catch (error) {
    return next(error);
  }
};

// @desc    Get single problem details
// @route   GET /api/problems/:id
// @access  Private (Owner or Support)
const getProblemById = async (req, res, next) => {
  try {
    const problem = await findValidProblem(req.params.id, res);
    if (!problem) return undefined;

    if (!canViewProblem(problem, req.user)) {
      return res.status(403).json({
        message: 'Forbidden. You can only view problems you reported.',
      });
    }

    return res.status(200).json({ problem });
  } catch (error) {
    return next(error);
  }
};

// @desc    Update problem details (title, category, description, priority)
// @route   PUT /api/problems/:id
// @access  Private (Owner while Pending, or Support)
const updateProblem = async (req, res, next) => {
  try {
    const problem = await findValidProblem(req.params.id, res);
    if (!problem) return undefined;

    const isSupport = req.user.role === ROLES.SUPPORT;
    const isOwner = problem.reportedBy._id.toString() === req.user._id.toString();

    if (!isSupport && !isOwner) {
      return res.status(403).json({
        message: 'Forbidden. You do not have permission to edit this problem.',
      });
    }

    if (!isSupport && problem.status !== 'Pending') {
      return res.status(403).json({
        message: 'You can only edit a problem while its status is Pending.',
      });
    }

    const { title, category, description, priority } = req.body;

    if (!isSupport && priority !== undefined) {
      return res.status(403).json({
        message: 'Forbidden. Only IT Support Staff can assign or change problem priority.',
      });
    }

    const errors = validateProblemFields(
      { title, category, description, priority },
      { partial: true, validatePriority: isSupport }
    );

    if (Object.keys(errors).length > 0) {
      return res.status(400).json({ message: 'Please fix the validation errors.', errors });
    }

    if (title !== undefined) problem.title = title.trim();
    if (category !== undefined) problem.category = category;
    if (description !== undefined) problem.description = description.trim();
    if (isSupport && priority !== undefined) problem.priority = priority;

    await problem.save();
    await problem.populate('reportedBy', 'name email role');

    return res.status(200).json({
      message: 'Problem updated successfully.',
      problem,
    });
  } catch (error) {
    return next(error);
  }
};

// @desc    Update problem status (and optional resolution notes)
// @route   PATCH /api/problems/:id/status
// @access  Private (Support only)
const updateProblemStatus = async (req, res, next) => {
  try {
    const problem = await findValidProblem(req.params.id, res);
    if (!problem) return undefined;

    const { status, priority, resolutionNotes } = req.body;

    if (!status || !STATUSES.includes(status)) {
      return res.status(400).json({
        message: `Status must be one of: ${STATUSES.join(', ')}.`,
        errors: { status: 'Please select a valid status.' },
      });
    }

    // Require an after photo before a ticket can be marked Completed
    if (status === 'Completed' && !problem.afterPhoto) {
      return res.status(400).json({
        message: 'An after photo must be uploaded before marking this problem as Completed.',
        errors: { status: 'Upload an after photo first to prove the issue was resolved.' },
      });
    }

    if (priority !== undefined) {
      if (!ASSIGNABLE_PRIORITIES.includes(priority)) {
        return res.status(400).json({
          message: `Priority must be one of: ${ASSIGNABLE_PRIORITIES.join(', ')}.`,
          errors: {
            priority: `Please select a valid priority (${ASSIGNABLE_PRIORITIES.join(', ')}).`,
          },
        });
      }
      problem.priority = priority;
    }

    problem.status = status;

    if (resolutionNotes !== undefined) {
      if (typeof resolutionNotes !== 'string') {
        return res.status(400).json({ message: 'Resolution notes must be text.' });
      }
      const trimmedNotes = resolutionNotes.trim();
      if (trimmedNotes.length > 2000) {
        return res.status(400).json({
          message: 'Resolution notes cannot exceed 2000 characters.',
        });
      }
      problem.resolutionNotes = trimmedNotes;
    }

    await problem.save();
    await problem.populate('reportedBy', 'name email role');

    return res.status(200).json({
      message: `Problem status updated to ${status}.`,
      problem,
    });
  } catch (error) {
    return next(error);
  }
};

// @desc    Assign or update problem priority
// @route   PATCH /api/problems/:id/priority
// @access  Private (Support only)
const updateProblemPriority = async (req, res, next) => {
  try {
    const problem = await findValidProblem(req.params.id, res);
    if (!problem) return undefined;

    const { priority } = req.body;

    if (!priority || !ASSIGNABLE_PRIORITIES.includes(priority)) {
      return res.status(400).json({
        message: `Priority must be one of: ${ASSIGNABLE_PRIORITIES.join(', ')}.`,
        errors: {
          priority: `Please select a valid priority (${ASSIGNABLE_PRIORITIES.join(', ')}).`,
        },
      });
    }

    problem.priority = priority;
    await problem.save();
    await problem.populate('reportedBy', 'name email role');

    return res.status(200).json({
      message: `Problem priority updated to ${priority}.`,
      problem,
    });
  } catch (error) {
    return next(error);
  }
};

// @desc    Add or update resolution notes
// @route   PATCH /api/problems/:id/resolution
// @access  Private (Support only)
const updateResolutionNotes = async (req, res, next) => {
  try {
    const problem = await findValidProblem(req.params.id, res);
    if (!problem) return undefined;

    const notes = typeof req.body.resolutionNotes === 'string'
      ? req.body.resolutionNotes.trim()
      : '';

    if (!notes) {
      return res.status(400).json({
        message: 'Resolution notes cannot be empty.',
        errors: { resolutionNotes: 'Please enter resolution notes.' },
      });
    }

    if (notes.length > 2000) {
      return res.status(400).json({
        message: 'Resolution notes cannot exceed 2000 characters.',
        errors: { resolutionNotes: 'Resolution notes cannot exceed 2000 characters.' },
      });
    }

    problem.resolutionNotes = notes;
    await problem.save();
    await problem.populate('reportedBy', 'name email role');

    return res.status(200).json({
      message: 'Resolution notes saved successfully.',
      problem,
    });
  } catch (error) {
    return next(error);
  }
};

// @desc    Delete a problem
// @route   DELETE /api/problems/:id
// @access  Private (Owner while Pending, or Support)
const deleteProblem = async (req, res, next) => {
  try {
    const problem = await findValidProblem(req.params.id, res);
    if (!problem) return undefined;

    const isSupport = req.user.role === ROLES.SUPPORT;
    const isOwner = problem.reportedBy._id.toString() === req.user._id.toString();

    if (!isSupport && !isOwner) {
      return res.status(403).json({
        message: 'Forbidden. You do not have permission to delete this problem.',
      });
    }

    if (!isSupport && problem.status !== 'Pending') {
      return res.status(403).json({
        message: 'You can only delete a problem while its status is Pending.',
      });
    }

    await problem.deleteOne();

    return res.status(200).json({
      message: 'Problem deleted successfully.',
    });
  } catch (error) {
    return next(error);
  }
};

// Photo delivery helpers — uploaded files are NEVER served by a public
// static route. They are streamed only after JWT auth and a per-ticket
// authorization check (Support: any ticket; Employee: own tickets only).

const PHOTO_FILENAME_PATTERN = /^[0-9]+-[0-9]+\.(jpg|jpeg|png|webp)$/;
const PHOTO_CONTENT_TYPES = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
};
const PHOTO_DIRS = { before: BEFORE_DIR, after: AFTER_DIR };
const PHOTO_FIELDS = { before: 'beforePhoto', after: 'afterPhoto' };

const sendStoredPhoto = (problem, kind, res) => {
  const photo = problem[PHOTO_FIELDS[kind]];
  const dir = PHOTO_DIRS[kind];
  const filename = photo.filename;

  // Defense in depth: multer-generated names are "<ts>-<rand>.<ext>".
  // Anything else (including traversal payloads) is rejected outright.
  if (!PHOTO_FILENAME_PATTERN.test(filename)) {
    return res.status(400).json({ message: 'Invalid photo file reference.' });
  }

  const filePath = path.join(dir, filename);
  if (!fs.existsSync(filePath)) {
    return res.status(404).json({ message: 'Photo file is missing from storage.' });
  }

  const ext = path.extname(filename).toLowerCase();
  // sendFile resolves the filename against root — never pass an absolute
  // path together with root (Express treats it as root-relative and fails).
  return res.sendFile(filename, {
    root: dir,
    headers: {
      'Content-Type': PHOTO_CONTENT_TYPES[ext] || 'application/octet-stream',
      'Cache-Control': 'private, max-age=3600',
    },
  });
};

// @desc    Stream a problem's before/after photo to an authorized viewer
// @route   GET /api/problems/:id/photos/:kind
// @access  Private (Owner or Support — same visibility as the ticket itself)
const getProblemPhoto = async (req, res, next) => {
  try {
    const { id, kind } = req.params;
    if (!PHOTO_FIELDS[kind]) {
      return res.status(404).json({ message: 'Unknown photo type.' });
    }
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Invalid problem ID format.' });
    }

    const problem = await Problem.findById(id)
      .populate('reportedBy', 'name email role');
    if (!problem) {
      return res.status(404).json({ message: 'Problem not found.' });
    }

    if (!canViewProblem(problem, req.user)) {
      return res.status(403).json({
        message: 'Forbidden. You can only view photos of problems you are allowed to see.',
      });
    }

    if (!problem[PHOTO_FIELDS[kind]]) {
      return res.status(404).json({ message: `No ${kind} photo uploaded for this problem.` });
    }

    return sendStoredPhoto(problem, kind, res);
  } catch (error) {
    return next(error);
  }
};

// @desc    Compatibility delivery for photos stored by earlier versions,
//          whose DB records keep url "/uploads/<folder>/<filename>".
//          Resolves the owning ticket by filename, then applies the same
//          JWT + ticket-visibility authorization as the scoped endpoint.
// @route   GET /uploads/:folder/:filename
// @access  Private
const serveUploadedPhoto = async (req, res, next) => {
  try {
    const { folder, filename } = req.params;

    if (!PHOTO_FIELDS[folder]) {
      return res.status(404).json({ message: 'Unknown photo folder.' });
    }
    if (!PHOTO_FILENAME_PATTERN.test(filename)) {
      return res.status(400).json({ message: 'Invalid photo file reference.' });
    }

    const field = PHOTO_FIELDS[folder];
    const problem = await Problem.findOne({ [`${field}.filename`]: filename })
      .populate('reportedBy', 'name email role');

    if (!problem) {
      return res.status(404).json({ message: 'Photo not found.' });
    }

    if (!canViewProblem(problem, req.user)) {
      return res.status(403).json({
        message: 'Forbidden. You can only view photos of problems you are allowed to see.',
      });
    }

    if (!problem[field]) {
      return res.status(404).json({ message: 'Photo record is missing.' });
    }

    return sendStoredPhoto(problem, folder, res);
  } catch (error) {
    return next(error);
  }
};

// @desc    Upload a "before" photo for a problem (shows the issue)
// @route   POST /api/problems/:id/photos/before
// @access  Private (Owner only — the employee who reported it)
const uploadBeforePhoto = async (req, res, next) => {
  try {
    const problem = await findValidProblem(req.params.id, res);
    if (!problem) return undefined;

    const isOwner =
      problem.reportedBy._id.toString() === req.user._id.toString();

    if (!isOwner) {
      // Delete the uploaded temp file if the user has no permission
      if (req.file) {
        fs.unlink(req.file.path, () => {});
      }
      return res.status(403).json({
        message: 'Forbidden. Only the employee who reported this problem can upload a before photo.',
      });
    }

    // Permanent Before Photo lock: once IT Support moves the ticket past
    // Pending, the employee can no longer upload or replace the evidence.
    // Enforced server-side (403) regardless of what the UI hides.
    if (problem.status !== 'Pending') {
      if (req.file) {
        fs.unlink(req.file.path, () => {});
      }
      return res.status(403).json({
        message: 'Before Photo is locked because support work has started.',
      });
    }

    if (!req.file) {
      return res.status(400).json({ message: 'No image file was provided.' });
    }

    // Remove old before-photo file from disk if replacing.
    // Only the beforePhoto field is written — afterPhoto is never touched here.
    if (problem.beforePhoto?.filename) {
      const oldPath = path.join(BEFORE_DIR, problem.beforePhoto.filename);
      fs.unlink(oldPath, () => {}); // best-effort delete
    }

    problem.beforePhoto = {
      filename: req.file.filename,
      url: `/api/problems/${problem._id}/photos/before`,
      uploadedBy: req.user._id,
      uploadedAt: new Date(),
    };

    await problem.save();
    await problem.populate('reportedBy', 'name email role');
    await problem.populate('beforePhoto.uploadedBy', 'name email role');
    await problem.populate('afterPhoto.uploadedBy', 'name email role');

    return res.status(200).json({
      message: 'Before photo uploaded successfully.',
      problem,
    });
  } catch (error) {
    if (req.file) fs.unlink(req.file.path, () => {});
    return next(error);
  }
};

// @desc    Upload an "after" photo for a problem (shows the fix)
// @route   POST /api/problems/:id/photos/after
// @access  Private (Support only)
const uploadAfterPhoto = async (req, res, next) => {
  try {
    // Defense in depth: the route already runs authorize(ROLES.SUPPORT),
    // but the controller enforces the role again so this handler can
    // never be reached by an employee through any route wiring mistake.
    if (req.user.role !== ROLES.SUPPORT) {
      if (req.file) fs.unlink(req.file.path, () => {});
      return res.status(403).json({
        message: 'Forbidden. Only IT Support Staff can upload an after photo.',
      });
    }

    const problem = await findValidProblem(req.params.id, res);
    if (!problem) return undefined;

    if (!req.file) {
      return res.status(400).json({ message: 'No image file was provided.' });
    }

    // Preserve the employee's before photo reference — only afterPhoto
    // is written by this handler. beforePhoto is left exactly as-is.
    const preservedBeforePhoto = problem.beforePhoto;

    // Remove old after-photo file from disk if replacing
    if (problem.afterPhoto?.filename) {
      const oldPath = path.join(AFTER_DIR, problem.afterPhoto.filename);
      fs.unlink(oldPath, () => {}); // best-effort delete
    }

    problem.afterPhoto = {
      filename: req.file.filename,
      url: `/api/problems/${problem._id}/photos/after`,
      uploadedBy: req.user._id,
      uploadedAt: new Date(),
    };

    problem.beforePhoto = preservedBeforePhoto;

    await problem.save();
    await problem.populate('reportedBy', 'name email role');
    await problem.populate('beforePhoto.uploadedBy', 'name email role');
    await problem.populate('afterPhoto.uploadedBy', 'name email role');

    return res.status(200).json({
      message: 'After photo uploaded successfully.',
      problem,
    });
  } catch (error) {
    if (req.file) fs.unlink(req.file.path, () => {});
    return next(error);
  }
};

module.exports = {
  createProblem,
  getProblemStats,
  getProblems,
  getProblemById,
  updateProblem,
  updateProblemStatus,
  updateProblemPriority,
  updateResolutionNotes,
  deleteProblem,
  uploadBeforePhoto,
  uploadAfterPhoto,
  getProblemPhoto,
  serveUploadedPhoto,
};
