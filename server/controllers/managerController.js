const { User, Manager, Employee } = require('../models');
const { parsePagination, buildPaginationMeta } = require('../utils/pagination');

/**
 * GET /api/managers (HR only)
 */
const listManagers = async (req, res, next) => {
  try {
    const { page, limit, skip } = parsePagination(req.query);
    const { department } = req.query;

    const filter = {};
    if (department) {
      filter.department = new RegExp(`^${department.trim()}$`, 'i');
    }

    const [total, managers] = await Promise.all([
      Manager.countDocuments(filter),
      Manager.find(filter)
        .populate('userId', 'name email role isActive')
        .populate({
          path: 'teamMembers',
          select: 'empCode designation department performanceScore userId',
          populate: { path: 'userId', select: 'name email isActive' },
        })
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
    ]);

    res.status(200).json({
      success: true,
      data: managers,
      pagination: buildPaginationMeta(total, page, limit),
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/managers/team (Manager only)
 */
const getMyTeam = async (req, res, next) => {
  try {
    const manager = await Manager.findOne({ userId: req.user._id })
      .populate('userId', 'name email role isActive')
      .populate({
        path: 'teamMembers',
        select: 'empCode designation department phone dateOfJoining performanceScore userId',
        populate: { path: 'userId', select: 'name email isActive' },
      });

    if (!manager) {
      return res.status(404).json({
        success: false,
        message: 'Manager profile not found.',
      });
    }

    res.status(200).json({ success: true, data: manager });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/managers (HR only)
 */
const createManager = async (req, res, next) => {
  try {
    const { name, email, password, department, teamMembers = [] } = req.body;

    const existingUser = await User.findOne({ email: email.toLowerCase().trim() });
    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: 'A user with this email already exists.',
      });
    }

    const user = await User.create({
      name,
      email,
      password: password || 'Password123!',
      role: 'manager',
      isActive: true,
    });

    const manager = await Manager.create({
      userId: user._id,
      department,
      teamMembers,
    });

    if (teamMembers.length > 0) {
      await Employee.updateMany(
        { _id: { $in: teamMembers } },
        { $set: { managerId: manager._id } }
      );
    }

    const populated = await Manager.findById(manager._id)
      .populate('userId', 'name email role isActive')
      .populate({
        path: 'teamMembers',
        select: 'empCode designation department userId',
        populate: { path: 'userId', select: 'name email' },
      });

    res.status(201).json({
      success: true,
      message: 'Manager created successfully.',
      data: populated,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * PUT /api/managers/:id (HR only)
 */
const updateManager = async (req, res, next) => {
  try {
    const manager = await Manager.findById(req.params.id);
    if (!manager) {
      return res.status(404).json({ success: false, message: 'Manager not found.' });
    }

    const { name, email, isActive, department, teamMembers } = req.body;

    const userUpdates = {};
    if (name !== undefined) userUpdates.name = name;
    if (email !== undefined) userUpdates.email = email.toLowerCase().trim();
    if (isActive !== undefined) userUpdates.isActive = isActive;
    if (Object.keys(userUpdates).length > 0) {
      await User.findByIdAndUpdate(manager.userId, userUpdates, { runValidators: true });
    }

    if (department !== undefined) manager.department = department;

    if (Array.isArray(teamMembers)) {
      // Unassign removed employees
      await Employee.updateMany(
        { managerId: manager._id, _id: { $nin: teamMembers } },
        { $set: { managerId: null } }
      );
      // Assign included employees
      if (teamMembers.length > 0) {
        await Employee.updateMany(
          { _id: { $in: teamMembers } },
          { $set: { managerId: manager._id } }
        );
      }
      manager.teamMembers = teamMembers;
    }

    await manager.save();

    const populated = await Manager.findById(manager._id)
      .populate('userId', 'name email role isActive')
      .populate({
        path: 'teamMembers',
        select: 'empCode designation department performanceScore userId',
        populate: { path: 'userId', select: 'name email' },
      });

    res.status(200).json({
      success: true,
      message: 'Manager updated successfully.',
      data: populated,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * PATCH /api/managers/:id/team (Manager for self or HR)
 * Add or remove an employee from a manager's team.
 */
const manageTeamMember = async (req, res, next) => {
  try {
    const { employeeId, action } = req.body; // action: 'add' | 'remove'
    const manager = await Manager.findById(req.params.id);

    if (!manager) {
      return res.status(404).json({ success: false, message: 'Manager not found.' });
    }

    if (req.user.role === 'manager' && String(manager.userId) !== String(req.user._id)) {
      return res.status(403).json({
        success: false,
        message: 'You can only manage your own team.',
      });
    }

    const employee = await Employee.findById(employeeId);
    if (!employee) {
      return res.status(404).json({ success: false, message: 'Employee not found.' });
    }

    if (action === 'add') {
      if (employee.managerId && String(employee.managerId) !== String(manager._id)) {
        await Manager.findByIdAndUpdate(employee.managerId, {
          $pull: { teamMembers: employee._id },
        });
      }
      employee.managerId = manager._id;
      await employee.save();
      await Manager.findByIdAndUpdate(manager._id, {
        $addToSet: { teamMembers: employee._id },
      });
    } else if (action === 'remove') {
      if (String(employee.managerId) === String(manager._id)) {
        employee.managerId = null;
        await employee.save();
      }
      await Manager.findByIdAndUpdate(manager._id, {
        $pull: { teamMembers: employee._id },
      });
    }

    const updated = await Manager.findById(manager._id)
      .populate('userId', 'name email role isActive')
      .populate({
        path: 'teamMembers',
        select: 'empCode designation department performanceScore userId',
        populate: { path: 'userId', select: 'name email isActive' },
      });

    res.status(200).json({
      success: true,
      message: `Employee ${action === 'add' ? 'added to' : 'removed from'} team.`,
      data: updated,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * DELETE /api/managers/:id (HR only)
 */
const deleteManager = async (req, res, next) => {
  try {
    const manager = await Manager.findById(req.params.id);
    if (!manager) {
      return res.status(404).json({ success: false, message: 'Manager not found.' });
    }

    await Employee.updateMany({ managerId: manager._id }, { $set: { managerId: null } });
    await Promise.all([
      Manager.findByIdAndDelete(manager._id),
      User.findByIdAndDelete(manager.userId),
    ]);

    res.status(200).json({
      success: true,
      message: 'Manager deleted successfully.',
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  listManagers,
  getMyTeam,
  createManager,
  updateManager,
  manageTeamMember,
  deleteManager,
};
