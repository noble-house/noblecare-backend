const express = require('express');
const RequirementMatrix = require('../models/RequirementMatrix');
const { authenticateToken, requireRole } = require('../middleware/auth');

const router = express.Router();

// Get requirement matrix for a specific job and city
router.get('/matrix', authenticateToken, async (req, res) => {
  try {
    const { jobTitle, city } = req.query;

    if (!jobTitle || !city) {
      return res.status(400).json({
        error: 'Missing parameters',
        message: 'Job title and city are required'
      });
    }

    const matrix = await RequirementMatrix.findOne({
      jobTitle: jobTitle.toLowerCase(),
      city: city,
      isActive: true
    });

    if (!matrix) {
      // Return default requirements if no specific matrix found
      const defaultRequirements = {
        requirements: {
          minExperienceMonths: 12,
          requiredCertifications: ['BLS'],
          preferredCertifications: ['ACLS', 'PALS'],
          requiredLanguages: ['English'],
          preferredLanguages: ['Hindi'],
          minEducationLevel: 'Diploma',
          icuExperienceRequired: false,
          ventilatorExperienceRequired: false,
          maxTravelDistance: 100,
          salaryRange: {
            min: 25000,
            max: 80000
          },
          availabilityRequirements: ['immediate', '1_week', '2_weeks'],
          shiftPreferences: ['12h', '24h', 'either']
        },
        scoring: {
          experienceWeight: 30,
          certificationWeight: 20,
          languageWeight: 15,
          educationWeight: 15,
          icuExperienceWeight: 20
        },
        thresholds: {
          passScore: 80,
          cautionScore: 60
        }
      };

      return res.json({
        requirements: defaultRequirements,
        message: 'Using default requirements'
      });
    }

    res.json({
      requirements: matrix,
      message: 'Requirements found'
    });

  } catch (error) {
    console.error('Get requirements error:', error);
    res.status(500).json({
      error: 'Failed to get requirements',
      message: 'Internal server error'
    });
  }
});

// Create or update requirement matrix (Admin only)
router.post('/matrix', authenticateToken, requireRole(['admin']), async (req, res) => {
  try {
    const { jobTitle, city, requirements, scoring, thresholds } = req.body;

    if (!jobTitle || !city) {
      return res.status(400).json({
        error: 'Missing required fields',
        message: 'Job title and city are required'
      });
    }

    // Check if matrix already exists
    let matrix = await RequirementMatrix.findOne({
      jobTitle: jobTitle.toLowerCase(),
      city: city
    });

    if (matrix) {
      // Update existing matrix
      matrix.requirements = { ...matrix.requirements, ...requirements };
      matrix.scoring = { ...matrix.scoring, ...scoring };
      matrix.thresholds = { ...matrix.thresholds, ...thresholds };
      matrix.isActive = true;
    } else {
      // Create new matrix
      matrix = new RequirementMatrix({
        jobTitle: jobTitle.toLowerCase(),
        city: city,
        requirements,
        scoring,
        thresholds,
        createdBy: req.user._id
      });
    }

    await matrix.save();

    res.status(201).json({
      message: 'Requirement matrix saved successfully',
      matrix
    });

  } catch (error) {
    console.error('Create requirements error:', error);
    res.status(500).json({
      error: 'Failed to create requirements',
      message: 'Internal server error'
    });
  }
});

// Get all requirement matrices (Admin only)
router.get('/all', authenticateToken, requireRole(['admin']), async (req, res) => {
  try {
    const matrices = await RequirementMatrix.find({ isActive: true })
      .populate('createdBy', 'email')
      .sort({ createdAt: -1 });

    res.json({
      matrices,
      count: matrices.length
    });

  } catch (error) {
    console.error('Get all requirements error:', error);
    res.status(500).json({
      error: 'Failed to get requirements',
      message: 'Internal server error'
    });
  }
});

// Delete requirement matrix (Admin only)
router.delete('/matrix/:id', authenticateToken, requireRole(['admin']), async (req, res) => {
  try {
    const { id } = req.params;

    const matrix = await RequirementMatrix.findById(id);
    if (!matrix) {
      return res.status(404).json({
        error: 'Matrix not found',
        message: 'Requirement matrix does not exist'
      });
    }

    matrix.isActive = false;
    await matrix.save();

    res.json({
      message: 'Requirement matrix deleted successfully'
    });

  } catch (error) {
    console.error('Delete requirements error:', error);
    res.status(500).json({
      error: 'Failed to delete requirements',
      message: 'Internal server error'
    });
  }
});

// Evaluate candidate against requirements
router.post('/evaluate', authenticateToken, async (req, res) => {
  try {
    const { jobTitle, city, candidateData } = req.body;

    if (!jobTitle || !city || !candidateData) {
      return res.status(400).json({
        error: 'Missing parameters',
        message: 'Job title, city, and candidate data are required'
      });
    }

    // Get requirement matrix
    const matrix = await RequirementMatrix.findOne({
      jobTitle: jobTitle.toLowerCase(),
      city: city,
      isActive: true
    });

    if (!matrix) {
      return res.status(404).json({
        error: 'Requirements not found',
        message: 'No requirement matrix found for this job and city'
      });
    }

    // Calculate score based on requirements
    let score = 0;
    let maxScore = 0;
    const details = [];

    // Experience scoring
    maxScore += matrix.scoring.experienceWeight;
    const experienceScore = calculateExperienceScore(candidateData.experienceMonths, matrix.requirements.minExperienceMonths);
    score += experienceScore;
    details.push({
      category: 'Experience',
      score: experienceScore,
      maxScore: matrix.scoring.experienceWeight,
      details: `${candidateData.experienceMonths} months vs ${matrix.requirements.minExperienceMonths} required`
    });

    // Certification scoring
    maxScore += matrix.scoring.certificationWeight;
    const certificationScore = calculateCertificationScore(candidateData.certifications, matrix.requirements.requiredCertifications, matrix.requirements.preferredCertifications);
    score += certificationScore;
    details.push({
      category: 'Certifications',
      score: certificationScore,
      maxScore: matrix.scoring.certificationWeight,
      details: `Required: ${matrix.requirements.requiredCertifications.join(', ')}, Preferred: ${matrix.requirements.preferredCertifications.join(', ')}`
    });

    // Language scoring
    maxScore += matrix.scoring.languageWeight;
    const languageScore = calculateLanguageScore(candidateData.languages, matrix.requirements.requiredLanguages, matrix.requirements.preferredLanguages);
    score += languageScore;
    details.push({
      category: 'Languages',
      score: languageScore,
      maxScore: matrix.scoring.languageWeight,
      details: `Required: ${matrix.requirements.requiredLanguages.join(', ')}, Preferred: ${matrix.requirements.preferredLanguages.join(', ')}`
    });

    // Education scoring
    maxScore += matrix.scoring.educationWeight;
    const educationScore = calculateEducationScore(candidateData.educationLevel, matrix.requirements.minEducationLevel);
    score += educationScore;
    details.push({
      category: 'Education',
      score: educationScore,
      maxScore: matrix.scoring.educationWeight,
      details: `${candidateData.educationLevel} vs ${matrix.requirements.minEducationLevel} required`
    });

    // ICU experience scoring
    maxScore += matrix.scoring.icuExperienceWeight;
    const icuScore = calculateIcuScore(candidateData.icuExposure, matrix.requirements.icuExperienceRequired);
    score += icuScore;
    details.push({
      category: 'ICU Experience',
      score: icuScore,
      maxScore: matrix.scoring.icuExperienceWeight,
      details: `ICU experience: ${candidateData.icuExposure ? 'Yes' : 'No'}`
    });

    const percentage = (score / maxScore) * 100;
    let result = 'fail';
    
    if (percentage >= matrix.thresholds.passScore) {
      result = 'pass';
    } else if (percentage >= matrix.thresholds.cautionScore) {
      result = 'caution';
    }

    res.json({
      result,
      score: Math.round(percentage),
      details,
      requirements: matrix.requirements,
      thresholds: matrix.thresholds
    });

  } catch (error) {
    console.error('Evaluate requirements error:', error);
    res.status(500).json({
      error: 'Failed to evaluate requirements',
      message: 'Internal server error'
    });
  }
});

// Helper functions for scoring
function calculateExperienceScore(experienceMonths, minRequired) {
  if (experienceMonths >= minRequired * 2) return 30;
  if (experienceMonths >= minRequired * 1.5) return 25;
  if (experienceMonths >= minRequired) return 20;
  if (experienceMonths >= minRequired * 0.5) return 10;
  return 0;
}

function calculateCertificationScore(candidateCerts, requiredCerts, preferredCerts) {
  let score = 0;
  const candidateCertSet = new Set(candidateCerts.map(c => c.toLowerCase()));
  
  // Required certifications (mandatory)
  const requiredCount = requiredCerts.filter(cert => 
    candidateCertSet.has(cert.toLowerCase())
  ).length;
  
  if (requiredCount === requiredCerts.length) {
    score += 15; // All required certifications
  } else if (requiredCount > 0) {
    score += 10; // Some required certifications
  }
  
  // Preferred certifications (bonus)
  const preferredCount = preferredCerts.filter(cert => 
    candidateCertSet.has(cert.toLowerCase())
  ).length;
  
  score += Math.min(preferredCount * 2, 5); // Max 5 points for preferred
  
  return score;
}

function calculateLanguageScore(candidateLanguages, requiredLanguages, preferredLanguages) {
  let score = 0;
  const candidateLangSet = new Set(candidateLanguages.map(l => l.toLowerCase()));
  
  // Required languages (mandatory)
  const requiredCount = requiredLanguages.filter(lang => 
    candidateLangSet.has(lang.toLowerCase())
  ).length;
  
  if (requiredCount === requiredLanguages.length) {
    score += 10; // All required languages
  } else if (requiredCount > 0) {
    score += 5; // Some required languages
  }
  
  // Preferred languages (bonus)
  const preferredCount = preferredLanguages.filter(lang => 
    candidateLangSet.has(lang.toLowerCase())
  ).length;
  
  score += Math.min(preferredCount * 2, 5); // Max 5 points for preferred
  
  return score;
}

function calculateEducationScore(candidateEducation, minRequired) {
  const educationLevels = {
    'High School': 1,
    'Diploma': 2,
    'Bachelor\'s Degree': 3,
    'Master\'s Degree': 4,
    'PhD': 5
  };
  
  const candidateLevel = educationLevels[candidateEducation] || 0;
  const requiredLevel = educationLevels[minRequired] || 0;
  
  if (candidateLevel >= requiredLevel) return 15;
  if (candidateLevel >= requiredLevel - 1) return 10;
  if (candidateLevel >= requiredLevel - 2) return 5;
  return 0;
}

function calculateIcuScore(hasIcuExperience, icuRequired) {
  if (icuRequired && !hasIcuExperience) return 0;
  if (hasIcuExperience) return 20;
  return 10; // Partial score if not required but has experience
}

module.exports = router;
