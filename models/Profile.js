const mongoose = require('mongoose');

const profileSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    unique: true
  },
  fullName: {
    type: String,
    required: true,
    trim: true
  },
  phone: {
    type: String,
    trim: true
  },
  baseCity: {
    type: String,
    trim: true
  },
  languages: [{
    type: String,
    trim: true
  }],
  accountRole: {
    type: String,
    enum: ['candidate', 'admin', 'recruiter'],
    default: 'candidate'
  },
  jobTitle: {
    type: String,
    trim: true
  },
  onboardingStep: {
    type: Number,
    default: 1
  },
  
  // Prescreen data
  prescreenCompleted: {
    type: Boolean,
    default: false
  },
  prescreenResult: {
    type: String,
    enum: ['pass', 'caution', 'fail']
  },
  prescreenData: {
    experienceMonths: Number,
    icuExposure: Boolean,
    ventilatorHandling: Boolean,
    shiftPreference: {
      type: String,
      enum: ['12h', '24h', 'either']
    },
    travelKm: Number,
    educationLevel: String,
    certifications: [String],
    availability: {
      type: String,
      enum: ['immediate', '1_week', '2_weeks', '1_month']
    },
    salaryExpectation: Number,
    currentLocation: String,
    willingToRelocate: Boolean,
    preferredCities: [String],
    emergencyContact: {
      name: String,
      phone: String,
      relationship: String
    }
  },
  
  // Onboarding progress
  personalInfoCompleted: {
    type: Boolean,
    default: false
  },
  identityVerified: {
    type: Boolean,
    default: false
  },
  professionalBackgroundCompleted: {
    type: Boolean,
    default: false
  },
  healthAssessmentCompleted: {
    type: Boolean,
    default: false
  },
  referencesCompleted: {
    type: Boolean,
    default: false
  },
  documentsUploaded: {
    type: Boolean,
    default: false
  },
  profileSubmitted: {
    type: Boolean,
    default: false
  },
  
  // Additional profile fields
  dateOfBirth: Date,
  gender: {
    type: String,
    enum: ['male', 'female', 'other']
  },
  address: {
    street: String,
    city: String,
    state: String,
    zipCode: String,
    country: String
  },
  emergencyContacts: [{
    name: String,
    phone: String,
    relationship: String,
    isPrimary: Boolean
  }],
  
  // Professional information
  experience: [{
    title: {
      type: String,
      required: true
    },
    company: {
      type: String,
      required: true
    },
    location: String,
    startDate: {
      type: Date,
      required: true
    },
    endDate: Date,
    current: {
      type: Boolean,
      default: false
    },
    description: String,
    documentUrl: String,
    verified: {
      type: Boolean,
      default: false
    }
  }],
  education: [{
    degree: {
      type: String,
      required: true
    },
    institution: {
      type: String,
      required: true
    },
    field: String,
    graduationYear: Number,
    gpa: Number,
    documentUrl: String,
    verified: {
      type: Boolean,
      default: false
    }
  }],
  certifications: [{
    name: {
      type: String,
      required: true
    },
    issuingOrganization: {
      type: String,
      required: true
    },
    issueDate: {
      type: Date,
      default: Date.now
    },
    expiryDate: Date,
    credentialId: String,
    documentUrl: String,
    verified: {
      type: Boolean,
      default: false
    }
  }],
  
  // Health information
  healthAssessment: {
    medicalConditions: [String],
    allergies: [String],
    medications: [String],
    bloodType: String,
    height: Number,
    weight: Number,
    emergencyContact: {
      name: String,
      phone: String,
      relationship: String
    }
  },
  
  // References
  references: [{
    name: String,
    title: String,
    company: String,
    phone: String,
    email: String,
    relationship: String,
    type: {
      type: String,
      enum: ['professional', 'personal']
    },
    yearsKnown: {
      type: Number,
      default: 1
    },
    canContact: {
      type: Boolean,
      default: true
    }
  }],
  
  // Documents
  documents: [{
    id: {
      type: String,
      required: true
    },
    name: {
      type: String,
      required: true
    },
    type: {
      type: String,
      required: true
    },
    category: {
      type: String,
      required: true
    },
    url: {
      type: String,
      required: true
    },
    uploadedAt: {
      type: Date,
      default: Date.now
    },
    size: {
      type: Number,
      default: 0
    },
    status: {
      type: String,
      enum: ['uploaded', 'verified', 'rejected'],
      default: 'uploaded'
    },
    notes: String
  }],
  
  // Identity verification documents
  identityDocuments: [{
    type: {
      type: String,
      required: true
    },
    name: {
      type: String,
      required: true
    },
    url: {
      type: String,
      required: true
    },
    uploadedAt: {
      type: Date,
      default: Date.now
    },
    verified: {
      type: Boolean,
      default: false
    },
    verificationNotes: String
  }],
  
  // Application status
  applicationStatus: {
    type: String,
    enum: ['draft', 'submitted', 'under_review', 'approved', 'rejected'],
    default: 'draft'
  },
  submissionDate: {
    type: Date
  },
  rejectionFeedback: {
    type: String,
    trim: true
  },
  
  // Notes and comments
  notes: [{
    content: String,
    author: String,
    createdAt: Date
  }]
}, {
  timestamps: true
});

// Index for faster queries
profileSchema.index({ userId: 1 });
profileSchema.index({ applicationStatus: 1 });
profileSchema.index({ jobTitle: 1 });
profileSchema.index({ baseCity: 1 });

module.exports = mongoose.model('Profile', profileSchema);
