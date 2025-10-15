import mongoose from 'mongoose';

const documentSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true
  },
  path: {
    type: String,
    required: true
  },
  type: String,
  size: Number,
  uploadedAt: {
    type: Date,
    default: Date.now
  },
  verificationStatus: {
    type: String,
    enum: ['pending', 'approved', 'rejected'],
    default: 'pending'
  },
  verifiedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  verifiedAt: Date,
  rejectionReason: String
});

const verificationNoteSchema = new mongoose.Schema({
  note: {
    type: String,
    required: true
  },
  status: {
    type: String,
    enum: ['approved', 'rejected', 'pending'],
    required: true
  },
  verifiedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  verifiedAt: {
    type: Date,
    default: Date.now
  }
});

const universitySchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'University name is required'],
    unique: true,
    trim: true
  },
  code: {
    type: String,
    required: [true, 'University code is required'],
    unique: true,
    uppercase: true,
    trim: true
  },
  location: {
    city: {
      type: String,
      required: [true, 'City is required']
    },
    state: {
      type: String,
      required: [true, 'State is required']
    },
    country: {
      type: String,
      required: [true, 'Country is required']
    }
  },
  established: {
    type: Number,
    min: 1800,
    max: new Date().getFullYear()
  },
  website: {
    type: String,
    validate: {
      validator: function(v) {
        return !v || /^https?:\/\/.+/.test(v);
      },
      message: 'Website must be a valid URL'
    }
  },
  logo: String,
  departments: {
    type: [String],
    default: []
  },
  contactEmail: {
    type: String,
    required: [true, 'Contact email is required'],
    validate: {
      validator: function(v) {
        return /\S+@\S+\.\S+/.test(v);
      },
      message: 'Please enter a valid email address'
    }
  },
  description: String,
  isActive: {
    type: Boolean,
    default: false // Inactive until verified
  },
  status: {
    type: String,
    enum: ['pending', 'approved', 'rejected'],
    default: 'pending'
  },
  studentsCount: {
    type: Number,
    default: 0
  },
  facultyCount: {
    type: Number,
    default: 0
  },
  alumniCount: {
    type: Number,
    default: 0
  },
  documents: [documentSchema],
  verificationStatus: {
    type: String,
    enum: ['pending', 'approved', 'rejected'],
    default: 'pending'
  },
  verificationNotes: [verificationNoteSchema],
  admins: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }],
  subscriptionPlan: {
    type: String,
    enum: ['basic', 'premium', 'enterprise'],
    default: 'basic'
  },
  subscriptionStatus: {
    type: String,
    enum: ['active', 'inactive', 'suspended'],
    default: 'inactive'
  },
  subscriptionExpiry: Date
}, {
  timestamps: true
});

// Indexes for performance
universitySchema.index({ name: 1 });
universitySchema.index({ code: 1 });
universitySchema.index({ isActive: 1 });
universitySchema.index({ status: 1 });
universitySchema.index({ verificationStatus: 1 });

// Make sure to use models check to prevent re-compilation errors
const University = mongoose.models.University || mongoose.model('University', universitySchema);

export default University;
