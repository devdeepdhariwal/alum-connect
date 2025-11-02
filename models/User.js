// models/User.js
import mongoose from 'mongoose';
import modelRegistry from './modelRegistry.js';


const userSchema = new mongoose.Schema({
  // ============================================
  // BASIC INFO
  // ============================================
  name: {
    type: String,
    required: [true, 'Name is required'],
    trim: true
  },
  email: {
    type: String,
    required: [true, 'Email is required'],
    unique: true,
    lowercase: true,
    trim: true,
    validate: {
      validator: function(v) {
        return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
      },
      message: 'Please enter a valid email address'
    }
  },
  password: {
    type: String,
    required: [true, 'Password is required'],
    minlength: 6
  },
  
  // ============================================
  // ROLE & UNIVERSITY
  // ============================================
  role: {
    type: String,
    required: [true, 'Role is required'],
    enum: ['student', 'faculty', 'alumni', 'university', 'admin']
  },
  university: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'University',
    required: function() {
      return this.role !== 'admin';
    },
    default: function() {
      return this.role === 'admin' ? null : undefined;
    }
  },
  
  // ============================================
  // VERIFICATION STATUS
  // ============================================
 // models/User.js - Update the isVerified default
isVerified: {
  type: Boolean,
  default: function() {
    // Admin is always verified
    if (this.role === 'admin') return true;
    // Imported users (excel/manual) are pre-verified
    if (this.importedFrom === 'excel' || this.importedFrom === 'manual') return true;
    // Self-registered users need email verification
    return false;
  },
  required: true
},
isUniVerified: {
  type: Boolean,
  default: function() {
    // Admin and university roles don't need university verification
    if (this.role === 'admin' || this.role === 'university') return true;
    // Imported users are pre-verified by university
    if (this.importedFrom === 'excel' || this.importedFrom === 'manual') return true;
    // Self-registered users need university verification
    return false;
  },
  required: true
},

  
  // ============================================
  // STATUS FIELDS
  // ============================================
  isActive: {
    type: Boolean,
    default: true
  },
  isBlocked: {
    type: Boolean,
    default: false
  },
  
  // ============================================
  // VERIFICATION TOKENS
  // ============================================
  verificationToken: String,
  verificationTokenExpiry: Date,
  resetPasswordToken: String,
  resetPasswordExpiry: Date,
  emailVerifiedAt: Date,
  
  // ============================================
  // SESSION & SECURITY
  // ============================================
  tokenVersion: {
    type: Number,
    default: 1
  },
  lastLoginAt: {
    type: Date,
    default: Date.now
  },
  
  // ============================================
  // PROFILE INFO
  // ============================================
  profilePicture: String,
  bio: String,
  socialLinks: {
    linkedin: String,
    twitter: String,
    github: String,
    website: String
  }
}, {
  timestamps: true,
  discriminatorKey: 'role',
  collection: 'users' // Ensure all discriminators use the same collection
});


// ============================================
// INDEXES - ONLY BASE USER FIELDS
// ============================================
// Simple unique index on email (no compound indexes with discriminator fields)
userSchema.index({ email: 1 }, { unique: true });
userSchema.index({ role: 1 });
userSchema.index({ university: 1, role: 1 });
userSchema.index({ isVerified: 1, isUniVerified: 1 });
userSchema.index({ verificationToken: 1 }, { sparse: true });
userSchema.index({ resetPasswordToken: 1 }, { sparse: true });
userSchema.index({ isActive: 1, isBlocked: 1 });
userSchema.index({ createdAt: -1 }); // For recent users queries
userSchema.index({ lastLoginAt: -1 }); // For active users queries

// IMPORTANT: Do NOT create indexes on discriminator-specific fields here
// (employeeId, rollNo, etc. should be indexed in their respective discriminator schemas)


// ============================================
// PRE-SAVE MIDDLEWARE
// ============================================
userSchema.pre('save', function(next) {
  // Admin special handling
  if (this.role === 'admin') {
    this.university = null;
    this.isVerified = true;
    this.isUniVerified = true;
    this.isActive = true;
    this.isBlocked = false;
    this.verificationToken = undefined;
    this.verificationTokenExpiry = undefined;
  }
  
  // University admin special handling
  if (this.role === 'university') {
    this.isUniVerified = true; // University admins don't need university verification
  }
  
  next();
});


// ============================================
// VIRTUAL PROPERTIES
// ============================================
userSchema.virtual('displayName').get(function() {
  return this.name;
});


userSchema.virtual('isRegistered').get(function() {
  // A user is considered registered if they have verified their email
  return this.isVerified === true;
});


userSchema.virtual('fullVerificationStatus').get(function() {
  return {
    emailVerified: this.isVerified,
    universityVerified: this.isUniVerified,
    fullyVerified: this.isVerified && this.isUniVerified,
    active: this.isActive && !this.isBlocked
  };
});


userSchema.virtual('accountAge').get(function() {
  if (this.createdAt) {
    const ageInMs = Date.now() - this.createdAt.getTime();
    return Math.floor(ageInMs / (1000 * 60 * 60 * 24)); // Days
  }
  return 0;
});


userSchema.virtual('needsUniversityVerification').get(function() {
  return this.isVerified && 
         !this.isUniVerified && 
         ['student', 'faculty', 'alumni'].includes(this.role);
});


// ============================================
// INSTANCE METHODS
// ============================================
userSchema.methods.blockUser = function() {
  this.isBlocked = true;
  this.isActive = false;
  return this.save();
};


userSchema.methods.unblockUser = function() {
  this.isBlocked = false;
  this.isActive = true;
  return this.save();
};


userSchema.methods.verifyEmail = function() {
  this.isVerified = true;
  this.emailVerifiedAt = new Date();
  this.verificationToken = undefined;
  this.verificationTokenExpiry = undefined;
  return this.save();
};


userSchema.methods.verifyUniversity = function(verifiedBy) {
  this.isUniVerified = true;
  return this.save();
};


userSchema.methods.deactivateAccount = function() {
  this.isActive = false;
  return this.save();
};


userSchema.methods.activateAccount = function() {
  this.isActive = true;
  this.isBlocked = false;
  return this.save();
};


userSchema.methods.updateLastLogin = function() {
  this.lastLoginAt = new Date();
  return this.save();
};


userSchema.methods.incrementTokenVersion = function() {
  this.tokenVersion += 1;
  return this.save();
};


userSchema.methods.canLogin = function() {
  return this.isActive && !this.isBlocked && this.isVerified;
};


userSchema.methods.needsPasswordReset = function() {
  return this.resetPasswordToken && 
         this.resetPasswordExpiry && 
         this.resetPasswordExpiry > Date.now();
};


// ============================================
// STATIC METHODS
// ============================================
userSchema.statics.findActiveUsers = function(filters = {}) {
  return this.find({
    isActive: true,
    isBlocked: false,
    ...filters
  });
};


userSchema.statics.findBlockedUsers = function(universityId) {
  return this.find({
    university: universityId,
    isBlocked: true
  });
};


userSchema.statics.findByUniversityAndRole = function(universityId, role) {
  return this.find({
    university: universityId,
    role: role,
    isActive: true
  });
};


userSchema.statics.findPendingVerifications = function(universityId) {
  return this.find({
    university: universityId,
    role: { $in: ['student', 'faculty', 'alumni'] }, // Exclude university admins
    isVerified: true,
    isUniVerified: false,
    isActive: true
  });
};


userSchema.statics.findVerifiedUsers = function(universityId) {
  return this.find({
    university: universityId,
    isVerified: true,
    isUniVerified: true,
    isActive: true
  });
};


userSchema.statics.countByRole = async function(universityId) {
  const counts = await this.aggregate([
    {
      $match: {
        university: new mongoose.Types.ObjectId(universityId),
        isActive: true
      }
    },
    {
      $group: {
        _id: '$role',
        count: { $sum: 1 }
      }
    }
  ]);
  
  return counts.reduce((acc, curr) => {
    acc[curr._id] = curr.count;
    return acc;
  }, {});
};


userSchema.statics.findRecentUsers = function(days = 7, filters = {}) {
  const dateLimit = new Date();
  dateLimit.setDate(dateLimit.getDate() - days);
  
  return this.find({
    createdAt: { $gte: dateLimit },
    role: { $ne: 'admin' },
    ...filters
  }).sort({ createdAt: -1 });
};


userSchema.statics.findInactiveUsers = function(days = 30, universityId = null) {
  const dateLimit = new Date();
  dateLimit.setDate(dateLimit.getDate() - days);
  
  const query = {
    lastLoginAt: { $lt: dateLimit },
    isActive: true,
    role: { $ne: 'admin' }
  };
  
  if (universityId) {
    query.university = universityId;
  }
  
  return this.find(query);
};


// ============================================
// MODEL CREATION
// ============================================
const User = modelRegistry.getModel('User', userSchema);


export default User;
