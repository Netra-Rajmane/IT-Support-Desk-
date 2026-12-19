require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const User = require('../models/User');
const Problem = require('../models/Problem');
const Counter = require('../models/Counter');
const { ROLES } = require('./constants');

const seedData = async () => {
  try {
    await connectDB();

    const shouldReset = process.argv.includes('--reset');
    if (shouldReset) {
      await Promise.all([
        Problem.deleteMany({}),
        User.deleteMany({}),
        Counter.deleteMany({}),
      ]);
      console.log('Existing database records cleared.');
    }

    const supportEmail = process.env.SEED_SUPPORT_EMAIL || 'support@itsupportdesk.local';
    const supportPassword = process.env.SEED_SUPPORT_PASSWORD || 'Support@123';
    const employeeEmail = process.env.SEED_EMPLOYEE_EMAIL || 'alice@itsupportdesk.local';
    const employeePassword = process.env.SEED_EMPLOYEE_PASSWORD || 'Employee@123';

    let supportUser = await User.findOne({ email: supportEmail });
    if (!supportUser) {
      supportUser = await User.create({
        name: 'Jordan Rivera (IT Support)',
        email: supportEmail,
        password: supportPassword,
        role: ROLES.SUPPORT,
      });
      console.log(`Created IT Support user: ${supportEmail}`);
    } else {
      console.log(`IT Support user already exists: ${supportEmail}`);
    }

    let employeeUser = await User.findOne({ email: employeeEmail });
    if (!employeeUser) {
      employeeUser = await User.create({
        name: 'Alice Johnson',
        email: employeeEmail,
        password: employeePassword,
        role: ROLES.EMPLOYEE,
      });
      console.log(`Created Employee user: ${employeeEmail}`);
    } else {
      console.log(`Employee user already exists: ${employeeEmail}`);
    }

    const existingCount = await Problem.countDocuments();
    if (existingCount === 0) {
      const sampleProblems = [
        {
          title: 'Office Wi-Fi drops repeatedly on 3rd floor',
          category: 'Network',
          description:
            'My laptop disconnects from the corporate Wi-Fi network every 15-20 minutes near conference room B. Reconnecting only works temporarily.',
          priority: 'High',
          status: 'In Progress',
          reportedBy: employeeUser._id,
          resolutionNotes: 'Inspecting access point AP-3B firmware and channel interference.',
        },
        {
          title: 'Accounting printer jammed and showing offline',
          category: 'Printer',
          description:
            'The HP LaserJet on the 2nd floor shows offline on everyone’s computer and refuses to clear a previous print job.',
          priority: 'Medium',
          status: 'Pending',
          reportedBy: employeeUser._id,
          resolutionNotes: '',
        },
        {
          title: 'Laptop fails to boot after Windows update',
          category: 'Hardware',
          description:
            'After installing last night’s system update, my work laptop gets stuck on a black screen with a spinning indicator for over 30 minutes.',
          priority: 'Critical',
          status: 'Pending',
          reportedBy: employeeUser._id,
          resolutionNotes: '',
        },
        {
          title: 'Spreadsheet app crashes when exporting PDF',
          category: 'Software',
          description:
            'Every time I export the monthly budget report to PDF, the application closes unexpectedly with an error dialog.',
          priority: 'Low',
          status: 'Completed',
          reportedBy: employeeUser._id,
          resolutionNotes:
            'Updated the office suite to the latest patch release and cleared corrupted temp cache. Confirmed PDF export works normally.',
        },
      ];

      for (const item of sampleProblems) {
        await Problem.create(item);
      }
      console.log(`Seeded ${sampleProblems.length} sample IT problems.`);
    } else {
      console.log(`Skipped sample problems (${existingCount} already exist).`);
    }

    console.log('\nSeed complete.');
    await mongoose.connection.close();
    process.exit(0);
  } catch (error) {
    console.error('Seed failed:', error.message);
    await mongoose.connection.close();
    process.exit(1);
  }
};

seedData();
