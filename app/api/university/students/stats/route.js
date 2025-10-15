import { NextResponse } from 'next/server';
import connectDB from '../../../../../lib/mongoose';
import Student from '../../../../../models/Student';
import { requireAuth } from '../../../../../lib/auth';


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

    // Get all stats for the university using unified Student model
    const [
      totalStudents,
      totalRegistered,
      pendingVerifications,
      blockedStudents,
      recentImportsCount,
      topPerformers,
      byYear
    ] = await Promise.all([
      // Total students (active only)
      Student.countDocuments({ 
        university: user.university,
        role: 'student',
        isActive: true 
      }),
      
      // Students who have completed email verification
      Student.countDocuments({ 
        university: user.university,
        role: 'student',
        isVerified: true,
        isActive: true 
      }),
      
      // Students verified email but not university verified yet
      Student.countDocuments({
        university: user.university,
        role: 'student',
        isVerified: true,
        isUniVerified: false,
        isActive: true
      }),
      
      // Blocked students
      Student.countDocuments({ 
        university: user.university,
        role: 'student',
        isBlocked: true 
      }),
      
      // Recent imports (last 30 days)
      Student.countDocuments({ 
        university: user.university,
        role: 'student',
        importedAt: { $gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) }
      }),
      
      // Top 10 performers by CGPA
      Student.find({
        university: user.university,
        role: 'student',
        isActive: true,
        cgpa: { $exists: true, $ne: null }
      })
      .select('name email rollNo department year cgpa')
      .sort({ cgpa: -1 })
      .limit(10)
      .lean(),
      
      // Count by year
      Student.aggregate([
        {
          $match: {
            university: user.university,
            role: 'student',
            isActive: true
          }
        },
        {
          $group: {
            _id: '$year',
            count: { $sum: 1 }
          }
        },
        {
          $sort: { _id: 1 }
        }
      ])
    ]);

    // Calculate additional metrics
    const verificationRate = totalStudents > 0 
      ? Math.round((totalRegistered / totalStudents) * 100) 
      : 0;

    // Get recent students (last 7 days)
    const recentStudents = await Student.find({
      university: user.university,
      role: 'student',
      createdAt: { $gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) }
    })
    .select('name email rollNo department year isVerified isUniVerified createdAt')
    .sort({ createdAt: -1 })
    .limit(5);

    // Get department-wise count
    const departmentStats = await Student.aggregate([
      {
        $match: {
          university: user.university,
          role: 'student',
          isActive: true
        }
      },
      {
        $group: {
          _id: '$department',
          count: { $sum: 1 },
          avgCgpa: { $avg: '$cgpa' }
        }
      },
      {
        $sort: { count: -1 }
      },
      {
        $limit: 10
      }
    ]);

    // Get batch-wise count
    const batchStats = await Student.aggregate([
      {
        $match: {
          university: user.university,
          role: 'student',
          isActive: true,
          batch: { $exists: true, $ne: null, $ne: '' }
        }
      },
      {
        $group: {
          _id: '$batch',
          count: { $sum: 1 }
        }
      },
      {
        $sort: { _id: -1 }
      }
    ]);

    // Get import source breakdown
    const importSourceStats = await Student.aggregate([
      {
        $match: {
          university: user.university,
          role: 'student',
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
      totalStudents,
      totalRegistered,
      pendingVerifications,
      blockedStudents,
      recentImports: recentImportsCount,
      
      // Additional metrics
      verificationRate,
      
      // Calculated stats
      notRegistered: totalStudents - totalRegistered,
      fullyVerified: totalRegistered - pendingVerifications,
      
      // Breakdown by category
      byYear: byYear.map(y => ({
        year: y._id,
        count: y.count
      })),
      
      departmentStats: departmentStats.map(d => ({
        department: d._id || 'Unknown',
        count: d.count,
        avgCgpa: d.avgCgpa ? Math.round(d.avgCgpa * 100) / 100 : null
      })),
      
      batchStats: batchStats.map(b => ({
        batch: b._id,
        count: b.count
      })),
      
      importSourceStats: importSourceStats.map(s => ({
        source: s._id || 'unknown',
        count: s.count
      })),
      
      // Top performers
      topPerformers: topPerformers.map(s => ({
        id: s._id,
        name: s.name,
        email: s.email,
        rollNo: s.rollNo,
        department: s.department,
        year: s.year,
        cgpa: s.cgpa
      })),
      
      // Recent activity
      recentStudents: recentStudents.map(s => ({
        id: s._id,
        name: s.name,
        email: s.email,
        rollNo: s.rollNo,
        department: s.department,
        year: s.year,
        isVerified: s.isVerified,
        isUniVerified: s.isUniVerified,
        createdAt: s.createdAt
      }))
    };

    return NextResponse.json(stats);

  } catch (error) {
    console.error('Student stats error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch student statistics' },
      { status: 500 }
    );
  }
}
