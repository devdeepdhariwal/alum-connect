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

    // Get users pending verification
    const pendingUsers = await User.find({
      role: { $ne: 'admin' },
      $or: [
        { isVerified: false },
        { isVerified: true, isUniVerified: false }
      ]
    })
    .populate('university', 'name')
    .select('name email role isVerified isUniVerified createdAt university')
    .sort({ createdAt: -1 })
    .limit(20);

    return NextResponse.json({ users: pendingUsers });

  } catch (error) {
    console.error('Pending verifications error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch pending verifications' },
      { status: 500 }
    );
  }
}
