const { Leave, Employee, Manager } = require('../models');
const { parsePagination, buildPaginationMeta } = require('../utils/pagination');
const { createNotification } = require('../utils/notifications');

/**
 * POST /api/leaves (Employee)
 */
const applyLeave = async (req, res, next) => {
  try {
    const { leaveType, startDate, endDate, reason } = req.body;

    const employee = await Employee.findOne({ userId: req.user._id }).populate(
      'managerId',
      'userId'
    );
    if (!employee) {
      return res.status(404).json({
        success: false,
        message: 'Employee profile not found.',
      });
    }

    const start = new Date(startDate);
    const end = new Date(endDate);
    if (end < start) {
      return res.status(400).json({
        success: false,
        message: 'End date cannot be earlier than start date.',
      });
    }

    const leave = await Leave.create({
      employeeId: employee._id,
      managerId: employee.managerId ? employee.managerId._id : null,
      leaveType,
      startDate: start,
      endDate: end,
      reason,
      status: 'pending',
    });

    // Notify assigned manager if present
    if (employee.managerId?.userId) {
      await createNotification({
        recipientId: employee.managerId.userId,
        type: 'leave',
        message: `${req.user.name} applied for ${leaveType} leave (${start.toISOString().slice(0, 10)} to ${end.toISOString().slice(0, 10)}).`,
      });
    }

    const populated = await Leave.findById(leave._id)
      .populate({
        path: 'employeeId',
        select: 'empCode department designation userId',
        populate: { path: 'userId', select: 'name email' },
      })
      .populate('reviewedBy', 'name email role');

    res.status(201).json({
      success: true,
      message: 'Leave application submitted.',
      data: populated,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/leaves/my (Employee)
 */
const getMyLeaves = async (req, res, next) => {
  try {
    const { page, limit, skip } = parsePagination(req.query);
    const { status } = req.query;

    const employee = await Employee.findOne({ userId: req.user._id });
    if (!employee) {
      return res.status(200).json({
        success: true,
        data: [],
        pagination: buildPaginationMeta(0, page, limit),
      });
    }

    const filter = { employeeId: employee._id };
    if (status) filter.status = status;

    const [total, leaves] = await Promise.all([
      Leave.countDocuments(filter),
      Leave.find(filter)
        .populate('reviewedBy', 'name email role')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
    ]);

    res.status(200).json({
      success: true,
      data: leaves,
      pagination: buildPaginationMeta(total, page, limit),
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/leaves/team (Manager)
 */
const getTeamLeaves = async (req, res, next) => {
  try {
    const { page, limit, skip } = parsePagination(req.query);
    const { status } = req.query;

    const manager = await Manager.findOne({ userId: req.user._id });
    if (!manager) {
      return res.status(200).json({
        success: true,
        data: [],
        pagination: buildPaginationMeta(0, page, limit),
      });
    }

    const filter = { managerId: manager._id };
    if (status) filter.status = status;

    const [total, leaves] = await Promise.all([
      Leave.countDocuments(filter),
      Leave.find(filter)
        .populate({
          path: 'employeeId',
          select: 'empCode department designation userId',
          populate: { path: 'userId', select: 'name email' },
        })
        .populate('reviewedBy', 'name email role')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
    ]);

    res.status(200).json({
      success: true,
      data: leaves,
      pagination: buildPaginationMeta(total, page, limit),
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/leaves (HR only)
 */
const getAllLeaves = async (req, res, next) => {
  try {
    const { page, limit, skip } = parsePagination(req.query);
    const { status, leaveType, department } = req.query;

    const filter = {};
    if (status) filter.status = status;
    if (leaveType) filter.leaveType = leaveType;

    if (department) {
      const deptEmps = await Employee.find({
        department: new RegExp(`^${department.trim()}$`, 'i'),
      })
        .select('_id')
        .lean();
      filter.employeeId = { $in: deptEmps.map((e) => e._id) };
    }

    const [total, leaves] = await Promise.all([
      Leave.countDocuments(filter),
      Leave.find(filter)
        .populate({
          path: 'employeeId',
          select: 'empCode department designation userId',
          populate: { path: 'userId', select: 'name email' },
        })
        .populate({
          path: 'managerId',
          select: 'department userId',
          populate: { path: 'userId', select: 'name email' },
        })
        .populate('reviewedBy', 'name email role')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
    ]);

    res.status(200).json({
      success: true,
      data: leaves,
      pagination: buildPaginationMeta(total, page, limit),
    });
  } catch (error) {
    next(error);
  }
};

/**
 * PATCH /api/leaves/:id/review (Manager or HR)
 * Approve or reject a leave request and automatically notify the employee.
 */
const reviewLeave = async (req, res, next) => {
  try {
    const { status } = req.body; // 'approved' | 'rejected'
    const leave = await Leave.findById(req.params.id).populate({
      path: 'employeeId',
      select: 'userId empCode managerId',
    });

    if (!leave) {
      return res.status(404).json({ success: false, message: 'Leave request not found.' });
    }

    if (req.user.role === 'manager') {
      const manager = await Manager.findOne({ userId: req.user._id });
      if (!manager || String(leave.managerId) !== String(manager._id)) {
        return res.status(403).json({
          success: false,
          message: 'You can only review leave requests for your own team.',
        });
      }
    }

    leave.status = status;
    leave.reviewedBy = req.user._id;
    await leave.save();

    // Auto-create notification for the employee
    if (leave.employeeId?.userId) {
      await createNotification({
        recipientId: leave.employeeId.userId,
        type: 'leave',
        message: `Your ${leave.leaveType} leave request (${leave.startDate.toISOString().slice(0, 10)} to ${leave.endDate.toISOString().slice(0, 10)}) was ${status} by ${req.user.name}.`,
      });
    }

    const populated = await Leave.findById(leave._id)
      .populate({
        path: 'employeeId',
        select: 'empCode department designation userId',
        populate: { path: 'userId', select: 'name email' },
      })
      .populate('reviewedBy', 'name email role');

    res.status(200).json({
      success: true,
      message: `Leave request ${status}.`,
      data: populated,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * DELETE /api/leaves/:id
 * Employees can cancel their own pending leave; HR can delete any leave.
 */
const deleteLeave = async (req, res, next) => {
  try {
    const leave = await Leave.findById(req.params.id);
    if (!leave) {
      return res.status(404).json({ success: false, message: 'Leave request not found.' });
    }

    if (req.user.role === 'employee') {
      const employee = await Employee.findOne({ userId: req.user._id });
      if (!employee || String(leave.employeeId) !== String(employee._id)) {
        return res.status(403).json({ success: false, message: 'Forbidden.' });
      }
      if (leave.status !== 'pending') {
        return res.status(400).json({
          success: false,
          message: 'Only pending leave requests can be cancelled.',
        });
      }
    }

    await Leave.findByIdAndDelete(leave._id);
    res.status(200).json({ success: true, message: 'Leave request deleted.' });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  applyLeave,
  getMyLeaves,
  getTeamLeaves,
  getAllLeaves,
  reviewLeave,
  deleteLeave,
};
