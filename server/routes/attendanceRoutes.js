const express = require('express');
const { body } = require('express-validator');
const {
  checkIn,
  checkOut,
  getTodayStatus,
  getMyAttendance,
  getTeamAttendance,
  getAllAttendance,
  upsertAttendance,
} = require('../controllers/attendanceController');
const { verifyToken, authorizeRoles } = require('../middleware/auth');
const { handleValidationErrors } = require('../middleware/validate');

const router = express.Router();

router.use(verifyToken);

router.post('/check-in', authorizeRoles('employee'), checkIn);
router.post('/check-out', authorizeRoles('employee'), checkOut);
router.get('/today', authorizeRoles('employee'), getTodayStatus);
router.get('/my', authorizeRoles('employee'), getMyAttendance);
router.get('/team', authorizeRoles('manager'), getTeamAttendance);
router.get('/', authorizeRoles('hr'), getAllAttendance);

router.post(
  '/',
  authorizeRoles('hr'),
  [
    body('employeeId').isMongoId().withMessage('Valid employeeId is required.'),
    body('date')
      .matches(/^\d{4}-\d{2}-\d{2}$/)
      .withMessage('Date must be in YYYY-MM-DD format.'),
    body('status')
      .isIn(['present', 'absent', 'half-day'])
      .withMessage('Status must be present, absent, or half-day.'),
    handleValidationErrors,
  ],
  upsertAttendance
);

module.exports = router;
