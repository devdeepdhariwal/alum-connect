// app/api/auth/login/route.js
import { NextResponse } from 'next/server';
import connectDB from '../../../../lib/mongoose';
import { comparePassword, generateToken } from '../../../../lib/auth';
import { createAdminUser } from '../../../../lib/seedAdmin';
import User from '../../../../models/User';
// Import discriminator models to ensure they're registered
import Student from '../../../../models/Student';
import Alumni from '../../../../models/Alumni';
import Faculty from '../../../../models/Faculty';


export async function POST(request) {
  try {
    await connectDB();
    
    const { email, password } = await request.json();

    if (!email || !password) {
      return NextResponse.json(
        { error: 'Email and password are required' },
        { status: 400 }
      );
    }

    // Admin user creation logic
    const adminEmail = process.env.ADMIN_EMAIL;
    if (email.toLowerCase() === adminEmail?.toLowerCase()) {
      try {
        await createAdminUser();
      } catch (adminError) {
        console.error('Failed to create admin user:', adminError);
      }
    }

    // Find user with university details
    const user = await User.findOne({ 
      email: email.toLowerCase() 
    }).populate('university', 'name code isActive');

    if (!user) {
      return NextResponse.json(
        { error: 'Invalid email or password' },
        { status: 401 }
      );
    }

    // Verify password
    const isValidPassword = await comparePassword(password, user.password);
    if (!isValidPassword) {
      return NextResponse.json(
        { error: 'Invalid email or password' },
        { status: 401 }
      );
    }

    // Check if account is blocked or inactive
    if (user.isBlocked) {
      return NextResponse.json(
        { 
          error: 'Account blocked',
          code: 'ACCOUNT_BLOCKED',
          message: 'Your account has been blocked. Please contact your institution.'
        },
        { status: 403 }
      );
    }

    if (!user.isActive) {
      return NextResponse.json(
        { 
          error: 'Account inactive',
          code: 'ACCOUNT_INACTIVE',
          message: 'Your account is inactive. Please contact support.'
        },
        { status: 403 }
      );
    }

    // NEW: Verification checks based on importedFrom
    if (user.role !== 'admin' && user.role !== 'university') {
      // Check if university is active
      if (user.university && !user.university.isActive) {
        return NextResponse.json(
          { 
            error: 'University inactive',
            code: 'UNIVERSITY_INACTIVE',
            message: 'Your university account is currently inactive.'
          },
          { status: 403 }
        );
      }

      // Determine verification requirements based on import source
      const isSelfRegistered = !user.importedFrom || user.importedFrom === 'self-registration';
      const isImported = user.importedFrom === 'excel' || user.importedFrom === 'manual';

      if (isSelfRegistered) {
        // Self-registered users: Check BOTH email and university verification
        if (!user.isVerified) {
          return NextResponse.json(
            { 
              error: 'Email not verified',
              code: 'EMAIL_NOT_VERIFIED',
              message: 'Please verify your email address to continue. Check your inbox for the verification link.',
              email: user.email
            },
            { status: 403 }
          );
        }

        if (!user.isUniVerified) {
          return NextResponse.json(
            { 
              error: 'University verification pending',
              code: 'UNI_VERIFICATION_PENDING',
              message: 'Your account is pending university verification. Please contact your institution.'
            },
            { status: 403 }
          );
        }
      } else if (isImported) {
        // Imported users: Only check university verification
        // Auto-verify email on first login if not already verified
        if (!user.isVerified) {
          user.isVerified = true;
          user.emailVerifiedAt = new Date();
          await user.save();
        }

        // Check university verification
        if (!user.isUniVerified) {
          return NextResponse.json(
            { 
              error: 'University verification pending',
              code: 'UNI_VERIFICATION_PENDING',
              message: 'Your account is pending university verification. Please contact your institution.'
            },
            { status: 403 }
          );
        }
      }
    }

    // Update last login timestamp
    await user.updateLastLogin();

    // Generate JWT tokens
    const accessTokenPayload = {
      userId: user._id.toString(),
      email: user.email,
      role: user.role,
      ...(user.role !== 'admin' && user.university && { 
        university: user.university._id.toString() 
      }),
      type: 'access'
    };

    const refreshTokenPayload = {
      userId: user._id.toString(),
      tokenVersion: user.tokenVersion,
      type: 'refresh'
    };

    const accessToken = await generateToken(accessTokenPayload, '15m');
    const refreshToken = await generateToken(refreshTokenPayload, '7d');

    // Build user data response
    const userData = {
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      profilePicture: user.profilePicture,
      isVerified: user.isVerified,
      isUniVerified: user.isUniVerified,
      isActive: user.isActive,
      importedFrom: user.importedFrom, // Include this for frontend reference
      ...(user.role !== 'admin' && user.university && { 
        university: {
          id: user.university._id,
          name: user.university.name,
          code: user.university.code
        }
      })
    };

    // Add role-specific data
    if (user.role === 'student') {
      userData.rollNo = user.rollNo;
      userData.department = user.department;
      userData.year = user.year;
      userData.semester = user.semester;
      userData.batch = user.batch;
      userData.cgpa = user.cgpa;
    } else if (user.role === 'faculty') {
      userData.department = user.department;
      userData.designation = user.designation;
      userData.employeeId = user.employeeId;
      userData.qualification = user.qualification;
      userData.specialization = user.specialization;
      userData.experienceYears = user.experienceYears;
    } else if (user.role === 'alumni') {
      userData.department = user.department;
      userData.passOutYear = user.passOutYear;
      userData.rollNo = user.rollNo;
      userData.isPlaced = user.isPlaced;
      userData.currentRole = user.currentRole;
      userData.company = user.company || user.currentCompany;
      userData.cgpa = user.cgpa;
      userData.mentorshipAvailable = user.mentorshipAvailable;
    } else if (user.role === 'admin') {
      userData.permissions = [
        'manage_users', 
        'manage_universities', 
        'manage_verifications', 
        'view_analytics'
      ];
    }

    const response = NextResponse.json({
      message: 'Login successful',
      user: userData,
      redirectUrl: `/dashboard/${user.role}`
    });

    // Set cookies
    const cookieOptions = {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/'
    };

    response.cookies.set('accessToken', accessToken, {
      ...cookieOptions,
      maxAge: 15 * 60 // 15 minutes
    });

    response.cookies.set('refreshToken', refreshToken, {
      ...cookieOptions,
      maxAge: 7 * 24 * 60 * 60 // 7 days
    });

    return response;

  } catch (error) {
    console.error('Login error:', error);
    
    if (error.name === 'MongooseServerSelectionError') {
      return NextResponse.json(
        { error: 'Database connection failed. Please try again later.' },
        { status: 503 }
      );
    }
    
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
