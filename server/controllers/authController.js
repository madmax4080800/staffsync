const jwt = require('jsonwebtoken');
const { User, Employee, Manager } = require('../models');

const signToken = (user) =>
  jwt.sign(
    { id: user._id, role: user.role, email: user.email },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );

const buildProfile = async (user) => {
  if (user.role === 'employee') {
    return Employee.findOne({ userId: user._id }).populate({
      path: 'managerId',
      select: 'department userId',
      populate: { path: 'userId', select: 'name email' },
    });
  }
  if (user.role === 'manager') {
    return Manager.findOne({ userId: user._id }).populate({
      path: 'teamMembers',
      select: 'empCode designation department performanceScore userId',
      populate: { path: 'userId', select: 'name email isActive' },
    });
  }
  return null;
};

/**
 * POST /api/auth/register
 * Public registration creates an active employee account and linked Employee profile.
 */
const register = async (req, res, next) => {
  try {
    const { name, email, password, department, designation, phone, address } = req.body;

    const existing = await User.findOne({ email: email.toLowerCase().trim() });
    if (existing) {
      return res.status(409).json({
        success: false,
        message: 'An account with this email already exists.',
      });
    }

    const user = await User.create({
      name,
      email,
      password,
      role: 'employee',
      isActive: true,
    });

    const empSuffix = Date.now().toString().slice(-5);
    const empCode = `EMP-${empSuffix}`;

    const employee = await Employee.create({
      userId: user._id,
      empCode,
      department: department || 'General',
      designation: designation || 'Associate',
      phone: phone || '',
      address: address || '',
      dateOfJoining: new Date(),
      performanceScore: 75,
    });

    const token = signToken(user);

    res.status(201).json({
      success: true,
      message: 'Registration successful.',
      data: {
        token,
        user: user.toJSON(),
        profile: employee,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/auth/login
 */
const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email: email.toLowerCase().trim() }).select('+password');
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      });
    }

    if (!user.isActive) {
      return res.status(403).json({
        success: false,
        message: 'Your account has been deactivated. Please contact HR.',
      });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      });
    }

    const token = signToken(user);
    const profile = await buildProfile(user);

    res.status(200).json({
      success: true,
      message: 'Login successful.',
      data: {
        token,
        user: user.toJSON(),
        profile,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/auth/me
 */
const getMe = async (req, res, next) => {
  try {
    const profile = await buildProfile(req.user);

    res.status(200).json({
      success: true,
      data: {
        user: req.user,
        profile,
      },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { register, login, getMe };
