import { NextResponse } from 'next/server';
import connectDB from '../../../../../lib/mongoose';
import Faculty from '../../../../../models/Faculty';
import { getUserFromToken } from '../../../../../lib/auth';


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

    // Get all stats for the university using unified Faculty model
    const [
      totalFaculty,
      totalRegistered,
      pendingVerifications,
      blockedFaculty,
      recentImportsCount,
      mentorsAvailable,
      byDesignation
    ] = await Promise.all([
      // Total faculty (active only)
      Faculty.countDocuments({ 
        university: user.university,
        role: 'faculty',
        isActive: true 
      }),
      
      // Faculty who have completed email verification
      Faculty.countDocuments({ 
        university: user.university,
        role: 'faculty',
        isVerified: true,
        isActive: true 
      }),
      
      // Faculty verified email but not university verified yet
      Faculty.countDocuments({
        university: user.university,
        role: 'faculty',
        isVerified: true,
        isUniVerified: false,
        isActive: true
      }),
      
      // Blocked faculty
      Faculty.countDocuments({ 
        university: user.university,
        role: 'faculty',
        isBlocked: true 
      }),
      
      // Recent imports (last 30 days)
      Faculty.countDocuments({ 
        university: user.university,
        role: 'faculty',
        importedAt: { $gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) }
      }),
      
      // Faculty available for mentorship
      Faculty.countDocuments({
        university: user.university,
        role: 'faculty',
        mentorshipAvailable: true,
        isUniVerified: true,
        isActive: true
      }),
      
      // Count by designation
      Faculty.aggregate([
        {
          $match: {
            university: user.university,
            role: 'faculty',
            isActive: true
          }
        },
        {
          $group: {
            _id: '$designation',
            count: { $sum: 1 }
          }
        },
        {
          $sort: { count: -1 }
        }
      ])
    ]);

    // Calculate additional metrics
    const verificationRate = totalFaculty > 0 
      ? Math.round((totalRegistered / totalFaculty) * 100) 
      : 0;

    // Get recent faculty (last 7 days)
    const recentFaculty = await Faculty.find({
      university: user.university,
      role: 'faculty',
      createdAt: { $gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) }
    })
    .select('name email department designation isVerified isUniVerified createdAt')
    .sort({ createdAt: -1 })
    .limit(5);

    // Get department-wise count
    const departmentStats = await Faculty.aggregate([
      {
        $match: {
          university: user.university,
          role: 'faculty',
          isActive: true
        }
      },
      {
        $group: {
          _id: '$department',
          count: { $sum: 1 },
          avgExperience: { $avg: '$experienceYears' }
        }
      },
      {
        $sort: { count: -1 }
      },
      {
        $limit: 10
      }
    ]);

    // Get import source breakdown
    const importSourceStats = await Faculty.aggregate([
      {
        $match: {
          university: user.university,
          role: 'faculty',
          isActive: true
        }
      },
      {
        $group: {
          _id: '$importedFrom',
          count: { $sum: 1 }
        }
      }
    ]);

    // Get faculty with publications
    const facultyWithPublications = await Faculty.countDocuments({
      university: user.university,
      role: 'faculty',
      publications: { $exists: true, $ne: [] },
      isActive: true
    });

    const stats = {
      // Main counts
      totalFaculty,
      totalRegistered,
      pendingVerifications,
      blockedFaculty,
      recentImports: recentImportsCount,
      
      // Additional metrics
      mentorsAvailable,
      facultyWithPublications,
      verificationRate,
      
      // Calculated stats
      notRegistered: totalFaculty - totalRegistered,
      fullyVerified: totalRegistered - pendingVerifications,
      
      // Breakdown by category
      byDesignation: byDesignation.map(d => ({
        designation: d._id || 'Unknown',
        count: d.count
      })),
      
      departmentStats: departmentStats.map(d => ({
        department: d._id || 'Unknown',
        count: d.count,
        avgExperience: d.avgExperience ? Math.round(d.avgExperience * 10) / 10 : 0
      })),
      
      importSourceStats: importSourceStats.map(s => ({
        source: s._id || 'unknown',
        count: s.count
      })),
      
      // Recent activity
      recentFaculty: recentFaculty.map(f => ({
        id: f._id,
        name: f.name,
        email: f.email,
        department: f.department,
        designation: f.designation,
        isVerified: f.isVerified,
        isUniVerified: f.isUniVerified,
        createdAt: f.createdAt
      }))
    };

    return NextResponse.json(stats);

  } catch (error) {
    console.error('Faculty stats error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch faculty statistics' },
      { status: 500 }
    );
  }
}
