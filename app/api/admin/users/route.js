import { NextResponse } from 'next/server';
import connectDB from '../../../../lib/mongoose';
import { getUserFromToken } from '../../../../lib/auth';
import User from '../../../../models/User';
import Student from '../../../../models/Student';
import Faculty from '../../../../models/Faculty';
import Alumni from '../../../../models/Alumni';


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

    const url = new URL(request.url);
    const page = parseInt(url.searchParams.get('page') || '1');
    const limit = parseInt(url.searchParams.get('limit') || '10');
    const search = url.searchParams.get('search') || '';
    const role = url.searchParams.get('role') || '';
    const status = url.searchParams.get('status') || '';
    const sortBy = url.searchParams.get('sortBy') || 'createdAt';
    const sortOrder = url.searchParams.get('sortOrder') || 'desc';
    const university = url.searchParams.get('university') || '';

    // Build query
    let query = { role: { $ne: 'admin' } };

    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } }
      ];
    }

    if (role) {
      query.role = role;
    }

    if (university) {
      query.university = university;
    }

    if (status === 'pending_email') {
      query.isVerified = false;
    } else if (status === 'pending_uni') {
      query.isVerified = true;
      query.isUniVerified = false;
      query.role = { $ne: 'university' }; // Exclude university admins
    } else if (status === 'verified') {
      query.isVerified = true;
      query.isUniVerified = true;
    } else if (status === 'blocked') {
      query.isBlocked = true;
    } else if (status === 'inactive') {
      query.isActive = false;
    }

    // Build sort options
    const sortOptions = {};
    sortOptions[sortBy] = sortOrder === 'asc' ? 1 : -1;

    // Execute queries
    const skip = (page - 1) * limit;
    const [users, totalUsers] = await Promise.all([
      User.find(query)
        .populate('university', 'name code')
        .select('-password -verificationToken -resetPasswordToken -verificationTokenExpiry -resetPasswordExpiry')
        .sort(sortOptions)
        .skip(skip)
        .limit(limit)
        .lean(),
      User.countDocuments(query)
    ]);

    // Format users with role-specific data
    const formattedUsers = users.map(user => {
      const baseUser = {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        profilePicture: user.profilePicture,
        isVerified: user.isVerified,
        isUniVerified: user.isUniVerified,
        isActive: user.isActive,
        isBlocked: user.isBlocked,
        university: user.university ? {
          id: user.university._id,
          name: user.university.name,
          code: user.university.code
        } : null,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt,
        lastLoginAt: user.lastLoginAt
      };

      // Add role-specific data
      if (user.role === 'student') {
        return {
          ...baseUser,
          rollNo: user.rollNo,
          department: user.department,
          year: user.year,
          semester: user.semester,
          batch: user.batch,
          cgpa: user.cgpa
        };
      } else if (user.role === 'faculty') {
        return {
          ...baseUser,
          employeeId: user.employeeId,
          department: user.department,
          designation: user.designation,
          qualification: user.qualification,
          experienceYears: user.experienceYears
        };
      } else if (user.role === 'alumni') {
        return {
          ...baseUser,
          rollNo: user.rollNo,
          department: user.department,
          passOutYear: user.passOutYear,
          isPlaced: user.isPlaced,
          currentRole: user.currentRole,
          company: user.company
        };
      }

      return baseUser;
    });

    const totalPages = Math.ceil(totalUsers / limit);

    return NextResponse.json({
      users: formattedUsers,
      pagination: {
        page,
        limit,
        totalUsers,
        totalPages,
        hasNext: page < totalPages,
        hasPrev: page > 1
      },
      filters: {
        search,
        role,
        status,
        university,
        sortBy,
        sortOrder
      }
    });

  } catch (error) {
    console.error('Users fetch error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch users' },
      { status: 500 }
    );
  }
}


export async function PATCH(request) {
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

    const { userId, action, field, value } = await request.json();

    if (!userId || !action) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      );
    }

    const user = await User.findById(userId);
    if (!user) {
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404 }
      );
    }

    // Prevent modifying other admin accounts
    if (user.role === 'admin') {
      return NextResponse.json(
        { error: 'Cannot modify admin accounts' },
        { status: 403 }
      );
    }

    // Handle different actions
    switch (action) {
      case 'verify_email':
        user.isVerified = true;
        user.emailVerifiedAt = new Date();
        user.verificationToken = undefined;
        user.verificationTokenExpiry = undefined;
        break;
      
      case 'verify_university':
        if (user.role !== 'university') { // University admins don't need this
          user.isUniVerified = true;
          
          // Use role-specific instance methods if available
          if (user.role === 'student' && user.verifyStudent) {
            await user.verifyStudent(userInfo._id);
            return NextResponse.json({
              message: 'Student verified successfully',
              user: {
                id: user._id,
                name: user.name,
                email: user.email,
                role: user.role,
                isVerified: user.isVerified,
                isUniVerified: user.isUniVerified
              }
            });
          } else if (user.role === 'faculty' && user.verifyFaculty) {
            await user.verifyFaculty(userInfo._id);
            return NextResponse.json({
              message: 'Faculty verified successfully',
              user: {
                id: user._id,
                name: user.name,
                email: user.email,
                role: user.role,
                isVerified: user.isVerified,
                isUniVerified: user.isUniVerified
              }
            });
          } else if (user.role === 'alumni' && user.verifyAlumni) {
            await user.verifyAlumni(userInfo._id);
            return NextResponse.json({
              message: 'Alumni verified successfully',
              user: {
                id: user._id,
                name: user.name,
                email: user.email,
                role: user.role,
                isVerified: user.isVerified,
                isUniVerified: user.isUniVerified
              }
            });
          }
        }
        break;
      
      case 'block':
        if (user.blockUser) {
          await user.blockUser();
        } else {
          user.isBlocked = true;
          user.isActive = false;
          await user.save();
        }
        return NextResponse.json({
          message: 'User blocked successfully',
          user: {
            id: user._id,
            name: user.name,
            isBlocked: user.isBlocked,
            isActive: user.isActive
          }
        });
      
      case 'unblock':
        if (user.unblockUser) {
          await user.unblockUser();
        } else {
          user.isBlocked = false;
          user.isActive = true;
          await user.save();
        }
        return NextResponse.json({
          message: 'User unblocked successfully',
          user: {
            id: user._id,
            name: user.name,
            isBlocked: user.isBlocked,
            isActive: user.isActive
          }
        });
      
      case 'deactivate':
        if (user.deactivateAccount) {
          await user.deactivateAccount();
        } else {
          user.isActive = false;
          await user.save();
        }
        return NextResponse.json({
          message: 'User deactivated successfully',
          user: {
            id: user._id,
            name: user.name,
            isActive: user.isActive
          }
        });
      
      case 'activate':
        if (user.activateAccount) {
          await user.activateAccount();
        } else {
          user.isActive = true;
          user.isBlocked = false;
          await user.save();
        }
        return NextResponse.json({
          message: 'User activated successfully',
          user: {
            id: user._id,
            name: user.name,
            isActive: user.isActive
          }
        });
      
      case 'update_field':
        if (field && value !== undefined) {
          // Validate field to prevent updating sensitive fields
          const allowedFields = ['name', 'bio', 'phone', 'department', 'year', 'designation'];
          if (!allowedFields.includes(field)) {
            return NextResponse.json(
              { error: 'Cannot update this field' },
              { status: 403 }
            );
          }
          user[field] = value;
        }
        break;
      
      case 'delete':
        await User.findByIdAndDelete(userId);
        return NextResponse.json({ 
          success: true,
          message: 'User deleted successfully' 
        });
      
      default:
        return NextResponse.json(
          { error: 'Invalid action' },
          { status: 400 }
        );
    }

    await user.save();

    return NextResponse.json({
      success: true,
      message: 'User updated successfully',
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        isVerified: user.isVerified,
        isUniVerified: user.isUniVerified,
        isActive: user.isActive,
        isBlocked: user.isBlocked
      }
    });

  } catch (error) {
    console.error('User update error:', error);
    
    if (error.name === 'CastError') {
      return NextResponse.json(
        { error: 'Invalid user ID' },
        { status: 400 }
      );
    }
    
    return NextResponse.json(
      { error: 'Failed to update user' },
      { status: 500 }
    );
  }
}
