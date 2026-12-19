const express = require('express');
const {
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
} = require('../controllers/problemController');
const { protect, authorize } = require('../middleware/authMiddleware');
const { uploadBefore, uploadAfter, handleUploadError } = require('../middleware/uploadMiddleware');
const { ROLES } = require('../utils/constants');

const router = express.Router();

router.use(protect);

router.get('/stats', getProblemStats);
router.route('/').get(getProblems);
// Creation accepts either JSON or multipart/form-data. When a photo is
// attached it is validated by the same before-photo multer instance used by
// the dedicated before endpoint, then stored into beforePhoto atomically.
router.post(
  '/',
  uploadBefore.single('photo'),
  handleUploadError,
  createProblem
);
router
  .route('/:id')
  .get(getProblemById)
  .put(updateProblem)
  .delete(deleteProblem);

router.patch('/:id/status',     authorize(ROLES.SUPPORT), updateProblemStatus);
router.patch('/:id/priority',   authorize(ROLES.SUPPORT), updateProblemPriority);
router.patch('/:id/resolution', authorize(ROLES.SUPPORT), updateResolutionNotes);

// Photo upload routes — multer middleware runs first, then handleUploadError, then controller
router.post(
  '/:id/photos/before',
  uploadBefore.single('photo'),
  handleUploadError,
  uploadBeforePhoto
);

router.post(
  '/:id/photos/after',
  authorize(ROLES.SUPPORT),
  uploadAfter.single('photo'),
  handleUploadError,
  uploadAfterPhoto
);

// Authenticated photo delivery — before/after image streaming is scoped to
// the ticket and allowed only for viewers who may see that ticket.
router.get('/:id/photos/:kind', getProblemPhoto);

module.exports = router;
