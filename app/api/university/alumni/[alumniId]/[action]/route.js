import { NextResponse } from 'next/server';
import connectDB from '../../../../../../lib/mongoose';
import Alumni from '../../../../../../models/Alumni';
import { getUserFromToken } from '../../../../../../lib/auth';
import { sendEmail } from '../../../../../../lib/email';


export async function POST(request, { params }) {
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

    const { alumniId, action } = params;

    // Validate action
    const validActions = ['block', 'unblock', 'delete', 'verify', 'reject', 'chat', 'profile'];
    if (!validActions.includes(action)) {
      return NextResponse.json(
        { error: 'Invalid action specified' },
        { status: 400 }
      );
    }

    // Find alumni using discriminator model (automatically returns Alumni instance)
    const alumni = await Alumni.findOne({
      _id: alumniId,
      university: user.university,
      role: 'alumni'
    }).populate('university', 'name code');

    if (!alumni) {
      return NextResponse.json(
        { error: 'Alumni not found in your university' },
        { status: 404 }
      );
    }

    let result = {};

    switch (action) {
      case 'block':
        // Use instance method from User model
        await alumni.blockUser();
        
        result = { 
          success: true,
          message: 'Alumni blocked successfully',
          alumni: {
            id: alumni._id,
            name: alumni.name,
            isBlocked: alumni.isBlocked,
            isActive: alumni.isActive
          }
        };
        break;

      case 'unblock':
        // Use instance method from User model
        await alumni.unblockUser();
        
        result = { 
          success: true,
          message: 'Alumni unblocked successfully',
          alumni: {
            id: alumni._id,
            name: alumni.name,
            isBlocked: alumni.isBlocked,
            isActive: alumni.isActive
          }
        };
        break;

      case 'delete':
        // Soft delete by deactivating
        await alumni.deactivateAccount();
        
        result = { 
          success: true,
          message: 'Alumni account deactivated successfully' 
        };
        break;

      case 'verify':
        if (!alumni.isUniVerified) {
          // Use instance method from Alumni model
          await alumni.verifyAlumni(user._id);
          
          // Send verification approval email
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
                      <li>Connect with current students and fellow alumni</li>
                      <li>Post job opportunities and internships</li>
                      <li>Participate in university events</li>
                      <li>Access all mentorship features</li>
                      <li>Join alumni network discussions</li>
                    </ul>
                  </div>
                  
                  <p>
                    <a href="${process.env.NEXT_PUBLIC_APP_URL}/auth/login" 
                       style="background-color: #16a34a; color: white; padding: 12px 24px; 
                              text-decoration: none; border-radius: 6px; display: inline-block;">
                      Login to Your Account
                    </a>
                  </p>
                  
                  <p style="color: #666; margin-top: 30px;">
                    Best regards,<br>
                    <strong>${alumni.university?.name || 'Your University'} Administration</strong>
                  </p>
                </div>
              `
            });
            console.log(`Verification email sent to: ${alumni.email}`);
          } catch (emailError) {
            console.error('Verification email error:', emailError);
          }
          
          result = { 
            success: true,
            message: 'Alumni verified successfully',
            alumni: {
              id: alumni._id,
              name: alumni.name,
              email: alumni.email,
              isUniVerified: alumni.isUniVerified,
              verifiedAt: alumni.verifiedAt
            }
          };
        } else {
          result = { 
            success: false,
            message: 'Alumni is already verified' 
          };
        }
        break;

      case 'reject':
        // Reject verification request
        if (!alumni.isUniVerified) {
          alumni.verificationRequested = false;
          alumni.isActive = false;
          await alumni.save();
          
          // Send rejection email
          try {
            await sendEmail({
              to: alumni.email,
              subject: 'University Verification Update - AlumConnect',
              html: `
                <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                  <h2 style="color: #dc2626;">Verification Update</h2>
                  <p>Dear ${alumni.name},</p>
                  <p>We regret to inform you that your university verification request could not be approved at this time.</p>
                  <p>This could be due to:</p>
                  <ul>
                    <li>Information mismatch with university records</li>
                    <li>Incomplete or incorrect details provided</li>
                    <li>Unable to verify graduation status</li>
                  </ul>
                  <p>Please contact your university administration for more information or to appeal this decision.</p>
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
          
          result = { 
            success: true,
            message: 'Alumni verification rejected' 
          };
        } else {
          result = { 
            success: false,
            message: 'Alumni is already verified' 
          };
        }
        break;

      case 'chat':
        // Redirect to chat interface
        result = { 
          success: true,
          message: 'Chat initiated',
          redirectTo: `/dashboard/university/chats/alumni/${alumniId}`
        };
        break;

      case 'profile':
        // Return complete alumni profile (discriminator includes all fields)
        result = {
          success: true,
          message: 'Alumni profile retrieved',
          profile: {
            // Basic Info
            id: alumni._id,
            name: alumni.name,
            email: alumni.email,
            profilePicture: alumni.profilePicture,
            bio: alumni.bio,
            
            // Alumni Specific
            rollNo: alumni.rollNo,
            department: alumni.department,
            passOutYear: alumni.passOutYear,
            graduationYear: alumni.graduationYear, // Virtual property
            cgpa: alumni.cgpa,
            
            // Contact Info
            phone: alumni.phone,
            address: alumni.address,
            
            // Career Info
            isPlaced: alumni.isPlaced,
            currentRole: alumni.currentRole,
            company: alumni.company || alumni.currentCompany,
            workLocation: alumni.workLocation,
            salary: alumni.salary,
            experienceYears: alumni.experienceYears,
            workExperience: alumni.workExperience,
            
            // Professional Info
            linkedinProfile: alumni.linkedinProfile,
            achievements: alumni.achievements,
            skills: alumni.skills,
            certifications: alumni.certifications,
            
            // Mentorship
            mentorshipAvailable: alumni.mentorshipAvailable,
            mentorshipAreas: alumni.mentorshipAreas,
            preferredContactMethod: alumni.preferredContactMethod,
            
            // Status & Verification
            isVerified: alumni.isVerified,
            isUniVerified: alumni.isUniVerified,
            isActive: alumni.isActive,
            isBlocked: alumni.isBlocked,
            emailVerifiedAt: alumni.emailVerifiedAt,
            verifiedAt: alumni.verifiedAt,
            verifiedBy: alumni.verifiedBy,
            
            // Import Info
            importedFrom: alumni.importedFrom,
            importedAt: alumni.importedAt,
            importedBy: alumni.importedBy,
            emailSent: alumni.emailSent,
            emailSentAt: alumni.emailSentAt,
            
            // University
            university: alumni.university ? {
              id: alumni.university._id,
              name: alumni.university.name,
              code: alumni.university.code
            } : null,
            
            // Social Links
            socialLinks: alumni.socialLinks,
            
            // Timestamps
            createdAt: alumni.createdAt,
            updatedAt: alumni.updatedAt,
            lastLoginAt: alumni.lastLoginAt
          }
        };
        break;
    }

    return NextResponse.json(result);

  } catch (error) {
    console.error('Alumni action error:', error);
    
    if (error.name === 'CastError') {
      return NextResponse.json(
        { error: 'Invalid alumni ID format' },
        { status: 400 }
      );
    }
    
    return NextResponse.json(
      { error: 'Failed to perform action on alumni' },
      { status: 500 }
    );
  }
}
