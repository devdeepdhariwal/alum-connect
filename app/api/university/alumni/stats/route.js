import { NextResponse } from 'next/server';
import connectDB from '../../../../../lib/mongoose';
import Alumni from '../../../../../models/Alumni';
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

    // Get all stats for the university using unified Alumni model
    const [
      totalAlumni,
      totalRegistered,
      pendingVerifications,
      blockedAlumni,
      recentImportsCount,
      placedAlumni,
      mentorsAvailable
    ] = await Promise.all([
      // Total alumni (active only)
      Alumni.countDocuments({ 
        university: user.university,
        role: 'alumni',
        isActive: true 
      }),
      
      // Alumni who have completed email verification
      Alumni.countDocuments({ 
        university: user.university,
        role: 'alumni',
        isVerified: true,
        isActive: true 
      }),
      
      // Alumni verified email but not university verified yet
      Alumni.countDocuments({
        university: user.university,
        role: 'alumni',
        isVerified: true,
        isUniVerified: false,
        isActive: true
      }),
      
      // Blocked alumni
      Alumni.countDocuments({ 
        university: user.university,
        role: 'alumni',
        isBlocked: true 
      }),
      
      // Recent imports (last 30 days)
      Alumni.countDocuments({ 
        university: user.university,
        role: 'alumni',
        importedAt: { $gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) }
      }),
      
      // Placed alumni (have a company)
      Alumni.countDocuments({
        university: user.university,
        role: 'alumni',
        isPlaced: true,
        isActive: true
      }),
      
      // Alumni available for mentorship
      Alumni.countDocuments({
        university: user.university,
        role: 'alumni',
        mentorshipAvailable: true,
        isUniVerified: true,
        isActive: true
      })
    ]);

    // Calculate additional metrics
    const verificationRate = totalAlumni > 0 
      ? Math.round((totalRegistered / totalAlumni) * 100) 
      : 0;
    
    const placementRate = totalAlumni > 0
      ? Math.round((placedAlumni / totalAlumni) * 100)
      : 0;

    // Get recent alumni (last 7 days)
    const recentAlumni = await Alumni.find({
      university: user.university,
      role: 'alumni',
      createdAt: { $gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) }
    })
    .select('name email department passOutYear isVerified isUniVerified createdAt')
    .sort({ createdAt: -1 })
    .limit(5);

    // Get department-wise count
    const departmentStats = await Alumni.aggregate([
      {
        $match: {
          university: user.university,
          role: 'alumni',
          isActive: true
        }
      },
      {
        $group: {
          _id: '$department',
          count: { $sum: 1 },
          placed: {
            $sum: { $cond: ['$isPlaced', 1, 0] }
          }
        }
      },
      {
        $sort: { count: -1 }
      },
      {
        $limit: 10
      }
    ]);

    // Get year-wise count
    const yearStats = await Alumni.aggregate([
      {
        $match: {
          university: user.university,
          role: 'alumni',
          isActive: true
        }
      },
      {
        $group: {
          _id: '$passOutYear',
          count: { $sum: 1 }
        }
      },
      {
        $sort: { _id: -1 }
      },
      {
        $limit: 10
      }
    ]);

    // Get import source breakdown
    const importSourceStats = await Alumni.aggregate([
      {
        $match: {
          university: user.university,
          role: 'alumni',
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

    const stats = {
      // Main counts
      totalAlumni,
      totalRegistered,
      pendingVerifications,
      blockedAlumni,
      recentImports: recentImportsCount,
      
      // Additional metrics
      placedAlumni,
      mentorsAvailable,
      verificationRate,
      placementRate,
      
      // Calculated stats
      notRegistered: totalAlumni - totalRegistered,
      fullyVerified: totalRegistered - pendingVerifications,
      
      // Breakdown by category
      departmentStats: departmentStats.map(d => ({
        department: d._id || 'Unknown',
        total: d.count,
        placed: d.placed,
        placementRate: d.count > 0 ? Math.round((d.placed / d.count) * 100) : 0
      })),
      
      yearStats: yearStats.map(y => ({
        year: y._id,
        count: y.count
      })),
      
      importSourceStats: importSourceStats.map(s => ({
        source: s._id || 'unknown',
        count: s.count
      })),
      
      // Recent activity
      recentAlumni: recentAlumni.map(a => ({
        id: a._id,
        name: a.name,
        email: a.email,
        department: a.department,
        passOutYear: a.passOutYear,
        isVerified: a.isVerified,
        isUniVerified: a.isUniVerified,
        createdAt: a.createdAt
      }))
    };

    return NextResponse.json(stats);

  } catch (error) {
    console.error('Alumni stats error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch alumni statistics' },
      { status: 500 }
    );
  }
}
