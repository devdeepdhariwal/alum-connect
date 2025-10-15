import { NextResponse } from 'next/server';
import connectDB from '../../../../../../../lib/mongoose';
import { getUserFromToken } from '../../../../../../../lib/auth';
import University from '../../../../../../../models/University';
import User from '../../../../../../../models/User';

export async function GET(request, { params }) {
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

    const admin = await User.findById(params.adminId)
      .populate('university', 'name code')
      .select('-password')
      .lean();

    if (!admin || admin.role !== 'university' || admin.university._id.toString() !== params.id) {
      return NextResponse.json(
        { error: 'University admin not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({ admin });

  } catch (error) {
    console.error('University admin fetch error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch university admin' },
      { status: 500 }
    );
  }
}

export async function PUT(request, { params }) {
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

    const updateData = await request.json();
    
    // Remove sensitive fields that shouldn't be updated
    delete updateData.password;
    delete updateData.role;
    delete updateData.university;

    const admin = await User.findOneAndUpdate(
      { 
        _id: params.adminId,
        role: 'university',
        university: params.id
      },
      updateData,
      { new: true, runValidators: true }
    ).populate('university', 'name code').select('-password');

    if (!admin) {
      return NextResponse.json(
        { error: 'University admin not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      message: 'University admin updated successfully',
      admin
    });

  } catch (error) {
    console.error('University admin update error:', error);
    
    if (error.name === 'ValidationError') {
      const validationErrors = Object.values(error.errors).map(err => err.message);
      return NextResponse.json(
        { error: validationErrors.join(', ') },
        { status: 400 }
      );
    }
    
    return NextResponse.json(
      { error: 'Failed to update university admin' },
      { status: 500 }
    );
  }
}

export async function DELETE(request, { params }) {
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

    const admin = await User.findOneAndDelete({
      _id: params.adminId,
      role: 'university',
      university: params.id
    });

    if (!admin) {
      return NextResponse.json(
        { error: 'University admin not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      message: 'University admin removed successfully'
    });

  } catch (error) {
    console.error('University admin deletion error:', error);
    return NextResponse.json(
      { error: 'Failed to remove university admin' },
      { status: 500 }
    );
  }
}
