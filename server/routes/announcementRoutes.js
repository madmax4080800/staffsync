const express = require('express');
const { body, param } = require('express-validator');
const {
  listAnnouncements,
  createAnnouncement,
  updateAnnouncement,
  deleteAnnouncement,
} = require('../controllers/announcementController');
const { verifyToken, authorizeRoles } = require('../middleware/auth');
const { handleValidationErrors } = require('../middleware/validate');

const router = express.Router();

router.use(verifyToken);

router.get('/', listAnnouncements);

router.post(
  '/',
  authorizeRoles('hr'),
  [
    body('title').trim().isLength({ min: 3, max: 160 }).withMessage('Title must be 3–160 chars.'),
    body('content')
      .trim()
      .isLength({ min: 5, max: 3000 })
      .withMessage('Content must be 5–3000 chars.'),
    body('targetRole')
      .optional()
      .isIn(['all', 'employee', 'manager'])
      .withMessage('Invalid target role.'),
    handleValidationErrors,
  ],
  createAnnouncement
);

router.put(
  '/:id',
  authorizeRoles('hr'),
  [
    param('id').isMongoId().withMessage('Invalid announcement ID.'),
    body('title').optional().trim().isLength({ min: 3, max: 160 }),
    body('content').optional().trim().isLength({ min: 5, max: 3000 }),
    body('targetRole').optional().isIn(['all', 'employee', 'manager']),
    handleValidationErrors,
  ],
  updateAnnouncement
);

router.delete(
  '/:id',
  authorizeRoles('hr'),
  [param('id').isMongoId().withMessage('Invalid announcement ID.'), handleValidationErrors],
  deleteAnnouncement
);

module.exports = router;
