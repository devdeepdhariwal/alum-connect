import { NextResponse } from 'next/server';
import connectDB from '../../../lib/mongoose';
import University from '../../../models/University';

export async function GET() {
  try {
    await connectDB();
    
    const universities = await University.find({ isActive: true })
      .select('_id name code location')
      .sort({ name: 1 });

    return NextResponse.json({ universities });
  } catch (error) {
    console.error('Universities fetch error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch universities' },
      { status: 500 }
    );
  }
}
