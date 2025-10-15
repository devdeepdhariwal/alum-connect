// models/Alumni.js
import mongoose from 'mongoose';
import User from './User.js';


const alumniSchema = new mongoose.Schema({
  // ============================================
  // ALUMNI SPECIFIC INFO
  // ============================================
  department: {
    type: String,
    required: [true, 'Department is required'],
    trim: true
  },
  passOutYear: {
    type: Number,
    required: [true, 'Pass out year is required'],
    min: 1950,
    max: new Date().getFullYear() + 5 // Allow future graduations
  },
  rollNo: {
    type: String,
    trim: true,
    uppercase: true,
    sparse: true // Make sparse to allow multiple null values
  },
  
  // ============================================
  // ACADEMIC INFO
  // ============================================
  cgpa: {
    type: Number,
    min: 0,
    max: 10
  },
  
  // ============================================
  // CONTACT INFO
  // ============================================
  phone: String,
  address: String,
  
  // ============================================
  // PLACEMENT & CAREER INFO
  // ============================================
  isPlaced: {
    type: Boolean,
    default: false
  },
  currentRole: {
    type: String,
    trim: true
  },
  company: {
    type: String,
    trim: true
  },
  currentCompany: { // Alias for company
    type: String,
    trim: true
  },
  workLocation: {
    city: String,
    state: String,
    country: String
  },
  salary: {
    type: Number,
    min: 0
  },
  experienceYears: {
    type: Number,
    min: 0,
    max: 50
  },
  
  // ============================================
  // WORK EXPERIENCE
  // ============================================
  workExperience: [{
    company: String,
    position: String,
    startDate: Date,
    endDate: Date,
    description: String,
    location: String,
    isCurrent: {
      type: Boolean,
      default: false
    }
  }],
  
  // ============================================
  // PROFESSIONAL INFO
  // ============================================
  linkedinProfile: String,
  achievements: [String],
  skills: [String],
  certifications: [{
    name: String,
    issuedBy: String,
    issuedDate: Date,
    expiryDate: Date,
    credentialUrl: String
  }],
  
  // ============================================
  // MENTORSHIP
  // ============================================
  mentorshipAvailable: {
    type: Boolean,
    default: false
  },
  mentorshipAreas: [String],
  preferredContactMethod: {
    type: String,
    enum: ['email', 'linkedin', 'phone'],
    default: 'email'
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
alumniSchema.index({ department: 1, passOutYear: 1 });
alumniSchema.index({ isPlaced: 1 });
alumniSchema.index({ mentorshipAvailable: 1 });
alumniSchema.index({ importedFrom: 1 });
alumniSchema.index({ university: 1, passOutYear: 1 }); // Additional useful index
alumniSchema.index({ company: 1 }); // For company-wise searches

// FIXED: Make rollNo index sparse and only apply to alumni with rollNo
alumniSchema.index(
  { rollNo: 1, university: 1 }, 
  { 
    unique: true, 
    sparse: true,
    partialFilterExpression: { 
      rollNo: { $exists: true, $ne: null, $ne: '' },
      role: 'alumni'
    }
  }
);


// ============================================
// VIRTUAL PROPERTIES
// ============================================
alumniSchema.virtual('graduationYear').get(function() {
  return this.passOutYear;
});


alumniSchema.virtual('yearsAfterGraduation').get(function() {
  if (this.passOutYear) {
    return new Date().getFullYear() - this.passOutYear;
  }
  return null;
});


alumniSchema.virtual('totalWorkExperience').get(function() {
  return this.workExperience ? this.workExperience.length : 0;
});


alumniSchema.virtual('hasWorkExperience').get(function() {
  return this.workExperience && this.workExperience.length > 0;
});


// ============================================
// INSTANCE METHODS
// ============================================
alumniSchema.methods.verifyAlumni = function(verifiedBy) {
  this.isUniVerified = true;
  this.verifiedAt = new Date();
  this.verifiedBy = verifiedBy;
  return this.save();
};


alumniSchema.methods.markEmailSent = function() {
  this.emailSent = true;
  this.emailSentAt = new Date();
  return this.save();
};


alumniSchema.methods.addWorkExperience = function(experience) {
  // If this is marked as current, unmark all others
  if (experience.isCurrent) {
    this.workExperience.forEach(exp => {
      exp.isCurrent = false;
    });
    // Update current company info
    this.company = experience.company;
    this.currentCompany = experience.company;
    this.currentRole = experience.position;
  }
  
  this.workExperience.push(experience);
  return this.save();
};


alumniSchema.methods.updatePlacementStatus = function(isPlaced, company, role) {
  this.isPlaced = isPlaced;
  if (company) {
    this.company = company;
    this.currentCompany = company;
  }
  if (role) {
    this.currentRole = role;
  }
  return this.save();
};


alumniSchema.methods.addCertification = function(certification) {
  this.certifications.push(certification);
  return this.save();
};


alumniSchema.methods.addAchievement = function(achievement) {
  if (!this.achievements.includes(achievement)) {
    this.achievements.push(achievement);
  }
  return this.save();
};


// ============================================
// STATIC METHODS
// ============================================
alumniSchema.statics.findPendingVerifications = function(universityId) {
  return this.find({
    university: universityId,
    role: 'alumni',
    isVerified: true,
    isUniVerified: false
  }).select('name email rollNo department passOutYear currentRole company createdAt');
};


alumniSchema.statics.findByUniversity = function(universityId, filters = {}) {
  const query = {
    university: universityId,
    role: 'alumni',
    ...filters
  };
  return this.find(query);
};


alumniSchema.statics.findMentors = function(universityId) {
  return this.find({
    university: universityId,
    role: 'alumni',
    mentorshipAvailable: true,
    isUniVerified: true
  }).select('name email department passOutYear currentRole company mentorshipAreas preferredContactMethod');
};


alumniSchema.statics.findByPassOutYear = function(universityId, year) {
  return this.find({
    university: universityId,
    role: 'alumni',
    passOutYear: year,
    isUniVerified: true
  });
};


alumniSchema.statics.findByCompany = function(universityId, company) {
  return this.find({
    university: universityId,
    role: 'alumni',
    $or: [
      { company: { $regex: company, $options: 'i' } },
      { currentCompany: { $regex: company, $options: 'i' } }
    ],
    isUniVerified: true
  }).select('name email department passOutYear currentRole company');
};


alumniSchema.statics.findPlaced = function(universityId) {
  return this.find({
    university: universityId,
    role: 'alumni',
    isPlaced: true,
    isUniVerified: true
  }).select('name email department passOutYear currentRole company salary');
};


alumniSchema.statics.getPlacementStats = async function(universityId, year = null) {
  const query = {
    university: universityId,
    role: 'alumni',
    isUniVerified: true
  };
  
  if (year) {
    query.passOutYear = year;
  }
  
  const [totalAlumni, placedAlumni] = await Promise.all([
    this.countDocuments(query),
    this.countDocuments({ ...query, isPlaced: true })
  ]);
  
  const placementRate = totalAlumni > 0 ? (placedAlumni / totalAlumni * 100).toFixed(2) : 0;
  
  return {
    totalAlumni,
    placedAlumni,
    unplacedAlumni: totalAlumni - placedAlumni,
    placementRate: parseFloat(placementRate)
  };
};


// ============================================
// PRE-SAVE MIDDLEWARE
// ============================================
alumniSchema.pre('save', function(next) {
  // Sync currentCompany with company field for backward compatibility
  if (this.company && !this.currentCompany) {
    this.currentCompany = this.company;
  } else if (this.currentCompany && !this.company) {
    this.company = this.currentCompany;
  }
  
  // Ensure rollNo is uppercase if provided
  if (this.rollNo) {
    this.rollNo = this.rollNo.toUpperCase();
  }
  
  next();
});


// ============================================
// MODEL CREATION (Discriminator Pattern)
// ============================================
let Alumni;
try {
  Alumni = mongoose.models.Alumni || User.discriminator('alumni', alumniSchema);
} catch (error) {
  if (error.message.includes('already exists')) {
    Alumni = mongoose.models.Alumni;
  } else {
    throw error;
  }
}


export default Alumni;
