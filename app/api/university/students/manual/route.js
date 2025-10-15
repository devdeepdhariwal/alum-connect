import { NextResponse } from 'next/server';
import connectDB from '../../../../../lib/mongoose';
import Student from '../../../../../models/Student';
import { getUserFromToken, hashPassword } from '../../../../../lib/auth';
import { sendStudentWelcomeEmail } from '../../../../../lib/email';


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
    
    console.log('Manual student add - User authenticated:', {
      email: user.email,
      role: user.role,
      isVerified: user.isVerified,
      isUniVerified: user.isUniVerified
    });

    const studentData = await request.json();
    console.log('Student data received:', studentData);

    // Validate required fields
    if (!studentData.name || !studentData.email || !studentData.rollNo || !studentData.department) {
      return NextResponse.json(
        { error: 'Name, email, roll number, and department are required' },
        { status: 400 }
      );
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(studentData.email)) {
      return NextResponse.json(
        { error: 'Please enter a valid email address' },
        { status: 400 }
      );
    }

    // Validate year
    const year = parseInt(studentData.year) || 1;
    if (year < 1 || year > 6) {
      return NextResponse.json(
        { error: 'Year must be between 1 and 6' },
        { status: 400 }
      );
    }

    // Check if student already exists (in unified User collection)
    const existingStudent = await Student.findOne({
      $or: [
        { email: studentData.email.toLowerCase(), university: user.university },
        { rollNo: studentData.rollNo.toUpperCase(), university: user.university }
      ],
      role: 'student'
    });

    if (existingStudent) {
      return NextResponse.json(
        { error: 'Student with this email or roll number already exists' },
        { status: 409 }
      );
    }

    // Generate default password for manually added student
    const defaultPassword = await hashPassword('AlumConnect@2024');

    // Create new student using discriminator model
    const newStudent = new Student({
      // Base User fields (required)
      name: studentData.name.trim(),
      email: studentData.email.toLowerCase().trim(),
      password: defaultPassword, // Required by User model
      role: 'student', // Required for discriminator
      university: user.university,
      
      // Verification fields (manually added students are pre-verified)
      isVerified: false, // Email auto-verified
      isUniVerified: true, // University auto-verified
      isActive: true,
      isBlocked: false,
      emailVerifiedAt: new Date(),
      
      // Student-specific fields
      rollNo: studentData.rollNo.toUpperCase().trim(),
      department: studentData.department.trim(),
      year: year,
      semester: parseInt(studentData.semester) || undefined,
      batch: studentData.batch?.trim() || undefined,
      
      // Contact info
      phone: studentData.phone?.trim() || undefined,
      address: studentData.address?.trim() || undefined,
      
      // Academic info
      cgpa: studentData.cgpa ? parseFloat(studentData.cgpa) : undefined,
      
      // Skills & Interests (if provided)
      skills: studentData.skills || [],
      interests: studentData.interests || [],
      
      // Import tracking
      importedFrom: 'manual',
      importedAt: new Date(),
      importedBy: user._id,
      verifiedAt: new Date(),
      verifiedBy: user._id,
      emailSent: false
    });

    await newStudent.save();
    console.log('Student saved to database:', newStudent._id);

    // Send welcome email to student
    try {
      const emailResult = await sendStudentWelcomeEmail(
        newStudent.email,
        newStudent.name,
        newStudent.rollNo,
        newStudent.department,
        user.universityName || 'Your University'
      );
      
      if (emailResult?.success) {
        console.log('Welcome email sent successfully to:', newStudent.email);
        // Mark email as sent using instance method
        await newStudent.markEmailSent();
      } else {
        console.error('Failed to send welcome email:', emailResult?.error);
      }
    } catch (emailError) {
      console.error('Email sending error:', emailError);
    }

    return NextResponse.json({
      success: true,
      message: 'Student added and verified successfully',
      student: {
        id: newStudent._id,
        name: newStudent.name,
        email: newStudent.email,
        rollNo: newStudent.rollNo,
        department: newStudent.department,
        year: newStudent.year,
        semester: newStudent.semester,
        batch: newStudent.batch,
        cgpa: newStudent.cgpa,
        isVerified: newStudent.isVerified,
        isUniVerified: newStudent.isUniVerified,
        isActive: newStudent.isActive,
        createdAt: newStudent.createdAt
      }
    }, { status: 201 });

  } catch (error) {
    console.error('Manual student add error:', error);
    
    // Handle duplicate key errors
    if (error.code === 11000) {
      const field = Object.keys(error.keyPattern)[0];
      return NextResponse.json(
        { error: `Student with this ${field} already exists` },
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
      { error: 'Failed to add student. Please try again.' },
      { status: 500 }
    );
  }
}
