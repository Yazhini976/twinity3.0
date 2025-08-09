const mongoose = require('mongoose');

const messageSchema = new mongoose.Schema({
  sender: {
    type: String,
    enum: ['user', 'ai'],
    required: true
  },
  content: {
    type: String,
    required: true
  },
  metadata: {
    tokens: Number,
    model: String,
    processingTime: Number,
    sentiment: {
      type: String,
      enum: ['positive', 'neutral', 'negative']
    },
    intent: String,
    confidence: Number
  },
  timestamp: {
    type: Date,
    default: Date.now
  }
});

const chatSessionSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  mentor: {
    id: {
      type: String,
      required: true
    },
    name: String,
    specialty: String,
    avatar: String
  },
  title: String,
  messages: [messageSchema],
  context: {
    domain: {
      type: String,
      enum: ['react', 'python', 'devops', 'cybersecurity', 'ai-ml', 'blockchain', 'data-science', 'general']
    },
    userSkillLevel: {
      type: String,
      enum: ['novice', 'beginner', 'intermediate', 'advanced', 'expert']
    },
    currentProject: String,
    learningGoals: [String]
  },
  analytics: {
    totalMessages: {
      type: Number,
      default: 0
    },
    totalTokens: {
      type: Number,
      default: 0
    },
    sessionDuration: Number, // minutes
    userSatisfaction: {
      rating: Number,
      feedback: String
    },
    problemsSolved: {
      type: Number,
      default: 0
    },
    topicsDiscussed: [String]
  },
  subscription: {
    plan: String,
    messagesUsed: {
      type: Number,
      default: 0
    },
    messagesLimit: Number,
    resetDate: Date
  },
  status: {
    type: String,
    enum: ['active', 'paused', 'completed', 'archived'],
    default: 'active'
  },
  tags: [String],
  isDemo: {
    type: Boolean,
    default: false
  },
  demoMessagesUsed: {
    type: Number,
    default: 0
  }
}, {
  timestamps: true
});

// AI Mentor configuration schema
const aiMentorSchema = new mongoose.Schema({
  id: {
    type: String,
    unique: true,
    required: true
  },
  name: {
    type: String,
    required: true
  },
  specialty: {
    type: String,
    required: true
  },
  description: String,
  avatar: String,
  expertise: [String],
  personality: {
    tone: {
      type: String,
      enum: ['friendly', 'professional', 'casual', 'encouraging', 'direct']
    },
    style: {
      type: String,
      enum: ['socratic', 'explanatory', 'hands-on', 'theoretical']
    },
    complexity: {
      type: String,
      enum: ['beginner-friendly', 'intermediate', 'advanced']
    }
  },
  capabilities: {
    codeReview: Boolean,
    projectGuidance: Boolean,
    careerAdvice: Boolean,
    technicalExplanations: Boolean,
    debugging: Boolean,
    architectureDesign: Boolean,
    bestPractices: Boolean
  },
  knowledgeBase: {
    frameworks: [String],
    tools: [String],
    concepts: [String],
    resources: [String]
  },
  prompts: {
    systemPrompt: String,
    greetingMessage: String,
    fallbackResponse: String,
    clarificationQuestions: [String]
  },
  analytics: {
    totalSessions: {
      type: Number,
      default: 0
    },
    averageRating: {
      type: Number,
      default: 0
    },
    totalMessages: {
      type: Number,
      default: 0
    },
    problemsSolved: {
      type: Number,
      default: 0
    },
    popularTopics: [{
      topic: String,
      count: Number
    }]
  },
  isActive: {
    type: Boolean,
    default: true
  },
  subscription: {
    required: {
      type: String,
      enum: ['free', 'basic', 'premium', 'enterprise'],
      default: 'free'
    }
  }
}, {
  timestamps: true
});

// Code review schema for mentorship
const codeReviewSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  sessionId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'ChatSession'
  },
  mentorId: String,
  code: {
    language: String,
    content: String,
    filename: String
  },
  review: {
    overallRating: {
      type: Number,
      min: 1,
      max: 10
    },
    issues: [{
      type: {
        type: String,
        enum: ['bug', 'performance', 'security', 'style', 'best-practice', 'optimization']
      },
      severity: {
        type: String,
        enum: ['low', 'medium', 'high', 'critical']
      },
      line: Number,
      description: String,
      suggestion: String,
      resources: [String]
    }],
    strengths: [String],
    improvements: [String],
    learningPoints: [String]
  },
  feedback: {
    helpful: Boolean,
    rating: Number,
    comments: String
  },
  status: {
    type: String,
    enum: ['pending', 'in-progress', 'completed'],
    default: 'pending'
  }
}, {
  timestamps: true
});

// Indexes for performance
chatSessionSchema.index({ userId: 1, createdAt: -1 });
chatSessionSchema.index({ 'mentor.id': 1 });
chatSessionSchema.index({ status: 1, updatedAt: -1 });
chatSessionSchema.index({ isDemo: 1, demoMessagesUsed: 1 });

aiMentorSchema.index({ id: 1 });
aiMentorSchema.index({ specialty: 1, isActive: 1 });
aiMentorSchema.index({ 'subscription.required': 1 });

codeReviewSchema.index({ userId: 1, createdAt: -1 });
codeReviewSchema.index({ mentorId: 1, status: 1 });

// Pre-save middleware to update analytics
chatSessionSchema.pre('save', function(next) {
  if (this.isModified('messages')) {
    this.analytics.totalMessages = this.messages.length;
    this.analytics.totalTokens = this.messages.reduce((total, msg) => 
      total + (msg.metadata?.tokens || 0), 0);
    
    // Extract topics discussed
    const topics = new Set();
    this.messages.forEach(msg => {
      if (msg.metadata?.intent) {
        topics.add(msg.metadata.intent);
      }
    });
    this.analytics.topicsDiscussed = Array.from(topics);
  }
  next();
});

// Static method to get mentor by specialty
aiMentorSchema.statics.findBySpecialty = function(specialty) {
  return this.findOne({ specialty, isActive: true });
};

// Static method to check message limits
chatSessionSchema.statics.checkMessageLimit = function(userId, plan) {
  const limits = {
    free: { demo: 5, monthly: 0 },
    basic: { demo: 10, monthly: 100 },
    premium: { demo: 20, monthly: 500 },
    enterprise: { demo: 50, monthly: -1 } // unlimited
  };
  
  return limits[plan] || limits.free;
};

// Method to add message with analytics
chatSessionSchema.methods.addMessage = function(sender, content, metadata = {}) {
  const message = {
    sender,
    content,
    metadata,
    timestamp: new Date()
  };
  
  this.messages.push(message);
  
  // Update subscription usage
  if (sender === 'user') {
    if (this.isDemo) {
      this.demoMessagesUsed += 1;
    } else {
      this.subscription.messagesUsed += 1;
    }
  }
  
  return this.save();
};

module.exports = {
  ChatSession: mongoose.model('ChatSession', chatSessionSchema),
  AIMentor: mongoose.model('AIMentor', aiMentorSchema),
  CodeReview: mongoose.model('CodeReview', codeReviewSchema)
};
