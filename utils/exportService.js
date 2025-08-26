const fs = require('fs');
const path = require('path');

// Convert profile data to CSV format
const convertToCSV = (profiles) => {
  if (!profiles || profiles.length === 0) {
    return '';
  }

  // Define CSV headers
  const headers = [
    'ID',
    'Full Name',
    'Email',
    'Phone',
    'Base City',
    'Job Title',
    'Application Status',
    'Submission Date',
    'Created Date',
    'Personal Info Completed',
    'Identity Verified',
    'Professional Background Completed',
    'Health Assessment Completed',
    'References Completed',
    'Documents Uploaded',
    'Profile Submitted',
    'Prescreen Result'
  ];

  // Convert profiles to CSV rows
  const rows = profiles.map(profile => [
    profile._id,
    `"${profile.fullName || ''}"`,
    profile.email || '',
    profile.phone || '',
    `"${profile.baseCity || ''}"`,
    `"${profile.jobTitle || ''}"`,
    profile.applicationStatus || 'draft',
    profile.submissionDate ? new Date(profile.submissionDate).toISOString().split('T')[0] : '',
    profile.createdAt ? new Date(profile.createdAt).toISOString().split('T')[0] : '',
    profile.personalInfoCompleted ? 'Yes' : 'No',
    profile.identityVerified ? 'Yes' : 'No',
    profile.professionalBackgroundCompleted ? 'Yes' : 'No',
    profile.healthAssessmentCompleted ? 'Yes' : 'No',
    profile.referencesCompleted ? 'Yes' : 'No',
    profile.documentsUploaded ? 'Yes' : 'No',
    profile.profileSubmitted ? 'Yes' : 'No',
    profile.prescreenResult || ''
  ]);

  // Combine headers and rows
  const csvContent = [headers.join(','), ...rows.map(row => row.join(','))].join('\n');
  
  return csvContent;
};

// Generate detailed CSV with all profile information
const generateDetailedCSV = (profiles) => {
  if (!profiles || profiles.length === 0) {
    return '';
  }

  const headers = [
    'ID',
    'Full Name',
    'Email',
    'Phone',
    'Base City',
    'Job Title',
    'Application Status',
    'Submission Date',
    'Created Date',
    'Date of Birth',
    'Gender',
    'Address Street',
    'Address City',
    'Address State',
    'Address ZipCode',
    'Address Country',
    'Emergency Contacts Count',
    'Identity Documents Count',
    'Experience Count',
    'Education Count',
    'Certifications Count',
    'References Count',
    'Documents Count',
    'Notes Count'
  ];

  const rows = profiles.map(profile => [
    profile._id,
    `"${profile.fullName || ''}"`,
    profile.email || '',
    profile.phone || '',
    `"${profile.baseCity || ''}"`,
    `"${profile.jobTitle || ''}"`,
    profile.applicationStatus || 'draft',
    profile.submissionDate ? new Date(profile.submissionDate).toISOString().split('T')[0] : '',
    profile.createdAt ? new Date(profile.createdAt).toISOString().split('T')[0] : '',
    profile.dateOfBirth ? new Date(profile.dateOfBirth).toISOString().split('T')[0] : '',
    profile.gender || '',
    `"${profile.address?.street || ''}"`,
    `"${profile.address?.city || ''}"`,
    `"${profile.address?.state || ''}"`,
    profile.address?.zipCode || '',
    `"${profile.address?.country || ''}"`,
    profile.emergencyContacts?.length || 0,
    profile.identityDocuments?.length || 0,
    profile.experience?.length || 0,
    profile.education?.length || 0,
    profile.certifications?.length || 0,
    profile.references?.length || 0,
    profile.documents?.length || 0,
    profile.notes?.length || 0
  ]);

  const csvContent = [headers.join(','), ...rows.map(row => row.join(','))].join('\n');
  return csvContent;
};

// Generate statistics CSV
const generateStatsCSV = (stats) => {
  const headers = ['Metric', 'Value'];
  
  const rows = [
    ['Total Profiles', stats.totalProfiles],
    ['Submitted Profiles', stats.submittedProfiles],
    ['Approved Profiles', stats.approvedProfiles],
    ['Pending Review', stats.pendingReview],
    ['Rejected Profiles', stats.rejectedProfiles],
    ['New This Week', stats.newThisWeek],
    ['Completion Rate (%)', stats.completionRate]
  ];

  const csvContent = [headers.join(','), ...rows.map(row => row.join(','))].join('\n');
  return csvContent;
};

// Create export file and return file path
const createExportFile = (data, filename, type = 'csv') => {
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const exportDir = path.join(__dirname, '../exports');
  
  // Create exports directory if it doesn't exist
  if (!fs.existsSync(exportDir)) {
    fs.mkdirSync(exportDir, { recursive: true });
  }
  
  const filePath = path.join(exportDir, `${filename}_${timestamp}.${type}`);
  
  fs.writeFileSync(filePath, data, 'utf8');
  
  return filePath;
};

// Clean up old export files (older than 24 hours)
const cleanupOldExports = () => {
  const exportDir = path.join(__dirname, '../exports');
  
  if (!fs.existsSync(exportDir)) {
    return;
  }
  
  const files = fs.readdirSync(exportDir);
  const now = new Date();
  const oneDayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);
  
  files.forEach(file => {
    const filePath = path.join(exportDir, file);
    const stats = fs.statSync(filePath);
    
    if (stats.mtime < oneDayAgo) {
      fs.unlinkSync(filePath);
      console.log(`Cleaned up old export file: ${file}`);
    }
  });
};

module.exports = {
  convertToCSV,
  generateDetailedCSV,
  generateStatsCSV,
  createExportFile,
  cleanupOldExports
};
