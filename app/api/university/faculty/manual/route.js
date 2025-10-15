import { NextResponse } from 'next/server';
import connectDB from '../../../../../lib/mongoose';
import Faculty from '../../../../../models/Faculty';
import { getUserFromToken, hashPassword } from '../../../../../lib/auth';
import { sendFacultyWelcomeEmail } from '../../../../../lib/email';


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

    const facultyData = await request.json();

    console.log('Manual faculty add - User:', user.email, 'Role:', user.role);
    console.log('Faculty data received:', facultyData);

    // Validate required fields
    if (!facultyData.name || !facultyData.email || !facultyData.department || !facultyData.designation) {
      return NextResponse.json(
        { error: 'Name, email, department, and designation are required' },
        { status: 400 }
      );
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(facultyData.email)) {
      return NextResponse.json(
        { error: 'Please enter a valid email address' },
        { status: 400 }
      );
    }

    // Check if faculty already exists (in unified User collection)
    const existingFaculty = await Faculty.findOne({
      email: facultyData.email.toLowerCase(),
      university: user.university,
      role: 'faculty'
    });

    if (existingFaculty) {
      return NextResponse.json(
        { error: 'Faculty with this email already exists' },
        { status: 409 }
      );
    }

    // Check if employee ID already exists (if provided)
    if (facultyData.employeeId) {
      const existingByEmployeeId = await Faculty.findOne({
        employeeId: facultyData.employeeId.toUpperCase().trim(),
        university: user.university,
        role: 'faculty'
      });

      if (existingByEmployeeId) {
        return NextResponse.json(
          { error: 'Faculty with this employee ID already exists' },
          { status: 409 }
        );
      }
    }

    // Generate default password for manually added faculty
    const defaultPassword = await hashPassword('AlumConnect@2024');

    // Create new faculty using discriminator model
    const newFaculty = new Faculty({
      // Base User fields (required)
      name: facultyData.name.trim(),
      email: facultyData.email.toLowerCase().trim(),
      password: defaultPassword, // Required by User model
      role: 'faculty', // Required for discriminator
      university: user.university,
      
      // Verification fields (manually added faculty are pre-verified)
      isVerified: false, // Email auto-verified
      isUniVerified: true, // University auto-verified
      isActive: true,
      isBlocked: false,
      emailVerifiedAt: new Date(),
      
      // Faculty-specific fields
      employeeId: facultyData.employeeId?.toUpperCase().trim() || undefined,
      department: facultyData.department.trim(),
      designation: facultyData.designation.trim(),
      qualification: facultyData.qualification?.trim() || undefined,
      specialization: facultyData.specialization?.trim() || undefined,
      experienceYears: facultyData.experienceYears ? parseInt(facultyData.experienceYears) : undefined,
      
      // Contact & Office Info
      phone: facultyData.phone?.trim() || undefined,
      officeLocation: facultyData.officeLocation?.trim() || undefined,
      officeHours: facultyData.officeHours?.trim() || undefined,
      officePhone: facultyData.officePhone?.trim() || undefined,
      
      // Teaching
      coursesTeaching: facultyData.coursesTeaching || [],
      
      // Research
      researchAreas: facultyData.researchAreas || [],
      
      // Professional Links
      linkedinProfile: facultyData.linkedinProfile?.trim() || undefined,
      researchGateProfile: facultyData.researchGateProfile?.trim() || undefined,
      googleScholarProfile: facultyData.googleScholarProfile?.trim() || undefined,
      personalWebsite: facultyData.personalWebsite?.trim() || undefined,
      
      // Mentorship
      mentorshipAvailable: facultyData.mentorshipAvailable || false,
      mentorshipAreas: facultyData.mentorshipAreas || [],
      studentCapacity: facultyData.studentCapacity ? parseInt(facultyData.studentCapacity) : 10,
      
      // Import tracking
      importedFrom: 'manual',
      importedAt: new Date(),
      importedBy: user._id,
      verifiedAt: new Date(),
      verifiedBy: user._id,
      emailSent: false,
      verificationRequested: false
    });

    await newFaculty.save();
    console.log('Faculty saved to database:', newFaculty._id);

    // Send welcome email to faculty
    try {
      const emailResult = await sendFacultyWelcomeEmail(
        newFaculty.email,
        newFaculty.name,
        newFaculty.department,
        newFaculty.designation,
        user.universityName || 'Your University'
      );
      
      if (emailResult && emailResult.success) {
        console.log('Welcome email sent successfully to:', newFaculty.email);
        // Mark email as sent using instance method
        await newFaculty.markEmailSent();
      } else {
        console.error('Failed to send welcome email:', emailResult?.error);
      }
    } catch (emailError) {
      console.error('Email sending error:', emailError);
    }

    return NextResponse.json({
      success: true,
      message: 'Faculty added and verified successfully',
      faculty: {
        id: newFaculty._id,
        name: newFaculty.name,
        email: newFaculty.email,
        employeeId: newFaculty.employeeId,
        department: newFaculty.department,
        designation: newFaculty.designation,
        qualification: newFaculty.qualification,
        specialization: newFaculty.specialization,
        experienceYears: newFaculty.experienceYears,
        isVerified: newFaculty.isVerified,
        isUniVerified: newFaculty.isUniVerified,
        isActive: newFaculty.isActive,
        createdAt: newFaculty.createdAt
      }
    }, { status: 201 });

  } catch (error) {
    console.error('Manual faculty add error:', error);
    
    // Handle duplicate key errors
    if (error.code === 11000) {
      const field = Object.keys(error.keyPattern)[0];
      return NextResponse.json(
        { error: `Faculty with this ${field} already exists` },
        { status: 409 }
      );
    }
    
    // Handle validation errors
    if (error.name === 'ValidationError') {
      const validationErrors = Object.values(error.errors).map(err => err.message);
      return NextResponse.json(
        { error: `Validation failed: ${validationErrors.join(', ')}` },
        { status: 400 }
      );
    }
    
    return NextResponse.json(
      { error: 'Failed to add faculty. Please try again.' },
      { status: 500 }
    );
  }
}
