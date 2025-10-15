import { NextResponse } from 'next/server';
import connectDB from '../../../../../../lib/mongoose';
import { getUserFromToken } from '../../../../../../lib/auth';
import University from '../../../../../../models/University';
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

    const university = await University.findById(params.id)
      .select('name code documents verificationStatus verificationNotes')
      .lean();

    if (!university) {
      return NextResponse.json(
        { error: 'University not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      university: {
        id: university._id,
        name: university.name,
        code: university.code,
        documents: university.documents || [],
        verificationStatus: university.verificationStatus || 'pending',
        verificationNotes: university.verificationNotes || []
      }
    });

  } catch (error) {
    console.error('University verification fetch error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch verification documents' },
      { status: 500 }
    );
  }
}

export async function POST(request, { params }) {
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

    const { action, status, notes, documentId } = await request.json();

    const university = await University.findById(params.id);
    if (!university) {
      return NextResponse.json(
        { error: 'University not found' },
        { status: 404 }
      );
    }

    if (action === 'verify') {
      // Update verification status
      university.verificationStatus = status; // 'approved', 'rejected', 'pending'
      university.isActive = status === 'approved';
      
      // Add verification note
      if (notes) {
        university.verificationNotes = university.verificationNotes || [];
        university.verificationNotes.push({
          note: notes,
          status,
          verifiedBy: userInfo.userId,
          verifiedAt: new Date()
        });
      }

      await university.save();

      return NextResponse.json({
        message: 'University verification status updated successfully',
        verificationStatus: university.verificationStatus,
        isActive: university.isActive
      });

    } else if (action === 'approve_document') {
      // Approve specific document
      if (!documentId) {
        return NextResponse.json(
          { error: 'Document ID is required' },
          { status: 400 }
        );
      }

      const docIndex = university.documents.findIndex(
        doc => doc._id.toString() === documentId
      );

      if (docIndex === -1) {
        return NextResponse.json(
          { error: 'Document not found' },
          { status: 404 }
        );
      }

      university.documents[docIndex].verificationStatus = 'approved';
      university.documents[docIndex].verifiedBy = userInfo.userId;
      university.documents[docIndex].verifiedAt = new Date();

      await university.save();

      return NextResponse.json({
        message: 'Document approved successfully',
        document: university.documents[docIndex]
      });

    } else if (action === 'reject_document') {
      // Reject specific document
      if (!documentId) {
        return NextResponse.json(
          { error: 'Document ID is required' },
          { status: 400 }
        );
      }

      const docIndex = university.documents.findIndex(
        doc => doc._id.toString() === documentId
      );

      if (docIndex === -1) {
        return NextResponse.json(
          { error: 'Document not found' },
          { status: 404 }
        );
      }

      university.documents[docIndex].verificationStatus = 'rejected';
      university.documents[docIndex].verifiedBy = userInfo.userId;
      university.documents[docIndex].verifiedAt = new Date();
      university.documents[docIndex].rejectionReason = notes;

      await university.save();

      return NextResponse.json({
        message: 'Document rejected successfully',
        document: university.documents[docIndex]
      });

    } else {
      return NextResponse.json(
        { error: 'Invalid action' },
        { status: 400 }
      );
    }

  } catch (error) {
    console.error('University verification error:', error);
    return NextResponse.json(
      { error: 'Failed to update verification status' },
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

    // Handle additional document uploads
    const formData = await request.formData();
    const documentFiles = formData.getAll('documents');
    
    if (documentFiles.length === 0) {
      return NextResponse.json(
        { error: 'No documents provided' },
        { status: 400 }
      );
    }

    const university = await University.findById(params.id);
    if (!university) {
      return NextResponse.json(
        { error: 'University not found' },
        { status: 404 }
      );
    }

    // Upload new documents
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
          uploadedAt: new Date(),
          verificationStatus: 'pending'
        });
      }
    }

    // Add new documents to university
    university.documents = [...(university.documents || []), ...newDocuments];
    await university.save();

    return NextResponse.json({
      message: 'Documents uploaded successfully',
      documents: newDocuments
    });

  } catch (error) {
    console.error('Document upload error:', error);
    return NextResponse.json(
      { error: 'Failed to upload documents' },
      { status: 500 }
    );
  }
}
