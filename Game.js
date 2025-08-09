const mongoose = require('mongoose');

const gameSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true
  },
  type: {
    type: String,
    enum: ['code-challenge', 'puzzle', 'quiz', 'simulation', 'team-battle', 'hackathon-prep', 'debugging', 'algorithm-race'],
    required: true
  },
  category: {
    type: String,
    enum: ['programming', 'cybersecurity', 'ai-ml', 'blockchain', 'data-science', 'web-dev', 'mobile-dev', 'devops'],
    required: true
  },
  difficulty: {
    type: String,
    enum: ['beginner', 'intermediate', 'advanced', 'expert'],
    required: true
  },
  description: String,
  instructions: String,
  
  // Game Configuration
  config: {
    timeLimit: Number, // seconds
    maxPlayers: {
      type: Number,
      default: 1
    },
    minPlayers: {
      type: Number,
      default: 1
    },
    allowTeams: {
      type: Boolean,
      default: false
    },
    skillsRequired: [String],
    prerequisites: [String]
  },

  // Game Content
  content: {
    // For coding challenges
    problem: {
      title: String,
      description: String,
      examples: [{
        input: String,
        output: String,
        explanation: String
      }],
      constraints: [String],
      hints: [String],
      difficulty: String
    },
    
    // For coding challenges - test cases
    testCases: [{
      input: String,
      expectedOutput: String,
      isHidden: {
        type: Boolean,
        default: false
      },
      points: {
        type: Number,
        default: 1
      }
    }],
    
    // For puzzles and simulations
    scenario: {
      setup: String,
      objective: String,
      resources: [String],
      constraints: [String]
    },
    
    // Interactive elements
    interactive: {
      type: String,
      enum: ['code-editor', 'drag-drop', 'multiple-choice', 'simulation', 'canvas'],
      config: mongoose.Schema.Types.Mixed
    }
  },

  // Scoring and Rewards
  scoring: {
    maxPoints: {
      type: Number,
      default: 100
    },
    passingScore: {
      type: Number,
      default: 60
    },
    bonusPoints: {
      timeBonus: Boolean,
      efficiencyBonus: Boolean,
      creativityBonus: Boolean
    },
    penalties: {
      timeLimit: Number,
      wrongAnswer: Number,
      hint: Number
    }
  },

  rewards: {
    badges: [{
      name: String,
      icon: String,
      condition: String
    }],
    experience: {
      type: Number,
      default: 10
    },
    coins: {
      type: Number,
      default: 5
    },
    unlocks: [String] // Other games or features
  },

  // Multiplayer features
  multiplayer: {
    enabled: {
      type: Boolean,
      default: false
    },
    mode: {
      type: String,
      enum: ['competitive', 'collaborative', 'race', 'tournament']
    },
    teamSize: {
      min: Number,
      max: Number
    },
    communication: {
      chat: Boolean,
      voice: Boolean,
      screen: Boolean
    }
  },

  // Analytics and Metadata
  analytics: {
    totalPlays: {
      type: Number,
      default: 0
    },
    totalPlayers: {
      type: Number,
      default: 0
    },
    averageScore: {
      type: Number,
      default: 0
    },
    averageTime: {
      type: Number,
      default: 0
    },
    completionRate: {
      type: Number,
      default: 0
    },
    difficulty_rating: {
      type: Number,
      default: 0
    }
  },

  isActive: {
    type: Boolean,
    default: true
  },
  
  featured: {
    type: Boolean,
    default: false
  },

  tags: [String],
  
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }
}, {
  timestamps: true
});

// Game session schema for tracking individual play sessions
const gameSessionSchema = new mongoose.Schema({
  gameId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Game',
    required: true
  },
  players: [{
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    username: String,
    role: {
      type: String,
      enum: ['player', 'leader', 'observer'],
      default: 'player'
    },
    joinedAt: {
      type: Date,
      default: Date.now
    }
  }],
  
  teamId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Team'
  },

  status: {
    type: String,
    enum: ['waiting', 'in-progress', 'completed', 'abandoned'],
    default: 'waiting'
  },

  // Game state
  gameState: {
    currentLevel: {
      type: Number,
      default: 1
    },
    progress: {
      type: Number,
      default: 0
    },
    data: mongoose.Schema.Types.Mixed, // Flexible storage for game-specific data
    moves: [mongoose.Schema.Types.Mixed],
    checkpoints: [mongoose.Schema.Types.Mixed]
  },

  // Results
  results: [{
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    score: Number,
    rank: Number,
    timeSpent: Number,
    solution: String,
    feedback: String,
    achievements: [String]
  }],

  // Session metadata
  startedAt: Date,
  completedAt: Date,
  totalDuration: Number, // seconds
  
  // For code challenges
  submissions: [{
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    code: String,
    language: String,
    submittedAt: {
      type: Date,
      default: Date.now
    },
    result: {
      status: {
        type: String,
        enum: ['pending', 'running', 'success', 'error', 'timeout']
      },
      score: Number,
      testsPassed: Number,
      totalTests: Number,
      output: String,
      error: String,
      executionTime: Number,
      memoryUsed: Number
    }
  }],

  // Chat and communication
  chat: [{
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    message: String,
    timestamp: {
      type: Date,
      default: Date.now
    },
    type: {
      type: String,
      enum: ['chat', 'system', 'hint'],
      default: 'chat'
    }
  }],

  // Replay data
  replay: {
    enabled: {
      type: Boolean,
      default: true
    },
    data: [mongoose.Schema.Types.Mixed],
    keyFrames: [mongoose.Schema.Types.Mixed]
  }
}, {
  timestamps: true
});

// Leaderboard schema
const leaderboardSchema = new mongoose.Schema({
  gameId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Game',
    required: true
  },
  period: {
    type: String,
    enum: ['daily', 'weekly', 'monthly', 'all-time'],
    default: 'all-time'
  },
  entries: [{
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    username: String,
    score: Number,
    rank: Number,
    timeSpent: Number,
    sessionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'GameSession'
    },
    achievedAt: Date
  }],
  lastUpdated: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

// Tournament schema for competitive gaming
const tournamentSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true
  },
  description: String,
  gameIds: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Game'
  }],
  
  format: {
    type: String,
    enum: ['elimination', 'round-robin', 'ladder', 'battle-royale'],
    default: 'elimination'
  },
  
  schedule: {
    registrationStart: Date,
    registrationEnd: Date,
    tournamentStart: Date,
    tournamentEnd: Date
  },
  
  participants: [{
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    teamId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Team'
    },
    registeredAt: {
      type: Date,
      default: Date.now
    },
    status: {
      type: String,
      enum: ['registered', 'confirmed', 'eliminated', 'winner'],
      default: 'registered'
    }
  }],
  
  prizes: [{
    rank: Number,
    reward: String,
    value: Number
  }],
  
  rules: [String],
  
  status: {
    type: String,
    enum: ['upcoming', 'registration', 'in-progress', 'completed', 'cancelled'],
    default: 'upcoming'
  },
  
  results: {
    brackets: mongoose.Schema.Types.Mixed,
    winners: [{
      rank: Number,
      userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
      },
      teamId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Team'
      },
      score: Number
    }]
  }
}, {
  timestamps: true
});

// Indexes for performance
gameSchema.index({ type: 1, category: 1, difficulty: 1 });
gameSchema.index({ isActive: 1, featured: 1 });
gameSchema.index({ 'analytics.totalPlays': -1 });

gameSessionSchema.index({ 'players.userId': 1, createdAt: -1 });
gameSessionSchema.index({ gameId: 1, status: 1 });
gameSessionSchema.index({ teamId: 1, createdAt: -1 });

leaderboardSchema.index({ gameId: 1, period: 1 });
leaderboardSchema.index({ 'entries.userId': 1 });

tournamentSchema.index({ status: 1, 'schedule.tournamentStart': 1 });
tournamentSchema.index({ 'participants.userId': 1 });

// Static methods
gameSchema.statics.getPopularGames = function(limit = 10) {
  return this.find({ isActive: true })
    .sort({ 'analytics.totalPlays': -1, featured: -1 })
    .limit(limit);
};

gameSchema.statics.getGamesBySkillLevel = function(userSkills) {
  // Simple recommendation based on user skills
  const skillCategories = userSkills.map(skill => skill.category);
  return this.find({
    isActive: true,
    category: { $in: skillCategories }
  }).sort({ 'analytics.averageScore': -1 });
};

// Instance methods
gameSessionSchema.methods.addPlayer = function(userId, username, role = 'player') {
  if (this.players.length >= this.gameId.config.maxPlayers) {
    throw new Error('Game session is full');
  }
  
  this.players.push({ userId, username, role });
  return this.save();
};

gameSessionSchema.methods.submitSolution = function(userId, code, language) {
  const submission = {
    userId,
    code,
    language,
    submittedAt: new Date(),
    result: { status: 'pending' }
  };
  
  this.submissions.push(submission);
  return this.save();
};

gameSessionSchema.methods.updateGameState = function(newState) {
  this.gameState = { ...this.gameState, ...newState };
  return this.save();
};

module.exports = {
  Game: mongoose.model('Game', gameSchema),
  GameSession: mongoose.model('GameSession', gameSessionSchema),
  Leaderboard: mongoose.model('Leaderboard', leaderboardSchema),
  Tournament: mongoose.model('Tournament', tournamentSchema)
};