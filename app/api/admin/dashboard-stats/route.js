import { NextResponse } from 'next/server';
import connectDB from '../../../../lib/mongoose';
import { getUserFromToken } from '../../../../lib/auth';
import User from '../../../../models/User';
import Student from '../../../../models/Student';
import Faculty from '../../../../models/Faculty';
import Alumni from '../../../../models/Alumni';
import University from '../../../../models/University';


export async function GET(request) {
  try {
    await connectDB();
    
    // Verify admin access
    const userInfo = await getUserFromToken(request);
    if (!userInfo || userInfo.role !== 'admin') {
      return NextResponse.json(
        { error: 'Unauthorized access' },
        { status: 403 }
      );
    }

    // Get current date for recent calculations
    const now = new Date();
    const lastMonth = new Date(now.getFullYear(), now.getMonth() - 1, now.getDate());
    const lastWeek = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    const last30Days = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

    // Parallel queries for better performance
    const [
      totalUsers,
      totalUniversities,
      activeUniversities,
      pendingUniversities,
      rejectedUniversities,
      pendingEmailVerifications,
      pendingUniVerifications,
      recentRegistrations,
      studentsCount,
      facultyCount,
      alumniCount,
      lastMonthUsers,
      activeUsers,
      blockedUsers,
      verifiedUsers,
      // Additional metrics
      last30DaysRegistrations,
      universityAdminsCount
    ] = await Promise.all([
      User.countDocuments({ role: { $ne: 'admin' } }),
      University.countDocuments(),
      University.countDocuments({ isActive: true, status: 'approved' }),
      University.countDocuments({ status: 'pending' }),
      University.countDocuments({ status: 'rejected' }),
      User.countDocuments({ isVerified: false, role: { $ne: 'admin' } }),
      User.countDocuments({ isUniVerified: false, isVerified: true, role: { $ne: 'admin', $ne: 'university' } }),
      User.countDocuments({ createdAt: { $gte: lastWeek }, role: { $ne: 'admin' } }),
      User.countDocuments({ role: 'student' }),
      User.countDocuments({ role: 'faculty' }),
      User.countDocuments({ role: 'alumni' }),
      User.countDocuments({ createdAt: { $gte: lastMonth }, role: { $ne: 'admin' } }),
      User.countDocuments({ isActive: true, role: { $ne: 'admin' } }),
      User.countDocuments({ isBlocked: true, role: { $ne: 'admin' } }),
      User.countDocuments({ isVerified: true, isUniVerified: true, role: { $ne: 'admin', $ne: 'university' } }),
      User.countDocuments({ createdAt: { $gte: last30Days }, role: { $ne: 'admin' } }),
      User.countDocuments({ role: 'university' })
    ]);

    // Calculate growth percentages
    const userGrowth = lastMonthUsers > 0 
      ? ((totalUsers - lastMonthUsers) / lastMonthUsers * 100).toFixed(1) 
      : 0;
    
    const weeklyGrowth = recentRegistrations;

    // Calculate rates
    const verificationRate = totalUsers > 0 
      ? Math.round((verifiedUsers / totalUsers) * 100) 
      : 0;
    
    const activeUserRate = totalUsers > 0 
      ? Math.round((activeUsers / totalUsers) * 100) 
      : 0;

    // Get university adoption stats
    const universityAdoptionRate = totalUniversities > 0
      ? Math.round((activeUniversities / totalUniversities) * 100)
      : 0;

    // Get top universities by user count
    const topUniversities = await University.aggregate([
      {
        $match: { isActive: true }
      },
      {
        $lookup: {
          from: 'users',
          localField: '_id',
          foreignField: 'university',
          as: 'users'
        }
      },
      {
        $project: {
          name: 1,
          code: 1,
          userCount: { $size: '$users' }
        }
      },
      {
        $sort: { userCount: -1 }
      },
      {
        $limit: 5
      }
    ]);

    // Get recent users (last 10)
    const recentUsers = await User.find({
      role: { $ne: 'admin' }
    })
    .select('name email role isVerified isUniVerified createdAt')
    .populate('university', 'name')
    .sort({ createdAt: -1 })
    .limit(10)
    .lean();

    // System health calculation
    const systemHealth = Math.min(100, Math.round(
      (verificationRate * 0.3) + 
      (activeUserRate * 0.3) + 
      (universityAdoptionRate * 0.2) +
      ((100 - (blockedUsers / Math.max(totalUsers, 1)) * 100) * 0.2)
    ));

    const stats = {
      // Main counts
      totalUsers,
      totalUniversities,
      activeUniversities,
      pendingUniversities,
      universityAdminsCount,
      
      // Verification stats
      pendingVerifications: pendingEmailVerifications + pendingUniVerifications,
      pendingEmailVerifications,
      pendingUniVerifications,
      verifiedUsers,
      verificationRate,
      
      // User activity
      activeUsers,
      blockedUsers,
      activeUserRate,
      
      // Recent activity
      recentRegistrations, // Last week
      last30DaysRegistrations,
      weeklyGrowth,
      
      // Role breakdown
      studentsCount,
      facultyCount,
      alumniCount,
      
      // Growth metrics
      userGrowth: `${userGrowth > 0 ? '+' : ''}${userGrowth}%`,
      lastMonthUsers,
      
      // Mock data (implement when features are ready)
      monthlyRevenue: 45600, // TODO: Implement subscription logic
      activeConnections: Math.round(totalUsers * 1.14), // Rough estimate
      supportTickets: 8, // TODO: Implement ticket system
      
      // System metrics
      systemHealth,
      
      // Detailed breakdowns
      breakdown: {
        pendingEmailVerifications,
        pendingUniVerifications,
        verifiedUsers,
        universitiesBreakdown: {
          active: activeUniversities,
          pending: pendingUniversities,
          rejected: rejectedUniversities,
          total: totalUniversities
        },
        usersByRole: {
          students: studentsCount,
          faculty: facultyCount,
          alumni: alumniCount,
          universityAdmins: universityAdminsCount
        }
      },
      
      // Top universities
      topUniversities: topUniversities.map(u => ({
        id: u._id,
        name: u.name,
        code: u.code,
        userCount: u.userCount
      })),
      
      // Recent users
      recentUsers: recentUsers.map(u => ({
        id: u._id,
        name: u.name,
        email: u.email,
        role: u.role,
        university: u.university?.name || 'N/A',
        isVerified: u.isVerified,
        isUniVerified: u.isUniVerified,
        joinedAt: u.createdAt
      }))
    };

    return NextResponse.json(stats);

  } catch (error) {
    console.error('Dashboard stats error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch dashboard statistics' },
      { status: 500 }
    );
  }
}
