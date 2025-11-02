import { NextResponse } from 'next/server';
import connectDB from '../../../../../lib/mongoose';
import Alumni from '../../../../../models/Alumni';
import { getUserFromToken, hashPassword } from '../../../../../lib/auth';
import { sendAlumniWelcomeEmail } from '../../../../../lib/email';
import { generateAlumniPassword } from '../../../../../lib/passwordGenerator';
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
    const requiredColumns = ['name', 'email', 'department', 'graduationyear'];
    const firstRow = jsonData[0];
    const columns = Object.keys(firstRow);
    
    console.log('Available columns:', columns);
    
    const missingColumns = requiredColumns.filter(col => 
      !columns.some(c => c.toLowerCase().replace(/[\s_-]/g, '').includes(col.toLowerCase()))
    );

    if (missingColumns.length > 0) {
      return NextResponse.json(
        { 
          error: `Missing required columns: ${missingColumns.join(', ')}`,
          details: `Available columns: ${columns.join(', ')}`,
          requiredColumns: ['name', 'email', 'department', 'graduation year']
        },
        { status: 400 }
      );
    }

    // Process data
    const alumniToImport = [];
    const passwordMap = new Map(); // ✅ Store plain passwords for email
    const errors = [];
    const duplicateEmails = [];

    for (let i = 0; i < jsonData.length; i++) {
      const row = jsonData[i];
      const rowNumber = i + 2; // Excel/CSV row number (accounting for header)

      try {
        // Get alumni details first
        const alumniName = getColumnValue(row, ['name', 'full name', 'alumni name']);
        const alumniEmail = getColumnValue(row, ['email', 'email address', 'mail'])?.toLowerCase();
        const alumniDepartment = getColumnValue(row, ['department', 'dept', 'branch']);
        const alumniPassOutYear = parseInt(getColumnValue(row, ['graduationyear', 'graduation_year', 'graduation year', 'passout year', 'passoutyear', 'year'])) || new Date().getFullYear() - 1;

        // Validate required fields before generating password
        if (!alumniName || !alumniEmail || !alumniDepartment || !alumniPassOutYear) {
          console.log(`Row ${rowNumber} missing required fields`);
          errors.push(`Row ${rowNumber}: Missing required fields (name: ${alumniName || 'missing'}, email: ${alumniEmail || 'missing'}, department: ${alumniDepartment || 'missing'}, pass out year: ${alumniPassOutYear || 'missing'})`);
          continue;
        }

        // ✅ Generate unique password for this alumni
        const plainPassword = generateAlumniPassword(alumniName, alumniPassOutYear);
        
        // ✅ Hash password for database
        const hashedPassword = await hashPassword(plainPassword);
        
        // ✅ Store plain password for email sending
        passwordMap.set(alumniEmail, plainPassword);

        // Map columns (case-insensitive and flexible)
        const alumniData = {
          // Base User fields
          name: alumniName,
          email: alumniEmail,
          password: hashedPassword, // ✅ Store hashed password
          role: 'alumni',
          university: user.university,
          
          // Verification fields (imported alumni are pre-verified)
          isVerified: false, // Will be set to true on first login
          isUniVerified: true, // University verified automatically
          isActive: true,
          isBlocked: false,
          
          // Alumni-specific fields
          rollNo: getColumnValue(row, ['rollno', 'roll_no', 'roll number', 'roll', 'student id'])?.toString().toUpperCase(),
          department: alumniDepartment,
          passOutYear: alumniPassOutYear,
          
          // Contact info
          phone: getColumnValue(row, ['phone', 'mobile', 'contact']),
          address: getColumnValue(row, ['address', 'location']),
          
          // Academic info
          cgpa: parseFloat(getColumnValue(row, ['cgpa', 'gpa', 'grade'])) || null,
          
          // Career info
          isPlaced: !!getColumnValue(row, ['currentcompany', 'current_company', 'company']),
          currentRole: getColumnValue(row, ['currentrole', 'current_role', 'current role', 'role', 'position', 'designation']),
          company: getColumnValue(row, ['currentcompany', 'current_company', 'current company', 'company']),
          experienceYears: parseInt(getColumnValue(row, ['experience', 'experienceyears', 'experience_years', 'work experience'])) || null,
          salary: parseFloat(getColumnValue(row, ['salary', 'ctc', 'package'])) || null,
          
          // Professional info
          linkedinProfile: getColumnValue(row, ['linkedin', 'linkedinprofile', 'linkedin_profile', 'linkedin profile']),
          skills: getColumnValue(row, ['skills'])?.split(',').map(s => s.trim()).filter(s => s) || [],
          achievements: getColumnValue(row, ['achievements'])?.split(',').map(a => a.trim()).filter(a => a) || [],
          
          // Mentorship
          mentorshipAvailable: getColumnValue(row, ['mentorship', 'mentor', 'mentorshipavailable']) === 'Yes' || 
                                getColumnValue(row, ['mentorship', 'mentor', 'mentorshipavailable']) === 'TRUE' || 
                                getColumnValue(row, ['mentorship', 'mentor', 'mentorshipavailable']) === '1',
          mentorshipAreas: getColumnValue(row, ['mentorshipareas', 'mentorship_areas'])?.split(',').map(a => a.trim()).filter(a => a) || [],
          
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

        // Additional dynamic fields
        const additionalData = {};
        Object.keys(row).forEach(key => {
          const normalizedKey = key.toLowerCase().replace(/[\s_-]/g, '');
          const knownFields = [
            'name', 'email', 'rollno', 'department', 'graduationyear', 'passoutyear',
            'currentcompany', 'company', 'currentrole', 'role', 'phone', 'cgpa', 
            'experience', 'linkedin', 'skills', 'achievements', 'mentorship', 
            'salary', 'address'
          ];
          
          if (!knownFields.some(field => normalizedKey.includes(field))) {
            additionalData[key] = row[key];
          }
        });

        if (Object.keys(additionalData).length > 0) {
          alumniData.additionalData = additionalData;
        }

        console.log(`Processing row ${rowNumber}:`, {
          name: alumniData.name,
          email: alumniData.email,
          department: alumniData.department,
          passOutYear: alumniData.passOutYear,
          password: plainPassword // Log for debugging
        });

        // Validate email format
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(alumniData.email)) {
          errors.push(`Row ${rowNumber}: Invalid email format: ${alumniData.email}`);
          continue;
        }

        // Validate pass out year
        const currentYear = new Date().getFullYear();
        if (alumniData.passOutYear > currentYear || alumniData.passOutYear < 1950) {
          errors.push(`Row ${rowNumber}: Invalid pass out year: ${alumniData.passOutYear}`);
          continue;
        }

        // Check for duplicates in current batch
        const existingInBatch = alumniToImport.find(a => a.email === alumniData.email);
        if (existingInBatch) {
          duplicateEmails.push(alumniData.email);
          continue;
        }

        // Check if alumni already exists in database
        const existingAlumni = await Alumni.findOne({
          email: alumniData.email,
          university: user.university,
          role: 'alumni'
        });

        if (existingAlumni) {
          errors.push(`Row ${rowNumber}: Alumni with email ${alumniData.email} already exists`);
          continue;
        }

        alumniToImport.push(alumniData);

      } catch (rowError) {
        console.error(`Row ${rowNumber} processing error:`, rowError);
        errors.push(`Row ${rowNumber}: ${rowError.message}`);
      }
    }

    console.log(`Validation complete. Valid alumni: ${alumniToImport.length}, Errors: ${errors.length}`);

    if (alumniToImport.length === 0) {
      return NextResponse.json(
        { 
          error: 'No valid alumni to import',
          details: {
            totalRows: jsonData.length,
            validAlumni: alumniToImport.length,
            errorCount: errors.length
          },
          errors: errors.slice(0, 10)
        },
        { status: 400 }
      );
    }

    // Import alumni using discriminator model
    console.log(`Importing ${alumniToImport.length} alumni...`);
    const importedAlumni = await Alumni.insertMany(alumniToImport);
    console.log(`Successfully imported ${importedAlumni.length} alumni`);

    // ✅ Send welcome emails with PLAIN passwords
    const emailPromises = importedAlumni.map(async (alumni) => {
      try {
        // ✅ Get plain password from map
        const plainPassword = passwordMap.get(alumni.email);
        
        const emailResult = await sendAlumniWelcomeEmail(
          alumni.email,
          alumni.name,
          alumni.department,
          alumni.passOutYear,
          user.universityName || 'Your University',
          plainPassword // ✅ Send plain password
        );
        
        // Mark email as sent
        if (emailResult?.success && alumni.markEmailSent) {
          await alumni.markEmailSent();
        }
        
        return { success: emailResult?.success || false, email: alumni.email };
      } catch (emailError) {
        console.error(`Email error for ${alumni.email}:`, emailError);
        return { success: false, email: alumni.email, error: emailError.message };
      }
    });

    const emailResults = await Promise.all(emailPromises);
    const emailsSent = emailResults.filter(r => r.success).length;

    return NextResponse.json({
      success: true,
      message: `Successfully imported ${importedAlumni.length} alumni`,
      details: {
        totalProcessed: jsonData.length,
        imported: importedAlumni.length,
        errors: errors.length,
        emailsSent,
        emailErrors: emailResults.filter(r => !r.success).length,
        passwordFormat: 'FirstName@GradYear (e.g., John@2020)' // ✅ Inform admin
      },
      importedAlumni: importedAlumni.map(a => ({
        id: a._id,
        name: a.name,
        email: a.email,
        department: a.department,
        passOutYear: a.passOutYear
      })),
      errors: errors.length > 0 ? errors.slice(0, 10) : undefined,
      duplicateEmails: duplicateEmails.length > 0 ? duplicateEmails : undefined
    });

  } catch (error) {
    console.error('Alumni import error:', error);
    
    // Handle MongoDB duplicate key errors
    if (error.code === 11000) {
      return NextResponse.json(
        { error: 'Duplicate entry detected. Some alumni may already exist in the system.' },
        { status: 409 }
      );
    }
    
    return NextResponse.json(
      { error: 'Failed to import file: ' + error.message },
      { status: 500 }
    );
  }
}

// Helper function to get column value (case-insensitive and flexible)
function getColumnValue(row, columnNames) {
  if (typeof columnNames === 'string') {
    columnNames = [columnNames];
  }
  
  for (const colName of columnNames) {
    // Try exact match first (case-insensitive)
    const exactMatch = Object.keys(row).find(k => 
      k.toLowerCase().replace(/[\s_-]/g, '') === colName.toLowerCase().replace(/[\s_-]/g, '')
    );
    if (exactMatch && row[exactMatch] !== undefined && row[exactMatch] !== null && row[exactMatch] !== '') {
      return typeof row[exactMatch] === 'string' ? row[exactMatch].trim() : row[exactMatch];
    }
    
    // Try partial match (contains)
    const partialMatch = Object.keys(row).find(k => 
      k.toLowerCase().replace(/[\s_-]/g, '').includes(colName.toLowerCase().replace(/[\s_-]/g, '')) ||
      colName.toLowerCase().replace(/[\s_-]/g, '').includes(k.toLowerCase().replace(/[\s_-]/g, ''))
    );
    if (partialMatch && row[partialMatch] !== undefined && row[partialMatch] !== null && row[partialMatch] !== '') {
      return typeof row[partialMatch] === 'string' ? row[partialMatch].trim() : row[partialMatch];
    }
  }
  return null;
}
