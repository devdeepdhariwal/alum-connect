import { NextResponse } from 'next/server';
import connectDB from '../../../../lib/mongoose';
import { hashPassword, generateOTP, signupRateLimit } from '../../../../lib/auth';
import { sendOTPEmail } from '../../../../lib/email';
import User from '../../../../models/User';
import Student from '../../../../models/Student';
import Faculty from '../../../../models/Faculty';
import Alumni from '../../../../models/Alumni';
import University from '../../../../models/University';


export async function POST(request) {
  try {
    await connectDB();
    
    const body = await request.json();
    const { role, name, email, password, ...roleSpecificData } = body;

    // Get client IP for rate limiting
    const clientIP = request.headers.get('x-forwarded-for')?.split(',')[0] || 
                     request.headers.get('x-real-ip') || 
                     'unknown';

    // Apply rate limiting
    if (!signupRateLimit(clientIP)) {
      return NextResponse.json(
        { error: 'Too many signup attempts. Please try again later.' },
        { status: 429 }
      );
    }

    // Validate required fields
    if (!name || !email || !password || !role) {
      return NextResponse.json(
        { error: 'Missing required fields: name, email, password, and role are required' },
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

    // Validate password strength
    if (password.length < 6) {
      return NextResponse.json(
        { error: 'Password must be at least 6 characters long' },
        { status: 400 }
      );
    }

    // Validate role
    const validRoles = ['student', 'faculty', 'alumni', 'university', 'admin'];
    if (!validRoles.includes(role)) {
      return NextResponse.json(
        { error: 'Invalid role specified' },
        { status: 400 }
      );
    }

    // Check if user already exists (email is unique across all roles)
    const existingUser = await User.findOne({ email: email.toLowerCase() });
    if (existingUser) {
      return NextResponse.json(
        { error: 'An account with this email address already exists' },
        { status: 409 }
      );
    }

    // Validate university exists and is active (except for admin)
    let universityData = null;
    if (role !== 'admin' && roleSpecificData.university) {
      universityData = await University.findById(roleSpecificData.university);
      if (!universityData) {
        return NextResponse.json(
          { error: 'Invalid university selected. Please choose a valid university.' },
          { status: 400 }
        );
      }

      // Check if university is active
      if (!universityData.isActive) {
        return NextResponse.json(
          { error: 'Selected university is currently inactive. Please contact support.' },
          { status: 400 }
        );
      }
    }

    // Hash password
    const hashedPassword = await hashPassword(password);
    
    // Generate OTP
    const otp = generateOTP();
    const otpExpiry = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

    // Prepare base user data
    const userData = {
      name: name.trim(),
      email: email.toLowerCase().trim(),
      password: hashedPassword,
      role,
      university: roleSpecificData.university || null,
      verificationToken: otp,
      verificationTokenExpiry: otpExpiry,
      isVerified: false,
      isUniVerified: false,
      isActive: true,
      isBlocked: false
    };

    let newUser;
    let isPreApproved = false;

    // Create user based on role with enhanced validation
    switch (role) {
      case 'student':
        const { rollNo, department, year, semester, batch, cgpa, phone, address } = roleSpecificData;
        
        if (!rollNo || !department || !year) {
          return NextResponse.json(
            { error: 'Roll number, department, and year are required for students' },
            { status: 400 }
          );
        }

        // Validate year
        const yearInt = parseInt(year);
        if (isNaN(yearInt) || yearInt < 1 || yearInt > 6) {
          return NextResponse.json(
            { error: 'Year must be a number between 1 and 6' },
            { status: 400 }
          );
        }

        // Check if roll number already exists for the same university
        const existingStudent = await Student.findOne({
          rollNo: rollNo.trim().toUpperCase(),
          university: roleSpecificData.university
        });
        
        if (existingStudent) {
          return NextResponse.json(
            { error: 'A student with this roll number already exists in this university' },
            { status: 409 }
          );
        }

        // UPDATED: Check if student was imported from Excel (has importedFrom field)
        // This checks for existing records that were bulk imported
        const importedStudent = await Student.findOne({
          email: email.toLowerCase().trim(),
          university: roleSpecificData.university,
          importedFrom: 'excel'
        });

        // If student was imported, auto-verify for university
        if (importedStudent) {
          userData.isUniVerified = true;
          isPreApproved = true;
          console.log(`Imported student found - auto-verifying university access for: ${email}`);
        }

        newUser = new Student({
          ...userData,
          rollNo: rollNo.trim().toUpperCase(),
          department: department.trim(),
          year: yearInt,
          semester: semester ? parseInt(semester) : undefined,
          batch: batch ? batch.trim() : undefined,
          cgpa: cgpa ? parseFloat(cgpa) : undefined,
          phone: phone ? phone.trim() : undefined,
          address: address ? address.trim() : undefined,
          importedFrom: 'self-registration' // Mark as self-registered
        });
        break;

      case 'faculty':
        const { 
          department: facultyDept, 
          designation, 
          employeeId, 
          qualification,
          specialization,
          experienceYears,
          phone: facultyPhone,
          officeLocation
        } = roleSpecificData;
        
        if (!facultyDept || !designation) {
          return NextResponse.json(
            { error: 'Department and designation are required for faculty members' },
            { status: 400 }
          );
        }

        // Check if employee ID already exists (if provided)
        if (employeeId) {
          const existingFaculty = await Faculty.findOne({ 
            employeeId: employeeId.trim().toUpperCase(),
            university: roleSpecificData.university 
          });
          
          if (existingFaculty) {
            return NextResponse.json(
              { error: 'A faculty member with this employee ID already exists in this university' },
              { status: 409 }
            );
          }
        }

        // UPDATED: Check if faculty was imported from Excel
        const importedFaculty = await Faculty.findOne({
          email: email.toLowerCase().trim(),
          university: roleSpecificData.university,
          importedFrom: 'excel'
        });

        if (importedFaculty) {
          userData.isUniVerified = true;
          isPreApproved = true;
          console.log(`Imported faculty found - auto-verifying university access for: ${email}`);
        }

        newUser = new Faculty({
          ...userData,
          department: facultyDept.trim(),
          designation: designation.trim(),
          employeeId: employeeId ? employeeId.trim().toUpperCase() : undefined,
          qualification: qualification ? qualification.trim() : undefined,
          specialization: specialization ? specialization.trim() : undefined,
          experienceYears: experienceYears ? parseInt(experienceYears) : undefined,
          phone: facultyPhone ? facultyPhone.trim() : undefined,
          officeLocation: officeLocation ? officeLocation.trim() : undefined,
          importedFrom: 'self-registration'
        });
        break;

      case 'alumni':
        const { 
          department: alumniDept, 
          passOutYear, 
          isPlaced, 
          currentRole, 
          company,
          rollNo: alumniRollNo,
          cgpa: alumniCgpa,
          phone: alumniPhone,
          address: alumniAddress,
          mentorshipAvailable
        } = roleSpecificData;
        
        if (!alumniDept || !passOutYear) {
          return NextResponse.json(
            { error: 'Department and pass out year are required for alumni' },
            { status: 400 }
          );
        }

        // Validate pass out year
        const passOutYearInt = parseInt(passOutYear);
        const currentYear = new Date().getFullYear();
        if (isNaN(passOutYearInt) || passOutYearInt < 1950 || passOutYearInt > currentYear) {
          return NextResponse.json(
            { error: `Pass out year must be a number between 1950 and ${currentYear}` },
            { status: 400 }
          );
        }

        // Validate placement information
        if (isPlaced && (!currentRole || !company)) {
          return NextResponse.json(
            { error: 'Current role and company are required when marked as placed' },
            { status: 400 }
          );
        }

        // UPDATED: Check if alumni was imported from Excel
        const importedAlumni = await Alumni.findOne({
          email: email.toLowerCase().trim(),
          university: roleSpecificData.university,
          importedFrom: 'excel'
        });

        if (importedAlumni) {
          userData.isUniVerified = true;
          isPreApproved = true;
          console.log(`Imported alumni found - auto-verifying university access for: ${email}`);
        }

        newUser = new Alumni({
          ...userData,
          department: alumniDept.trim(),
          passOutYear: passOutYearInt,
          rollNo: alumniRollNo ? alumniRollNo.trim().toUpperCase() : undefined,
          isPlaced: Boolean(isPlaced),
          currentRole: isPlaced && currentRole ? currentRole.trim() : undefined,
          company: isPlaced && company ? company.trim() : undefined,
          cgpa: alumniCgpa ? parseFloat(alumniCgpa) : undefined,
          phone: alumniPhone ? alumniPhone.trim() : undefined,
          address: alumniAddress ? alumniAddress.trim() : undefined,
          mentorshipAvailable: Boolean(mentorshipAvailable),
          importedFrom: 'self-registration'
        });
        break;

      case 'university':
        // University admin creation logic
        newUser = new User({
          ...userData,
          isUniVerified: true // University admins are pre-verified for university access
        });
        break;

      case 'admin':
        // Super admin creation (should be restricted)
        newUser = new User({
          ...userData,
          isVerified: true,
          isUniVerified: true,
          verificationToken: undefined,
          verificationTokenExpiry: undefined
        });
        break;

      default:
        return NextResponse.json(
          { error: 'Invalid role specified' },
          { status: 400 }
        );
    }

    // Save user
    await newUser.save();

    // Send OTP email (except for admin users)
    let emailSent = false;
    if (role !== 'admin') {
      try {
        const emailResult = await sendOTPEmail(email, otp, name);
        if (emailResult && emailResult.success) {
          emailSent = true;
          console.log(`OTP email sent successfully for ${role}:`, emailResult.messageId);
        } else {
          console.error('Failed to send OTP email:', emailResult?.error || 'Unknown error');
        }
      } catch (emailError) {
        console.error('Email sending exception:', emailError);
      }
    } else {
      emailSent = true; // Admin doesn't need OTP
    }

    // Prepare response
    const response = {
      message: role === 'admin' 
        ? 'Admin account created successfully'
        : emailSent 
          ? isPreApproved
            ? 'Account created successfully! Your email matches our records, so you are pre-approved. Please check your email for OTP verification.'
            : 'Account created successfully. Please check your email for OTP verification.'
          : 'Account created successfully. However, there was an issue sending the verification email. Please contact support.',
      userId: newUser._id,
      email: newUser.email,
      role: newUser.role,
      emailSent,
      requiresEmailVerification: role !== 'admin',
      requiresUniversityVerification: !newUser.isUniVerified && role !== 'admin',
      isPreApproved: isPreApproved
    };

    // Add university name to response if available
    if (universityData) {
      response.university = {
        id: universityData._id,
        name: universityData.name,
        code: universityData.code
      };
    }

    return NextResponse.json(response, { status: 201 });

  } catch (error) {
    console.error('Signup error:', error);
    
    // Handle specific MongoDB errors
    if (error.code === 11000) {
      const field = Object.keys(error.keyPattern)[0];
      let errorMessage = 'A user with this information already exists';
      
      // Customize error message based on field
      if (field === 'email') {
        errorMessage = 'An account with this email address already exists';
      } else if (field === 'rollNo') {
        errorMessage = 'A student with this roll number already exists in this university';
      } else if (field === 'employeeId') {
        errorMessage = 'A faculty member with this employee ID already exists';
      }
      
      return NextResponse.json(
        { error: errorMessage },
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

    // Handle cast errors (invalid ObjectId)
    if (error.name === 'CastError') {
      return NextResponse.json(
        { error: 'Invalid data format provided. Please check your input.' },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { error: 'Registration failed due to a server error. Please try again later.' },
      { status: 500 }
    );
  }
}
