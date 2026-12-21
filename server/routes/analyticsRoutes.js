const express = require('express');
const { getAnalyticsOverview } = require('../controllers/analyticsController');
const { verifyToken, authorizeRoles } = require('../middleware/auth');

const router = express.Router();

router.get('/overview', verifyToken, authorizeRoles('hr'), getAnalyticsOverview);

module.exports = router;
