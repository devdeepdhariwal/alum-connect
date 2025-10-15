import { NextResponse } from 'next/server';
import connectDB from '../../../../lib/mongoose';
import User from '../../../../models/User';
import University from '../../../../models/University';
import Student from '../../../../models/Student';
import Faculty from '../../../../models/Faculty';
import Alumni from '../../../../models/Alumni';
import { generateAccessToken, generateRefreshToken } from '../../../../lib/auth';
import { sendWelcomeEmail } from '../../../../lib/email';


export async function POST(request) {
  try {
    await connectDB();
    
    const { email, otp } = await request.json();
    
    console.log('=== OTP VERIFICATION START ===');
    console.log('Email:', email);
    console.log('OTP:', otp);
    console.log('Timestamp:', new Date().toISOString());

    // Validate input
    if (!email || !otp) {
      console.log('Missing email or OTP');
      return NextResponse.json(
        { error: 'Email and OTP are required' },
        { status: 400 }
      );
    }

    // Validate OTP format (6 digits)
    if (!/^\d{6}$/.test(otp)) {
      console.log('Invalid OTP format:', otp);
      return NextResponse.json(
        { error: 'OTP must be a 6-digit number' },
        { status: 400 }
      );
    }

    const normalizedEmail = email.toLowerCase().trim();
    console.log('Normalized email:', normalizedEmail);

    // First, check if user exists at all
    const anyUser = await User.findOne({ email: normalizedEmail });
    console.log('User exists:', !!anyUser);
    if (anyUser) {
      console.log('User data:', {
        id: anyUser._id,
        email: anyUser.email,
        role: anyUser.role,
        isVerified: anyUser.isVerified,
        verificationToken: anyUser.verificationToken,
        verificationTokenExpiry: anyUser.verificationTokenExpiry
      });
    }

    // Check if user is already verified
    if (anyUser && anyUser.isVerified) {
      console.log('User already verified');
      return NextResponse.json(
        { error: 'This email is already verified. Please log in.' },
        { status: 400 }
      );
    }

    // Find user with valid OTP
    console.log('Searching for user with OTP...');
    const user = await User.findOne({ 
      email: normalizedEmail,
      verificationToken: otp,
      verificationTokenExpiry: { $gt: new Date() }
    }).populate('university', 'name code isActive');

    console.log('User found with valid OTP:', !!user);

    if (!user) {
      console.log('No user found with valid OTP, checking for expired OTP...');
      
      // Check for expired OTP
      const expiredUser = await User.findOne({
        email: normalizedEmail,
        verificationToken: otp,
        verificationTokenExpiry: { $lte: new Date() }
      });

      if (expiredUser) {
        console.log('Found user with expired OTP');
        console.log('Expiry time:', expiredUser.verificationTokenExpiry);
        console.log('Current time:', new Date());
        return NextResponse.json(
          { error: 'OTP has expired. Please request a new verification code.' },
          { status: 400 }
        );
      }

      // Check if user exists but with different OTP
      const userWithDifferentOTP = await User.findOne({
        email: normalizedEmail
      });

      if (userWithDifferentOTP) {
        console.log('User exists but OTP mismatch');
        console.log('Expected OTP:', userWithDifferentOTP.verificationToken);
        console.log('Provided OTP:', otp);
        return NextResponse.json(
          { error: 'Invalid OTP. Please check your email and try again.' },
          { status: 400 }
        );
      }

      console.log('No user found with this email');
      return NextResponse.json(
        { error: 'User not found. Please sign up first.' },
        { status: 404 }
      );
    }

    console.log('Verification successful, updating user...');

    // UPDATED: Check if this user was imported from Excel (auto-verify university)
    // This happens when user signs up after being bulk imported
    if (!user.isUniVerified && user.importedFrom === 'excel') {
      console.log(`User was imported via Excel - auto-verifying university access: ${user.email}`);
      user.isUniVerified = true;
    }

    // UPDATED: For all roles, check if there's an existing imported record with same email
    if (!user.isUniVerified && user.university) {
      try {
        let importedRecord = null;
        
        // Check based on role
        switch (user.role) {
          case 'student':
            importedRecord = await Student.findOne({
              email: user.email,
              university: user.university._id || user.university,
              importedFrom: 'excel',
              _id: { $ne: user._id } // Exclude current user
            });
            break;
            
          case 'faculty':
            importedRecord = await Faculty.findOne({
              email: user.email,
              university: user.university._id || user.university,
              importedFrom: 'excel',
              _id: { $ne: user._id }
            });
            break;
            
          case 'alumni':
            importedRecord = await Alumni.findOne({
              email: user.email,
              university: user.university._id || user.university,
              importedFrom: 'excel',
              _id: { $ne: user._id }
            });
            break;
        }

        if (importedRecord) {
          console.log(`Found imported ${user.role} record - auto-verifying university access`);
          user.isUniVerified = true;
          
          // Optional: Delete the old imported record if you want to avoid duplicates
          // await importedRecord.deleteOne();
          // console.log(`Deleted duplicate imported record: ${importedRecord._id}`);
        }
      } catch (checkError) {
        console.error('Error checking for imported records:', checkError);
      }
    }

    // Update user verification status
    user.isVerified = true;
    user.verificationToken = undefined;
    user.verificationTokenExpiry = undefined;
    user.emailVerifiedAt = new Date();
    
    // Mark email as sent (useful for tracking)
    if (user.markEmailSent) {
      await user.markEmailSent();
    }
    
    await user.save();

    console.log('User updated successfully');
    console.log('isUniVerified:', user.isUniVerified);

    // Generate tokens
    const tokenPayload = {
      userId: user._id,
      email: user.email,
      role: user.role,
      name: user.name,
      university: user.university?._id || user.university,
      isVerified: true,
      isUniVerified: user.isUniVerified,
      tokenVersion: user.tokenVersion || 1
    };

    console.log('Generating tokens...');
    const accessToken = await generateAccessToken(tokenPayload);
    const refreshToken = await generateRefreshToken({
      userId: user._id,
      email: user.email,
      tokenVersion: user.tokenVersion || 1
    });

    console.log('Tokens generated successfully');

    // Send welcome email (async, don't wait for it)
    sendWelcomeEmail(user.email, user.name, user.role).catch(err => {
      console.error('Welcome email error:', err);
    });

    // Prepare response data
    const userData = {
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      isVerified: true,
      isUniVerified: user.isUniVerified,
      profilePicture: user.profilePicture,
      emailVerifiedAt: user.emailVerifiedAt,
      createdAt: user.createdAt
    };

    // Add university info
    if (user.university) {
      userData.university = {
        id: user.university._id,
        name: user.university.name,
        code: user.university.code,
        isActive: user.university.isActive
      };
    }

    // Add role-specific data (discriminator pattern includes these automatically)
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
    } else if (user.role === 'alumni') {
      userData.department = user.department;
      userData.passOutYear = user.passOutYear;
      userData.rollNo = user.rollNo;
      userData.isPlaced = user.isPlaced;
      userData.currentRole = user.currentRole;
      userData.company = user.company || user.currentCompany;
      userData.mentorshipAvailable = user.mentorshipAvailable;
    }

    console.log('Creating response...');

    // Determine redirect based on university verification status
    let redirectTo;
    let message;

    if (user.isUniVerified) {
      redirectTo = `/dashboard/${user.role}`;
      message = 'Email verified successfully! Welcome to your dashboard.';
    } else {
      redirectTo = '/auth/pending-university-verification';
      message = 'Email verified successfully! Your account is pending university verification.';
    }

    // Create response
    const response = NextResponse.json({
      success: true,
      message: message,
      user: userData,
      redirectTo: redirectTo
    }, { status: 200 });

    // Set cookies
    response.cookies.set('accessToken', accessToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 15 * 60, // 15 minutes
      path: '/'
    });

    response.cookies.set('refreshToken', refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 7 * 24 * 60 * 60, // 7 days
      path: '/'
    });

    // Set user info cookie for client-side
    response.cookies.set('user-info', JSON.stringify({
      id: user._id,
      name: user.name,
      role: user.role,
      isVerified: true,
      isUniVerified: user.isUniVerified
    }), {
      httpOnly: false,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 7 * 24 * 60 * 60,
      path: '/'
    });

    console.log('=== OTP VERIFICATION SUCCESS ===');
    return response;

  } catch (error) {
    console.error('=== OTP VERIFICATION ERROR ===');
    console.error('Error details:', error);
    console.error('Stack trace:', error.stack);
    
    return NextResponse.json(
      { 
        success: false,
        error: 'Verification failed. Please try again later.',
        details: process.env.NODE_ENV === 'development' ? error.message : undefined
      },
      { status: 500 }
    );
  }
}
