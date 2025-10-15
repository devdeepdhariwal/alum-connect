import { NextResponse } from 'next/server';
import connectDB from '../../../../lib/mongoose';
import { getUserFromToken } from '../../../../lib/auth';
import User from '../../../../models/User';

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

    // Get recent activities
    const recentUsers = await User.find({ role: { $ne: 'admin' } })
      .populate('university', 'name')
      .sort({ createdAt: -1 })
      .limit(10)
      .select('name email role isVerified isUniVerified createdAt university');

    const activities = recentUsers.map(user => ({
      id: user._id,
      type: 'user_registration',
      user: {
        name: user.name,
        email: user.email,
        role: user.role
      },
      university: user.university?.name || 'N/A',
      status: {
        emailVerified: user.isVerified,
        uniVerified: user.isUniVerified
      },
      timestamp: user.createdAt,
      message: `New ${user.role} registered: ${user.name}`
    }));

    return NextResponse.json({ activities });

  } catch (error) {
    console.error('Recent activity error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch recent activities' },
      { status: 500 }
    );
  }
}
