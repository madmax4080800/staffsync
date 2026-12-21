const express = require('express');
const { body, param } = require('express-validator');
const {
  getMyProfile,
  updateMyProfile,
  listEmployees,
  getEmployeeById,
  createEmployee,
  updateEmployee,
  updatePerformanceScore,
  deleteEmployee,
} = require('../controllers/employeeController');
const { verifyToken, authorizeRoles } = require('../middleware/auth');
const { handleValidationErrors } = require('../middleware/validate');

const router = express.Router();

router.use(verifyToken);

router.get('/me', authorizeRoles('employee'), getMyProfile);

router.put(
  '/me',
  [
    body('name').optional().trim().isLength({ min: 2, max: 100 }).withMessage('Invalid name.'),
    body('phone').optional().trim().isLength({ max: 30 }).withMessage('Invalid phone.'),
    body('address').optional().trim().isLength({ max: 250 }).withMessage('Address too long.'),
    handleValidationErrors,
  ],
  updateMyProfile
);

router.get('/', authorizeRoles('hr', 'manager'), listEmployees);

router.get(
  '/:id',
  [param('id').isMongoId().withMessage('Invalid employee ID.'), handleValidationErrors],
  getEmployeeById
);

router.post(
  '/',
  authorizeRoles('hr'),
  [
    body('name').trim().isLength({ min: 2, max: 100 }).withMessage('Name is required.'),
    body('email').isEmail().normalizeEmail().withMessage('Valid email is required.'),
    body('password').optional().isLength({ min: 6 }).withMessage('Password min 6 chars.'),
    body('empCode').trim().notEmpty().withMessage('Employee code is required.'),
    body('department').trim().notEmpty().withMessage('Department is required.'),
    body('designation').trim().notEmpty().withMessage('Designation is required.'),
    body('managerId').optional({ nullable: true, checkFalsy: true }).isMongoId(),
    body('performanceScore').optional().isFloat({ min: 0, max: 100 }),
    handleValidationErrors,
  ],
  createEmployee
);

router.put(
  '/:id',
  authorizeRoles('hr'),
  [
    param('id').isMongoId().withMessage('Invalid employee ID.'),
    body('email').optional().isEmail().normalizeEmail(),
    body('managerId').optional({ nullable: true, checkFalsy: true }).isMongoId(),
    body('performanceScore').optional().isFloat({ min: 0, max: 100 }),
    body('isActive').optional().isBoolean(),
    handleValidationErrors,
  ],
  updateEmployee
);

router.patch(
  '/:id/performance',
  authorizeRoles('manager', 'hr'),
  [
    param('id').isMongoId().withMessage('Invalid employee ID.'),
    body('performanceScore')
      .isFloat({ min: 0, max: 100 })
      .withMessage('Performance score must be between 0 and 100.'),
    handleValidationErrors,
  ],
  updatePerformanceScore
);

router.delete(
  '/:id',
  authorizeRoles('hr'),
  [param('id').isMongoId().withMessage('Invalid employee ID.'), handleValidationErrors],
  deleteEmployee
);

module.exports = router;
