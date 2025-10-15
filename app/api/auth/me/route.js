import { NextResponse } from 'next/server';
import connectDB from '../../../../lib/mongoose';
import { verifyToken } from '../../../../lib/auth';
import User from '../../../../models/User';
import University from '../../../../models/University';
// Import discriminator models to ensure they're registered
import Student from '../../../../models/Student';
import Alumni from '../../../../models/Alumni';
import Faculty from '../../../../models/Faculty';


export async function GET(request) {
  try {
    await connectDB();
    
    const accessToken = request.cookies.get('accessToken')?.value;

    if (!accessToken) {
      return NextResponse.json(
        { error: 'Access token not provided' },
        { status: 401 }
      );
    }

    // Verify access token
    let decoded;
    try {
      decoded = await verifyToken(accessToken);
    } catch (error) {
      console.error('Token verification failed:', error);
      return NextResponse.json(
        { error: 'Invalid or expired access token' },
        { status: 401 }
      );
    }

    if (decoded.type !== 'access') {
      return NextResponse.json(
        { error: 'Invalid token type' },
        { status: 401 }
      );
    }

    // Single query - discriminator pattern handles role-specific fields automatically
    const user = await User.findById(decoded.userId)
      .populate('university', 'name code location isActive status')
      .select('-password -verificationToken -verificationTokenExpiry -resetPasswordToken -resetPasswordExpiry');

    if (!user) {
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404 }
      );
    }

    // Check if user is blocked or inactive
    if (user.isBlocked) {
      return NextResponse.json(
        { 
          error: 'Account blocked',
          code: 'ACCOUNT_BLOCKED'
        },
        { status: 403 }
      );
    }

    if (!user.isActive) {
      return NextResponse.json(
        { 
          error: 'Account inactive',
          code: 'ACCOUNT_INACTIVE'
        },
        { status: 403 }
      );
    }

    // Check if non-admin user's university is active
    if (user.role !== 'admin' && user.university && !user.university.isActive) {
      return NextResponse.json(
        { 
          error: 'University inactive',
          code: 'UNIVERSITY_INACTIVE',
          message: 'Your university account is currently inactive.'
        },
        { status: 403 }
      );
    }

    // Build user profile response
    const userProfile = {
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      profilePicture: user.profilePicture,
      bio: user.bio,
      socialLinks: user.socialLinks,
      isVerified: user.isVerified,
      isUniVerified: user.isUniVerified,
      isActive: user.isActive,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
      lastLoginAt: user.lastLoginAt
    };

    // Add university info for non-admin users
    if (user.role !== 'admin' && user.university) {
      userProfile.university = {
        id: user.university._id,
        name: user.university.name,
        code: user.university.code,
        location: user.university.location,
        isActive: user.university.isActive
      };
    }

    // Add role-specific data (discriminator pattern automatically includes these fields)
    if (user.role === 'student') {
      userProfile.rollNo = user.rollNo;
      userProfile.department = user.department;
      userProfile.year = user.year;
      userProfile.semester = user.semester;
      userProfile.batch = user.batch;
      userProfile.cgpa = user.cgpa;
      userProfile.phone = user.phone;
      userProfile.address = user.address;
      userProfile.skills = user.skills;
      userProfile.interests = user.interests;
      userProfile.projects = user.projects;
      userProfile.academics = user.academics;
      userProfile.importedFrom = user.importedFrom;
      userProfile.verifiedAt = user.verifiedAt;
    } else if (user.role === 'faculty') {
      userProfile.department = user.department;
      userProfile.designation = user.designation;
      userProfile.employeeId = user.employeeId;
      userProfile.qualification = user.qualification;
      userProfile.specialization = user.specialization;
      userProfile.experienceYears = user.experienceYears;
      userProfile.phone = user.phone;
      userProfile.officeLocation = user.officeLocation;
      userProfile.officeHours = user.officeHours;
      userProfile.officePhone = user.officePhone;
      userProfile.coursesTeaching = user.coursesTeaching;
      userProfile.researchAreas = user.researchAreas;
      userProfile.publications = user.publications;
      userProfile.linkedinProfile = user.linkedinProfile;
      userProfile.researchGateProfile = user.researchGateProfile;
      userProfile.googleScholarProfile = user.googleScholarProfile;
      userProfile.personalWebsite = user.personalWebsite;
      userProfile.mentorshipAvailable = user.mentorshipAvailable;
      userProfile.mentorshipAreas = user.mentorshipAreas;
      userProfile.studentCapacity = user.studentCapacity;
      userProfile.importedFrom = user.importedFrom;
      userProfile.verifiedAt = user.verifiedAt;
      // Virtual properties
      userProfile.totalPublications = user.totalPublications;
      userProfile.displayTitle = user.displayTitle;
    } else if (user.role === 'alumni') {
      userProfile.department = user.department;
      userProfile.passOutYear = user.passOutYear;
      userProfile.rollNo = user.rollNo;
      userProfile.cgpa = user.cgpa;
      userProfile.phone = user.phone;
      userProfile.address = user.address;
      userProfile.isPlaced = user.isPlaced;
      userProfile.currentRole = user.currentRole;
      userProfile.company = user.company || user.currentCompany;
      userProfile.workLocation = user.workLocation;
      userProfile.salary = user.salary;
      userProfile.experienceYears = user.experienceYears;
      userProfile.workExperience = user.workExperience;
      userProfile.linkedinProfile = user.linkedinProfile;
      userProfile.achievements = user.achievements;
      userProfile.skills = user.skills;
      userProfile.certifications = user.certifications;
      userProfile.mentorshipAvailable = user.mentorshipAvailable;
      userProfile.mentorshipAreas = user.mentorshipAreas;
      userProfile.preferredContactMethod = user.preferredContactMethod;
      userProfile.importedFrom = user.importedFrom;
      userProfile.verifiedAt = user.verifiedAt;
      // Virtual property
      userProfile.graduationYear = user.graduationYear;
    } else if (user.role === 'admin') {
      userProfile.permissions = [
        'manage_users', 
        'manage_universities', 
        'manage_verifications', 
        'view_analytics'
      ];
    } else if (user.role === 'university') {
      // University admin - they have a university reference
      userProfile.managedUniversity = user.university;
    }

    return NextResponse.json({ user: userProfile });

  } catch (error) {
    console.error('Profile fetch error:', error);
    
    if (error.name === 'CastError') {
      return NextResponse.json(
        { error: 'Invalid user ID format' },
        { status: 400 }
      );
    }
    
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
