const express = require('express');
const {
  approveManagerRequest,
  getAdminDashboard,
  markAllNotificationsRead,
  markNotificationRead,
  rejectManagerRequest,
  updateManagerAccess,
} = require('../controllers/adminController');
const {
  authenticateToken,
  authorizeRoles,
} = require('../middleware/authMiddleware');

const router = express.Router();

router.use(authenticateToken, authorizeRoles('ADMIN'));

router.get('/dashboard', getAdminDashboard);
router.post('/requests/:requestId/approve', approveManagerRequest);
router.post('/requests/:requestId/reject', rejectManagerRequest);
router.patch('/managers/:userId/access', updateManagerAccess);
router.patch('/notifications/read-all', markAllNotificationsRead);
router.patch('/notifications/:id/read', markNotificationRead);

module.exports = router;
