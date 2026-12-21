const {
  Employee,
  Manager,
  Attendance,
  Leave,
  Announcement,
  Training,
  User,
} = require('../models');

/**
 * GET /api/analytics/overview (HR only)
 * Uses MongoDB Aggregation Pipelines for headcount by department, attendance rate, and leave breakdown.
 */
const getAnalyticsOverview = async (req, res, next) => {
  try {
    const [
      totalEmployees,
      totalManagers,
      activeUsers,
      totalAnnouncements,
      totalTrainings,
      headcountByDepartment,
      attendanceSummary,
      leaveBreakdownByType,
      leaveBreakdownByStatus,
      recentAttendanceTrend,
    ] = await Promise.all([
      Employee.countDocuments(),
      Manager.countDocuments(),
      User.countDocuments({ isActive: true }),
      Announcement.countDocuments(),
      Training.countDocuments(),

      // 1. Headcount & average performance score by department
      Employee.aggregate([
        {
          $group: {
            _id: '$department',
            count: { $sum: 1 },
            avgPerformance: { $avg: '$performanceScore' },
          },
        },
        {
          $project: {
            _id: 0,
            department: '$_id',
            count: 1,
            avgPerformance: { $round: ['$avgPerformance', 1] },
          },
        },
        { $sort: { count: -1, department: 1 } },
      ]),

      // 2. Overall attendance breakdown & rate
      Attendance.aggregate([
        {
          $group: {
            _id: '$status',
            count: { $sum: 1 },
          },
        },
        {
          $project: {
            _id: 0,
            status: '$_id',
            count: 1,
          },
        },
      ]),

      // 3. Leave breakdown by type
      Leave.aggregate([
        {
          $group: {
            _id: '$leaveType',
            count: { $sum: 1 },
          },
        },
        {
          $project: {
            _id: 0,
            leaveType: '$_id',
            count: 1,
          },
        },
        { $sort: { count: -1 } },
      ]),

      // 4. Leave breakdown by status
      Leave.aggregate([
        {
          $group: {
            _id: '$status',
            count: { $sum: 1 },
          },
        },
        {
          $project: {
            _id: 0,
            status: '$_id',
            count: 1,
          },
        },
      ]),

      // 5. Recent attendance trend by date (last 14 dates recorded)
      Attendance.aggregate([
        {
          $group: {
            _id: '$date',
            present: {
              $sum: { $cond: [{ $eq: ['$status', 'present'] }, 1, 0] },
            },
            halfDay: {
              $sum: { $cond: [{ $eq: ['$status', 'half-day'] }, 1, 0] },
            },
            absent: {
              $sum: { $cond: [{ $eq: ['$status', 'absent'] }, 1, 0] },
            },
            total: { $sum: 1 },
          },
        },
        { $sort: { _id: -1 } },
        { $limit: 14 },
        { $sort: { _id: 1 } },
        {
          $project: {
            _id: 0,
            date: '$_id',
            present: 1,
            halfDay: 1,
            absent: 1,
            total: 1,
          },
        },
      ]),
    ]);

    const attendanceMap = { present: 0, 'half-day': 0, absent: 0 };
    attendanceSummary.forEach((item) => {
      attendanceMap[item.status] = item.count;
    });
    const totalAttendanceRecords =
      attendanceMap.present + attendanceMap['half-day'] + attendanceMap.absent;
    const weightedPresent = attendanceMap.present + attendanceMap['half-day'] * 0.5;
    const attendanceRate =
      totalAttendanceRecords > 0
        ? Number(((weightedPresent / totalAttendanceRecords) * 100).toFixed(1))
        : 0;

    const leaveStatusMap = { pending: 0, approved: 0, rejected: 0 };
    leaveBreakdownByStatus.forEach((item) => {
      leaveStatusMap[item.status] = item.count;
    });

    res.status(200).json({
      success: true,
      data: {
        summary: {
          totalEmployees,
          totalManagers,
          activeUsers,
          totalAnnouncements,
          totalTrainings,
          attendanceRate,
          totalAttendanceRecords,
          pendingLeaves: leaveStatusMap.pending,
          approvedLeaves: leaveStatusMap.approved,
          rejectedLeaves: leaveStatusMap.rejected,
        },
        headcountByDepartment,
        attendanceBreakdown: attendanceMap,
        leaveBreakdown: {
          byType: leaveBreakdownByType,
          byStatus: leaveStatusMap,
        },
        recentAttendanceTrend,
      },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { getAnalyticsOverview };
