const express = require('express');
const { body, param } = require('express-validator');
const {
  applyLeave,
  getMyLeaves,
  getTeamLeaves,
  getAllLeaves,
  reviewLeave,
  deleteLeave,
} = require('../controllers/leaveController');
const { verifyToken, authorizeRoles } = require('../middleware/auth');
const { handleValidationErrors } = require('../middleware/validate');

const router = express.Router();

router.use(verifyToken);

router.post(
  '/',
  authorizeRoles('employee'),
  [
    body('leaveType')
      .isIn(['sick', 'casual', 'paid'])
      .withMessage('Leave type must be sick, casual, or paid.'),
    body('startDate').isISO8601().withMessage('Valid start date is required.'),
    body('endDate').isISO8601().withMessage('Valid end date is required.'),
    body('reason')
      .trim()
      .isLength({ min: 3, max: 500 })
      .withMessage('Reason must be 3–500 characters.'),
    handleValidationErrors,
  ],
  applyLeave
);

router.get('/my', authorizeRoles('employee'), getMyLeaves);
router.get('/team', authorizeRoles('manager'), getTeamLeaves);
router.get('/', authorizeRoles('hr'), getAllLeaves);

router.patch(
  '/:id/review',
  authorizeRoles('manager', 'hr'),
  [
    param('id').isMongoId().withMessage('Invalid leave ID.'),
    body('status')
      .isIn(['approved', 'rejected'])
      .withMessage('Status must be approved or rejected.'),
    handleValidationErrors,
  ],
  reviewLeave
);

router.delete(
  '/:id',
  authorizeRoles('employee', 'hr'),
  [param('id').isMongoId().withMessage('Invalid leave ID.'), handleValidationErrors],
  deleteLeave
);

module.exports = router;
