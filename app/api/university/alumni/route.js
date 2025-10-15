import { NextResponse } from 'next/server';
import connectDB from '../../../../lib/mongoose';
import Alumni from '../../../../models/Alumni';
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
    const year = searchParams.get('year') || '';
    const status = searchParams.get('status') || '';
    const sortBy = searchParams.get('sortBy') || 'createdAt';
    const sortOrder = searchParams.get('sortOrder') || 'desc';
    const isPlaced = searchParams.get('isPlaced') || '';
    const mentorship = searchParams.get('mentorship') || '';

    // Build query
    const query = {
      university: user.university,
      role: 'alumni',
      isActive: true
    };

    // Add search filter (search across multiple fields)
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
        { rollNo: { $regex: search, $options: 'i' } },
        { company: { $regex: search, $options: 'i' } },
        { currentCompany: { $regex: search, $options: 'i' } },
        { currentRole: { $regex: search, $options: 'i' } },
        { department: { $regex: search, $options: 'i' } }
      ];
    }

    // Add department filter
    if (department) {
      query.department = department;
    }

    // Add pass out year filter
    if (year) {
      query.passOutYear = parseInt(year);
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

    // Add placement filter
    if (isPlaced === 'true') {
      query.isPlaced = true;
    } else if (isPlaced === 'false') {
      query.isPlaced = false;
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

    // Get alumni with pagination
    const [alumni, totalCount] = await Promise.all([
      Alumni.find(query)
        .select(`
          name email rollNo department passOutYear 
          company currentCompany currentRole 
          isVerified isUniVerified isBlocked isActive isPlaced
          phone cgpa experienceYears linkedinProfile
          mentorshipAvailable mentorshipAreas
          importedFrom importedAt emailSent
          createdAt updatedAt lastLoginAt
        `)
        .sort(sortOptions)
        .skip(skip)
        .limit(limit)
        .lean(), // Use lean() for better performance
      
      Alumni.countDocuments(query)
    ]);

    // Format alumni data for response
    const formattedAlumni = alumni.map(a => ({
      id: a._id,
      name: a.name,
      email: a.email,
      rollNo: a.rollNo,
      department: a.department,
      passOutYear: a.passOutYear,
      
      // Career info
      isPlaced: a.isPlaced,
      currentRole: a.currentRole,
      company: a.company || a.currentCompany,
      experienceYears: a.experienceYears,
      
      // Contact
      phone: a.phone,
      linkedinProfile: a.linkedinProfile,
      
      // Academic
      cgpa: a.cgpa,
      
      // Verification status
      isVerified: a.isVerified,
      isUniVerified: a.isUniVerified,
      isBlocked: a.isBlocked,
      isActive: a.isActive,
      
      // Mentorship
      mentorshipAvailable: a.mentorshipAvailable,
      mentorshipAreas: a.mentorshipAreas,
      
      // Tracking
      importedFrom: a.importedFrom,
      importedAt: a.importedAt,
      emailSent: a.emailSent,
      registeredAt: a.createdAt,
      lastLoginAt: a.lastLoginAt,
      
      // Computed fields
      accountAge: Math.floor((new Date() - new Date(a.createdAt)) / (1000 * 60 * 60 * 24)),
      verificationStatus: a.isUniVerified ? 'verified' : (a.isVerified ? 'pending-university' : 'unregistered')
    }));

    const totalPages = Math.ceil(totalCount / limit);

    return NextResponse.json({
      alumni: formattedAlumni,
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
        year,
        status,
        isPlaced,
        mentorship,
        sortBy,
        sortOrder
      }
    });

  } catch (error) {
    console.error('Alumni list error:', error);
    
    if (error.name === 'CastError') {
      return NextResponse.json(
        { error: 'Invalid filter parameters' },
        { status: 400 }
      );
    }
    
    return NextResponse.json(
      { error: 'Failed to fetch alumni list' },
      { status: 500 }
    );
  }
}
