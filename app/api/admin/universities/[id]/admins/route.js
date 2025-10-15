import { NextResponse } from 'next/server';
import connectDB from '../../../../../../lib/mongoose';
import { getUserFromToken, hashPassword } from '../../../../../../lib/auth';
import University from '../../../../../../models/University';
import User from '../../../../../../models/User';

export async function GET(request, { params }) {
  try {
    await connectDB();
    
    // Verify admin access
    const userInfo = await getUserFromToken(request);
    if (!userInfo || userInfo.role !== 'admin') {
      return NextResponse.json(
        { error: 'Unauthorized access' },
        { status: 403 }
      );
    }

    // Get university
    const university = await University.findById(params.id);
    if (!university) {
      return NextResponse.json(
        { error: 'University not found' },
        { status: 404 }
      );
    }

    // Get university admins
    const admins = await User.find({
      university: params.id,
      role: 'university'
    }).select('name email isVerified isUniVerified createdAt').lean();

    return NextResponse.json({
      university: {
        id: university._id,
        name: university.name,
        code: university.code
      },
      admins
    });

  } catch (error) {
    console.error('University admins fetch error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch university admins' },
      { status: 500 }
    );
  }
}

export async function POST(request, { params }) {
  try {
    await connectDB();
    
    // Verify admin access
    const userInfo = await getUserFromToken(request);
    if (!userInfo || userInfo.role !== 'admin') {
      return NextResponse.json(
        { error: 'Unauthorized access' },
        { status: 403 }
      );
    }

    const { name, email, password, permissions } = await request.json();

    // Validate required fields
    if (!name || !email || !password) {
      return NextResponse.json(
        { error: 'Name, email, and password are required' },
        { status: 400 }
      );
    }

    // Check if university exists
    const university = await University.findById(params.id);
    if (!university) {
      return NextResponse.json(
        { error: 'University not found' },
        { status: 404 }
      );
    }

    // Check if user already exists
    const existingUser = await User.findOne({ email: email.toLowerCase() });
    if (existingUser) {
      return NextResponse.json(
        { error: 'User with this email already exists' },
        { status: 400 }
      );
    }

    // Create university admin
    const hashedPassword = await hashPassword(password);
    
    const adminUser = new User({
      name,
      email: email.toLowerCase(),
      password: hashedPassword,
      role: 'university',
      university: params.id,
      isVerified: true, // University admins are auto-verified
      isUniVerified: true,
      permissions: permissions || [
        'manage_students',
        'manage_faculty', 
        'manage_alumni',
        'view_analytics',
        'manage_events'
      ]
    });

    await adminUser.save();

    // Return admin data (without password)
    const adminData = {
      id: adminUser._id,
      name: adminUser.name,
      email: adminUser.email,
      role: adminUser.role,
      university: adminUser.university,
      permissions: adminUser.permissions,
      isVerified: adminUser.isVerified,
      isUniVerified: adminUser.isUniVerified,
      createdAt: adminUser.createdAt
    };

    return NextResponse.json({
      message: 'University admin created successfully',
      admin: adminData
    }, { status: 201 });

  } catch (error) {
    console.error('University admin creation error:', error);
    
    if (error.code === 11000) {
      return NextResponse.json(
        { error: 'Admin with this email already exists' },
        { status: 400 }
      );
    }
    
    if (error.name === 'ValidationError') {
      const validationErrors = Object.values(error.errors).map(err => err.message);
      return NextResponse.json(
        { error: validationErrors.join(', ') },
        { status: 400 }
      );
    }
    
    return NextResponse.json(
      { error: 'Failed to create university admin' },
      { status: 500 }
    );
  }
}
