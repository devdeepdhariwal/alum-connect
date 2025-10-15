import { NextResponse } from 'next/server';
import connectDB from '../../../../lib/mongoose';
import User from '../../../../models/User';
import { generateOTP } from '../../../../lib/auth';
import { sendOTPEmail } from '../../../../lib/email';

export async function POST(request) {
  try {
    await connectDB();
    
    const { email } = await request.json();

    if (!email) {
      return NextResponse.json(
        { error: 'Email is required' },
        { status: 400 }
      );
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return NextResponse.json(
        { error: 'Please enter a valid email address' },
        { status: 400 }
      );
    }

    // Find user
    const user = await User.findOne({ 
      email: email.toLowerCase().trim(),
      isVerified: false 
    });

    if (!user) {
      return NextResponse.json(
        { error: 'User not found or email already verified' },
        { status: 404 }
      );
    }

    // Check rate limiting (prevent spam)
    const lastOTPTime = user.verificationTokenExpiry ? 
      new Date(user.verificationTokenExpiry.getTime() - (10 * 60 * 1000)) : null;
    
    if (lastOTPTime && (Date.now() - lastOTPTime.getTime()) < 60000) { // 1 minute
      return NextResponse.json(
        { error: 'Please wait before requesting another OTP' },
        { status: 429 }
      );
    }

    // Generate new OTP
    const otp = generateOTP();
    const otpExpiry = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

    // Update user with new OTP
    user.verificationToken = otp;
    user.verificationTokenExpiry = otpExpiry;
    await user.save();

    // Send OTP email
    try {
      const emailResult = await sendOTPEmail(email, otp, user.name);
      if (!emailResult || !emailResult.success) {
        throw new Error(emailResult?.error || 'Email sending failed');
      }
    } catch (emailError) {
      console.error('Failed to send OTP email:', emailError);
      return NextResponse.json(
        { error: 'Failed to send verification email. Please try again.' },
        { status: 500 }
      );
    }

    return NextResponse.json({
      message: 'A new verification code has been sent to your email.',
      email: user.email
    }, { status: 200 });

  } catch (error) {
    console.error('Resend OTP error:', error);
    return NextResponse.json(
      { error: 'Failed to resend verification code. Please try again.' },
      { status: 500 }
    );
  }
}
