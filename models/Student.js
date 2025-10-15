// models/Student.js
import mongoose from 'mongoose';
import User from './User.js';


const studentSchema = new mongoose.Schema({
  // ============================================
  // STUDENT SPECIFIC INFO
  // ============================================
  rollNo: {
    type: String,
    required: [true, 'Roll number is required'],
    uppercase: true,
    trim: true,
    sparse: true // Make sparse to allow multiple null values
  },
  department: {
    type: String,
    required: [true, 'Department is required'],
    trim: true
  },
  year: {
    type: Number,
    required: [true, 'Year is required'],
    min: 1,
    max: 6
  },
  semester: {
    type: Number,
    min: 1,
    max: 12
  },
  batch: String, // e.g., "2023-2027"
  
  // ============================================
  // ACADEMIC INFO
  // ============================================
  cgpa: {
    type: Number,
    min: 0,
    max: 10
  },
  academics: {
    currentSemester: Number,
    totalSemesters: Number,
    specialization: String
  },
  
  // ============================================
  // CONTACT INFO
  // ============================================
  phone: String,
  address: String,
  
  // ============================================
  // SKILLS & INTERESTS
  // ============================================
  skills: [String],
  interests: [String],
  
  // ============================================
  // PROJECTS
  // ============================================
  projects: [{
    title: String,
    description: String,
    technologies: [String],
    url: String,
    startDate: Date,
    endDate: Date
  }],
  
  // ============================================
  // IMPORT/TRACKING INFO
  // ============================================
  importedFrom: {
    type: String,
    enum: ['excel', 'manual', 'self-registration'],
    default: 'self-registration'
  },
  importedAt: {
    type: Date,
    default: Date.now
  },
  importedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  
  // ============================================
  // EXCEL IMPORT DETAILS
  // ============================================
  excelImportInfo: {
    fileName: String,
    sheetName: String,
    rowNumber: Number,
    importDate: Date
  },
  
  // ============================================
  // ADDITIONAL DYNAMIC DATA
  // ============================================
  additionalData: {
    type: Map,
    of: mongoose.Schema.Types.Mixed
  },
  
  // ============================================
  // COMMUNICATION TRACKING
  // ============================================
  emailSent: {
    type: Boolean,
    default: false
  },
  emailSentAt: Date,
  
  // ============================================
  // VERIFICATION TRACKING
  // Note: isVerified and isUniVerified are in User model
  // ============================================
  verificationRequested: {
    type: Boolean,
    default: false
  },
  verificationRequestedAt: Date,
  verifiedAt: {
    type: Date,
    default: null
  },
  verifiedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null
  }
  
}, {
  timestamps: true
});


// ============================================
// INDEXES - UPDATED WITH SPARSE AND PARTIAL FILTERS
// ============================================
// FIXED: Make rollNo index sparse and only apply to students with rollNo
studentSchema.index(
  { rollNo: 1, university: 1 }, 
  { 
    unique: true, 
    sparse: true,
    partialFilterExpression: { 
      rollNo: { $exists: true, $ne: null, $ne: '' },
      role: 'student'
    }
  }
);

studentSchema.index({ department: 1, year: 1 });
studentSchema.index({ batch: 1 });
studentSchema.index({ importedFrom: 1 });
studentSchema.index({ university: 1, department: 1 }); // Additional useful index
studentSchema.index({ university: 1, year: 1 }); // Additional useful index
studentSchema.index({ cgpa: -1 }); // For top performers queries


// ============================================
// INSTANCE METHODS
// ============================================
studentSchema.methods.verifyStudent = function(verifiedBy) {
  this.isUniVerified = true;
  this.verifiedAt = new Date();
  this.verifiedBy = verifiedBy;
  return this.save();
};


studentSchema.methods.markEmailSent = function() {
  this.emailSent = true;
  this.emailSentAt = new Date();
  return this.save();
};


studentSchema.methods.addProject = function(project) {
  this.projects.push(project);
  return this.save();
};


studentSchema.methods.updateSkills = function(skills) {
  this.skills = skills;
  return this.save();
};


studentSchema.methods.updateCGPA = function(cgpa) {
  this.cgpa = cgpa;
  return this.save();
};


studentSchema.methods.promoteYear = function() {
  if (this.year < 6) {
    this.year += 1;
    if (this.academics.currentSemester) {
      this.academics.currentSemester = (this.year - 1) * 2 + 1;
    }
  }
  return this.save();
};


// ============================================
// STATIC METHODS
// ============================================
studentSchema.statics.findPendingVerifications = function(universityId) {
  return this.find({
    university: universityId,
    role: 'student',
    isVerified: true,
    isUniVerified: false
  }).select('name email rollNo department year createdAt');
};


studentSchema.statics.findByUniversity = function(universityId, filters = {}) {
  const query = {
    university: universityId,
    role: 'student',
    ...filters
  };
  return this.find(query);
};


studentSchema.statics.findByDepartment = function(universityId, department) {
  return this.find({
    university: universityId,
    role: 'student',
    department: department,
    isUniVerified: true
  }).select('name email rollNo year semester cgpa');
};


studentSchema.statics.findByYear = function(universityId, year) {
  return this.find({
    university: universityId,
    role: 'student',
    year: year,
    isUniVerified: true
  });
};


studentSchema.statics.findByBatch = function(universityId, batch) {
  return this.find({
    university: universityId,
    role: 'student',
    batch: batch
  });
};


studentSchema.statics.getTopPerformers = function(universityId, limit = 10) {
  return this.find({
    university: universityId,
    role: 'student',
    cgpa: { $exists: true, $ne: null }
  })
  .sort({ cgpa: -1 })
  .limit(limit)
  .select('name email rollNo department year cgpa');
};


// ============================================
// VIRTUAL PROPERTIES
// ============================================
studentSchema.virtual('currentSemesterDisplay').get(function() {
  if (this.semester) {
    return `Semester ${this.semester}`;
  } else if (this.year) {
    return `Year ${this.year}`;
  }
  return 'N/A';
});


studentSchema.virtual('academicProgress').get(function() {
  if (this.year && this.cgpa) {
    return {
      year: this.year,
      semester: this.semester,
      cgpa: this.cgpa,
      percentage: ((this.year - 1) / 4) * 100 // Assuming 4 year course
    };
  }
  return null;
});


studentSchema.virtual('totalProjects').get(function() {
  return this.projects ? this.projects.length : 0;
});


// ============================================
// PRE-SAVE MIDDLEWARE
// ============================================
studentSchema.pre('save', function(next) {
  // Ensure rollNo is uppercase
  if (this.rollNo) {
    this.rollNo = this.rollNo.toUpperCase();
  }
  
  // Auto-set semester based on year if not provided
  if (this.year && !this.semester && this.isModified('year')) {
    this.semester = (this.year - 1) * 2 + 1; // Odd semester by default
  }
  
  next();
});


// ============================================
// MODEL CREATION (Discriminator Pattern)
// ============================================
let Student;
try {
  Student = mongoose.models.Student || User.discriminator('student', studentSchema);
} catch (error) {
  if (error.message.includes('already exists')) {
    Student = mongoose.models.Student;
  } else {
    throw error;
  }
}


export default Student;
