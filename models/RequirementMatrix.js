const mongoose = require('mongoose');

const requirementMatrixSchema = new mongoose.Schema({
  jobTitle: {
    type: String,
    required: true,
    trim: true
  },
  city: {
    type: String,
    required: true,
    trim: true
  },
  requirements: {
    minExperienceMonths: {
      type: Number,
      default: 0
    },
    requiredCertifications: [String],
    preferredCertifications: [String],
    requiredLanguages: [String],
    preferredLanguages: [String],
    minEducationLevel: {
      type: String,
      enum: ['High School', 'Diploma', 'Bachelor\'s Degree', 'Master\'s Degree', 'PhD']
    },
    icuExperienceRequired: {
      type: Boolean,
      default: false
    },
    ventilatorExperienceRequired: {
      type: Boolean,
      default: false
    },
    maxTravelDistance: {
      type: Number,
      default: 100
    },
    salaryRange: {
      min: Number,
      max: Number
    },
    availabilityRequirements: [{
      type: String,
      enum: ['immediate', '1_week', '2_weeks', '1_month']
    }],
    shiftPreferences: [{
      type: String,
      enum: ['12h', '24h', 'either']
    }]
  },
  scoring: {
    experienceWeight: {
      type: Number,
      default: 30,
      min: 0,
      max: 100
    },
    certificationWeight: {
      type: Number,
      default: 20,
      min: 0,
      max: 100
    },
    languageWeight: {
      type: Number,
      default: 15,
      min: 0,
      max: 100
    },
    educationWeight: {
      type: Number,
      default: 15,
      min: 0,
      max: 100
    },
    icuExperienceWeight: {
      type: Number,
      default: 20,
      min: 0,
      max: 100
    }
  },
  thresholds: {
    passScore: {
      type: Number,
      default: 80,
      min: 0,
      max: 100
    },
    cautionScore: {
      type: Number,
      default: 60,
      min: 0,
      max: 100
    }
  },
  isActive: {
    type: Boolean,
    default: true
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  notes: String
}, {
  timestamps: true
});

// Compound index for job title and city
requirementMatrixSchema.index({ jobTitle: 1, city: 1 }, { unique: true });
requirementMatrixSchema.index({ isActive: 1 });

module.exports = mongoose.model('RequirementMatrix', requirementMatrixSchema);
