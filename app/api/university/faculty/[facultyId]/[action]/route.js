import { NextResponse } from 'next/server';
import connectDB from '../../../../../../lib/mongoose';
import Faculty from '../../../../../../models/Faculty';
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

    const { facultyId, action } = params;

    // Validate action
    const validActions = ['block', 'unblock', 'delete', 'verify', 'reject', 'chat', 'profile'];
    if (!validActions.includes(action)) {
      return NextResponse.json(
        { error: 'Invalid action specified' },
        { status: 400 }
      );
    }

    // Find faculty using discriminator model
    const faculty = await Faculty.findOne({
      _id: facultyId,
      university: user.university,
      role: 'faculty'
    }).populate('university', 'name code');

    if (!faculty) {
      return NextResponse.json(
        { error: 'Faculty not found in your university' },
        { status: 404 }
      );
    }

    let result = {};

    switch (action) {
      case 'block':
        // Use instance method from User model
        await faculty.blockUser();
        
        result = { 
          success: true,
          message: 'Faculty blocked successfully',
          faculty: {
            id: faculty._id,
            name: faculty.name,
            isBlocked: faculty.isBlocked,
            isActive: faculty.isActive
          }
        };
        break;

      case 'unblock':
        // Use instance method from User model
        await faculty.unblockUser();
        
        result = { 
          success: true,
          message: 'Faculty unblocked successfully',
          faculty: {
            id: faculty._id,
            name: faculty.name,
            isBlocked: faculty.isBlocked,
            isActive: faculty.isActive
          }
        };
        break;

      case 'delete':
        // Soft delete by deactivating
        await faculty.deactivateAccount();
        
        result = { 
          success: true,
          message: 'Faculty account deactivated successfully' 
        };
        break;

      case 'verify':
        if (!faculty.isUniVerified) {
          // Use instance method from Faculty model
          await faculty.verifyFaculty(user._id);
          
          // Send verification approval email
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
                      <li>✓ Connect with students and alumni</li>
                      <li>✓ Manage your courses and research</li>
                      <li>✓ Participate in university events</li>
                      <li>✓ Access mentorship features</li>
                      <li>✓ View and update your profile</li>
                      <li>✓ Collaborate with colleagues</li>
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
            console.log(`Verification email sent to: ${faculty.email}`);
          } catch (emailError) {
            console.error('Verification email error:', emailError);
          }
          
          result = { 
            success: true,
            message: 'Faculty verified successfully',
            faculty: {
              id: faculty._id,
              name: faculty.name,
              email: faculty.email,
              isUniVerified: faculty.isUniVerified,
              verifiedAt: faculty.verifiedAt
            }
          };
        } else {
          result = { 
            success: false,
            message: 'Faculty is already verified' 
          };
        }
        break;

      case 'reject':
        // Reject verification request
        if (!faculty.isUniVerified) {
          faculty.verificationRequested = false;
          faculty.isActive = false;
          await faculty.save();
          
          // Send rejection email
          try {
            await sendEmail({
              to: faculty.email,
              subject: 'University Verification Update - AlumConnect',
              html: `
                <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                  <h2 style="color: #dc2626;">Verification Update</h2>
                  <p>Dear ${faculty.name},</p>
                  <p>We regret to inform you that your university verification request could not be approved at this time.</p>
                  <p>This could be due to:</p>
                  <ul>
                    <li>Information mismatch with university records</li>
                    <li>Incorrect employee ID or department</li>
                    <li>Unable to verify faculty status</li>
                  </ul>
                  <p>Please contact your university administration for more information or to appeal this decision.</p>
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
          
          result = { 
            success: true,
            message: 'Faculty verification rejected' 
          };
        } else {
          result = { 
            success: false,
            message: 'Faculty is already verified' 
          };
        }
        break;

      case 'chat':
        // Redirect to chat interface
        result = { 
          success: true,
          message: 'Chat initiated',
          redirectTo: `/dashboard/university/chats/faculty/${facultyId}`
        };
        break;

      case 'profile':
        // Return complete faculty profile (discriminator includes all fields)
        result = {
          success: true,
          message: 'Faculty profile retrieved',
          profile: {
            // Basic Info
            id: faculty._id,
            name: faculty.name,
            email: faculty.email,
            profilePicture: faculty.profilePicture,
            bio: faculty.bio,
            
            // Faculty Specific
            employeeId: faculty.employeeId,
            department: faculty.department,
            designation: faculty.designation,
            qualification: faculty.qualification,
            specialization: faculty.specialization,
            experienceYears: faculty.experienceYears,
            
            // Contact & Office Info
            phone: faculty.phone,
            officeLocation: faculty.officeLocation,
            officeHours: faculty.officeHours,
            officePhone: faculty.officePhone,
            
            // Teaching
            coursesTeaching: faculty.coursesTeaching,
            
            // Research & Publications
            researchAreas: faculty.researchAreas,
            publications: faculty.publications,
            totalPublications: faculty.totalPublications, // Virtual property
            
            // Professional Links
            linkedinProfile: faculty.linkedinProfile,
            researchGateProfile: faculty.researchGateProfile,
            googleScholarProfile: faculty.googleScholarProfile,
            personalWebsite: faculty.personalWebsite,
            
            // Mentorship & Guidance
            mentorshipAvailable: faculty.mentorshipAvailable,
            mentorshipAreas: faculty.mentorshipAreas,
            studentCapacity: faculty.studentCapacity,
            
            // Status & Verification
            isVerified: faculty.isVerified,
            isUniVerified: faculty.isUniVerified,
            isActive: faculty.isActive,
            isBlocked: faculty.isBlocked,
            emailVerifiedAt: faculty.emailVerifiedAt,
            verifiedAt: faculty.verifiedAt,
            verifiedBy: faculty.verifiedBy,
            
            // Import Info
            importedFrom: faculty.importedFrom,
            importedAt: faculty.importedAt,
            importedBy: faculty.importedBy,
            emailSent: faculty.emailSent,
            emailSentAt: faculty.emailSentAt,
            
            // University
            university: faculty.university ? {
              id: faculty.university._id,
              name: faculty.university.name,
              code: faculty.university.code
            } : null,
            
            // Social Links
            socialLinks: faculty.socialLinks,
            
            // Timestamps
            createdAt: faculty.createdAt,
            updatedAt: faculty.updatedAt,
            lastLoginAt: faculty.lastLoginAt,
            
            // Virtual properties
            displayTitle: faculty.displayTitle // Virtual from Faculty model
          }
        };
        break;
    }

    return NextResponse.json(result);

  } catch (error) {
    console.error('Faculty action error:', error);
    
    if (error.name === 'CastError') {
      return NextResponse.json(
        { error: 'Invalid faculty ID format' },
        { status: 400 }
      );
    }
    
    return NextResponse.json(
      { error: 'Failed to perform action on faculty' },
      { status: 500 }
    );
  }
}
