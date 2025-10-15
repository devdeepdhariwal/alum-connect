import { NextResponse } from 'next/server';
import connectDB from '../../../../../lib/mongoose';
import Student from '../../../../../models/Student';
import University from '../../../../../models/University';
import { requireAuth } from '../../../../../lib/auth';
import { sendEmail } from '../../../../../lib/email';


export async function GET(request) {
  try {
    await connectDB();

    // Check authentication and authorization
    const authResult = await requireAuth(request, {
      requiredRoles: ['university'],
      requireEmailVerification: true,
      requireUniversityVerification: true
    });

    if (authResult.error) {
      return NextResponse.json(
        { error: authResult.error },
        { status: authResult.status }
      );
    }

    const { user } = authResult;

    // Get students who are registered but not university verified
    const verificationRequests = await Student.find({
      university: user.university,
      role: 'student',
      isVerified: true, // Email verified
      isUniVerified: false, // But not university verified
      isActive: true // Only active accounts
    })
    .select('name email rollNo department year semester batch cgpa phone createdAt')
    .sort({ createdAt: -1 })
    .limit(50);

    // Format the response with additional info
    const formattedRequests = verificationRequests.map(student => ({
      id: student._id,
      name: student.name,
      email: student.email,
      rollNo: student.rollNo,
      department: student.department,
      year: student.year,
      semester: student.semester,
      batch: student.batch,
      cgpa: student.cgpa,
      phone: student.phone,
      registeredAt: student.createdAt,
      daysWaiting: Math.floor((new Date() - new Date(student.createdAt)) / (1000 * 60 * 60 * 24))
    }));

    return NextResponse.json({
      requests: formattedRequests,
      count: formattedRequests.length
    });

  } catch (error) {
    console.error('Verification requests error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch verification requests' },
      { status: 500 }
    );
  }
}


export async function POST(request) {
  try {
    await connectDB();

    const authResult = await requireAuth(request, {
      requiredRoles: ['university'],
      requireEmailVerification: true,
      requireUniversityVerification: true
    });

    if (authResult.error) {
      return NextResponse.json(
        { error: authResult.error },
        { status: authResult.status }
      );
    }

    const { user } = authResult;
    const { studentId, action, rejectionReason } = await request.json();

    if (!studentId || !['approve', 'reject'].includes(action)) {
      return NextResponse.json(
        { error: 'Student ID and valid action (approve/reject) are required' },
        { status: 400 }
      );
    }

    // Find student pending verification
    const student = await Student.findOne({
      _id: studentId,
      university: user.university,
      role: 'student',
      isVerified: true,
      isUniVerified: false
    }).populate('university', 'name contactEmail');

    if (!student) {
      return NextResponse.json(
        { error: 'Student not found or already processed' },
        { status: 404 }
      );
    }

    if (action === 'approve') {
      // Use instance method from Student model
      await student.verifyStudent(user._id);

      // Send approval email to student
      try {
        await sendEmail({
          to: student.email,
          subject: 'University Verification Approved - AlumConnect',
          html: `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
              <h2 style="color: #16a34a;">✅ Verification Approved!</h2>
              <p>Dear ${student.name},</p>
              <p>Great news! Your university verification has been approved by ${student.university?.name || 'your university'}.</p>
              
              <div style="background-color: #f0fdf4; padding: 20px; border-radius: 8px; margin: 20px 0;">
                <h3 style="margin-top: 0; color: #15803d;">Your Account Details:</h3>
                <ul style="color: #166534; list-style: none; padding-left: 0;">
                  <li><strong>Name:</strong> ${student.name}</li>
                  <li><strong>Email:</strong> ${student.email}</li>
                  <li><strong>Roll No:</strong> ${student.rollNo}</li>
                  <li><strong>Department:</strong> ${student.department}</li>
                  <li><strong>Year:</strong> ${student.year}</li>
                </ul>
              </div>
              
              <div style="background-color: #eff6ff; padding: 20px; border-radius: 8px; margin: 20px 0;">
                <h3 style="margin-top: 0; color: #1e40af;">You now have full access to:</h3>
                <ul style="color: #1e3a8a;">
                  <li>✓ Connect with alumni and fellow students</li>
                  <li>✓ Access job opportunities and internships</li>
                  <li>✓ Join university events</li>
                  <li>✓ Find mentors from alumni network</li>
                  <li>✓ Participate in discussions</li>
                  <li>✓ View and update your profile</li>
                </ul>
              </div>
              
              <p style="text-align: center; margin: 30px 0;">
                <a href="${process.env.NEXT_PUBLIC_APP_URL}/auth/login" 
                   style="background-color: #16a34a; color: white; padding: 12px 30px; 
                          text-decoration: none; border-radius: 6px; display: inline-block; 
                          font-weight: bold;">
                  Login to Your Dashboard
                </a>
              </p>
              
              <p style="color: #666; margin-top: 30px;">
                Best regards,<br>
                <strong>${student.university?.name || 'Your University'} Administration</strong>
              </p>
            </div>
          `
        });
      } catch (emailError) {
        console.error('Approval email error:', emailError);
      }

      return NextResponse.json({
        success: true,
        message: 'Student approved and verified successfully',
        student: {
          id: student._id,
          name: student.name,
          email: student.email,
          rollNo: student.rollNo,
          department: student.department,
          year: student.year,
          isUniVerified: student.isUniVerified,
          verifiedAt: student.verifiedAt
        }
      });

    } else if (action === 'reject') {
      // Reject verification request
      student.verificationRequested = false;
      student.isActive = false; // Deactivate account
      
      // Store rejection reason if provided
      if (rejectionReason) {
        student.additionalData = student.additionalData || new Map();
        student.additionalData.set('rejectionReason', rejectionReason);
        student.additionalData.set('rejectedAt', new Date().toISOString());
        student.additionalData.set('rejectedBy', user._id.toString());
      }
      
      await student.save();

      // Send rejection email to student
      try {
        await sendEmail({
          to: student.email,
          subject: 'University Verification Update - AlumConnect',
          html: `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
              <h2 style="color: #dc2626;">Verification Update</h2>
              <p>Dear ${student.name},</p>
              <p>We regret to inform you that your university verification request could not be approved at this time.</p>
              
              ${rejectionReason ? `
                <div style="background-color: #fef2f2; padding: 15px; border-left: 4px solid #dc2626; margin: 20px 0;">
                  <strong>Reason:</strong>
                  <p style="margin: 5px 0 0 0;">${rejectionReason}</p>
                </div>
              ` : ''}
              
              <p>This could be due to:</p>
              <ul>
                <li>Information mismatch with university records</li>
                <li>Incorrect roll number or department</li>
                <li>Unable to verify student status</li>
                <li>Missing or incorrect details</li>
              </ul>
              
              <p><strong>Your provided information:</strong></p>
              <ul style="background-color: #f9fafb; padding: 15px; border-radius: 6px;">
                <li><strong>Roll No:</strong> ${student.rollNo}</li>
                <li><strong>Department:</strong> ${student.department}</li>
                <li><strong>Year:</strong> ${student.year}</li>
              </ul>
              
              <p>Please contact your university administration to verify your details or to appeal this decision.</p>
              
              <p style="background-color: #fef3c7; padding: 15px; border-radius: 6px; margin: 20px 0;">
                <strong>Need Help?</strong><br>
                Contact: ${student.university?.contactEmail || 'your university administration'}<br>
                Or reply to this email for assistance.
              </p>
              
              <p style="color: #666; margin-top: 30px;">
                Best regards,<br>
                <strong>${student.university?.name || 'Your University'} Administration</strong>
              </p>
            </div>
          `
        });
      } catch (emailError) {
        console.error('Rejection email error:', emailError);
      }

      return NextResponse.json({
        success: true,
        message: 'Student verification rejected',
        student: {
          id: student._id,
          name: student.name,
          email: student.email
        }
      });
    }

  } catch (error) {
    console.error('Verification action error:', error);
    
    if (error.name === 'CastError') {
      return NextResponse.json(
        { error: 'Invalid student ID format' },
        { status: 400 }
      );
    }
    
    return NextResponse.json(
      { error: 'Failed to process verification request' },
      { status: 500 }
    );
  }
}
