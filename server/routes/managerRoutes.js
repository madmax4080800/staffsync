const express = require('express');
const { body, param } = require('express-validator');
const {
  listManagers,
  getMyTeam,
  createManager,
  updateManager,
  manageTeamMember,
  deleteManager,
} = require('../controllers/managerController');
const { verifyToken, authorizeRoles } = require('../middleware/auth');
const { handleValidationErrors } = require('../middleware/validate');

const router = express.Router();

router.use(verifyToken);

router.get('/team', authorizeRoles('manager'), getMyTeam);
router.get('/', authorizeRoles('hr'), listManagers);

router.post(
  '/',
  authorizeRoles('hr'),
  [
    body('name').trim().isLength({ min: 2, max: 100 }).withMessage('Name is required.'),
    body('email').isEmail().normalizeEmail().withMessage('Valid email is required.'),
    body('password').optional().isLength({ min: 6 }).withMessage('Password min 6 chars.'),
    body('department').trim().notEmpty().withMessage('Department is required.'),
    body('teamMembers').optional().isArray(),
    handleValidationErrors,
  ],
  createManager
);

router.put(
  '/:id',
  authorizeRoles('hr'),
  [
    param('id').isMongoId().withMessage('Invalid manager ID.'),
    body('email').optional().isEmail().normalizeEmail(),
    body('department').optional().trim().notEmpty(),
    body('isActive').optional().isBoolean(),
    body('teamMembers').optional().isArray(),
    handleValidationErrors,
  ],
  updateManager
);

router.patch(
  '/:id/team',
  authorizeRoles('manager', 'hr'),
  [
    param('id').isMongoId().withMessage('Invalid manager ID.'),
    body('employeeId').isMongoId().withMessage('Valid employeeId is required.'),
    body('action').isIn(['add', 'remove']).withMessage('Action must be add or remove.'),
    handleValidationErrors,
  ],
  manageTeamMember
);

router.delete(
  '/:id',
  authorizeRoles('hr'),
  [param('id').isMongoId().withMessage('Invalid manager ID.'), handleValidationErrors],
  deleteManager
);

module.exports = router;
