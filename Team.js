const mongoose = require('mongoose');

const teamSchema = new mongoose.Schema({
  // Basic Info
  name: {
    type: String,
    required: true,
    trim: true,
    maxlength: 50
  },
  slug: {
    type: String,
    required: true,
    unique: true
  },
  description: {
    type: String,
    maxlength: 500
  },
  
  // Team Type & Purpose
  type: {
    type: String,
    enum: ['hackathon', 'project', 'study', 'research', 'startup', 'open-source'],
    required: true
  },
  purpose: {
    type: String,
    enum: ['learning', 'competition', 'product-development', 'research', 'networking'],
    required: true
  },
  
  // Team Details
  maxMembers: {
    type: Number,
    default: 5,
    min: 2,
    max: 20
  },
  currentMembers: {
    type: Number,
    default: 0
  },
  isPublic: {
    type: Boolean,
    default: true
  },
  isRecruiting: {
    type: Boolean,
    default: true
  },
  
  // Team Avatar & Branding
  avatar: String,
  banner: String,
  color: {
    type: String,
    default: '#5a66d1'
  },
  
  // Skills & Requirements
  requiredSkills: [{
    name: String,
    level: {
      type: String,
      enum: ['beginner', 'intermediate', 'advanced', 'expert'],
      default: 'intermediate'
    },
    priority: {
      type: String,
      enum: ['required', 'preferred', 'nice-to-have'],
      default: 'preferred'
    }
  }],
  
  // Team Members
  members: [{
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    role: {
      type: String,
      enum: ['leader', 'co-leader', 'member', 'mentor', 'advisor'],
      default: 'member'
    },
    skills: [String],
    joinedAt: {
      type: Date,
      default: Date.now
    },
    contribution: {
      type: Number,
      default: 0
    },
    isActive: {
      type: Boolean,
      default: true
    }
  }],
  
  // Hackathon Specific
  hackathon: {
    name: String,
    organizer: String,
    startDate: Date,
    endDate: Date,
    theme: String,
    prizes: [{
      category: String,
      amount: Number,
      description: String
    }],
    submission: {
      title: String,
      description: String,
      githubUrl: String,
      demoUrl: String,
      videoUrl: String,
      submittedAt: Date
    },
    achievements: [{
      type: String,
      title: String,
      description: String,
      date: Date
    }]
  },
  
  // Project Management
  project: {
    title: String,
    description: String,
    status: {
      type: String,
      enum: ['planning', 'development', 'testing', 'deployed', 'maintenance'],
      default: 'planning'
    },
    technologies: [String],
    githubUrl: String,
    liveUrl: String,
    milestones: [{
      title: String,
      description: String,
      dueDate: Date,
      completed: {
        type: Boolean,
        default: false
      },
      completedAt: Date
    }],
    tasks: [{
      title: String,
      description: String,
      assignedTo: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
      },
      priority: {
        type: String,
        enum: ['low', 'medium', 'high', 'urgent'],
        default: 'medium'
      },
      status: {
        type: String,
        enum: ['todo', 'in-progress', 'review', 'completed'],
        default: 'todo'
      },
      dueDate: Date,
      completedAt: Date
    }]
  },
  
  // Communication & Collaboration
  communication: {
    discordUrl: String,
    slackUrl: String,
    zoomUrl: String,
    meetingSchedule: String,
    timezone: {
      type: String,
      default: 'UTC'
    }
  },
  
  // Analytics & Performance
  analytics: {
    totalMeetings: {
      type: Number,
      default: 0
    },
    totalTasks: {
      type: Number,
      default: 0
    },
    completedTasks: {
      type: Number,
      default: 0
    },
    averageContribution: {
      type: Number,
      default: 0
    },
    teamScore: {
      type: Number,
      default: 0
    }
  },
  
  // Settings & Preferences
  settings: {
    allowPublicJoin: {
      type: Boolean,
      default: false
    },
    requireApproval: {
      type: Boolean,
      default: true
    },
    autoArchive: {
      type: Boolean,
      default: false
    },
    notifications: {
      email: {
        type: Boolean,
        default: true
      },
      push: {
        type: Boolean,
        default: true
      }
    }
  },
  
  // Status
  status: {
    type: String,
    enum: ['active', 'inactive', 'archived', 'completed'],
    default: 'active'
  }
}, {
  timestamps: true
});

// Indexes
teamSchema.index({ type: 1, purpose: 1 });
teamSchema.index({ 'requiredSkills.name': 1 });
teamSchema.index({ status: 1, isRecruiting: 1 });
teamSchema.index({ slug: 1 });

// Virtual for team leader
teamSchema.virtual('leader').get(function() {
  return this.members.find(member => member.role === 'leader');
});

// Virtual for active members
teamSchema.virtual('activeMembers').get(function() {
  return this.members.filter(member => member.isActive);
});

// Virtual for completion rate
teamSchema.virtual('completionRate').get(function() {
  if (this.analytics.totalTasks === 0) return 0;
  return (this.analytics.completedTasks / this.analytics.totalTasks) * 100;
});

// Method to add member
teamSchema.methods.addMember = function(userId, role = 'member', skills = []) {
  const existingMember = this.members.find(m => m.userId.toString() === userId.toString());
  if (existingMember) {
    throw new Error('User is already a member of this team');
  }
  
  if (this.currentMembers >= this.maxMembers) {
    throw new Error('Team is at maximum capacity');
  }
  
  this.members.push({
    userId,
    role,
    skills,
    joinedAt: new Date()
  });
  
  this.currentMembers = this.members.length;
  return this.save();
};

// Method to remove member
teamSchema.methods.removeMember = function(userId) {
  const memberIndex = this.members.findIndex(m => m.userId.toString() === userId.toString());
  if (memberIndex === -1) {
    throw new Error('User is not a member of this team');
  }
  
  this.members.splice(memberIndex, 1);
  this.currentMembers = this.members.length;
  return this.save();
};

// Method to update member role
teamSchema.methods.updateMemberRole = function(userId, newRole) {
  const member = this.members.find(m => m.userId.toString() === userId.toString());
  if (!member) {
    throw new Error('User is not a member of this team');
  }
  
  member.role = newRole;
  return this.save();
};

// Method to add task
teamSchema.methods.addTask = function(task) {
  this.project.tasks.push({
    ...task,
    status: 'todo',
    createdAt: new Date()
  });
  
  this.analytics.totalTasks += 1;
  return this.save();
};

// Method to complete task
teamSchema.methods.completeTask = function(taskId) {
  const task = this.project.tasks.id(taskId);
  if (!task) {
    throw new Error('Task not found');
  }
  
  task.status = 'completed';
  task.completedAt = new Date();
  
  this.analytics.completedTasks += 1;
  return this.save();
};

// Method to update team score
teamSchema.methods.updateScore = function(points) {
  this.analytics.teamScore += points;
  return this.save();
};

// Static method to find teams by skills
teamSchema.statics.findBySkills = function(skills) {
  return this.find({
    'requiredSkills.name': { $in: skills },
    status: 'active',
    isRecruiting: true
  }).populate('members.userId', 'username firstName lastName avatar');
};

// Static method to find hackathon teams
teamSchema.statics.findHackathonTeams = function() {
  return this.find({
    type: 'hackathon',
    status: 'active'
  }).populate('members.userId', 'username firstName lastName avatar');
};

module.exports = mongoose.model('Team', teamSchema); 