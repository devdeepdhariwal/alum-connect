import { NextResponse } from 'next/server';
import connectDB from '../../../../../lib/mongoose';
import Alumni from '../../../../../models/Alumni';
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

    // Get alumni who are registered but not university verified
    const verificationRequests = await Alumni.find({
      university: user.university,
      role: 'alumni',
      isVerified: true, // Email verified
      isUniVerified: false, // But not university verified
      isActive: true // Only active accounts
    })
    .select('name email rollNo department passOutYear currentRole company phone cgpa isPlaced createdAt')
    .sort({ createdAt: -1 })
    .limit(50);

    // Format the response with additional info
    const formattedRequests = verificationRequests.map(alumni => ({
      id: alumni._id,
      name: alumni.name,
      email: alumni.email,
      rollNo: alumni.rollNo,
      department: alumni.department,
      passOutYear: alumni.passOutYear,
      currentRole: alumni.currentRole,
      company: alumni.company,
      phone: alumni.phone,
      cgpa: alumni.cgpa,
      isPlaced: alumni.isPlaced,
      registeredAt: alumni.createdAt,
      daysWaiting: Math.floor((new Date() - new Date(alumni.createdAt)) / (1000 * 60 * 60 * 24))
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
    const { alumniId, action, rejectionReason } = await request.json();

    if (!alumniId || !['approve', 'reject'].includes(action)) {
      return NextResponse.json(
        { error: 'Alumni ID and valid action (approve/reject) are required' },
        { status: 400 }
      );
    }

    // Find alumni pending verification
    const alumni = await Alumni.findOne({
      _id: alumniId,
      university: user.university,
      role: 'alumni',
      isVerified: true,
      isUniVerified: false
    }).populate('university', 'name');

    if (!alumni) {
      return NextResponse.json(
        { error: 'Alumni not found or already processed' },
        { status: 404 }
      );
    }

    if (action === 'approve') {
      // Use instance method from Alumni model
      await alumni.verifyAlumni(user._id);

      // Send approval email to alumni
      try {
        await sendEmail({
          to: alumni.email,
          subject: 'University Verification Approved - AlumConnect',
          html: `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
              <h2 style="color: #16a34a;">✅ Verification Approved!</h2>
              <p>Dear ${alumni.name},</p>
              <p>Great news! Your university verification has been approved by ${alumni.university?.name || 'your university'}.</p>
              
              <div style="background-color: #f0fdf4; padding: 20px; border-radius: 8px; margin: 20px 0;">
                <h3 style="margin-top: 0; color: #15803d;">You now have full access to:</h3>
                <ul style="color: #166534;">
                  <li>✓ Connect with current students and fellow alumni</li>
                  <li>✓ Post job opportunities and internships</li>
                  <li>✓ Join university events and reunions</li>
                  <li>✓ Access mentorship features</li>
                  <li>✓ Participate in university discussions</li>
                  <li>✓ View and update your alumni profile</li>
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
                <strong>${alumni.university?.name || 'Your University'} Administration</strong>
              </p>
            </div>
          `
        });
      } catch (emailError) {
        console.error('Approval email error:', emailError);
      }

      return NextResponse.json({
        success: true,
        message: 'Alumni approved and verified successfully',
        alumni: {
          id: alumni._id,
          name: alumni.name,
          email: alumni.email,
          department: alumni.department,
          passOutYear: alumni.passOutYear,
          isUniVerified: alumni.isUniVerified,
          verifiedAt: alumni.verifiedAt
        }
      });

    } else if (action === 'reject') {
      // Reject verification request
      alumni.verificationRequested = false;
      alumni.isActive = false; // Deactivate account
      
      // Store rejection reason if provided
      if (rejectionReason) {
        alumni.additionalData = alumni.additionalData || new Map();
        alumni.additionalData.set('rejectionReason', rejectionReason);
        alumni.additionalData.set('rejectedAt', new Date().toISOString());
        alumni.additionalData.set('rejectedBy', user._id.toString());
      }
      
      await alumni.save();

      // Send rejection email to alumni
      try {
        await sendEmail({
          to: alumni.email,
          subject: 'University Verification Update - AlumConnect',
          html: `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
              <h2 style="color: #dc2626;">Verification Update</h2>
              <p>Dear ${alumni.name},</p>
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
                <li>Incomplete or incorrect details provided</li>
                <li>Unable to verify graduation status</li>
                <li>Missing documentation</li>
              </ul>
              
              <p>Please contact your university administration for more information or to appeal this decision.</p>
              
              <p style="background-color: #fef3c7; padding: 15px; border-radius: 6px; margin: 20px 0;">
                <strong>Need Help?</strong><br>
                Contact: ${alumni.university?.contactEmail || 'your university administration'}<br>
                Or reply to this email for assistance.
              </p>
              
              <p style="color: #666; margin-top: 30px;">
                Best regards,<br>
                <strong>${alumni.university?.name || 'Your University'} Administration</strong>
              </p>
            </div>
          `
        });
      } catch (emailError) {
        console.error('Rejection email error:', emailError);
      }

      return NextResponse.json({
        success: true,
        message: 'Alumni verification rejected',
        alumni: {
          id: alumni._id,
          name: alumni.name,
          email: alumni.email
        }
      });
    }

  } catch (error) {
    console.error('Verification action error:', error);
    
    if (error.name === 'CastError') {
      return NextResponse.json(
        { error: 'Invalid alumni ID format' },
        { status: 400 }
      );
    }
    
    return NextResponse.json(
      { error: 'Failed to process verification request' },
      { status: 500 }
    );
  }
}
