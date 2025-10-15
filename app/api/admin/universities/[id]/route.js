import { NextResponse } from 'next/server';
import connectDB from '../../../../../lib/mongoose';
import { getUserFromToken } from '../../../../../lib/auth';
import University from '../../../../../models/University';
import User from '../../../../../models/User';
import path from 'path';
import fs from 'fs/promises';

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

    const university = await University.findById(params.id).lean();

    if (!university) {
      return NextResponse.json(
        { error: 'University not found' },
        { status: 404 }
      );
    }

    // Get user counts for this university
    const [studentsCount, facultyCount, alumniCount] = await Promise.all([
      User.countDocuments({ university: params.id, role: 'student' }),
      User.countDocuments({ university: params.id, role: 'faculty' }),
      User.countDocuments({ university: params.id, role: 'alumni' })
    ]);

    // Update counts in university object
    university.studentsCount = studentsCount;
    university.facultyCount = facultyCount;
    university.alumniCount = alumniCount;

    return NextResponse.json({ university });

  } catch (error) {
    console.error('University fetch error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch university' },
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

    const contentType = request.headers.get('content-type');
    let updateData;

    if (contentType && contentType.includes('multipart/form-data')) {
      // Handle form data with file uploads
      const formData = await request.formData();
      updateData = JSON.parse(formData.get('data'));
      
      // Handle logo upload
      const logoFile = formData.get('logo');
      if (logoFile && logoFile.size > 0) {
        const logoBuffer = Buffer.from(await logoFile.arrayBuffer());
        const logoFileName = `${Date.now()}-${logoFile.name}`;
        const logoDir = path.join(process.cwd(), 'public', 'uploads', 'logos');
        
        await fs.mkdir(logoDir, { recursive: true });
        const logoPath = path.join(logoDir, logoFileName);
        await fs.writeFile(logoPath, logoBuffer);
        updateData.logo = `/uploads/logos/${logoFileName}`;
      }

      // Handle document uploads
      const documentFiles = formData.getAll('documents');
      if (documentFiles.length > 0) {
        const docsDir = path.join(process.cwd(), 'public', 'uploads', 'documents');
        await fs.mkdir(docsDir, { recursive: true });

        const newDocuments = [];
        for (const docFile of documentFiles) {
          if (docFile && docFile.size > 0) {
            const docBuffer = Buffer.from(await docFile.arrayBuffer());
            const docFileName = `${Date.now()}-${docFile.name}`;
            const docPath = path.join(docsDir, docFileName);
            
            await fs.writeFile(docPath, docBuffer);
            newDocuments.push({
              name: docFile.name,
              path: `/uploads/documents/${docFileName}`,
              type: docFile.type,
              size: docFile.size,
              uploadedAt: new Date()
            });
          }
        }

        // Append to existing documents if any
        const existingUniversity = await University.findById(params.id);
        updateData.documents = [
          ...(existingUniversity.documents || []),
          ...newDocuments
        ];
      }
    } else {
      // Handle JSON data
      updateData = await request.json();
    }

    const university = await University.findByIdAndUpdate(
      params.id,
      updateData,
      { new: true, runValidators: true }
    );

    if (!university) {
      return NextResponse.json(
        { error: 'University not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      message: 'University updated successfully',
      university
    });

  } catch (error) {
    console.error('University update error:', error);
    
    if (error.code === 11000) {
      const field = Object.keys(error.keyPattern)[0];
      return NextResponse.json(
        { error: `University ${field} already exists` },
        { status: 400 }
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
      { error: 'Failed to update university' },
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

    // Check if university has associated users
    const userCount = await User.countDocuments({ university: params.id });
    
    if (userCount > 0) {
      return NextResponse.json(
        { 
          error: `Cannot delete university. It has ${userCount} associated users. Please transfer or remove users first.`,
          userCount 
        },
        { status: 400 }
      );
    }

    const university = await University.findByIdAndDelete(params.id);

    if (!university) {
      return NextResponse.json(
        { error: 'University not found' },
        { status: 404 }
      );
    }

    // Clean up uploaded files
    if (university.logo) {
      try {
        const logoPath = path.join(process.cwd(), 'public', university.logo);
        await fs.unlink(logoPath);
      } catch (err) {
        console.log('Logo file cleanup failed:', err);
      }
    }

    if (university.documents && university.documents.length > 0) {
      for (const doc of university.documents) {
        try {
          const docPath = path.join(process.cwd(), 'public', doc.path);
          await fs.unlink(docPath);
        } catch (err) {
          console.log('Document file cleanup failed:', err);
        }
      }
    }

    return NextResponse.json({
      message: 'University deleted successfully'
    });

  } catch (error) {
    console.error('University deletion error:', error);
    return NextResponse.json(
      { error: 'Failed to delete university' },
      { status: 500 }
    );
  }
}
