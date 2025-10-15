import { NextResponse } from 'next/server';
import connectDB from '../../../../lib/mongoose';
import Faculty from '../../../../models/Faculty';
import { getUserFromToken } from '../../../../lib/auth';


export async function GET(request) {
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

    const { searchParams } = new URL(request.url);
    
    // Parse query parameters
    const page = parseInt(searchParams.get('page')) || 1;
    const limit = parseInt(searchParams.get('limit')) || 10;
    const search = searchParams.get('search') || '';
    const department = searchParams.get('department') || '';
    const designation = searchParams.get('designation') || '';
    const status = searchParams.get('status') || '';
    const sortBy = searchParams.get('sortBy') || 'createdAt';
    const sortOrder = searchParams.get('sortOrder') || 'desc';
    const mentorship = searchParams.get('mentorship') || '';

    // Build query
    const query = {
      university: user.university,
      role: 'faculty',
      isActive: true
    };

    // Add search filter (search across multiple fields)
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
        { designation: { $regex: search, $options: 'i' } },
        { employeeId: { $regex: search, $options: 'i' } },
        { department: { $regex: search, $options: 'i' } },
        { qualification: { $regex: search, $options: 'i' } },
        { specialization: { $regex: search, $options: 'i' } }
      ];
    }

    // Add department filter
    if (department) {
      query.department = department;
    }

    // Add designation filter
    if (designation) {
      query.designation = designation;
    }

    // Add status filters
    if (status === 'blocked') {
      query.isBlocked = true;
    } else if (status === 'registered') {
      query.isVerified = true; // Email verified
    } else if (status === 'unregistered') {
      query.isVerified = false; // Not verified email yet
    } else if (status === 'pending-verification') {
      query.isVerified = true;
      query.isUniVerified = false;
    } else if (status === 'verified') {
      query.isVerified = true;
      query.isUniVerified = true;
    }

    // Add mentorship filter
    if (mentorship === 'true') {
      query.mentorshipAvailable = true;
    }

    // Calculate skip for pagination
    const skip = (page - 1) * limit;

    // Build sort object
    const sortOptions = {};
    sortOptions[sortBy] = sortOrder === 'asc' ? 1 : -1;

    // Get faculty with pagination
    const [faculty, totalCount] = await Promise.all([
      Faculty.find(query)
        .select(`
          name email employeeId department designation 
          qualification specialization experienceYears
          phone officeLocation officeHours
          isVerified isUniVerified isBlocked isActive
          mentorshipAvailable mentorshipAreas studentCapacity
          linkedinProfile researchAreas coursesTeaching
          importedFrom importedAt emailSent
          createdAt updatedAt lastLoginAt
        `)
        .sort(sortOptions)
        .skip(skip)
        .limit(limit)
        .lean(), // Use lean() for better performance
      
      Faculty.countDocuments(query)
    ]);

    // Format faculty data for response
    const formattedFaculty = faculty.map(f => ({
      id: f._id,
      name: f.name,
      email: f.email,
      employeeId: f.employeeId,
      department: f.department,
      designation: f.designation,
      
      // Academic info
      qualification: f.qualification,
      specialization: f.specialization,
      experienceYears: f.experienceYears,
      
      // Contact & Office
      phone: f.phone,
      officeLocation: f.officeLocation,
      officeHours: f.officeHours,
      
      // Professional
      linkedinProfile: f.linkedinProfile,
      researchAreas: f.researchAreas,
      coursesTeaching: f.coursesTeaching,
      
      // Verification status
      isVerified: f.isVerified,
      isUniVerified: f.isUniVerified,
      isBlocked: f.isBlocked,
      isActive: f.isActive,
      
      // Mentorship
      mentorshipAvailable: f.mentorshipAvailable,
      mentorshipAreas: f.mentorshipAreas,
      studentCapacity: f.studentCapacity,
      
      // Tracking
      importedFrom: f.importedFrom,
      importedAt: f.importedAt,
      emailSent: f.emailSent,
      registeredAt: f.createdAt,
      lastLoginAt: f.lastLoginAt,
      
      // Computed fields
      accountAge: Math.floor((new Date() - new Date(f.createdAt)) / (1000 * 60 * 60 * 24)),
      verificationStatus: f.isUniVerified ? 'verified' : (f.isVerified ? 'pending-university' : 'unregistered')
    }));

    const totalPages = Math.ceil(totalCount / limit);

    return NextResponse.json({
      faculty: formattedFaculty,
      pagination: {
        currentPage: page,
        totalPages,
        totalCount,
        limit,
        hasNextPage: page < totalPages,
        hasPrevPage: page > 1
      },
      filters: {
        search,
        department,
        designation,
        status,
        mentorship,
        sortBy,
        sortOrder
      }
    });

  } catch (error) {
    console.error('Faculty list error:', error);
    
    if (error.name === 'CastError') {
      return NextResponse.json(
        { error: 'Invalid filter parameters' },
        { status: 400 }
      );
    }
    
    return NextResponse.json(
      { error: 'Failed to fetch faculty list' },
      { status: 500 }
    );
  }
}
