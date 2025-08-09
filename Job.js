const mongoose = require('mongoose');

const jobSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
    trim: true
  },
  company: {
    name: {
      type: String,
      required: true
    },
    logo: String,
    website: String,
    size: {
      type: String,
      enum: ['startup', 'small', 'medium', 'large', 'enterprise']
    },
    industry: String,
    location: {
      city: String,
      state: String,
      country: String,
      isRemote: {
        type: Boolean,
        default: false
      }
    }
  },
  type: {
    type: String,
    enum: ['internship', 'full-time', 'part-time', 'contract', 'freelance'],
    required: true
  },
  description: {
    type: String,
    required: true
  },
  requirements: {
    skills: [{
      name: String,
      level: {
        type: String,
        enum: ['novice', 'beginner', 'intermediate', 'advanced', 'expert']
      },
      mandatory: {
        type: Boolean,
        default: false
      }
    }],
    experience: {
      min: Number,
      max: Number,
      unit: {
        type: String,
        enum: ['months', 'years'],
        default: 'years'
      }
    },
    education: {
      level: {
        type: String,
        enum: ['high-school', 'diploma', 'bachelors', 'masters', 'phd', 'not-required']
      },
      field: String
    },
    certifications: [String],
    languages: [String]
  },
  salary: {
    min: Number,
    max: Number,
    currency: {
      type: String,
      default: 'USD'
    },
    period: {
      type: String,
      enum: ['hourly', 'monthly', 'yearly'],
      default: 'yearly'
    }
  },
  benefits: [String],
  applicationProcess: {
    steps: [{
      name: String,
      description: String,
      order: Number
    }],
    deadline: Date,
    applicationUrl: String,
    contactEmail: String
  },
  cybersecurityRequirements: {
    backgroundCheck: {
      type: Boolean,
      default: false
    },
    securityClearance: {
      level: {
        type: String,
        enum: ['none', 'confidential', 'secret', 'top-secret']
      },
      required: {
        type: Boolean,
        default: false
      }
    },
    cybersecuritySkills: [{
      skill: String,
      importance: {
        type: String,
        enum: ['nice-to-have', 'preferred', 'required']
      }
    }]
  },
  skillMatchingAlgorithm: {
    minimumMatchPercentage: {
      type: Number,
      default: 60
    },
    weightedSkills: [{
      skill: String,
      weight: {
        type: Number,
        default: 1
      }
    }]
  },
  status: {
    type: String,
    enum: ['draft', 'active', 'paused', 'filled', 'expired'],
    default: 'active'
  },
  postedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  applications: [{
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    appliedAt: {
      type: Date,
      default: Date.now
    },
    status: {
      type: String,
      enum: ['pending', 'reviewing', 'interview', 'rejected', 'accepted'],
      default: 'pending'
    },
    matchPercentage: Number,
    coverLetter: String,
    resume: String,
    portfolio: String
  }],
  analytics: {
    views: {
      type: Number,
      default: 0
    },
    applications: {
      type: Number,
      default: 0
    },
    matches: {
      type: Number,
      default: 0
    }
  },
  tags: [String],
  featured: {
    type: Boolean,
    default: false
  },
  expiresAt: Date
}, {
  timestamps: true
});

// Application schema for detailed tracking
const applicationSchema = new mongoose.Schema({
  jobId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Job',
    required: true
  },
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  status: {
    type: String,
    enum: ['pending', 'reviewing', 'interview-scheduled', 'interview-completed', 'rejected', 'accepted', 'withdrawn'],
    default: 'pending'
  },
  matchScore: {
    overall: Number,
    skillMatch: Number,
    experienceMatch: Number,
    educationMatch: Number
  },
  documents: {
    resume: {
      filename: String,
      url: String,
      uploadedAt: Date
    },
    coverLetter: String,
    portfolio: {
      url: String,
      description: String
    },
    additionalDocuments: [{
      name: String,
      filename: String,
      url: String,
      uploadedAt: Date
    }]
  },
  screening: {
    questionnaire: [{
      question: String,
      answer: String
    }],
    assessments: [{
      type: String,
      score: Number,
      completedAt: Date
    }]
  },
  interview: {
    scheduled: [{
      type: {
        type: String,
        enum: ['phone', 'video', 'in-person', 'technical']
      },
      scheduledAt: Date,
      duration: Number,
      interviewer: String,
      notes: String,
      rating: Number
    }]
  },
  feedback: {
    recruiter: String,
    interviewer: String,
    rating: Number,
    notes: String
  },
  timeline: [{
    event: String,
    timestamp: {
      type: Date,
      default: Date.now
    },
    details: String
  }]
}, {
  timestamps: true
});

// Internship tracking schema
const internshipSchema = new mongoose.Schema({
  studentId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  jobId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Job',
    required: true
  },
  startDate: Date,
  endDate: Date,
  duration: Number, // weeks
  stipend: {
    amount: Number,
    currency: String,
    period: String
  },
  mentor: {
    name: String,
    email: String,
    role: String
  },
  projects: [{
    title: String,
    description: String,
    technologies: [String],
    completed: {
      type: Boolean,
      default: false
    },
    completedAt: Date
  }],
  evaluations: [{
    period: String,
    rating: Number,
    feedback: String,
    skills: [{
      skill: String,
      rating: Number
    }],
    evaluatedBy: String,
    evaluatedAt: {
      type: Date,
      default: Date.now
    }
  }],
  certificate: {
    issued: {
      type: Boolean,
      default: false
    },
    certificateId: String,
    issuedAt: Date
  },
  status: {
    type: String,
    enum: ['upcoming', 'active', 'completed', 'terminated'],
    default: 'upcoming'
  }
}, {
  timestamps: true
});

// Indexes for performance
jobSchema.index({ 'company.location.city': 1 });
jobSchema.index({ type: 1, status: 1 });
jobSchema.index({ 'requirements.skills.name': 1 });
jobSchema.index({ createdAt: -1 });
jobSchema.index({ featured: 1, createdAt: -1 });

applicationSchema.index({ userId: 1, status: 1 });
applicationSchema.index({ jobId: 1, status: 1 });
applicationSchema.index({ 'matchScore.overall': -1 });

internshipSchema.index({ studentId: 1, status: 1 });
internshipSchema.index({ startDate: 1, endDate: 1 });

// Static method to calculate skill match percentage
jobSchema.statics.calculateSkillMatch = function(userSkills, jobRequirements) {
  if (!jobRequirements.skills || jobRequirements.skills.length === 0) return 0;
  
  let totalWeight = 0;
  let matchedWeight = 0;
  
  jobRequirements.skills.forEach(reqSkill => {
    const weight = reqSkill.mandatory ? 2 : 1;
    totalWeight += weight;
    
    const userSkill = userSkills.find(skill => 
      skill.name.toLowerCase() === reqSkill.name.toLowerCase()
    );
    
    if (userSkill) {
      const levelMap = { novice: 1, beginner: 2, intermediate: 3, advanced: 4, expert: 5 };
      const userLevel = levelMap[userSkill.level] || 1;
      const reqLevel = levelMap[reqSkill.level] || 1;
      
      if (userLevel >= reqLevel) {
        matchedWeight += weight;
      } else {
        // Partial match for close levels
        matchedWeight += weight * (userLevel / reqLevel);
      }
    }
  });
  
  return totalWeight > 0 ? Math.round((matchedWeight / totalWeight) * 100) : 0;
};

module.exports = {
  Job: mongoose.model('Job', jobSchema),
  Application: mongoose.model('Application', applicationSchema),
  Internship: mongoose.model('Internship', internshipSchema)
};
