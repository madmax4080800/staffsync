const { Training, Manager, Employee } = require('../models');
const { parsePagination, buildPaginationMeta } = require('../utils/pagination');
const { createNotification } = require('../utils/notifications');

/**
 * GET /api/trainings
 * Employees see assigned trainings, Managers see their own created trainings, HR sees all.
 */
const listTrainings = async (req, res, next) => {
  try {
    const { page, limit, skip } = parsePagination(req.query);
    const { status } = req.query;

    const filter = {};
    if (status) filter.status = status;

    if (req.user.role === 'employee') {
      const employee = await Employee.findOne({ userId: req.user._id });
      if (!employee) {
        return res.status(200).json({
          success: true,
          data: [],
          pagination: buildPaginationMeta(0, page, limit),
        });
      }
      filter.assignedEmployees = employee._id;
    } else if (req.user.role === 'manager') {
      const manager = await Manager.findOne({ userId: req.user._id });
      if (!manager) {
        return res.status(200).json({
          success: true,
          data: [],
          pagination: buildPaginationMeta(0, page, limit),
        });
      }
      filter.managerId = manager._id;
    }

    const [total, trainings] = await Promise.all([
      Training.countDocuments(filter),
      Training.find(filter)
        .populate({
          path: 'managerId',
          select: 'department userId',
          populate: { path: 'userId', select: 'name email' },
        })
        .populate({
          path: 'assignedEmployees',
          select: 'empCode designation department userId',
          populate: { path: 'userId', select: 'name email' },
        })
        .sort({ startDate: -1 })
        .skip(skip)
        .limit(limit),
    ]);

    res.status(200).json({
      success: true,
      data: trainings,
      pagination: buildPaginationMeta(total, page, limit),
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/trainings (Manager or HR)
 */
const createTraining = async (req, res, next) => {
  try {
    const {
      title,
      description,
      assignedEmployees = [],
      startDate,
      endDate,
      status = 'upcoming',
      managerId: bodyManagerId,
    } = req.body;

    let managerId = bodyManagerId;
    if (req.user.role === 'manager') {
      const manager = await Manager.findOne({ userId: req.user._id });
      if (!manager) {
        return res.status(404).json({ success: false, message: 'Manager profile not found.' });
      }
      managerId = manager._id;
    }

    if (!managerId) {
      return res.status(400).json({
        success: false,
        message: 'A manager must be associated with this training program.',
      });
    }

    if (new Date(endDate) < new Date(startDate)) {
      return res.status(400).json({
        success: false,
        message: 'End date cannot be earlier than start date.',
      });
    }

    const training = await Training.create({
      title,
      description,
      managerId,
      assignedEmployees,
      startDate: new Date(startDate),
      endDate: new Date(endDate),
      status,
    });

    // Notify assigned employees
    if (assignedEmployees.length > 0) {
      const emps = await Employee.find({ _id: { $in: assignedEmployees } })
        .select('userId')
        .lean();
      await Promise.all(
        emps.map((emp) =>
          createNotification({
            recipientId: emp.userId,
            type: 'training',
            message: `You have been assigned to training: "${title}".`,
          })
        )
      );
    }

    const populated = await Training.findById(training._id)
      .populate({
        path: 'managerId',
        select: 'department userId',
        populate: { path: 'userId', select: 'name email' },
      })
      .populate({
        path: 'assignedEmployees',
        select: 'empCode designation department userId',
        populate: { path: 'userId', select: 'name email' },
      });

    res.status(201).json({
      success: true,
      message: 'Training program created.',
      data: populated,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * PUT /api/trainings/:id (Manager owns it, or HR)
 */
const updateTraining = async (req, res, next) => {
  try {
    const training = await Training.findById(req.params.id);
    if (!training) {
      return res.status(404).json({ success: false, message: 'Training not found.' });
    }

    if (req.user.role === 'manager') {
      const manager = await Manager.findOne({ userId: req.user._id });
      if (!manager || String(training.managerId) !== String(manager._id)) {
        return res.status(403).json({
          success: false,
          message: 'You can only update your own training programs.',
        });
      }
    }

    const { title, description, assignedEmployees, startDate, endDate, status } = req.body;

    if (title !== undefined) training.title = title;
    if (description !== undefined) training.description = description;
    if (startDate !== undefined) training.startDate = new Date(startDate);
    if (endDate !== undefined) training.endDate = new Date(endDate);
    if (status !== undefined) training.status = status;

    if (training.endDate < training.startDate) {
      return res.status(400).json({
        success: false,
        message: 'End date cannot be earlier than start date.',
      });
    }

    let newlyAssigned = [];
    if (Array.isArray(assignedEmployees)) {
      const prevSet = new Set(training.assignedEmployees.map((id) => String(id)));
      newlyAssigned = assignedEmployees.filter((id) => !prevSet.has(String(id)));
      training.assignedEmployees = assignedEmployees;
    }

    await training.save();

    if (newlyAssigned.length > 0) {
      const emps = await Employee.find({ _id: { $in: newlyAssigned } })
        .select('userId')
        .lean();
      await Promise.all(
        emps.map((emp) =>
          createNotification({
            recipientId: emp.userId,
            type: 'training',
            message: `You have been assigned to training: "${training.title}".`,
          })
        )
      );
    }

    const populated = await Training.findById(training._id)
      .populate({
        path: 'managerId',
        select: 'department userId',
        populate: { path: 'userId', select: 'name email' },
      })
      .populate({
        path: 'assignedEmployees',
        select: 'empCode designation department userId',
        populate: { path: 'userId', select: 'name email' },
      });

    res.status(200).json({
      success: true,
      message: 'Training program updated.',
      data: populated,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * DELETE /api/trainings/:id (Manager owns it, or HR)
 */
const deleteTraining = async (req, res, next) => {
  try {
    const training = await Training.findById(req.params.id);
    if (!training) {
      return res.status(404).json({ success: false, message: 'Training not found.' });
    }

    if (req.user.role === 'manager') {
      const manager = await Manager.findOne({ userId: req.user._id });
      if (!manager || String(training.managerId) !== String(manager._id)) {
        return res.status(403).json({
          success: false,
          message: 'You can only delete your own training programs.',
        });
      }
    }

    await Training.findByIdAndDelete(training._id);
    res.status(200).json({ success: true, message: 'Training program deleted.' });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  listTrainings,
  createTraining,
  updateTraining,
  deleteTraining,
};
