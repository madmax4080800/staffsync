const express = require('express');
const { body, param } = require('express-validator');
const {
  listTrainings,
  createTraining,
  updateTraining,
  deleteTraining,
} = require('../controllers/trainingController');
const { verifyToken, authorizeRoles } = require('../middleware/auth');
const { handleValidationErrors } = require('../middleware/validate');

const router = express.Router();

router.use(verifyToken);

router.get('/', listTrainings);

router.post(
  '/',
  authorizeRoles('manager', 'hr'),
  [
    body('title').trim().isLength({ min: 3, max: 160 }).withMessage('Title must be 3–160 chars.'),
    body('description')
      .trim()
      .isLength({ min: 5, max: 2000 })
      .withMessage('Description must be 5–2000 chars.'),
    body('startDate').isISO8601().withMessage('Valid start date is required.'),
    body('endDate').isISO8601().withMessage('Valid end date is required.'),
    body('status').optional().isIn(['upcoming', 'ongoing', 'completed']),
    body('assignedEmployees').optional().isArray(),
    body('managerId').optional({ nullable: true, checkFalsy: true }).isMongoId(),
    handleValidationErrors,
  ],
  createTraining
);

router.put(
  '/:id',
  authorizeRoles('manager', 'hr'),
  [
    param('id').isMongoId().withMessage('Invalid training ID.'),
    body('title').optional().trim().isLength({ min: 3, max: 160 }),
    body('description').optional().trim().isLength({ min: 5, max: 2000 }),
    body('startDate').optional().isISO8601(),
    body('endDate').optional().isISO8601(),
    body('status').optional().isIn(['upcoming', 'ongoing', 'completed']),
    body('assignedEmployees').optional().isArray(),
    handleValidationErrors,
  ],
  updateTraining
);

router.delete(
  '/:id',
  authorizeRoles('manager', 'hr'),
  [param('id').isMongoId().withMessage('Invalid training ID.'), handleValidationErrors],
  deleteTraining
);

module.exports = router;
