import { NextResponse } from 'next/server';
import connectDB from '../../../../../lib/mongoose';
import Faculty from '../../../../../models/Faculty';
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

    // Get faculty who are registered but not university verified
    const verificationRequests = await Faculty.find({
      university: user.university,
      role: 'faculty',
      isVerified: true, // Email verified (from User model)
      isUniVerified: false, // But not university verified
      isActive: true // Only active accounts
    })
    .select('name email employeeId department designation qualification specialization experienceYears phone officeLocation createdAt')
    .sort({ createdAt: -1 })
    .limit(50);

    // Format the response with additional info
    const formattedRequests = verificationRequests.map(faculty => ({
      id: faculty._id,
      name: faculty.name,
      email: faculty.email,
      employeeId: faculty.employeeId,
      department: faculty.department,
      designation: faculty.designation,
      qualification: faculty.qualification,
      specialization: faculty.specialization,
      experienceYears: faculty.experienceYears,
      phone: faculty.phone,
      officeLocation: faculty.officeLocation,
      registeredAt: faculty.createdAt,
      daysWaiting: Math.floor((new Date() - new Date(faculty.createdAt)) / (1000 * 60 * 60 * 24))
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
    const { facultyId, action, rejectionReason } = await request.json();

    if (!facultyId || !['approve', 'reject'].includes(action)) {
      return NextResponse.json(
        { error: 'Faculty ID and valid action (approve/reject) are required' },
        { status: 400 }
      );
    }

    // Find faculty pending verification
    const faculty = await Faculty.findOne({
      _id: facultyId,
      university: user.university,
      role: 'faculty',
      isVerified: true,
      isUniVerified: false
    }).populate('university', 'name contactEmail');

    if (!faculty) {
      return NextResponse.json(
        { error: 'Faculty not found or already processed' },
        { status: 404 }
      );
    }

    if (action === 'approve') {
      // Use instance method from Faculty model
      await faculty.verifyFaculty(user._id);

      // Send approval email to faculty
      try {
        await sendEmail({
          to: faculty.email,
          subject: 'University Verification Approved - AlumConnect',
          html: `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
              <h2 style="color: #16a34a;">✅ Verification Approved!</h2>
              <p>Dear ${faculty.name},</p>
              <p>Great news! Your university verification has been approved by ${faculty.university?.name || 'your university'}.</p>
              
              <div style="background-color: #f0fdf4; padding: 20px; border-radius: 8px; margin: 20px 0;">
                <h3 style="margin-top: 0; color: #15803d;">Your Account Details:</h3>
                <ul style="color: #166534; list-style: none; padding-left: 0;">
                  <li><strong>Name:</strong> ${faculty.name}</li>
                  <li><strong>Email:</strong> ${faculty.email}</li>
                  <li><strong>Employee ID:</strong> ${faculty.employeeId || 'N/A'}</li>
                  <li><strong>Department:</strong> ${faculty.department}</li>
                  <li><strong>Designation:</strong> ${faculty.designation}</li>
                </ul>
              </div>
              
              <div style="background-color: #eff6ff; padding: 20px; border-radius: 8px; margin: 20px 0;">
                <h3 style="margin-top: 0; color: #1e40af;">You now have full access to:</h3>
                <ul style="color: #1e3a8a;">
                  <li>✓ Connect with students, alumni, and fellow faculty</li>
                  <li>✓ Post academic opportunities and research projects</li>
                  <li>✓ Join university events and conferences</li>
                  <li>✓ Access mentorship and collaboration features</li>
                  <li>✓ Share research and publications</li>
                  <li>✓ View and update your faculty profile</li>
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
                <strong>${faculty.university?.name || 'Your University'} Administration</strong>
              </p>
            </div>
          `
        });
      } catch (emailError) {
        console.error('Approval email error:', emailError);
      }

      return NextResponse.json({
        success: true,
        message: 'Faculty approved and verified successfully',
        faculty: {
          id: faculty._id,
          name: faculty.name,
          email: faculty.email,
          employeeId: faculty.employeeId,
          department: faculty.department,
          designation: faculty.designation,
          isUniVerified: faculty.isUniVerified,
          verifiedAt: faculty.verifiedAt
        }
      });

    } else if (action === 'reject') {
      // Reject verification request
      faculty.verificationRequested = false;
      faculty.isActive = false; // Deactivate account
      
      // Store rejection reason if provided
      if (rejectionReason) {
        faculty.additionalData = faculty.additionalData || new Map();
        faculty.additionalData.set('rejectionReason', rejectionReason);
        faculty.additionalData.set('rejectedAt', new Date().toISOString());
        faculty.additionalData.set('rejectedBy', user._id.toString());
      }
      
      await faculty.save();

      // Send rejection email to faculty
      try {
        await sendEmail({
          to: faculty.email,
          subject: 'University Verification Update - AlumConnect',
          html: `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
              <h2 style="color: #dc2626;">Verification Update</h2>
              <p>Dear ${faculty.name},</p>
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
                <li>Incorrect employee ID or department</li>
                <li>Unable to verify faculty status</li>
                <li>Missing or incorrect details</li>
              </ul>
              
              <p><strong>Your provided information:</strong></p>
              <ul style="background-color: #f9fafb; padding: 15px; border-radius: 6px;">
                <li><strong>Employee ID:</strong> ${faculty.employeeId || 'N/A'}</li>
                <li><strong>Department:</strong> ${faculty.department}</li>
                <li><strong>Designation:</strong> ${faculty.designation}</li>
              </ul>
              
              <p>Please contact your university administration to verify your details or to appeal this decision.</p>
              
              <p style="background-color: #fef3c7; padding: 15px; border-radius: 6px; margin: 20px 0;">
                <strong>Need Help?</strong><br>
                Contact: ${faculty.university?.contactEmail || 'your university administration'}<br>
                Or reply to this email for assistance.
              </p>
              
              <p style="color: #666; margin-top: 30px;">
                Best regards,<br>
                <strong>${faculty.university?.name || 'Your University'} Administration</strong>
              </p>
            </div>
          `
        });
      } catch (emailError) {
        console.error('Rejection email error:', emailError);
      }

      return NextResponse.json({
        success: true,
        message: 'Faculty verification rejected',
        faculty: {
          id: faculty._id,
          name: faculty.name,
          email: faculty.email
        }
      });
    }

  } catch (error) {
    console.error('Verification action error:', error);
    
    if (error.name === 'CastError') {
      return NextResponse.json(
        { error: 'Invalid faculty ID format' },
        { status: 400 }
      );
    }
    
    return NextResponse.json(
      { error: 'Failed to process verification request' },
      { status: 500 }
    );
  }
}
