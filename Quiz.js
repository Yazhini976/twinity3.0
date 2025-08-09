const mongoose = require('mongoose');

const questionSchema = new mongoose.Schema({
  type: {
    type: String,
    enum: ['multiple-choice', 'coding', 'true-false', 'drag-drop', 'fill-blank'],
    required: true
  },
  question: {
    type: String,
    required: true
  },
  options: [{
    text: String,
    isCorrect: Boolean
  }],
  codeSnippet: String,
  expectedOutput: String,
  explanation: String,
  difficulty: {
    type: String,
    enum: ['beginner', 'intermediate', 'advanced', 'expert'],
    default: 'beginner'
  },
  points: {
    type: Number,
    default: 1
  },
  tags: [String],
  timeLimit: {
    type: Number,
    default: 60 // seconds
  }
});

const quizSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true
  },
  description: String,
  category: {
    type: String,
    enum: ['programming', 'design', 'business', 'marketing', 'data', 'cybersecurity', 'ai', 'blockchain', 'devops'],
    required: true
  },
  subcategory: String,
  technology: {
    type: String,
    enum: ['javascript', 'python', 'react', 'nodejs', 'java', 'cpp', 'go', 'rust', 'solidity', 'docker', 'kubernetes', 'aws', 'azure', 'gcp']
  },
  difficulty: {
    type: String,
    enum: ['beginner', 'intermediate', 'advanced', 'expert'],
    required: true
  },
  questions: [questionSchema],
  totalPoints: {
    type: Number,
    default: 0
  },
  timeLimit: {
    type: Number,
    default: 1800 // 30 minutes
  },
  passingScore: {
    type: Number,
    default: 70 // percentage
  },
  isActive: {
    type: Boolean,
    default: true
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  tags: [String],
  prerequisites: [String],
  certification: {
    isAvailable: {
      type: Boolean,
      default: false
    },
    name: String,
    validityDays: {
      type: Number,
      default: 365
    }
  },
  analytics: {
    totalAttempts: {
      type: Number,
      default: 0
    },
    averageScore: {
      type: Number,
      default: 0
    },
    passRate: {
      type: Number,
      default: 0
    }
  }
}, {
  timestamps: true
});

// Quiz attempt schema for tracking individual attempts
const quizAttemptSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  quizId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Quiz',
    required: true
  },
  answers: [{
    questionId: mongoose.Schema.Types.ObjectId,
    answer: mongoose.Schema.Types.Mixed,
    isCorrect: Boolean,
    pointsEarned: Number,
    timeSpent: Number // seconds
  }],
  score: {
    type: Number,
    required: true
  },
  percentage: {
    type: Number,
    required: true
  },
  passed: {
    type: Boolean,
    required: true
  },
  totalTimeSpent: {
    type: Number,
    required: true
  },
  startedAt: {
    type: Date,
    required: true
  },
  completedAt: {
    type: Date,
    required: true
  },
  ipAddress: String,
  userAgent: String,
  certificate: {
    issued: {
      type: Boolean,
      default: false
    },
    certificateId: String,
    issuedAt: Date,
    expiresAt: Date
  }
}, {
  timestamps: true
});

// Skill assessment result schema
const skillAssessmentSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  skill: {
    type: String,
    required: true
  },
  category: {
    type: String,
    required: true
  },
  overallScore: {
    type: Number,
    required: true
  },
  skillLevel: {
    type: String,
    enum: ['novice', 'beginner', 'intermediate', 'advanced', 'expert'],
    required: true
  },
  quizAttempts: [{
    quizId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Quiz'
    },
    attemptId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'QuizAttempt'
    },
    score: Number,
    weight: {
      type: Number,
      default: 1
    }
  }],
  strengths: [String],
  weaknesses: [String],
  recommendations: [String],
  nextMilestone: {
    skill: String,
    requiredScore: Number,
    estimatedTime: String
  },
  badges: [{
    name: String,
    icon: String,
    earnedAt: {
      type: Date,
      default: Date.now
    }
  }],
  lastAssessment: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

// Pre-save middleware to calculate total points
quizSchema.pre('save', function(next) {
  this.totalPoints = this.questions.reduce((total, question) => total + question.points, 0);
  next();
});

// Index for better performance
quizSchema.index({ category: 1, difficulty: 1 });
quizSchema.index({ technology: 1 });
quizSchema.index({ isActive: 1 });

quizAttemptSchema.index({ userId: 1, quizId: 1 });
quizAttemptSchema.index({ userId: 1, completedAt: -1 });

skillAssessmentSchema.index({ userId: 1, skill: 1 });
skillAssessmentSchema.index({ userId: 1, overallScore: -1 });

// Static method to get skill level based on score
skillAssessmentSchema.statics.getSkillLevel = function(score) {
  if (score >= 90) return 'expert';
  if (score >= 75) return 'advanced';
  if (score >= 60) return 'intermediate';
  if (score >= 40) return 'beginner';
  return 'novice';
};

module.exports = {
  Quiz: mongoose.model('Quiz', quizSchema),
  QuizAttempt: mongoose.model('QuizAttempt', quizAttemptSchema),
  SkillAssessment: mongoose.model('SkillAssessment', skillAssessmentSchema)
};
