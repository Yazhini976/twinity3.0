const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  // Basic Info
  username: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    minlength: 3,
    maxlength: 30
  },
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true
  },
  password: {
    type: String,
    required: true,
    minlength: 6
  },
  firstName: {
    type: String,
    required: true,
    trim: true
  },
  lastName: {
    type: String,
    required: true,
    trim: true
  },
  
  // Profile
  avatar: {
    type: String,
    default: null
  },
  bio: {
    type: String,
    maxlength: 500
  },
  location: String,
  website: String,
  github: String,
  linkedin: String,
  
  // Authentication & Security
  isEmailVerified: {
    type: Boolean,
    default: false
  },
  emailVerificationToken: String,
  emailVerificationExpires: Date,
  passwordResetToken: String,
  passwordResetExpires: Date,
  twoFactorSecret: String,
  twoFactorEnabled: {
    type: Boolean,
    default: false
  },
  loginAttempts: {
    type: Number,
    default: 0
  },
  lockUntil: Date,
  
  // Subscription & Payments
  subscription: {
    plan: {
      type: String,
      enum: ['free', 'basic', 'premium', 'enterprise'],
      default: 'free'
    },
    stripeCustomerId: String,
    stripeSubscriptionId: String,
    currentPeriodStart: Date,
    currentPeriodEnd: Date,
    cancelAtPeriodEnd: {
      type: Boolean,
      default: false
    }
  },
  
  // Skills & Assessment
  skills: [{
    name: String,
    level: {
      type: Number,
      min: 1,
      max: 10,
      default: 1
    },
    category: {
      type: String,
      enum: ['programming', 'design', 'business', 'marketing', 'data', 'cybersecurity', 'ai', 'other']
    },
    lastAssessed: Date,
    score: {
      type: Number,
      min: 0,
      max: 100,
      default: 0
    }
  }],
  
  // Gaming & Achievements
  gamingProfile: {
    totalScore: {
      type: Number,
      default: 0
    },
    gamesPlayed: {
      type: Number,
      default: 0
    },
    achievements: [{
      id: String,
      name: String,
      description: String,
      unlockedAt: {
        type: Date,
        default: Date.now
      }
    }],
    badges: [{
      id: String,
      name: String,
      icon: String,
      earnedAt: {
        type: Date,
        default: Date.now
      }
    }]
  },
  
  // Learning Progress
  learningProgress: {
    coursesCompleted: {
      type: Number,
      default: 0
    },
    totalHoursLearned: {
      type: Number,
      default: 0
    },
    certificates: [{
      name: String,
      issuer: String,
      issuedAt: Date,
      certificateUrl: String
    }]
  },
  
  // Team & Collaboration
  teams: [{
    teamId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Team'
    },
    role: {
      type: String,
      enum: ['leader', 'member', 'mentor'],
      default: 'member'
    },
    joinedAt: {
      type: Date,
      default: Date.now
    }
  }],
  
  // Preferences
  preferences: {
    theme: {
      type: String,
      enum: ['light', 'dark', 'auto'],
      default: 'auto'
    },
    notifications: {
      email: {
        type: Boolean,
        default: true
      },
      push: {
        type: Boolean,
        default: true
      },
      sms: {
        type: Boolean,
        default: false
      }
    },
    privacy: {
      profileVisibility: {
        type: String,
        enum: ['public', 'private', 'friends'],
        default: 'public'
      },
      showSkills: {
        type: Boolean,
        default: true
      },
      showProgress: {
        type: Boolean,
        default: true
      }
    }
  },
  
  // Analytics
  analytics: {
    lastActive: {
      type: Date,
      default: Date.now
    },
    totalSessions: {
      type: Number,
      default: 0
    },
    averageSessionDuration: {
      type: Number,
      default: 0
    },
    favoriteFeatures: [String]
  }
}, {
  timestamps: true
});

// Indexes for performance
userSchema.index({ email: 1 });
userSchema.index({ username: 1 });
userSchema.index({ 'subscription.plan': 1 });
userSchema.index({ 'gamingProfile.totalScore': -1 });
userSchema.index({ 'learningProgress.totalHoursLearned': -1 });

// Virtual for full name
userSchema.virtual('fullName').get(function() {
  return `${this.firstName} ${this.lastName}`;
});

// Virtual for isLocked
userSchema.virtual('isLocked').get(function() {
  return !!(this.lockUntil && this.lockUntil > Date.now());
});

// Pre-save middleware to hash password
userSchema.pre('save', async function(next) {
  if (!this.isModified('password')) return next();
  
  try {
    const salt = await bcrypt.genSalt(12);
    this.password = await bcrypt.hash(this.password, salt);
    next();
  } catch (error) {
    next(error);
  }
});

// Method to compare password
userSchema.methods.comparePassword = async function(candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

// Method to increment login attempts
userSchema.methods.incLoginAttempts = function() {
  if (this.lockUntil && this.lockUntil < Date.now()) {
    return this.updateOne({
      $unset: { lockUntil: 1 },
      $set: { loginAttempts: 1 }
    });
  }
  
  const updates = { $inc: { loginAttempts: 1 } };
  if (this.loginAttempts + 1 >= 5 && !this.isLocked) {
    updates.$set = { lockUntil: Date.now() + 2 * 60 * 60 * 1000 }; // 2 hours
  }
  
  return this.updateOne(updates);
};

// Method to reset login attempts
userSchema.methods.resetLoginAttempts = function() {
  return this.updateOne({
    $unset: { loginAttempts: 1, lockUntil: 1 },
    $set: { loginAttempts: 0 }
  });
};

// Method to get skill level
userSchema.methods.getSkillLevel = function(skillName) {
  const skill = this.skills.find(s => s.name.toLowerCase() === skillName.toLowerCase());
  return skill ? skill.level : 0;
};

// Method to update skill
userSchema.methods.updateSkill = function(skillName, level, score) {
  const skillIndex = this.skills.findIndex(s => s.name.toLowerCase() === skillName.toLowerCase());
  
  if (skillIndex >= 0) {
    this.skills[skillIndex].level = level;
    this.skills[skillIndex].score = score;
    this.skills[skillIndex].lastAssessed = new Date();
  } else {
    this.skills.push({
      name: skillName,
      level: level,
      score: score,
      lastAssessed: new Date()
    });
  }
  
  return this.save();
};

// Method to add achievement
userSchema.methods.addAchievement = function(achievement) {
  const exists = this.gamingProfile.achievements.some(a => a.id === achievement.id);
  if (!exists) {
    this.gamingProfile.achievements.push(achievement);
    return this.save();
  }
  return Promise.resolve(this);
};

// Method to check subscription access
userSchema.methods.hasAccess = function(feature) {
  const featureAccess = {
    'ai-chat': ['basic', 'premium', 'enterprise'],
    'advanced-games': ['premium', 'enterprise'],
    'team-collaboration': ['basic', 'premium', 'enterprise'],
    'certificates': ['premium', 'enterprise'],
    'mentorship': ['premium', 'enterprise'],
    'cybersecurity-tools': ['enterprise']
  };
  
  const allowedPlans = featureAccess[feature] || [];
  return allowedPlans.includes(this.subscription.plan);
};

module.exports = mongoose.model('User', userSchema); 