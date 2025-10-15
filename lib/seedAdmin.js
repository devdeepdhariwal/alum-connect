import connectDB from './mongoose.js';
import { hashPassword } from './auth.js';
import User from '../models/User.js';
import { seedUniversities } from './seedUniversities.js';

export async function createAdminUser() {
  try {
    await connectDB();

    // Seed universities first
    await seedUniversities();

    const adminEmail = process.env.ADMIN_EMAIL;
    const adminPassword = process.env.ADMIN_PASSWORD;

    if (!adminEmail || !adminPassword) {
      console.log('Admin credentials not found in environment variables');
      return null;
    }

    const existingAdmin = await User.findOne({ 
      email: adminEmail.toLowerCase(),
      role: 'admin' 
    });

    if (existingAdmin) {
      console.log('Admin user already exists');
      return existingAdmin;
    }

    const hashedPassword = await hashPassword(adminPassword);
    
    const adminUser = new User({
      name: 'System Administrator',
      email: adminEmail.toLowerCase(),
      password: hashedPassword,
      role: 'admin',
      lastLoginAt: new Date()
    });

    await adminUser.save();
    console.log('Admin user created successfully');
    return adminUser;

  } catch (error) {
    console.error('Error creating admin user:', error);
    throw error;
  }
}
