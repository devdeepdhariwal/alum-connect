import { NextResponse } from 'next/server';
import { refreshAccessToken, setAuthCookies, verifyToken } from '../../../../lib/auth';
import connectDB from '../../../../lib/mongoose';
import User from '../../../../models/User';

export async function POST(request) {
  try {
    await connectDB();
    
    const refreshToken = request.cookies.get('refreshToken')?.value;
    
    if (!refreshToken) {
      return NextResponse.json(
        { error: 'Refresh token not found' },
        { status: 401 }
      );
    }

    // Verify refresh token
    const decoded = await verifyToken(refreshToken);
    
    if (decoded.type !== 'refresh') {
      return NextResponse.json(
        { error: 'Invalid token type' },
        { status: 401 }
      );
    }

    // Get fresh user data
    const user = await User.findById(decoded.userId).populate('university', 'name code');
    
    if (!user) {
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404 }
      );
    }

    // Generate new access token
    const newAccessToken = await generateAccessToken({
      userId: user._id,
      email: user.email,
      role: user.role,
      name: user.name,
      university: user.university?._id,
      isVerified: user.isVerified,
      isUniVerified: user.isUniVerified
    });

    const response = NextResponse.json({
      message: 'Token refreshed successfully',
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        isVerified: user.isVerified,
        isUniVerified: user.isUniVerified,
        university: user.university ? {
          id: user.university._id,
          name: user.university.name,
          code: user.university.code
        } : null
      }
    });

    // Set new access token cookie
    const isProduction = process.env.NODE_ENV === 'production';
    response.cookies.set('accessToken', newAccessToken, {
      httpOnly: true,
      secure: isProduction,
      sameSite: 'lax',
      maxAge: 15 * 60, // 15 minutes
      path: '/'
    });

    return response;

  } catch (error) {
    console.error('Token refresh error:', error);
    return NextResponse.json(
      { error: 'Failed to refresh token' },
      { status: 401 }
    );
  }
}
