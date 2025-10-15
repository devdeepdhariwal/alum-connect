import { NextResponse } from 'next/server';
import connectDB from '../../../../../lib/mongoose';
import Student from '../../../../../models/Student';
import { getUserFromToken, hashPassword } from '../../../../../lib/auth';
import { sendStudentWelcomeEmail } from '../../../../../lib/email';
import * as XLSX from 'xlsx';


export async function POST(request) {
  try {
    await connectDB();

    // Custom auth check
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

    const formData = await request.formData();
    const file = formData.get('excelFile');

    if (!file) {
      return NextResponse.json(
        { error: 'No file uploaded' },
        { status: 400 }
      );
    }

    console.log('File received:', file.name, file.size, file.type);

    let jsonData = [];

    try {
      if (file.name.toLowerCase().endsWith('.csv')) {
        // Handle CSV files
        const text = await file.text();
        const lines = text.split('\n').map(line => line.trim()).filter(line => line);

        if (lines.length <= 1) {
          return NextResponse.json(
            { error: 'CSV file is empty or has no data rows' },
            { status: 400 }
          );
        }

        const headers = lines[0].split(',').map(h => h.trim().replace(/"/g, ''));
        const dataRows = lines.slice(1);

        jsonData = dataRows.map(row => {
          const values = row.split(',').map(v => v.trim().replace(/"/g, ''));
          const rowObj = {};
          headers.forEach((header, index) => {
            rowObj[header] = values[index] || '';
          });
          return rowObj;
        });
      } else {
        // Handle Excel files (.xlsx, .xls)
        const bytes = await file.arrayBuffer();
        const workbook = XLSX.read(bytes);
        const worksheet = workbook.Sheets[workbook.SheetNames[0]];
        jsonData = XLSX.utils.sheet_to_json(worksheet);
      }
    } catch (parseError) {
      console.error('File parsing error:', parseError);
      return NextResponse.json(
        { error: 'Failed to parse file. Please ensure it\'s a valid Excel or CSV file.' },
        { status: 400 }
      );
    }

    if (jsonData.length === 0) {
      return NextResponse.json(
        { error: 'File is empty or has no data rows' },
        { status: 400 }
      );
    }

    console.log('Parsed data rows:', jsonData.length);
    console.log('First row sample:', jsonData[0]);

    // Validate required columns
    const requiredColumns = ['name', 'email', 'rollno'];
    const firstRow = jsonData[0];
    const columns = Object.keys(firstRow);
    
    console.log('Available columns:', columns);
    
    const missingColumns = requiredColumns.filter(col => 
      !columns.some(c => c.toLowerCase().includes(col.toLowerCase()))
    );

    if (missingColumns.length > 0) {
      return NextResponse.json(
        { 
          error: `Missing required columns: ${missingColumns.join(', ')}`,
          details: `Available columns: ${columns.join(', ')}`,
          requiredColumns: requiredColumns
        },
        { status: 400 }
      );
    }

    // Generate default password for imported students
    const defaultPassword = await hashPassword('AlumConnect@2024');

    // Process data
    const studentsToImport = [];
    const errors = [];
    const duplicateEmails = [];

    for (let i = 0; i < jsonData.length; i++) {
      const row = jsonData[i];
      const rowNumber = i + 2; // Excel/CSV row number (accounting for header)

      try {
        // Map columns (case-insensitive)
        const studentData = {
          // Base User fields (required)
          name: getColumnValue(row, 'name'),
          email: getColumnValue(row, 'email')?.toLowerCase(),
          password: defaultPassword, // Required by User model
          role: 'student', // Required for discriminator
          university: user.university,
          
          // Verification fields (imported students are pre-verified)
          isVerified: false, // Email auto-verified
          isUniVerified: true, // University auto-verified
          isActive: true,
          isBlocked: false,
          emailVerifiedAt: new Date(),
          
          // Student-specific fields
          rollNo: getColumnValue(row, ['rollno', 'roll_no', 'rollnumber', 'roll', 'roll no'])?.toString().toUpperCase(),
          department: getColumnValue(row, 'department') || 'General',
          year: parseInt(getColumnValue(row, 'year')) || 1,
          semester: parseInt(getColumnValue(row, 'semester')) || undefined,
          batch: getColumnValue(row, 'batch') || undefined,
          
          // Contact info
          phone: getColumnValue(row, 'phone') || undefined,
          address: getColumnValue(row, 'address') || undefined,
          
          // Academic info
          cgpa: parseFloat(getColumnValue(row, 'cgpa')) || undefined,
          
          // Skills & Interests (if provided as comma-separated)
          skills: getColumnValue(row, 'skills')?.split(',').map(s => s.trim()) || [],
          interests: getColumnValue(row, 'interests')?.split(',').map(i => i.trim()) || [],
          
          // Import tracking
          importedFrom: 'excel',
          importedAt: new Date(),
          importedBy: user._id,
          verifiedAt: new Date(),
          verifiedBy: user._id,
          emailSent: false,
          
          // Excel import details
          excelImportInfo: {
            fileName: file.name,
            sheetName: 'Sheet1',
            rowNumber,
            importDate: new Date()
          }
        };

        console.log(`Processing row ${rowNumber}:`, {
          name: studentData.name,
          email: studentData.email,
          rollNo: studentData.rollNo
        });

        // Validate required fields
        if (!studentData.name || !studentData.email || !studentData.rollNo) {
          console.log(`Row ${rowNumber} missing required fields:`, {
            name: !!studentData.name,
            email: !!studentData.email,
            rollNo: !!studentData.rollNo
          });
          errors.push(`Row ${rowNumber}: Missing required fields (name: ${studentData.name || 'missing'}, email: ${studentData.email || 'missing'}, rollNo: ${studentData.rollNo || 'missing'})`);
          continue;
        }

        // Validate email format
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(studentData.email)) {
          errors.push(`Row ${rowNumber}: Invalid email format: ${studentData.email}`);
          continue;
        }

        // Validate year
        if (studentData.year < 1 || studentData.year > 6) {
          errors.push(`Row ${rowNumber}: Invalid year: ${studentData.year}. Must be between 1 and 6.`);
          continue;
        }

        // Check for duplicates in current batch
        const existingInBatch = studentsToImport.find(s => s.email === studentData.email);
        if (existingInBatch) {
          duplicateEmails.push(studentData.email);
          continue;
        }

        // Check if student already exists in database (using unified User collection)
        const existingStudent = await Student.findOne({
          $or: [
            { email: studentData.email, university: user.university },
            { rollNo: studentData.rollNo, university: user.university }
          ],
          role: 'student'
        });

        if (existingStudent) {
          errors.push(`Row ${rowNumber}: Student with email ${studentData.email} or roll number ${studentData.rollNo} already exists`);
          continue;
        }

        studentsToImport.push(studentData);

      } catch (rowError) {
        console.error(`Row ${rowNumber} processing error:`, rowError);
        errors.push(`Row ${rowNumber}: ${rowError.message}`);
      }
    }

    console.log(`Validation complete. Valid students: ${studentsToImport.length}, Errors: ${errors.length}`);

    if (studentsToImport.length === 0) {
      return NextResponse.json(
        { 
          error: 'No valid students to import',
          details: {
            totalRows: jsonData.length,
            validStudents: studentsToImport.length,
            errorCount: errors.length
          },
          errors: errors.slice(0, 10) // Show first 10 errors
        },
        { status: 400 }
      );
    }

    // Import students using discriminator model
    console.log(`Importing ${studentsToImport.length} students...`);
    const importedStudents = await Student.insertMany(studentsToImport);
    console.log(`Successfully imported ${importedStudents.length} students`);

    // Send welcome emails to all imported students
    const emailPromises = importedStudents.map(async (student) => {
      try {
        const emailResult = await sendStudentWelcomeEmail(
          student.email,
          student.name,
          student.rollNo,
          student.department,
          user.universityName || 'Your University'
        );
        
        // Mark email as sent
        if (emailResult?.success && student.markEmailSent) {
          await student.markEmailSent();
        }
        
        return { success: emailResult?.success || false, email: student.email };
      } catch (emailError) {
        console.error(`Email error for ${student.email}:`, emailError);
        return { success: false, email: student.email, error: emailError.message };
      }
    });

    const emailResults = await Promise.all(emailPromises);
    const emailsSent = emailResults.filter(r => r.success).length;

    return NextResponse.json({
      success: true,
      message: `Successfully imported ${importedStudents.length} students`,
      details: {
        totalProcessed: jsonData.length,
        imported: importedStudents.length,
        errors: errors.length,
        emailsSent,
        emailErrors: emailResults.filter(r => !r.success).length,
        defaultPassword: 'AlumConnect@2024' // Inform admin about default password
      },
      importedStudents: importedStudents.map(s => ({
        id: s._id,
        name: s.name,
        email: s.email,
        rollNo: s.rollNo,
        department: s.department,
        year: s.year
      })),
      errors: errors.length > 0 ? errors.slice(0, 10) : undefined,
      duplicateEmails: duplicateEmails.length > 0 ? duplicateEmails : undefined
    });

  } catch (error) {
    console.error('Import error:', error);
    
    // Handle MongoDB duplicate key errors
    if (error.code === 11000) {
      return NextResponse.json(
        { error: 'Duplicate entry detected. Some students may already exist in the system.' },
        { status: 409 }
      );
    }
    
    return NextResponse.json(
      { error: 'Failed to import file: ' + error.message },
      { status: 500 }
    );
  }
}


// Helper function to get column value (case-insensitive)
// FIXED: Better column matching with exact match priority
function getColumnValue(row, columnNames) {
  if (typeof columnNames === 'string') {
    columnNames = [columnNames];
  }
  
  // Try each column name variation
  for (const colName of columnNames) {
    // First: Try exact match (case-insensitive)
    for (const key of Object.keys(row)) {
      if (key.toLowerCase() === colName.toLowerCase()) {
        const value = row[key];
        if (value !== undefined && value !== null && value !== '') {
          return typeof value === 'string' ? value.trim() : value;
        }
      }
    }
    
    // Second: Try contains match (case-insensitive)
    for (const key of Object.keys(row)) {
      const keyLower = key.toLowerCase();
      const colLower = colName.toLowerCase();
      
      if (keyLower.includes(colLower) || colLower.includes(keyLower)) {
        const value = row[key];
        if (value !== undefined && value !== null && value !== '') {
          return typeof value === 'string' ? value.trim() : value;
        }
      }
    }
  }
  
  return null;
}

