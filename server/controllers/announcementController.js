const { Announcement } = require('../models');
const { parsePagination, buildPaginationMeta } = require('../utils/pagination');
const { notifyByRole } = require('../utils/notifications');

/**
 * GET /api/announcements
 * Role-filtered announcements with pagination.
 */
const listAnnouncements = async (req, res, next) => {
  try {
    const { page, limit, skip } = parsePagination(req.query);
    const { targetRole } = req.query;

    const filter = {};
    if (req.user.role === 'hr') {
      if (targetRole) filter.targetRole = targetRole;
    } else {
      filter.targetRole = { $in: ['all', req.user.role] };
    }

    const [total, announcements] = await Promise.all([
      Announcement.countDocuments(filter),
      Announcement.find(filter)
        .populate('postedBy', 'name email role')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
    ]);

    res.status(200).json({
      success: true,
      data: announcements,
      pagination: buildPaginationMeta(total, page, limit),
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/announcements (HR only)
 * Creates an announcement and automatically broadcasts Notification docs to target roles.
 */
const createAnnouncement = async (req, res, next) => {
  try {
    const { title, content, targetRole = 'all' } = req.body;

    const announcement = await Announcement.create({
      title,
      content,
      targetRole,
      postedBy: req.user._id,
    });

    await notifyByRole({
      targetRole,
      type: 'announcement',
      message: `New announcement: ${title}`,
      excludeUserId: req.user._id,
    });

    const populated = await Announcement.findById(announcement._id).populate(
      'postedBy',
      'name email role'
    );

    res.status(201).json({
      success: true,
      message: 'Announcement published and notifications sent.',
      data: populated,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * PUT /api/announcements/:id (HR only)
 */
const updateAnnouncement = async (req, res, next) => {
  try {
    const { title, content, targetRole } = req.body;
    const announcement = await Announcement.findById(req.params.id);

    if (!announcement) {
      return res.status(404).json({ success: false, message: 'Announcement not found.' });
    }

    if (title !== undefined) announcement.title = title;
    if (content !== undefined) announcement.content = content;
    if (targetRole !== undefined) announcement.targetRole = targetRole;
    await announcement.save();

    const populated = await Announcement.findById(announcement._id).populate(
      'postedBy',
      'name email role'
    );

    res.status(200).json({
      success: true,
      message: 'Announcement updated.',
      data: populated,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * DELETE /api/announcements/:id (HR only)
 */
const deleteAnnouncement = async (req, res, next) => {
  try {
    const deleted = await Announcement.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Announcement not found.' });
    }

    res.status(200).json({
      success: true,
      message: 'Announcement deleted.',
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  listAnnouncements,
  createAnnouncement,
  updateAnnouncement,
  deleteAnnouncement,
};
