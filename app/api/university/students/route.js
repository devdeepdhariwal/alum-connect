import { NextResponse } from 'next/server';
import connectDB from '../../../../lib/mongoose';
import Student from '../../../../models/Student';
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
    const batch = searchParams.get('batch') || '';
    const status = searchParams.get('status') || '';
    const sortBy = searchParams.get('sortBy') || 'createdAt';
    const sortOrder = searchParams.get('sortOrder') || 'desc';

    // Build query
    const query = {
      university: user.university,
      role: 'student',
      isActive: true
    };

    // Add search filter (search across multiple fields)
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
        { rollNo: { $regex: search, $options: 'i' } },
        { department: { $regex: search, $options: 'i' } },
        { batch: { $regex: search, $options: 'i' } }
      ];
    }

    // Add department filter
    if (department) {
      query.department = department;
    }

    // Add year filter
    if (year) {
      query.year = parseInt(year);
    }

    // Add batch filter
    if (batch) {
      query.batch = batch;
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

    // Calculate skip for pagination
    const skip = (page - 1) * limit;

    // Build sort object
    const sortOptions = {};
    sortOptions[sortBy] = sortOrder === 'asc' ? 1 : -1;

    // Get students with pagination
    const [students, totalCount] = await Promise.all([
      Student.find(query)
        .select(`
          name email rollNo department year semester batch cgpa
          phone address skills interests
          isVerified isUniVerified isBlocked isActive
          importedFrom importedAt emailSent
          createdAt updatedAt lastLoginAt
        `)
        .sort(sortOptions)
        .skip(skip)
        .limit(limit)
        .lean(), // Use lean() for better performance
      
      Student.countDocuments(query)
    ]);

    // Format student data for response
    const formattedStudents = students.map(s => ({
      id: s._id,
      name: s.name,
      email: s.email,
      rollNo: s.rollNo,
      department: s.department,
      year: s.year,
      semester: s.semester,
      batch: s.batch,
      
      // Academic info
      cgpa: s.cgpa,
      
      // Contact
      phone: s.phone,
      address: s.address,
      
      // Skills & Interests
      skills: s.skills,
      interests: s.interests,
      
      // Verification status
      isVerified: s.isVerified,
      isUniVerified: s.isUniVerified,
      isBlocked: s.isBlocked,
      isActive: s.isActive,
      
      // Tracking
      importedFrom: s.importedFrom,
      importedAt: s.importedAt,
      emailSent: s.emailSent,
      registeredAt: s.createdAt,
      lastLoginAt: s.lastLoginAt,
      
      // Computed fields
      accountAge: Math.floor((new Date() - new Date(s.createdAt)) / (1000 * 60 * 60 * 24)),
      verificationStatus: s.isUniVerified ? 'verified' : (s.isVerified ? 'pending-university' : 'unregistered')
    }));

    const totalPages = Math.ceil(totalCount / limit);

    return NextResponse.json({
      students: formattedStudents,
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
        batch,
        status,
        sortBy,
        sortOrder
      }
    });

  } catch (error) {
    console.error('Students list error:', error);
    
    if (error.name === 'CastError') {
      return NextResponse.json(
        { error: 'Invalid filter parameters' },
        { status: 400 }
      );
    }
    
    return NextResponse.json(
      { error: 'Failed to fetch students list' },
      { status: 500 }
    );
  }
}
