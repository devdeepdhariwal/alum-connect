import { NextResponse } from 'next/server';
import connectDB from '../../../../../../lib/mongoose';
import Student from '../../../../../../models/Student';
import { requireAuth } from '../../../../../../lib/auth';
import { sendEmail } from '../../../../../../lib/email';


export async function POST(request, { params }) {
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
    const { studentId, action } = params;

    // Validate action
    const validActions = ['block', 'unblock', 'delete', 'verify', 'reject', 'chat', 'profile'];
    if (!validActions.includes(action)) {
      return NextResponse.json(
        { error: 'Invalid action specified' },
        { status: 400 }
      );
    }

    // Find student using discriminator model
    const student = await Student.findOne({
      _id: studentId,
      university: user.university,
      role: 'student'
    }).populate('university', 'name code');

    if (!student) {
      return NextResponse.json(
        { error: 'Student not found in your university' },
        { status: 404 }
      );
    }

    let result = {};

    switch (action) {
      case 'block':
        // Use instance method from User model
        await student.blockUser();
        
        result = { 
          success: true,
          message: 'Student blocked successfully',
          student: {
            id: student._id,
            name: student.name,
            isBlocked: student.isBlocked,
            isActive: student.isActive
          }
        };
        break;

      case 'unblock':
        // Use instance method from User model
        await student.unblockUser();
        
        result = { 
          success: true,
          message: 'Student unblocked successfully',
          student: {
            id: student._id,
            name: student.name,
            isBlocked: student.isBlocked,
            isActive: student.isActive
          }
        };
        break;

      case 'delete':
        // Soft delete by deactivating
        await student.deactivateAccount();
        
        result = { 
          success: true,
          message: 'Student account deactivated successfully' 
        };
        break;

      case 'verify':
        if (!student.isUniVerified) {
          // Use instance method from Student model
          await student.verifyStudent(user._id);
          
          // Send verification approval email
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
            console.log(`Verification email sent to: ${student.email}`);
          } catch (emailError) {
            console.error('Verification email error:', emailError);
          }
          
          result = { 
            success: true,
            message: 'Student verified successfully',
            student: {
              id: student._id,
              name: student.name,
              email: student.email,
              isUniVerified: student.isUniVerified,
              verifiedAt: student.verifiedAt
            }
          };
        } else {
          result = { 
            success: false,
            message: 'Student is already verified' 
          };
        }
        break;

      case 'reject':
        // Reject verification request
        if (!student.isUniVerified) {
          student.verificationRequested = false;
          student.isActive = false;
          await student.save();
          
          // Send rejection email
          try {
            await sendEmail({
              to: student.email,
              subject: 'University Verification Update - AlumConnect',
              html: `
                <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                  <h2 style="color: #dc2626;">Verification Update</h2>
                  <p>Dear ${student.name},</p>
                  <p>We regret to inform you that your university verification request could not be approved at this time.</p>
                  <p>This could be due to:</p>
                  <ul>
                    <li>Information mismatch with university records</li>
                    <li>Incorrect roll number or department</li>
                    <li>Unable to verify student status</li>
                  </ul>
                  <p>Please contact your university administration for more information.</p>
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
          
          result = { 
            success: true,
            message: 'Student verification rejected' 
          };
        } else {
          result = { 
            success: false,
            message: 'Student is already verified' 
          };
        }
        break;

      case 'chat':
        // Redirect to chat interface
        result = { 
          success: true,
          message: 'Chat initiated',
          redirectTo: `/dashboard/university/chats/student/${studentId}`
        };
        break;

      case 'profile':
        // Return complete student profile (discriminator includes all fields)
        result = {
          success: true,
          message: 'Student profile retrieved',
          profile: {
            // Basic Info
            id: student._id,
            name: student.name,
            email: student.email,
            profilePicture: student.profilePicture,
            bio: student.bio,
            
            // Student Specific
            rollNo: student.rollNo,
            department: student.department,
            year: student.year,
            semester: student.semester,
            batch: student.batch,
            cgpa: student.cgpa,
            
            // Contact Info
            phone: student.phone,
            address: student.address,
            
            // Academic
            academics: student.academics,
            
            // Skills & Interests
            skills: student.skills,
            interests: student.interests,
            
            // Projects
            projects: student.projects,
            totalProjects: student.totalProjects, // Virtual property
            
            // Status & Verification
            isVerified: student.isVerified,
            isUniVerified: student.isUniVerified,
            isActive: student.isActive,
            isBlocked: student.isBlocked,
            emailVerifiedAt: student.emailVerifiedAt,
            verifiedAt: student.verifiedAt,
            verifiedBy: student.verifiedBy,
            
            // Import Info
            importedFrom: student.importedFrom,
            importedAt: student.importedAt,
            importedBy: student.importedBy,
            emailSent: student.emailSent,
            emailSentAt: student.emailSentAt,
            
            // University
            university: student.university ? {
              id: student.university._id,
              name: student.university.name,
              code: student.university.code
            } : null,
            
            // Social Links
            socialLinks: student.socialLinks,
            
            // Timestamps
            createdAt: student.createdAt,
            updatedAt: student.updatedAt,
            lastLoginAt: student.lastLoginAt,
            
            // Virtual properties
            currentSemesterDisplay: student.currentSemesterDisplay,
            academicProgress: student.academicProgress
          }
        };
        break;
    }

    return NextResponse.json(result);

  } catch (error) {
    console.error('Student action error:', error);
    
    if (error.name === 'CastError') {
      return NextResponse.json(
        { error: 'Invalid student ID format' },
        { status: 400 }
      );
    }
    
    return NextResponse.json(
      { error: 'Failed to perform action on student' },
      { status: 500 }
    );
  }
}
