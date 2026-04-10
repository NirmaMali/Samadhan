const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
require('dotenv').config();

const Staff = require('./models/Staff');
const Citizen = require('./models/Citizen');
const Complaint = require('./models/Complaint');

const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/samadhan';

const seedData = async () => {
  try {
    await mongoose.connect(MONGO_URI);
    console.log('✅ Connected to MongoDB for seeding');

    // Clear existing data
    await Staff.deleteMany({});
    await Citizen.deleteMany({});
    await Complaint.deleteMany({});
    console.log('🗑️  Cleared existing data');

    // Create staff accounts
    const staffData = [
      { name: 'Arun Kumar', email: 'head@hunsurmun.in', password: 'head123', role: 'head', officeCode: 'KA-MYS-HUN', mustResetPassword: false },
      { name: 'Deepa Rao', email: 'water@hunsurmun.in', password: 'staff123', role: 'officer', officeCode: 'KA-MYS-HUN-WTR', mustResetPassword: false },
      { name: 'Suresh Patil', email: 'roads@hunsurmun.in', password: 'staff123', role: 'officer', officeCode: 'KA-MYS-HUN-RDS', mustResetPassword: false },
      { name: 'Kavya Hegde', email: 'elec@hunsurmun.in', password: 'staff123', role: 'officer', officeCode: 'KA-MYS-HUN-ELE', mustResetPassword: false }
    ];

    for (const s of staffData) {
      s.password = await bcrypt.hash(s.password, 10);
    }

    const staff = await Staff.insertMany(staffData);
    console.log(`👥 Created ${staff.length} staff accounts`);

    // Create sample citizens
    const citizens = await Citizen.insertMany([
      { name: 'Ramesh Gowda', phone: '9876543210' },
      { name: 'Priya Sharma', phone: '9876543211' },
      { name: 'Venkatesh Murthy', phone: '9876543212' },
      { name: 'Lakshmi Devi', aadhaar: '1234' },
      { name: 'Harish Kumar', phone: '9876543214' }
    ]);
    console.log(`👤 Created ${citizens.length} citizen accounts`);

    // Create sample complaints
    const now = new Date();
    const daysAgo = (d) => new Date(now.getTime() - d * 24 * 60 * 60 * 1000);

    const complaints = [
      {
        title: 'Broken water pipe on MG Road',
        description: 'A major water pipe has burst near MG Road junction causing water logging and wastage. Needs immediate repair.',
        category: 'water',
        state: 'Karnataka',
        district: 'Mysuru',
        city: 'Hunsur',
        location: { lat: 12.3025, lng: 76.2927 },
        status: 'open',
        citizenId: citizens[0]._id,
        assignedOfficeCode: 'KA-MYS-HUN-WTR',
        upvotes: [citizens[1]._id, citizens[2]._id, citizens[3]._id],
        isPublic: true,
        createdAt: daysAgo(5)
      },
      {
        title: 'Pothole near bus stand',
        description: 'Large pothole near the main bus stand causing accidents for two-wheelers. Multiple people have fallen.',
        category: 'roads',
        state: 'Karnataka',
        district: 'Mysuru',
        city: 'Hunsur',
        location: { lat: 12.3045, lng: 76.2950 },
        status: 'in-progress',
        citizenId: citizens[1]._id,
        assignedOfficeCode: 'KA-MYS-HUN-RDS',
        upvotes: [citizens[0]._id, citizens[2]._id, citizens[3]._id, citizens[4]._id],
        isPublic: true,
        createdAt: daysAgo(10)
      },
      {
        title: 'Streetlight not working on 4th Cross',
        description: 'Street light has been non-functional for 2 weeks at 4th Cross, Vinoba Nagar. Area becomes very dark at night.',
        category: 'electricity',
        state: 'Karnataka',
        district: 'Mysuru',
        city: 'Hunsur',
        location: { lat: 12.3010, lng: 76.2900 },
        status: 'resolved',
        citizenId: citizens[2]._id,
        assignedOfficeCode: 'KA-MYS-HUN-ELE',
        upvotes: [citizens[0]._id],
        isPublic: true,
        createdAt: daysAgo(15),
        resolvedAt: daysAgo(8)
      },
      {
        title: 'Garbage not collected in Ward 7',
        description: 'Garbage has not been collected for the past 4 days in Ward 7. Foul smell and health hazard for residents.',
        category: 'sanitation',
        state: 'Karnataka',
        district: 'Mysuru',
        city: 'Hunsur',
        location: { lat: 12.3060, lng: 76.2880 },
        status: 'open',
        citizenId: citizens[3]._id,
        assignedOfficeCode: 'KA-MYS-HUN-SAN',
        upvotes: [citizens[0]._id, citizens[1]._id, citizens[2]._id, citizens[4]._id],
        isPublic: true,
        createdAt: daysAgo(3)
      },
      {
        title: 'Park bench broken at Nehru Park',
        description: 'Multiple benches at Nehru Park are broken and unusable. Park needs maintenance.',
        category: 'parks',
        state: 'Karnataka',
        district: 'Mysuru',
        city: 'Hunsur',
        location: { lat: 12.3035, lng: 76.2960 },
        status: 'open',
        citizenId: citizens[4]._id,
        assignedOfficeCode: 'KA-MYS-HUN-PRK',
        upvotes: [citizens[1]._id],
        isPublic: true,
        createdAt: daysAgo(7)
      },
      {
        title: 'Water supply irregular in Jayanagar',
        description: 'Water supply has become very irregular, coming only once in 3 days. Residents are struggling.',
        category: 'water',
        state: 'Karnataka',
        district: 'Mysuru',
        city: 'Hunsur',
        location: { lat: 12.3015, lng: 76.2940 },
        status: 'in-progress',
        citizenId: citizens[0]._id,
        assignedOfficeCode: 'KA-MYS-HUN-WTR',
        upvotes: [citizens[1]._id, citizens[2]._id],
        isPublic: true,
        createdAt: daysAgo(12)
      },
      {
        title: 'Road caved in near temple',
        description: 'Road has caved in near the old temple area due to recent rains. Very dangerous for vehicles.',
        category: 'roads',
        state: 'Karnataka',
        district: 'Mysuru',
        city: 'Hunsur',
        location: { lat: 12.3050, lng: 76.2910 },
        status: 'resolved',
        citizenId: citizens[2]._id,
        assignedOfficeCode: 'KA-MYS-HUN-RDS',
        upvotes: [citizens[0]._id, citizens[1]._id, citizens[3]._id],
        isPublic: true,
        createdAt: daysAgo(20),
        resolvedAt: daysAgo(5)
      },
      {
        title: 'Transformer overheating in Industrial Area',
        description: 'The transformer in the Industrial Area makes loud sounds and overheats frequently. Risk of fire.',
        category: 'electricity',
        state: 'Karnataka',
        district: 'Mysuru',
        city: 'Hunsur',
        location: { lat: 12.3070, lng: 76.2970 },
        status: 'open',
        citizenId: citizens[1]._id,
        assignedOfficeCode: 'KA-MYS-HUN-ELE',
        upvotes: [citizens[0]._id, citizens[2]._id, citizens[3]._id, citizens[4]._id],
        isPublic: true,
        createdAt: daysAgo(2)
      }
    ];

    await Complaint.insertMany(complaints);
    console.log(`📋 Created ${complaints.length} sample complaints`);

    console.log('\n=== DEMO CREDENTIALS ===');
    console.log('Municipal Head:    head@hunsurmun.in / head123');
    console.log('Water Officer:     water@hunsurmun.in / staff123');
    console.log('Roads Officer:     roads@hunsurmun.in / staff123');
    console.log('Electricity Officer: elec@hunsurmun.in / staff123');
    console.log('\nCitizen Phone Numbers: 9876543210, 9876543211, 9876543212, 9876543214');
    console.log('Citizen Aadhaar (last 4): 1234');
    console.log('========================\n');

    await mongoose.disconnect();
    console.log('✅ Seeding complete. Database disconnected.');
    process.exit(0);
  } catch (err) {
    console.error('❌ Seeding error:', err);
    process.exit(1);
  }
};

seedData();
