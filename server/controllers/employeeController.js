const { User, Employee, Manager, Attendance, Leave, Training } = require('../models');
const { parsePagination, buildPaginationMeta } = require('../utils/pagination');

/**
 * GET /api/employees/me
 */
const getMyProfile = async (req, res, next) => {
  try {
    const employee = await Employee.findOne({ userId: req.user._id })
      .populate('userId', 'name email role isActive createdAt')
      .populate({
        path: 'managerId',
        select: 'department userId',
        populate: { path: 'userId', select: 'name email' },
      });

    if (!employee) {
      return res.status(404).json({
        success: false,
        message: 'Employee profile not found for this account.',
      });
    }

    res.status(200).json({ success: true, data: employee });
  } catch (error) {
    next(error);
  }
};

/**
 * PUT /api/employees/me
 * Allows an authenticated employee (or user) to update own contact details & name.
 */
const updateMyProfile = async (req, res, next) => {
  try {
    const { name, phone, address } = req.body;

    if (name !== undefined) {
      await User.findByIdAndUpdate(req.user._id, { name }, { runValidators: true });
    }

    let employee = await Employee.findOne({ userId: req.user._id });
    if (employee) {
      if (phone !== undefined) employee.phone = phone;
      if (address !== undefined) employee.address = address;
      await employee.save();
      employee = await Employee.findById(employee._id)
        .populate('userId', 'name email role isActive')
        .populate({
          path: 'managerId',
          select: 'department userId',
          populate: { path: 'userId', select: 'name email' },
        });
    }

    const user = await User.findById(req.user._id).select('-password');
    res.status(200).json({
      success: true,
      message: 'Profile updated successfully.',
      data: { user, profile: employee },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/employees
 * HR sees all employees; Manager sees their team members.
 */
const listEmployees = async (req, res, next) => {
  try {
    const { page, limit, skip } = parsePagination(req.query);
    const { department, search, managerId } = req.query;

    const filter = {};
    if (req.user.role === 'manager') {
      const manager = await Manager.findOne({ userId: req.user._id });
      if (!manager) {
        return res.status(200).json({
          success: true,
          data: [],
          pagination: buildPaginationMeta(0, page, limit),
        });
      }
      filter.managerId = manager._id;
    } else if (managerId) {
      filter.managerId = managerId;
    }

    if (department) {
      filter.department = new RegExp(`^${department.trim()}$`, 'i');
    }

    if (search && search.trim()) {
      const regex = new RegExp(search.trim(), 'i');
      const matchedUsers = await User.find({
        $or: [{ name: regex }, { email: regex }],
      })
        .select('_id')
        .lean();
      filter.$or = [
        { empCode: regex },
        { designation: regex },
        { department: regex },
        { userId: { $in: matchedUsers.map((u) => u._id) } },
      ];
    }

    const [total, employees] = await Promise.all([
      Employee.countDocuments(filter),
      Employee.find(filter)
        .populate('userId', 'name email role isActive')
        .populate({
          path: 'managerId',
          select: 'department userId',
          populate: { path: 'userId', select: 'name email' },
        })
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
    ]);

    res.status(200).json({
      success: true,
      data: employees,
      pagination: buildPaginationMeta(total, page, limit),
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/employees/:id
 */
const getEmployeeById = async (req, res, next) => {
  try {
    const employee = await Employee.findById(req.params.id)
      .populate('userId', 'name email role isActive')
      .populate({
        path: 'managerId',
        select: 'department userId',
        populate: { path: 'userId', select: 'name email' },
      });

    if (!employee) {
      return res.status(404).json({ success: false, message: 'Employee not found.' });
    }

    if (req.user.role === 'employee' && String(employee.userId._id) !== String(req.user._id)) {
      return res.status(403).json({ success: false, message: 'Forbidden.' });
    }

    if (req.user.role === 'manager') {
      const manager = await Manager.findOne({ userId: req.user._id });
      if (!manager || String(employee.managerId?._id) !== String(manager._id)) {
        return res.status(403).json({ success: false, message: 'Employee is not in your team.' });
      }
    }

    res.status(200).json({ success: true, data: employee });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/employees (HR only)
 */
const createEmployee = async (req, res, next) => {
  try {
    const {
      name,
      email,
      password,
      empCode,
      department,
      designation,
      managerId,
      phone,
      address,
      dateOfJoining,
      performanceScore,
    } = req.body;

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
      role: 'employee',
      isActive: true,
    });

    const employee = await Employee.create({
      userId: user._id,
      empCode: empCode.toUpperCase().trim(),
      department,
      designation,
      managerId: managerId || null,
      phone: phone || '',
      address: address || '',
      dateOfJoining: dateOfJoining || new Date(),
      performanceScore: performanceScore !== undefined ? performanceScore : 75,
    });

    if (managerId) {
      await Manager.findByIdAndUpdate(managerId, {
        $addToSet: { teamMembers: employee._id },
      });
    }

    const populated = await Employee.findById(employee._id)
      .populate('userId', 'name email role isActive')
      .populate({
        path: 'managerId',
        select: 'department userId',
        populate: { path: 'userId', select: 'name email' },
      });

    res.status(201).json({
      success: true,
      message: 'Employee created successfully.',
      data: populated,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * PUT /api/employees/:id (HR only)
 */
const updateEmployee = async (req, res, next) => {
  try {
    const employee = await Employee.findById(req.params.id);
    if (!employee) {
      return res.status(404).json({ success: false, message: 'Employee not found.' });
    }

    const {
      name,
      email,
      isActive,
      empCode,
      department,
      designation,
      managerId,
      phone,
      address,
      dateOfJoining,
      performanceScore,
    } = req.body;

    // Update linked User fields if supplied
    const userUpdates = {};
    if (name !== undefined) userUpdates.name = name;
    if (email !== undefined) userUpdates.email = email.toLowerCase().trim();
    if (isActive !== undefined) userUpdates.isActive = isActive;
    if (Object.keys(userUpdates).length > 0) {
      await User.findByIdAndUpdate(employee.userId, userUpdates, { runValidators: true });
    }

    // Sync manager teamMembers if managerId changed
    if (managerId !== undefined && String(managerId || '') !== String(employee.managerId || '')) {
      if (employee.managerId) {
        await Manager.findByIdAndUpdate(employee.managerId, {
          $pull: { teamMembers: employee._id },
        });
      }
      if (managerId) {
        await Manager.findByIdAndUpdate(managerId, {
          $addToSet: { teamMembers: employee._id },
        });
      }
      employee.managerId = managerId || null;
    }

    if (empCode !== undefined) employee.empCode = empCode.toUpperCase().trim();
    if (department !== undefined) employee.department = department;
    if (designation !== undefined) employee.designation = designation;
    if (phone !== undefined) employee.phone = phone;
    if (address !== undefined) employee.address = address;
    if (dateOfJoining !== undefined) employee.dateOfJoining = dateOfJoining;
    if (performanceScore !== undefined) employee.performanceScore = performanceScore;

    await employee.save();

    const populated = await Employee.findById(employee._id)
      .populate('userId', 'name email role isActive')
      .populate({
        path: 'managerId',
        select: 'department userId',
        populate: { path: 'userId', select: 'name email' },
      });

    res.status(200).json({
      success: true,
      message: 'Employee updated successfully.',
      data: populated,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * PATCH /api/employees/:id/performance (Manager or HR)
 */
const updatePerformanceScore = async (req, res, next) => {
  try {
    const { performanceScore } = req.body;
    const employee = await Employee.findById(req.params.id);

    if (!employee) {
      return res.status(404).json({ success: false, message: 'Employee not found.' });
    }

    if (req.user.role === 'manager') {
      const manager = await Manager.findOne({ userId: req.user._id });
      if (!manager || String(employee.managerId) !== String(manager._id)) {
        return res.status(403).json({
          success: false,
          message: 'You can only update performance scores for your own team members.',
        });
      }
    }

    employee.performanceScore = performanceScore;
    await employee.save();

    const populated = await Employee.findById(employee._id).populate(
      'userId',
      'name email role isActive'
    );

    res.status(200).json({
      success: true,
      message: 'Performance score updated successfully.',
      data: populated,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * DELETE /api/employees/:id (HR only)
 */
const deleteEmployee = async (req, res, next) => {
  try {
    const employee = await Employee.findById(req.params.id);
    if (!employee) {
      return res.status(404).json({ success: false, message: 'Employee not found.' });
    }

    if (employee.managerId) {
      await Manager.findByIdAndUpdate(employee.managerId, {
        $pull: { teamMembers: employee._id },
      });
    }

    await Promise.all([
      Attendance.deleteMany({ employeeId: employee._id }),
      Leave.deleteMany({ employeeId: employee._id }),
      Training.updateMany(
        { assignedEmployees: employee._id },
        { $pull: { assignedEmployees: employee._id } }
      ),
      Employee.findByIdAndDelete(employee._id),
      User.findByIdAndDelete(employee.userId),
    ]);

    res.status(200).json({
      success: true,
      message: 'Employee and related records deleted successfully.',
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getMyProfile,
  updateMyProfile,
  listEmployees,
  getEmployeeById,
  createEmployee,
  updateEmployee,
  updatePerformanceScore,
  deleteEmployee,
};
