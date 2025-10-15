// models/Faculty.js
import mongoose from 'mongoose';
import User from './User.js';


const facultySchema = new mongoose.Schema({
  // ============================================
  // FACULTY SPECIFIC INFO
  // ============================================
  department: {
    type: String,
    required: [true, 'Department is required'],
    trim: true
  },
  employeeId: {
    type: String,
    trim: true,
    uppercase: true,
    sparse: true // Make sparse to allow multiple null values
  },
  designation: {
    type: String,
    required: [true, 'Designation is required'],
    trim: true
  },
  
  // ============================================
  // ACADEMIC QUALIFICATIONS
  // ============================================
  qualification: {
    type: String,
    trim: true
  },
  specialization: String,
  experienceYears: {
    type: Number,
    min: 0,
    max: 50
  },
  
  // ============================================
  // CONTACT & OFFICE INFO
  // ============================================
  phone: String,
  officeLocation: String,
  officeHours: String,
  officePhone: String,
  
  // ============================================
  // TEACHING
  // ============================================
  coursesTeaching: [String],
  
  // ============================================
  // RESEARCH & PUBLICATIONS
  // ============================================
  researchAreas: [String],
  publications: [{
    title: String,
    journal: String,
    year: Number,
    url: String,
    type: {
      type: String,
      enum: ['journal', 'conference', 'book', 'chapter', 'patent']
    }
  }],
  
  // ============================================
  // PROFESSIONAL LINKS
  // ============================================
  linkedinProfile: String,
  researchGateProfile: String,
  googleScholarProfile: String,
  personalWebsite: String,
  
  // ============================================
  // MENTORSHIP & GUIDANCE
  // ============================================
  mentorshipAvailable: {
    type: Boolean,
    default: true
  },
  mentorshipAreas: [String],
  studentCapacity: {
    type: Number,
    default: 10
  },
  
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
  verifiedAt: Date,
  verifiedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }
  
}, {
  timestamps: true
});


// ============================================
// INDEXES - UPDATED WITH SPARSE AND PARTIAL FILTERS
// ============================================
facultySchema.index({ department: 1, designation: 1 });

// FIXED: Make employeeId index sparse and only apply to faculty with employeeId
facultySchema.index(
  { employeeId: 1, university: 1 }, 
  { 
    unique: true, 
    sparse: true,
    partialFilterExpression: { 
      employeeId: { $exists: true, $ne: null, $ne: '' },
      role: 'faculty'
    }
  }
);

facultySchema.index({ mentorshipAvailable: 1 });
facultySchema.index({ importedFrom: 1 });
facultySchema.index({ university: 1, department: 1 }); // Additional useful index
facultySchema.index({ university: 1, designation: 1 }); // Additional useful index


// ============================================
// INSTANCE METHODS
// ============================================
facultySchema.methods.verifyFaculty = function(verifiedBy) {
  this.isUniVerified = true;
  this.verifiedAt = new Date();
  this.verifiedBy = verifiedBy;
  return this.save();
};


facultySchema.methods.markEmailSent = function() {
  this.emailSent = true;
  this.emailSentAt = new Date();
  return this.save();
};


facultySchema.methods.addPublication = function(publication) {
  this.publications.push(publication);
  return this.save();
};


facultySchema.methods.updateCourses = function(courses) {
  this.coursesTeaching = courses;
  return this.save();
};


// ============================================
// STATIC METHODS
// ============================================
facultySchema.statics.findPendingVerifications = function(universityId) {
  return this.find({
    university: universityId,
    role: 'faculty',
    isVerified: true,
    isUniVerified: false
  }).select('name email employeeId department designation qualification specialization experienceYears createdAt');
};


facultySchema.statics.findByUniversity = function(universityId, filters = {}) {
  const query = {
    university: universityId,
    role: 'faculty',
    ...filters
  };
  return this.find(query);
};


facultySchema.statics.findByDepartment = function(universityId, department) {
  return this.find({
    university: universityId,
    role: 'faculty',
    department: department,
    isUniVerified: true
  }).select('name email designation qualification specialization officeLocation officeHours');
};


facultySchema.statics.findMentors = function(universityId) {
  return this.find({
    university: universityId,
    role: 'faculty',
    mentorshipAvailable: true,
    isUniVerified: true
  }).select('name email department designation mentorshipAreas studentCapacity');
};


facultySchema.statics.findByDesignation = function(universityId, designation) {
  return this.find({
    university: universityId,
    role: 'faculty',
    designation: designation
  });
};


// ============================================
// VIRTUAL PROPERTIES
// ============================================
facultySchema.virtual('totalPublications').get(function() {
  return this.publications ? this.publications.length : 0;
});


facultySchema.virtual('displayTitle').get(function() {
  return `${this.designation} - ${this.department}`;
});


// ============================================
// PRE-SAVE MIDDLEWARE
// ============================================
facultySchema.pre('save', function(next) {
  // Ensure employeeId is uppercase if provided
  if (this.employeeId) {
    this.employeeId = this.employeeId.toUpperCase();
  }
  next();
});


// ============================================
// MODEL CREATION (Discriminator Pattern)
// ============================================
let Faculty;
try {
  Faculty = mongoose.models.Faculty || User.discriminator('faculty', facultySchema);
} catch (error) {
  if (error.message.includes('already exists')) {
    Faculty = mongoose.models.Faculty;
  } else {
    throw error;
  }
}


export default Faculty;
