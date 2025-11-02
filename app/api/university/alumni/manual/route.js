import { NextResponse } from 'next/server';
import connectDB from '../../../../../lib/mongoose';
import Alumni from '../../../../../models/Alumni';
import { getUserFromToken, hashPassword } from '../../../../../lib/auth';
import { sendAlumniWelcomeEmail } from '../../../../../lib/email';
import { generateAlumniPassword } from '../../../../../lib/passwordGenerator';

export async function POST(request) {
  try {
    await connectDB();

    // Custom auth check
    const user = await getUserFromToken(request);
    
    if (!user) {
      return NextResponse.json(
        { error: 'Authentication required. Please log in.' },
        { status: 401 }
      );
    }
    
    if (user.role !== 'university') {
      return NextResponse.json(
        { error: 'Insufficient permissions. University admin access required.' },
        { status: 403 }
      );
    }

    const alumniData = await request.json();

    console.log('Manual alumni add - User:', user.email, 'Role:', user.role);
    console.log('Alumni data received:', alumniData);

    // Validate required fields
    if (!alumniData.name || !alumniData.email || !alumniData.department || !alumniData.passOutYear) {
      return NextResponse.json(
        { error: 'Name, email, department, and pass out year are required' },
        { status: 400 }
      );
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(alumniData.email)) {
      return NextResponse.json(
        { error: 'Please enter a valid email address' },
        { status: 400 }
      );
    }

    // Validate pass out year
    const currentYear = new Date().getFullYear();
    const passOutYear = parseInt(alumniData.passOutYear || alumniData.graduationYear);
    
    if (passOutYear > currentYear || passOutYear < 1950) {
      return NextResponse.json(
        { error: 'Please enter a valid pass out year' },
        { status: 400 }
      );
    }

    // Check if alumni already exists
    const existingAlumni = await Alumni.findOne({
      email: alumniData.email.toLowerCase(),
      university: user.university,
      role: 'alumni'
    });

    if (existingAlumni) {
      return NextResponse.json(
        { error: 'Alumni with this email already exists' },
        { status: 409 }
      );
    }

    // ✅ Generate unique password for this alumni
    const plainPassword = generateAlumniPassword(
      alumniData.name,
      passOutYear
    );
    console.log('Generated password for alumni:', plainPassword);

    // ✅ Hash the password for database storage
    const hashedPassword = await hashPassword(plainPassword);

    // Create new alumni using discriminator model
    const newAlumni = new Alumni({
      // Base User fields (required)
      name: alumniData.name.trim(),
      email: alumniData.email.toLowerCase().trim(),
      password: hashedPassword, // ✅ Store hashed password
      role: 'alumni',
      university: user.university,
      
      // Verification fields (manually added alumni are pre-verified)
      isVerified: false, // Will be set to true on first login
      isUniVerified: true, // University auto-verified
      isActive: true,
      isBlocked: false,
      
      // Alumni-specific fields
      rollNo: alumniData.rollNo?.toUpperCase().trim() || undefined,
      department: alumniData.department.trim(),
      passOutYear: passOutYear,
      
      // Contact info
      phone: alumniData.phone?.trim() || undefined,
      address: alumniData.address?.trim() || undefined,
      
      // Academic info
      cgpa: alumniData.cgpa ? parseFloat(alumniData.cgpa) : undefined,
      
      // Career info
      isPlaced: !!(alumniData.currentCompany || alumniData.company),
      currentRole: alumniData.currentRole?.trim() || undefined,
      company: alumniData.currentCompany?.trim() || alumniData.company?.trim() || undefined,
      experienceYears: alumniData.experienceYears ? parseInt(alumniData.experienceYears) : undefined,
      salary: alumniData.salary ? parseFloat(alumniData.salary) : undefined,
      
      // Professional info
      linkedinProfile: alumniData.linkedinProfile?.trim() || undefined,
      skills: alumniData.skills || [],
      achievements: alumniData.achievements || [],
      
      // Mentorship
      mentorshipAvailable: alumniData.mentorshipAvailable || false,
      mentorshipAreas: alumniData.mentorshipAreas || [],
      preferredContactMethod: alumniData.preferredContactMethod || 'email',
      
      // Import tracking
      importedFrom: 'manual',
      importedAt: new Date(),
      importedBy: user._id,
      verifiedAt: new Date(),
      verifiedBy: user._id,
      emailSent: false,
      verificationRequested: false
    });

    await newAlumni.save();
    console.log('Alumni saved to database:', newAlumni._id);

    // ✅ Send welcome email with PLAIN password
    try {
      const emailResult = await sendAlumniWelcomeEmail(
        newAlumni.email,
        newAlumni.name,
        newAlumni.department,
        newAlumni.passOutYear,
        user.universityName || 'Your University',
        plainPassword // ✅ Send plain password
      );
      
      if (emailResult && emailResult.success) {
        console.log('Welcome email sent successfully to:', newAlumni.email);
        await newAlumni.markEmailSent();
      } else {
        console.error('Failed to send welcome email:', emailResult?.error);
      }
    } catch (emailError) {
      console.error('Email sending error:', emailError);
    }

    return NextResponse.json({
      success: true,
      message: 'Alumni added and verified successfully',
      alumni: {
        id: newAlumni._id,
        name: newAlumni.name,
        email: newAlumni.email,
        department: newAlumni.department,
        passOutYear: newAlumni.passOutYear,
        rollNo: newAlumni.rollNo,
        isPlaced: newAlumni.isPlaced,
        currentRole: newAlumni.currentRole,
        company: newAlumni.company,
        isVerified: newAlumni.isVerified,
        isUniVerified: newAlumni.isUniVerified,
        isActive: newAlumni.isActive,
        createdAt: newAlumni.createdAt
      },
      // Include generated password in response for admin reference
      temporaryPassword: plainPassword
    }, { status: 201 });

  } catch (error) {
    console.error('Manual alumni add error:', error);
    
    if (error.code === 11000) {
      const field = Object.keys(error.keyPattern)[0];
      return NextResponse.json(
        { error: `Alumni with this ${field} already exists` },
        { status: 409 }
      );
    }
    
    if (error.name === 'ValidationError') {
      const validationErrors = Object.values(error.errors).map(err => err.message);
      return NextResponse.json(
        { error: `Validation failed: ${validationErrors.join(', ')}` },
        { status: 400 }
      );
    }
    
    return NextResponse.json(
      { error: 'Failed to add alumni. Please try again.' },
      { status: 500 }
    );
  }
}
