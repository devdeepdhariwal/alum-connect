import { NextResponse } from 'next/server';
import connectDB from '../../../../lib/mongoose';
import { getUserFromToken } from '../../../../lib/auth';
import University from '../../../../models/University';
import User from '../../../../models/User';
import path from 'path';
import fs from 'fs/promises';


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
    const limit = parseInt(url.searchParams.get('limit') || '20');
    const search = url.searchParams.get('search') || '';
    const status = url.searchParams.get('status') || '';
    const sortBy = url.searchParams.get('sortBy') || 'createdAt';
    const sortOrder = url.searchParams.get('sortOrder') || 'desc';

    // Build query
    let query = {};

    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { code: { $regex: search, $options: 'i' } },
        { 'location.city': { $regex: search, $options: 'i' } },
        { 'location.state': { $regex: search, $options: 'i' } },
        { contactEmail: { $regex: search, $options: 'i' } }
      ];
    }

    if (status && status !== 'all') {
      if (status === 'active') {
        query.isActive = true;
        query.status = 'approved';
      } else if (status === 'inactive') {
        query.isActive = false;
      } else if (status === 'pending') {
        query.status = 'pending';
      } else if (status === 'rejected') {
        query.status = 'rejected';
      }
    }

    // Build sort options
    const sortOptions = {};
    sortOptions[sortBy] = sortOrder === 'asc' ? 1 : -1;

    // Execute queries
    const skip = (page - 1) * limit;
    const [universities, totalUniversities] = await Promise.all([
      University.find(query)
        .sort(sortOptions)
        .skip(skip)
        .limit(limit)
        .lean(),
      University.countDocuments(query)
    ]);

    // Enhance universities with user counts
    const universitiesWithCounts = await Promise.all(
      universities.map(async (uni) => {
        const [
          studentsCount,
          facultyCount,
          alumniCount,
          totalUsers
        ] = await Promise.all([
          User.countDocuments({ university: uni._id, role: 'student' }),
          User.countDocuments({ university: uni._id, role: 'faculty' }),
          User.countDocuments({ university: uni._id, role: 'alumni' }),
          User.countDocuments({ university: uni._id, role: { $ne: 'admin' } })
        ]);

        return {
          ...uni,
          userCounts: {
            students: studentsCount,
            faculty: facultyCount,
            alumni: alumniCount,
            total: totalUsers
          }
        };
      })
    );

    const totalPages = Math.ceil(totalUniversities / limit);

    return NextResponse.json({
      universities: universitiesWithCounts,
      pagination: {
        page,
        limit,
        totalUniversities,
        totalPages,
        hasNext: page < totalPages,
        hasPrev: page > 1
      },
      filters: {
        search,
        status,
        sortBy,
        sortOrder
      }
    });

  } catch (error) {
    console.error('Universities fetch error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch universities' },
      { status: 500 }
    );
  }
}


export async function POST(request) {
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

    const contentType = request.headers.get('content-type');
    
    if (contentType && contentType.includes('multipart/form-data')) {
      // Handle form data with file uploads
      const formData = await request.formData();
      const data = JSON.parse(formData.get('data'));
      
      // Validate required fields
      if (!data.name || !data.code || !data.contactEmail) {
        return NextResponse.json(
          { error: 'Name, code, and contact email are required' },
          { status: 400 }
        );
      }

      // Validate email format
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(data.contactEmail)) {
        return NextResponse.json(
          { error: 'Invalid email format' },
          { status: 400 }
        );
      }

      // Check if university with same code already exists
      const existingUni = await University.findOne({ 
        $or: [
          { code: data.code.toUpperCase() },
          { name: data.name }
        ]
      });

      if (existingUni) {
        return NextResponse.json(
          { error: 'University with this name or code already exists' },
          { status: 409 }
        );
      }

      // Handle logo upload
      let logoPath = null;
      const logoFile = formData.get('logo');
      if (logoFile && logoFile.size > 0) {
        // Validate file type
        const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
        if (!allowedTypes.includes(logoFile.type)) {
          return NextResponse.json(
            { error: 'Logo must be an image (JPEG, PNG, or WebP)' },
            { status: 400 }
          );
        }

        // Validate file size (max 5MB)
        if (logoFile.size > 5 * 1024 * 1024) {
          return NextResponse.json(
            { error: 'Logo file size must be less than 5MB' },
            { status: 400 }
          );
        }

        const logoBuffer = Buffer.from(await logoFile.arrayBuffer());
        const logoFileName = `${Date.now()}-${data.code}-${logoFile.name}`;
        const logoDir = path.join(process.cwd(), 'public', 'uploads', 'logos');
        
        // Ensure directory exists
        await fs.mkdir(logoDir, { recursive: true });
        
        logoPath = path.join(logoDir, logoFileName);
        await fs.writeFile(logoPath, logoBuffer);
        data.logo = `/uploads/logos/${logoFileName}`;
      }

      // Handle document uploads
      const documents = [];
      const documentFiles = formData.getAll('documents');
      
      if (documentFiles.length > 0) {
        const docsDir = path.join(process.cwd(), 'public', 'uploads', 'documents');
        await fs.mkdir(docsDir, { recursive: true });

        for (const docFile of documentFiles) {
          if (docFile && docFile.size > 0) {
            // Validate file size (max 10MB per document)
            if (docFile.size > 10 * 1024 * 1024) {
              return NextResponse.json(
                { error: 'Document file size must be less than 10MB' },
                { status: 400 }
              );
            }

            const docBuffer = Buffer.from(await docFile.arrayBuffer());
            const docFileName = `${Date.now()}-${data.code}-${docFile.name}`;
            const docPath = path.join(docsDir, docFileName);
            
            await fs.writeFile(docPath, docBuffer);
            documents.push({
              name: docFile.name,
              path: `/uploads/documents/${docFileName}`,
              type: docFile.type,
              size: docFile.size,
              uploadedAt: new Date(),
              verificationStatus: 'pending'
            });
          }
        }
      }

      data.documents = documents;
      data.status = 'pending'; // New universities start as pending
      data.isActive = false; // Inactive until approved
      data.code = data.code.toUpperCase(); // Normalize code
      data.studentsCount = 0;
      data.facultyCount = 0;
      data.alumniCount = 0;
      
      // Create university
      const university = new University(data);
      await university.save();

      return NextResponse.json({
        success: true,
        message: 'University created successfully',
        university: {
          id: university._id,
          name: university.name,
          code: university.code,
          status: university.status,
          isActive: university.isActive
        }
      }, { status: 201 });

    } else {
      // Handle JSON data
      const data = await request.json();
      
      // Validate required fields
      if (!data.name || !data.code || !data.contactEmail) {
        return NextResponse.json(
          { error: 'Name, code, and contact email are required' },
          { status: 400 }
        );
      }

      // Check if university already exists
      const existingUni = await University.findOne({ 
        $or: [
          { code: data.code.toUpperCase() },
          { name: data.name }
        ]
      });

      if (existingUni) {
        return NextResponse.json(
          { error: 'University with this name or code already exists' },
          { status: 409 }
        );
      }

      data.status = 'pending';
      data.isActive = false;
      data.code = data.code.toUpperCase();
      data.studentsCount = 0;
      data.facultyCount = 0;
      data.alumniCount = 0;
      
      const university = new University(data);
      await university.save();

      return NextResponse.json({
        success: true,
        message: 'University created successfully',
        university: {
          id: university._id,
          name: university.name,
          code: university.code,
          status: university.status,
          isActive: university.isActive
        }
      }, { status: 201 });
    }

  } catch (error) {
    console.error('University creation error:', error);
    
    if (error.code === 11000) {
      const field = Object.keys(error.keyPattern)[0];
      return NextResponse.json(
        { error: `University ${field} already exists` },
        { status: 409 }
      );
    }
    
    if (error.name === 'ValidationError') {
      const validationErrors = Object.values(error.errors).map(err => err.message);
      return NextResponse.json(
        { error: validationErrors.join(', ') },
        { status: 400 }
      );
    }
    
    return NextResponse.json(
      { error: 'Failed to create university' },
      { status: 500 }
    );
  }
}
