require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('./config/db');
const {
  User,
  Employee,
  Manager,
  Attendance,
  Leave,
  Announcement,
  Training,
  Notification,
} = require('./models');

const DEMO_PASSWORD = 'Password123!';

const formatDate = (date) => {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

const getPastWeekdays = (count = 10) => {
  const dates = [];
  const cursor = new Date();
  cursor.setDate(cursor.getDate() - 1); // start from yesterday
  while (dates.length < count) {
    const day = cursor.getDay();
    if (day !== 0 && day !== 6) {
      dates.push(new Date(cursor));
    }
    cursor.setDate(cursor.getDate() - 1);
  }
  return dates.reverse();
};

const seed = async () => {
  try {
    await connectDB();

    console.log('Clearing existing collections...');
    await Promise.all([
      User.deleteMany({}),
      Employee.deleteMany({}),
      Manager.deleteMany({}),
      Attendance.deleteMany({}),
      Leave.deleteMany({}),
      Announcement.deleteMany({}),
      Training.deleteMany({}),
      Notification.deleteMany({}),
    ]);

    console.log('Creating users...');
    const hrUser = await User.create({
      name: 'Elena Vance',
      email: 'hr@staffsync.com',
      password: DEMO_PASSWORD,
      role: 'hr',
      isActive: true,
    });

    const manager1User = await User.create({
      name: 'Marcus Chen',
      email: 'manager1@staffsync.com',
      password: DEMO_PASSWORD,
      role: 'manager',
      isActive: true,
    });

    const manager2User = await User.create({
      name: 'Priya Nair',
      email: 'manager2@staffsync.com',
      password: DEMO_PASSWORD,
      role: 'manager',
      isActive: true,
    });

    const manager1 = await Manager.create({
      userId: manager1User._id,
      department: 'Engineering',
      teamMembers: [],
    });

    const manager2 = await Manager.create({
      userId: manager2User._id,
      department: 'Product & Design',
      teamMembers: [],
    });

    const employeeDefs = [
      {
        name: 'Liam Brooks',
        email: 'emp1@staffsync.com',
        empCode: 'EMP-1001',
        department: 'Engineering',
        designation: 'Senior Backend Engineer',
        manager: manager1,
        phone: '+1 555-0101',
        address: '410 Market Street, Suite 4B, San Francisco, CA',
        dateOfJoining: new Date('2023-03-15'),
        performanceScore: 92,
      },
      {
        name: 'Sofia Alvarez',
        email: 'emp2@staffsync.com',
        empCode: 'EMP-1002',
        department: 'Engineering',
        designation: 'Frontend Developer',
        manager: manager1,
        phone: '+1 555-0102',
        address: '88 Townsend St, Apt 12, San Francisco, CA',
        dateOfJoining: new Date('2023-07-01'),
        performanceScore: 87,
      },
      {
        name: 'Noah Patel',
        email: 'emp3@staffsync.com',
        empCode: 'EMP-1003',
        department: 'Engineering',
        designation: 'QA Automation Engineer',
        manager: manager1,
        phone: '+1 555-0103',
        address: '215 Howard St, San Francisco, CA',
        dateOfJoining: new Date('2024-01-10'),
        performanceScore: 81,
      },
      {
        name: 'Maya Lin',
        email: 'emp4@staffsync.com',
        empCode: 'EMP-1004',
        department: 'Product & Design',
        designation: 'Lead Product Designer',
        manager: manager2,
        phone: '+1 555-0104',
        address: '540 Mission St, Floor 8, San Francisco, CA',
        dateOfJoining: new Date('2022-11-20'),
        performanceScore: 95,
      },
      {
        name: 'Lucas Weber',
        email: 'emp5@staffsync.com',
        empCode: 'EMP-1005',
        department: 'Product & Design',
        designation: 'Product Analyst',
        manager: manager2,
        phone: '+1 555-0105',
        address: '1300 Clay St, Oakland, CA',
        dateOfJoining: new Date('2024-05-06'),
        performanceScore: 78,
      },
    ];

    const createdEmployees = [];
    const createdEmpUsers = [];

    for (const def of employeeDefs) {
      const user = await User.create({
        name: def.name,
        email: def.email,
        password: DEMO_PASSWORD,
        role: 'employee',
        isActive: true,
      });

      const emp = await Employee.create({
        userId: user._id,
        empCode: def.empCode,
        department: def.department,
        designation: def.designation,
        managerId: def.manager._id,
        phone: def.phone,
        address: def.address,
        dateOfJoining: def.dateOfJoining,
        performanceScore: def.performanceScore,
      });

      def.manager.teamMembers.push(emp._id);
      createdEmpUsers.push(user);
      createdEmployees.push(emp);
    }

    await Promise.all([manager1.save(), manager2.save()]);

    // Seed Attendance for past 10 weekdays
    console.log('Creating attendance records...');
    const weekdays = getPastWeekdays(10);
    const attendanceDocs = [];
    createdEmployees.forEach((emp, empIdx) => {
      weekdays.forEach((d, dayIdx) => {
        const dateStr = formatDate(d);
        let status = 'present';
        if ((empIdx === 2 && dayIdx === 3) || (empIdx === 4 && dayIdx === 6)) {
          status = 'absent';
        } else if ((empIdx === 1 && dayIdx === 5) || (empIdx === 3 && dayIdx === 8)) {
          status = 'half-day';
        }

        const checkIn = status === 'absent' ? null : new Date(`${dateStr}T09:05:00Z`);
        const checkOut =
          status === 'absent'
            ? null
            : status === 'half-day'
              ? new Date(`${dateStr}T12:35:00Z`)
              : new Date(`${dateStr}T17:45:00Z`);

        attendanceDocs.push({
          employeeId: emp._id,
          date: dateStr,
          checkIn,
          checkOut,
          status,
        });
      });
    });
    await Attendance.insertMany(attendanceDocs);

    // Seed Leaves
    console.log('Creating leave requests...');
    const now = new Date();
    const addDays = (n) => {
      const d = new Date(now);
      d.setDate(d.getDate() + n);
      return d;
    };

    await Leave.insertMany([
      {
        employeeId: createdEmployees[0]._id,
        managerId: manager1._id,
        leaveType: 'paid',
        startDate: addDays(5),
        endDate: addDays(8),
        reason: 'Scheduled family vacation to Oregon coast.',
        status: 'pending',
      },
      {
        employeeId: createdEmployees[1]._id,
        managerId: manager1._id,
        leaveType: 'sick',
        startDate: addDays(-6),
        endDate: addDays(-5),
        reason: 'Recovering from seasonal flu.',
        status: 'approved',
        reviewedBy: manager1User._id,
      },
      {
        employeeId: createdEmployees[2]._id,
        managerId: manager1._id,
        leaveType: 'casual',
        startDate: addDays(-12),
        endDate: addDays(-11),
        reason: 'Attending sibling graduation ceremony.',
        status: 'rejected',
        reviewedBy: manager1User._id,
      },
      {
        employeeId: createdEmployees[3]._id,
        managerId: manager2._id,
        leaveType: 'casual',
        startDate: addDays(3),
        endDate: addDays(4),
        reason: 'Personal home relocation assistance.',
        status: 'pending',
      },
      {
        employeeId: createdEmployees[4]._id,
        managerId: manager2._id,
        leaveType: 'paid',
        startDate: addDays(-14),
        endDate: addDays(-12),
        reason: 'Annual wellness recharge break.',
        status: 'approved',
        reviewedBy: manager2User._id,
      },
    ]);

    // Seed Announcements
    console.log('Creating announcements...');
    await Announcement.insertMany([
      {
        title: 'Q1 Town Hall & Product Roadmap Kickoff',
        content:
          'Join leadership this Friday at 2:00 PM UTC in the main auditorium or via video stream as we review key milestones, hiring goals, and Q1 engineering initiatives.',
        postedBy: hrUser._id,
        targetRole: 'all',
      },
      {
        title: 'Updated Hybrid Work & Flexible Hours Policy',
        content:
          'Starting next month, core collaboration hours will run from 10:00 AM to 3:00 PM local time, giving all employees greater flexibility around check-in and check-out schedules.',
        postedBy: hrUser._id,
        targetRole: 'employee',
      },
      {
        title: 'Quarterly Performance Calibration Cycle',
        content:
          'Department managers please review team performance scores and submit updated evaluations in StaffSync before the end of the month.',
        postedBy: hrUser._id,
        targetRole: 'manager',
      },
    ]);

    // Seed Trainings
    console.log('Creating training programs...');
    await Training.insertMany([
      {
        title: 'Cloud-Native Microservices & Observability',
        description:
          'Hands-on workshop covering distributed tracing, structured logging, health checks, and zero-downtime deployment patterns.',
        managerId: manager1._id,
        assignedEmployees: [createdEmployees[0]._id, createdEmployees[1]._id],
        startDate: addDays(-4),
        endDate: addDays(10),
        status: 'ongoing',
      },
      {
        title: 'Automated End-to-End Testing Strategies',
        description:
          'Deep dive into Playwright fixtures, API contract testing, and CI pipeline flakiness reduction for engineering squads.',
        managerId: manager1._id,
        assignedEmployees: [createdEmployees[1]._id, createdEmployees[2]._id],
        startDate: addDays(7),
        endDate: addDays(18),
        status: 'upcoming',
      },
      {
        title: 'Design Systems & Accessibility Standards (WCAG 2.2)',
        description:
          'Practical audit training for color contrast, keyboard navigation, and reusable component tokens.',
        managerId: manager2._id,
        assignedEmployees: [createdEmployees[3]._id, createdEmployees[4]._id],
        startDate: addDays(-20),
        endDate: addDays(-6),
        status: 'completed',
      },
      {
        title: 'Product Analytics & Funnel Instrumentation',
        description:
          'Learn how to define north-star metrics, track cohort retention, and communicate insights effectively to stakeholders.',
        managerId: manager2._id,
        assignedEmployees: [createdEmployees[4]._id],
        startDate: addDays(4),
        endDate: addDays(14),
        status: 'upcoming',
      },
    ]);

    // Seed Notifications
    console.log('Creating notifications...');
    await Notification.insertMany([
      {
        recipientId: createdEmpUsers[0]._id,
        type: 'training',
        message: 'You have been assigned to training: "Cloud-Native Microservices & Observability".',
        isRead: false,
      },
      {
        recipientId: createdEmpUsers[0]._id,
        type: 'announcement',
        message: 'New announcement: Q1 Town Hall & Product Roadmap Kickoff',
        isRead: false,
      },
      {
        recipientId: createdEmpUsers[1]._id,
        type: 'leave',
        message: 'Your sick leave request was approved by Marcus Chen.',
        isRead: true,
      },
      {
        recipientId: manager1User._id,
        type: 'leave',
        message: 'Liam Brooks applied for paid leave and is awaiting your review.',
        isRead: false,
      },
      {
        recipientId: manager1User._id,
        type: 'announcement',
        message: 'New announcement: Quarterly Performance Calibration Cycle',
        isRead: false,
      },
      {
        recipientId: manager2User._id,
        type: 'leave',
        message: 'Maya Lin applied for casual leave and is awaiting your review.',
        isRead: false,
      },
      {
        recipientId: hrUser._id,
        type: 'announcement',
        message: 'StaffSync demo dataset seeded successfully with 8 active accounts.',
        isRead: false,
      },
    ]);

    console.log('\n✅ StaffSync seed completed successfully!');
    console.log('Demo Accounts (all passwords: Password123!):');
    console.log('  HR       : hr@staffsync.com');
    console.log('  Manager 1: manager1@staffsync.com (Engineering)');
    console.log('  Manager 2: manager2@staffsync.com (Product & Design)');
    console.log('  Employees: emp1@staffsync.com .. emp5@staffsync.com');
  } catch (error) {
    console.error('Seed error:', error);
    process.exitCode = 1;
  } finally {
    await mongoose.connection.close();
  }
};

seed();
