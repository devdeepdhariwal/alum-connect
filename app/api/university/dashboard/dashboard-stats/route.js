import { NextResponse } from 'next/server';
import connectDB from '../../../../../lib/mongoose';
import User from '../../../../../models/User';
import Student from '../../../../../models/Student';
import Faculty from '../../../../../models/Faculty';
import Alumni from '../../../../../models/Alumni';
import { getUserFromToken } from '../../../../../lib/auth';


export async function GET(request) {
  try {
    await connectDB();

    // Get authenticated user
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

    // Calculate date ranges
    const now = new Date();
    const last30Days = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    const last7Days = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

    // Get all stats in parallel for better performance
    const [
      // Total counts
      totalUsers,
      totalStudents,
      totalFaculty,
      totalAlumni,
      
      // Active counts
      activeStudents,
      activeFaculty,
      activeAlumni,
      
      // Verification stats
      pendingVerifications,
      studentsPendingVerification,
      facultyPendingVerification,
      alumniPendingVerification,
      
      // Recent registrations (last 30 days)
      recentRegistrations,
      recentStudents,
      recentFaculty,
      recentAlumni,
      
      // This week's registrations
      weeklyRegistrations,
      
      // This month's registrations
      monthlyRegistrations,
      
      // Blocked/inactive users
      blockedUsers,
      inactiveUsers,
      
      // Placement stats (for alumni)
      placedAlumni,
      
      // Mentorship available
      mentorsAvailable
    ] = await Promise.all([
      // Total counts
      User.countDocuments({ 
        university: user.university,
        role: { $in: ['student', 'faculty', 'alumni'] }
      }),
      Student.countDocuments({ 
        university: user.university,
        role: 'student'
      }),
      Faculty.countDocuments({ 
        university: user.university,
        role: 'faculty'
      }),
      Alumni.countDocuments({ 
        university: user.university,
        role: 'alumni'
      }),
      
      // Active counts
      Student.countDocuments({ 
        university: user.university,
        role: 'student',
        isActive: true,
        isUniVerified: true
      }),
      Faculty.countDocuments({ 
        university: user.university,
        role: 'faculty',
        isActive: true,
        isUniVerified: true
      }),
      Alumni.countDocuments({ 
        university: user.university,
        role: 'alumni',
        isActive: true,
        isUniVerified: true
      }),
      
      // Pending verifications
      User.countDocuments({
        university: user.university,
        role: { $in: ['student', 'faculty', 'alumni'] },
        isVerified: true,
        isUniVerified: false,
        isActive: true
      }),
      Student.countDocuments({
        university: user.university,
        role: 'student',
        isVerified: true,
        isUniVerified: false,
        isActive: true
      }),
      Faculty.countDocuments({
        university: user.university,
        role: 'faculty',
        isVerified: true,
        isUniVerified: false,
        isActive: true
      }),
      Alumni.countDocuments({
        university: user.university,
        role: 'alumni',
        isVerified: true,
        isUniVerified: false,
        isActive: true
      }),
      
      // Recent registrations (last 30 days)
      User.countDocuments({
        university: user.university,
        role: { $in: ['student', 'faculty', 'alumni'] },
        createdAt: { $gte: last30Days }
      }),
      Student.countDocuments({
        university: user.university,
        role: 'student',
        createdAt: { $gte: last30Days }
      }),
      Faculty.countDocuments({
        university: user.university,
        role: 'faculty',
        createdAt: { $gte: last30Days }
      }),
      Alumni.countDocuments({
        university: user.university,
        role: 'alumni',
        createdAt: { $gte: last30Days }
      }),
      
      // This week
      User.countDocuments({
        university: user.university,
        role: { $in: ['student', 'faculty', 'alumni'] },
        createdAt: { $gte: last7Days }
      }),
      
      // This month
      User.countDocuments({
        university: user.university,
        role: { $in: ['student', 'faculty', 'alumni'] },
        createdAt: { $gte: startOfMonth }
      }),
      
      // Blocked/inactive
      User.countDocuments({
        university: user.university,
        role: { $in: ['student', 'faculty', 'alumni'] },
        isBlocked: true
      }),
      User.countDocuments({
        university: user.university,
        role: { $in: ['student', 'faculty', 'alumni'] },
        isActive: false
      }),
      
      // Placement stats
      Alumni.countDocuments({
        university: user.university,
        role: 'alumni',
        isPlaced: true,
        isActive: true
      }),
      
      // Mentorship
      Alumni.countDocuments({
        university: user.university,
        role: 'alumni',
        mentorshipAvailable: true,
        isUniVerified: true,
        isActive: true
      })
    ]);

    // Calculate derived stats
    const verificationRate = totalUsers > 0 
      ? Math.round(((totalUsers - pendingVerifications) / totalUsers) * 100)
      : 0;
    
    const placementRate = totalAlumni > 0
      ? Math.round((placedAlumni / totalAlumni) * 100)
      : 0;
    
    const activeUsersRate = totalUsers > 0
      ? Math.round(((activeStudents + activeFaculty + activeAlumni) / totalUsers) * 100)
      : 0;

    // Get growth trend (compare with previous month)
    const previousMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const previousMonthEnd = new Date(now.getFullYear(), now.getMonth(), 0);
    
    const previousMonthRegistrations = await User.countDocuments({
      university: user.university,
      role: { $in: ['student', 'faculty', 'alumni'] },
      createdAt: { 
        $gte: previousMonthStart,
        $lte: previousMonthEnd
      }
    });
    
    const growthRate = previousMonthRegistrations > 0
      ? Math.round(((monthlyRegistrations - previousMonthRegistrations) / previousMonthRegistrations) * 100)
      : 0;

    // System health calculation (based on various factors)
    const systemHealth = Math.min(100, Math.round(
      (verificationRate * 0.3) + 
      (activeUsersRate * 0.3) + 
      ((100 - (blockedUsers / Math.max(totalUsers, 1)) * 100) * 0.2) +
      ((100 - (inactiveUsers / Math.max(totalUsers, 1)) * 100) * 0.2)
    ));

    const stats = {
      // Main counts
      totalUsers,
      totalStudents,
      totalFaculty,
      totalAlumni,
      
      // Active users
      activeUsers: activeStudents + activeFaculty + activeAlumni,
      activeStudents,
      activeFaculty,
      activeAlumni,
      
      // Verification
      pendingVerifications,
      pendingByRole: {
        students: studentsPendingVerification,
        faculty: facultyPendingVerification,
        alumni: alumniPendingVerification
      },
      verificationRate,
      
      // Recent activity
      recentRegistrations, // Last 30 days
      recentByRole: {
        students: recentStudents,
        faculty: recentFaculty,
        alumni: recentAlumni
      },
      weeklyRegistrations,
      monthlyRegistrations,
      
      // Growth
      growthRate,
      previousMonthRegistrations,
      
      // User status
      blockedUsers,
      inactiveUsers,
      
      // Alumni specific
      placedAlumni,
      placementRate,
      mentorsAvailable,
      
      // Engagement metrics
      activeUsersRate,
      
      // System metrics
      systemHealth,
      
      // Mock data for features not yet implemented
      activeConnections: Math.round(totalUsers * 1.14), // Rough estimate
      supportTickets: 0, // TODO: Implement support ticket system
      monthlyRevenue: 0, // TODO: Implement billing system
      
      // Meta
      loading: false,
      lastUpdated: new Date().toISOString()
    };

    return NextResponse.json(stats);

  } catch (error) {
    console.error('University dashboard stats error:', error);
    return NextResponse.json(
      { 
        error: 'Failed to fetch dashboard stats',
        details: process.env.NODE_ENV === 'development' ? error.message : undefined
      },
      { status: 500 }
    );
  }
}
