import { NextResponse } from 'next/server';
import connectDB from '../../../../../lib/mongoose';
import Faculty from '../../../../../models/Faculty';
import { getUserFromToken, hashPassword } from '../../../../../lib/auth';
import { sendFacultyWelcomeEmail } from '../../../../../lib/email';
import { generateFacultyPassword } from '../../../../../lib/passwordGenerator';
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
    const requiredColumns = ['name', 'email', 'department', 'designation'];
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
          requiredColumns: ['name', 'email', 'department', 'designation']
        },
        { status: 400 }
      );
    }

    // Process data
    const facultyToImport = [];
    const passwordMap = new Map(); // ✅ Store plain passwords for email
    const errors = [];
    const duplicateEmails = [];

    for (let i = 0; i < jsonData.length; i++) {
      const row = jsonData[i];
      const rowNumber = i + 2; // Excel/CSV row number (accounting for header)

      try {
        // Get faculty details first
        const facultyName = getColumnValue(row, ['name', 'full name', 'faculty name']);
        const facultyEmail = getColumnValue(row, ['email', 'email address', 'mail'])?.toLowerCase();
        const facultyDepartment = getColumnValue(row, ['department', 'dept', 'faculty']);
        const facultyDesignation = getColumnValue(row, ['designation', 'position', 'title', 'rank']);
        const facultyEmployeeId = getColumnValue(row, ['employeeid', 'employee_id', 'employee id', 'id', 'emp id'])?.toString().toUpperCase();

        // Validate required fields before generating password
        if (!facultyName || !facultyEmail || !facultyDepartment || !facultyDesignation) {
          console.log(`Row ${rowNumber} missing required fields`);
          errors.push(`Row ${rowNumber}: Missing required fields (name: ${facultyName || 'missing'}, email: ${facultyEmail || 'missing'}, department: ${facultyDepartment || 'missing'}, designation: ${facultyDesignation || 'missing'})`);
          continue;
        }

        // ✅ Generate unique password for this faculty
        const plainPassword = generateFacultyPassword(
          facultyName,
          facultyDepartment,
          facultyEmployeeId
        );
        
        // ✅ Hash password for database
        const hashedPassword = await hashPassword(plainPassword);
        
        // ✅ Store plain password for email sending
        passwordMap.set(facultyEmail, plainPassword);

        // Map columns (case-insensitive and flexible)
        const facultyData = {
          // Base User fields (required)
          name: facultyName,
          email: facultyEmail,
          password: hashedPassword, // ✅ Store hashed password
          role: 'faculty',
          university: user.university,
          
          // Verification fields (imported faculty are pre-verified)
          isVerified: false, // Will be set to true on first login
          isUniVerified: true, // University auto-verified
          isActive: true,
          isBlocked: false,
          
          // Faculty-specific fields
          employeeId: facultyEmployeeId,
          department: facultyDepartment,
          designation: facultyDesignation,
          qualification: getColumnValue(row, ['qualification', 'degree', 'education']),
          specialization: getColumnValue(row, ['specialization', 'specialty', 'area of expertise']),
          experienceYears: parseInt(getColumnValue(row, ['experience', 'experienceyears', 'experience_years', 'years of experience'])) || undefined,
          
          // Contact & Office Info
          phone: getColumnValue(row, ['phone', 'mobile', 'contact', 'telephone']),
          officeLocation: getColumnValue(row, ['officelocation', 'office_location', 'office', 'room']),
          officeHours: getColumnValue(row, ['officehours', 'office_hours', 'office hours']),
          officePhone: getColumnValue(row, ['officephone', 'office_phone', 'office telephone']),
          
          // Professional Info
          linkedinProfile: getColumnValue(row, ['linkedin', 'linkedinprofile', 'linkedin_profile', 'linkedin url']),
          researchGateProfile: getColumnValue(row, ['researchgate', 'research_gate', 'researchgate profile']),
          googleScholarProfile: getColumnValue(row, ['googlescholar', 'google_scholar', 'scholar']),
          personalWebsite: getColumnValue(row, ['website', 'personalwebsite', 'personal_website']),
          
          // Mentorship
          mentorshipAvailable: getColumnValue(row, ['mentorship', 'mentorshipavailable']) === 'Yes' || 
                                getColumnValue(row, ['mentorship', 'mentorshipavailable']) === 'TRUE' || 
                                getColumnValue(row, ['mentorship', 'mentorshipavailable']) === '1',
          studentCapacity: parseInt(getColumnValue(row, ['studentcapacity', 'student_capacity', 'capacity'])) || 10,
          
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

        // Handle research areas as array
        const researchAreasText = getColumnValue(row, ['researchareas', 'research_areas', 'research areas', 'research']);
        if (researchAreasText) {
          facultyData.researchAreas = researchAreasText.split(',').map(area => area.trim()).filter(area => area);
        }

        // Handle courses teaching as array
        const coursesText = getColumnValue(row, ['courses', 'coursesteaching', 'courses_teaching', 'courses teaching']);
        if (coursesText) {
          facultyData.coursesTeaching = coursesText.split(',').map(course => course.trim()).filter(course => course);
        }

        // Handle mentorship areas as array
        const mentorshipAreasText = getColumnValue(row, ['mentorshipareas', 'mentorship_areas', 'mentorship areas']);
        if (mentorshipAreasText) {
          facultyData.mentorshipAreas = mentorshipAreasText.split(',').map(area => area.trim()).filter(area => area);
        }

        // Additional dynamic fields
        const additionalData = {};
        Object.keys(row).forEach(key => {
          const normalizedKey = key.toLowerCase().replace(/[\s_-]/g, '');
          const knownFields = [
            'name', 'email', 'employeeid', 'department', 'designation', 
            'qualification', 'specialization', 'experience', 'phone', 
            'office', 'linkedin', 'researchgate', 'scholar', 'website',
            'research', 'courses', 'mentorship', 'capacity'
          ];
          
          if (!knownFields.some(field => normalizedKey.includes(field))) {
            additionalData[key] = row[key];
          }
        });

        if (Object.keys(additionalData).length > 0) {
          facultyData.additionalData = additionalData;
        }

        console.log(`Processing row ${rowNumber}:`, {
          name: facultyData.name,
          email: facultyData.email,
          department: facultyData.department,
          designation: facultyData.designation,
          password: plainPassword // Log for debugging
        });

        // Validate email format
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(facultyData.email)) {
          errors.push(`Row ${rowNumber}: Invalid email format: ${facultyData.email}`);
          continue;
        }

        // Check for duplicates in current batch
        const existingInBatch = facultyToImport.find(f => f.email === facultyData.email);
        if (existingInBatch) {
          duplicateEmails.push(facultyData.email);
          continue;
        }

        // Check if faculty already exists in database
        const existingFaculty = await Faculty.findOne({
          email: facultyData.email,
          university: user.university,
          role: 'faculty'
        });

        if (existingFaculty) {
          errors.push(`Row ${rowNumber}: Faculty with email ${facultyData.email} already exists`);
          continue;
        }

        facultyToImport.push(facultyData);

      } catch (rowError) {
        console.error(`Row ${rowNumber} processing error:`, rowError);
        errors.push(`Row ${rowNumber}: ${rowError.message}`);
      }
    }

    console.log(`Validation complete. Valid faculty: ${facultyToImport.length}, Errors: ${errors.length}`);

    if (facultyToImport.length === 0) {
      return NextResponse.json(
        { 
          error: 'No valid faculty to import',
          details: {
            totalRows: jsonData.length,
            validFaculty: facultyToImport.length,
            errorCount: errors.length
          },
          errors: errors.slice(0, 10)
        },
        { status: 400 }
      );
    }

    // Import faculty using discriminator model
    console.log(`Importing ${facultyToImport.length} faculty...`);
    const importedFaculty = await Faculty.insertMany(facultyToImport);
    console.log(`Successfully imported ${importedFaculty.length} faculty`);

    // ✅ Send welcome emails with PLAIN passwords
    const emailPromises = importedFaculty.map(async (faculty) => {
      try {
        // ✅ Get plain password from map
        const plainPassword = passwordMap.get(faculty.email);
        
        const emailResult = await sendFacultyWelcomeEmail(
          faculty.email,
          faculty.name,
          faculty.department,
          faculty.designation,
          user.universityName || 'Your University',
          plainPassword // ✅ Send plain password
        );
        
        // Mark email as sent
        if (emailResult?.success && faculty.markEmailSent) {
          await faculty.markEmailSent();
        }
        
        return { success: emailResult?.success || false, email: faculty.email };
      } catch (emailError) {
        console.error(`Email error for ${faculty.email}:`, emailError);
        return { success: false, email: faculty.email, error: emailError.message };
      }
    });

    const emailResults = await Promise.all(emailPromises);
    const emailsSent = emailResults.filter(r => r.success).length;

    return NextResponse.json({
      success: true,
      message: `Successfully imported ${importedFaculty.length} faculty`,
      details: {
        totalProcessed: jsonData.length,
        imported: importedFaculty.length,
        errors: errors.length,
        emailsSent,
        emailErrors: emailResults.filter(r => !r.success).length,
        passwordFormat: 'FirstName@EmployeeID or FirstName@DeptCode (e.g., John@EMP123 or John@CSE24)' // ✅ Inform admin
      },
      importedFaculty: importedFaculty.map(f => ({
        id: f._id,
        name: f.name,
        email: f.email,
        department: f.department,
        designation: f.designation,
        employeeId: f.employeeId
      })),
      errors: errors.length > 0 ? errors.slice(0, 10) : undefined,
      duplicateEmails: duplicateEmails.length > 0 ? duplicateEmails : undefined
    });

  } catch (error) {
    console.error('Faculty import error:', error);
    
    // Handle MongoDB duplicate key errors
    if (error.code === 11000) {
      return NextResponse.json(
        { error: 'Duplicate entry detected. Some faculty may already exist in the system.' },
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
