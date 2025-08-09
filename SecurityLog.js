const mongoose = require('mongoose');

const securityLogSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  event: {
    type: String,
    required: true,
    enum: [
      'USER_REGISTERED',
      'USER_LOGIN_SUCCESS',
      'USER_LOGIN_FAILED',
      'USER_LOGOUT',
      'PASSWORD_RESET_REQUESTED',
      'PASSWORD_RESET_COMPLETED',
      'EMAIL_VERIFIED',
      'TWO_FACTOR_ENABLED',
      'TWO_FACTOR_DISABLED',
      'ACCOUNT_LOCKED',
      'ACCOUNT_UNLOCKED',
      'SUSPICIOUS_ACTIVITY',
      'MALWARE_DETECTED',
      'SQL_INJECTION_ATTEMPT',
      'XSS_ATTEMPT',
      'BRUTE_FORCE_ATTEMPT',
      'UNAUTHORIZED_ACCESS_ATTEMPT',
      'DATA_BREACH_ATTEMPT',
      'PRIVILEGE_ESCALATION_ATTEMPT',
      'SESSION_HIJACK_ATTEMPT',
      'CSRF_ATTEMPT',
      'API_ABUSE',
      'RATE_LIMIT_EXCEEDED',
      'ADMIN_ACCESS',
      'DATA_EXPORT',
      'SECURITY_SCAN',
      'VULNERABILITY_DETECTED',
      'CYBERSECURITY_ASSESSMENT_FAILED',
      'SECURITY_POLICY_VIOLATION'
    ]
  },
  severity: {
    type: String,
    enum: ['low', 'medium', 'high', 'critical'],
    default: 'medium'
  },
  ipAddress: {
    type: String,
    required: true
  },
  userAgent: String,
  geolocation: {
    country: String,
    region: String,
    city: String,
    coordinates: {
      lat: Number,
      lng: Number
    }
  },
  details: {
    type: mongoose.Schema.Types.Mixed,
    default: {}
  },
  riskScore: {
    type: Number,
    min: 0,
    max: 100,
    default: 0
  },
  blocked: {
    type: Boolean,
    default: false
  },
  investigated: {
    type: Boolean,
    default: false
  },
  investigatedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  investigatedAt: Date,
  resolution: String,
  timestamp: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

// Cybersecurity assessment schema
const cybersecurityAssessmentSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  assessmentType: {
    type: String,
    enum: ['vulnerability-scan', 'penetration-test', 'security-audit', 'compliance-check'],
    required: true
  },
  results: {
    overallScore: {
      type: Number,
      min: 0,
      max: 100
    },
    vulnerabilities: [{
      type: String,
      severity: {
        type: String,
        enum: ['low', 'medium', 'high', 'critical']
      },
      description: String,
      recommendation: String,
      cve: String, // Common Vulnerabilities and Exposures ID
      cvss: Number // Common Vulnerability Scoring System
    }],
    strengths: [String],
    recommendations: [String],
    complianceStatus: {
      gdpr: Boolean,
      hipaa: Boolean,
      sox: Boolean,
      iso27001: Boolean
    }
  },
  scanDetails: {
    portsScanned: [Number],
    servicesDetected: [String],
    operatingSystem: String,
    webTechnologies: [String],
    ssl: {
      certificate: Boolean,
      grade: String,
      expires: Date
    }
  },
  remediation: [{
    vulnerability: String,
    status: {
      type: String,
      enum: ['pending', 'in-progress', 'completed', 'accepted-risk'],
      default: 'pending'
    },
    assignedTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    deadline: Date,
    notes: String
  }],
  assessor: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  automated: {
    type: Boolean,
    default: true
  },
  tools: [String], // Tools used for assessment
  report: {
    generated: {
      type: Boolean,
      default: false
    },
    url: String,
    generatedAt: Date
  }
}, {
  timestamps: true
});

// Security incident schema
const securityIncidentSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true
  },
  description: {
    type: String,
    required: true
  },
  severity: {
    type: String,
    enum: ['low', 'medium', 'high', 'critical'],
    required: true
  },
  category: {
    type: String,
    enum: ['data-breach', 'malware', 'phishing', 'unauthorized-access', 'dos-attack', 'insider-threat', 'other'],
    required: true
  },
  affectedUsers: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }],
  affectedSystems: [String],
  timeline: [{
    event: String,
    timestamp: {
      type: Date,
      default: Date.now
    },
    details: String
  }],
  status: {
    type: String,
    enum: ['open', 'investigating', 'contained', 'resolved', 'closed'],
    default: 'open'
  },
  assignedTo: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  investigation: {
    findings: String,
    rootCause: String,
    evidenceCollected: [String],
    forensicData: String
  },
  response: {
    actions: [String],
    containment: String,
    recovery: String,
    lessons: String
  },
  impactAssessment: {
    dataCompromised: Boolean,
    recordsAffected: Number,
    financialImpact: Number,
    reputationImpact: String,
    legalImplications: String
  },
  reportedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  reportedAt: {
    type: Date,
    default: Date.now
  },
  resolvedAt: Date
}, {
  timestamps: true
});

// Indexes for performance and security queries
securityLogSchema.index({ userId: 1, timestamp: -1 });
securityLogSchema.index({ event: 1, timestamp: -1 });
securityLogSchema.index({ ipAddress: 1, timestamp: -1 });
securityLogSchema.index({ severity: 1, timestamp: -1 });
securityLogSchema.index({ riskScore: -1 });
securityLogSchema.index({ timestamp: -1 });

cybersecurityAssessmentSchema.index({ userId: 1, createdAt: -1 });
cybersecurityAssessmentSchema.index({ assessmentType: 1 });
cybersecurityAssessmentSchema.index({ 'results.overallScore': -1 });

securityIncidentSchema.index({ severity: 1, status: 1 });
securityIncidentSchema.index({ category: 1, createdAt: -1 });
securityIncidentSchema.index({ assignedTo: 1, status: 1 });

// Static methods for security analytics
securityLogSchema.statics.getSecurityMetrics = async function(timeframe = '7d') {
  const timeframeDays = parseInt(timeframe.replace('d', ''));
  const startDate = new Date(Date.now() - timeframeDays * 24 * 60 * 60 * 1000);
  
  const pipeline = [
    {
      $match: {
        timestamp: { $gte: startDate }
      }
    },
    {
      $group: {
        _id: '$event',
        count: { $sum: 1 },
        avgRiskScore: { $avg: '$riskScore' }
      }
    },
    {
      $sort: { count: -1 }
    }
  ];
  
  return this.aggregate(pipeline);
};

securityLogSchema.statics.detectAnomalies = async function(userId) {
  const user = await this.find({ userId })
    .sort({ timestamp: -1 })
    .limit(100);
  
  // Simple anomaly detection based on patterns
  const anomalies = [];
  const loginAttempts = user.filter(log => log.event.includes('LOGIN'));
  
  if (loginAttempts.length > 10) {
    anomalies.push({
      type: 'excessive_login_attempts',
      severity: 'medium',
      count: loginAttempts.length
    });
  }
  
  const uniqueIPs = new Set(user.map(log => log.ipAddress));
  if (uniqueIPs.size > 5) {
    anomalies.push({
      type: 'multiple_ip_addresses',
      severity: 'high',
      count: uniqueIPs.size
    });
  }
  
  return anomalies;
};

module.exports = {
  SecurityLog: mongoose.model('SecurityLog', securityLogSchema),
  CybersecurityAssessment: mongoose.model('CybersecurityAssessment', cybersecurityAssessmentSchema),
  SecurityIncident: mongoose.model('SecurityIncident', securityIncidentSchema)
};
