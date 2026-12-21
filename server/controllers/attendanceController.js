const { Attendance, Employee, Manager } = require('../models');
const { parsePagination, buildPaginationMeta } = require('../utils/pagination');

const getTodayString = () => {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

/**
 * POST /api/attendance/check-in (Employee)
 */
const checkIn = async (req, res, next) => {
  try {
    const employee = await Employee.findOne({ userId: req.user._id });
    if (!employee) {
      return res.status(404).json({
        success: false,
        message: 'Employee profile not found.',
      });
    }

    const today = getTodayString();
    const existing = await Attendance.findOne({ employeeId: employee._id, date: today });
    if (existing) {
      return res.status(409).json({
        success: false,
        message: 'You have already checked in today.',
        data: existing,
      });
    }

    const record = await Attendance.create({
      employeeId: employee._id,
      date: today,
      checkIn: new Date(),
      status: 'present',
    });

    res.status(201).json({
      success: true,
      message: 'Checked in successfully.',
      data: record,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/attendance/check-out (Employee)
 */
const checkOut = async (req, res, next) => {
  try {
    const employee = await Employee.findOne({ userId: req.user._id });
    if (!employee) {
      return res.status(404).json({
        success: false,
        message: 'Employee profile not found.',
      });
    }

    const today = getTodayString();
    const record = await Attendance.findOne({ employeeId: employee._id, date: today });
    if (!record) {
      return res.status(400).json({
        success: false,
        message: 'You must check in before checking out.',
      });
    }

    if (record.checkOut) {
      return res.status(409).json({
        success: false,
        message: 'You have already checked out today.',
        data: record,
      });
    }

    const now = new Date();
    record.checkOut = now;

    // Determine half-day if total hours < 4
    if (record.checkIn) {
      const hoursWorked = (now.getTime() - record.checkIn.getTime()) / (1000 * 60 * 60);
      record.status = hoursWorked < 4 ? 'half-day' : 'present';
    }

    await record.save();

    res.status(200).json({
      success: true,
      message: 'Checked out successfully.',
      data: record,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/attendance/today (Employee)
 */
const getTodayStatus = async (req, res, next) => {
  try {
    const employee = await Employee.findOne({ userId: req.user._id });
    if (!employee) {
      return res.status(200).json({ success: true, data: null });
    }

    const today = getTodayString();
    const record = await Attendance.findOne({ employeeId: employee._id, date: today });
    res.status(200).json({ success: true, data: record });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/attendance/my (Employee)
 */
const getMyAttendance = async (req, res, next) => {
  try {
    const { page, limit, skip } = parsePagination(req.query);
    const { month, status } = req.query;

    const employee = await Employee.findOne({ userId: req.user._id });
    if (!employee) {
      return res.status(200).json({
        success: true,
        data: [],
        pagination: buildPaginationMeta(0, page, limit),
      });
    }

    const filter = { employeeId: employee._id };
    if (month && /^\d{4}-\d{2}$/.test(month)) {
      filter.date = { $regex: `^${month}` };
    }
    if (status) {
      filter.status = status;
    }

    const [total, records] = await Promise.all([
      Attendance.countDocuments(filter),
      Attendance.find(filter).sort({ date: -1 }).skip(skip).limit(limit),
    ]);

    res.status(200).json({
      success: true,
      data: records,
      pagination: buildPaginationMeta(total, page, limit),
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/attendance/team (Manager)
 */
const getTeamAttendance = async (req, res, next) => {
  try {
    const { page, limit, skip } = parsePagination(req.query);
    const { date, status, employeeId } = req.query;

    const manager = await Manager.findOne({ userId: req.user._id });
    if (!manager) {
      return res.status(200).json({
        success: true,
        data: [],
        pagination: buildPaginationMeta(0, page, limit),
      });
    }

    const teamEmployees = await Employee.find({ managerId: manager._id }).select('_id').lean();
    const teamIds = teamEmployees.map((e) => e._id);

    const filter = { employeeId: { $in: teamIds } };
    if (employeeId && teamIds.some((id) => String(id) === String(employeeId))) {
      filter.employeeId = employeeId;
    }
    if (date) filter.date = date;
    if (status) filter.status = status;

    const [total, records] = await Promise.all([
      Attendance.countDocuments(filter),
      Attendance.find(filter)
        .populate({
          path: 'employeeId',
          select: 'empCode department designation userId',
          populate: { path: 'userId', select: 'name email' },
        })
        .sort({ date: -1, createdAt: -1 })
        .skip(skip)
        .limit(limit),
    ]);

    res.status(200).json({
      success: true,
      data: records,
      pagination: buildPaginationMeta(total, page, limit),
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/attendance (HR only)
 */
const getAllAttendance = async (req, res, next) => {
  try {
    const { page, limit, skip } = parsePagination(req.query);
    const { date, status, department, employeeId } = req.query;

    const filter = {};
    if (date) filter.date = date;
    if (status) filter.status = status;
    if (employeeId) filter.employeeId = employeeId;

    if (department) {
      const deptEmps = await Employee.find({
        department: new RegExp(`^${department.trim()}$`, 'i'),
      })
        .select('_id')
        .lean();
      filter.employeeId = { $in: deptEmps.map((e) => e._id) };
    }

    const [total, records] = await Promise.all([
      Attendance.countDocuments(filter),
      Attendance.find(filter)
        .populate({
          path: 'employeeId',
          select: 'empCode department designation userId',
          populate: { path: 'userId', select: 'name email' },
        })
        .sort({ date: -1, createdAt: -1 })
        .skip(skip)
        .limit(limit),
    ]);

    res.status(200).json({
      success: true,
      data: records,
      pagination: buildPaginationMeta(total, page, limit),
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/attendance (HR only - create/upsert manual attendance entry)
 */
const upsertAttendance = async (req, res, next) => {
  try {
    const { employeeId, date, status, checkIn: ci, checkOut: co } = req.body;

    const employee = await Employee.findById(employeeId);
    if (!employee) {
      return res.status(404).json({ success: false, message: 'Employee not found.' });
    }

    const record = await Attendance.findOneAndUpdate(
      { employeeId, date },
      {
        $set: {
          status,
          checkIn: ci ? new Date(ci) : status === 'absent' ? null : new Date(`${date}T09:00:00Z`),
          checkOut: co ? new Date(co) : status === 'absent' ? null : new Date(`${date}T17:30:00Z`),
        },
      },
      { new: true, upsert: true, runValidators: true }
    ).populate({
      path: 'employeeId',
      select: 'empCode department designation userId',
      populate: { path: 'userId', select: 'name email' },
    });

    res.status(200).json({
      success: true,
      message: 'Attendance recorded successfully.',
      data: record,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  checkIn,
  checkOut,
  getTodayStatus,
  getMyAttendance,
  getTeamAttendance,
  getAllAttendance,
  upsertAttendance,
};
