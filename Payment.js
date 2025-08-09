const mongoose = require('mongoose');

const paymentSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  stripePaymentIntentId: {
    type: String,
    required: true,
    unique: true
  },
  stripeCustomerId: String,
  amount: {
    type: Number,
    required: true
  },
  currency: {
    type: String,
    default: 'usd'
  },
  status: {
    type: String,
    enum: ['pending', 'succeeded', 'failed', 'canceled', 'refunded'],
    required: true
  },
  plan: {
    type: String,
    enum: ['basic', 'premium', 'enterprise'],
    required: true
  },
  billingCycle: {
    type: String,
    enum: ['monthly', 'yearly'],
    required: true
  },
  features: [{
    name: String,
    description: String,
    included: Boolean
  }],
  metadata: {
    paymentMethod: String,
    promoCode: String,
    discount: Number,
    tax: Number,
    originalAmount: Number
  },
  subscription: {
    stripeSubscriptionId: String,
    currentPeriodStart: Date,
    currentPeriodEnd: Date,
    cancelAtPeriodEnd: Boolean,
    trialEnd: Date
  },
  invoice: {
    stripeInvoiceId: String,
    invoiceUrl: String,
    pdfUrl: String
  },
  refund: {
    stripeRefundId: String,
    amount: Number,
    reason: String,
    refundedAt: Date
  }
}, {
  timestamps: true
});

const subscriptionPlanSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    unique: true
  },
  displayName: String,
  description: String,
  price: {
    monthly: Number,
    yearly: Number
  },
  stripePriceIds: {
    monthly: String,
    yearly: String
  },
  features: [{
    name: {
      type: String,
      required: true
    },
    description: String,
    limit: Number, // -1 for unlimited
    included: {
      type: Boolean,
      default: true
    }
  }],
  limits: {
    aiChatMessages: {
      type: Number,
      default: -1 // -1 for unlimited
    },
    demoMessages: {
      type: Number,
      default: 5
    },
    gameAccess: [String],
    skillAssessments: {
      type: Number,
      default: -1
    },
    teamSize: {
      type: Number,
      default: 5
    },
    jobApplications: {
      type: Number,
      default: -1
    },
    cybersecurityScans: {
      type: Number,
      default: 0
    },
    prioritySupport: {
      type: Boolean,
      default: false
    },
    advancedAnalytics: {
      type: Boolean,
      default: false
    },
    apiAccess: {
      type: Boolean,
      default: false
    }
  },
  popular: {
    type: Boolean,
    default: false
  },
  isActive: {
    type: Boolean,
    default: true
  },
  order: {
    type: Number,
    default: 0
  }
}, {
  timestamps: true
});

const promoCodeSchema = new mongoose.Schema({
  code: {
    type: String,
    required: true,
    unique: true,
    uppercase: true
  },
  description: String,
  type: {
    type: String,
    enum: ['percentage', 'fixed'],
    required: true
  },
  value: {
    type: Number,
    required: true
  },
  applicablePlans: [{
    type: String,
    enum: ['basic', 'premium', 'enterprise']
  }],
  minimumAmount: Number,
  maximumDiscount: Number,
  usageLimit: {
    total: Number,
    perUser: {
      type: Number,
      default: 1
    }
  },
  usageCount: {
    type: Number,
    default: 0
  },
  validFrom: {
    type: Date,
    default: Date.now
  },
  validUntil: Date,
  isActive: {
    type: Boolean,
    default: true
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  usedBy: [{
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    usedAt: {
      type: Date,
      default: Date.now
    },
    paymentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Payment'
    }
  }]
}, {
  timestamps: true
});

const billingHistorySchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  paymentId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Payment'
  },
  type: {
    type: String,
    enum: ['payment', 'refund', 'subscription-start', 'subscription-cancel', 'trial-start', 'trial-end'],
    required: true
  },
  amount: Number,
  description: String,
  metadata: mongoose.Schema.Types.Mixed
}, {
  timestamps: true
});

// Indexes for performance
paymentSchema.index({ userId: 1, createdAt: -1 });
paymentSchema.index({ stripePaymentIntentId: 1 });
paymentSchema.index({ status: 1, createdAt: -1 });
paymentSchema.index({ plan: 1, billingCycle: 1 });

subscriptionPlanSchema.index({ name: 1 });
subscriptionPlanSchema.index({ isActive: 1, order: 1 });

promoCodeSchema.index({ code: 1 });
promoCodeSchema.index({ isActive: 1, validFrom: 1, validUntil: 1 });

billingHistorySchema.index({ userId: 1, createdAt: -1 });
billingHistorySchema.index({ type: 1, createdAt: -1 });

// Static method to get active plans
subscriptionPlanSchema.statics.getActivePlans = function() {
  return this.find({ isActive: true }).sort({ order: 1 });
};

// Static method to validate promo code
promoCodeSchema.statics.validateCode = async function(code, userId, planName, amount) {
  const promo = await this.findOne({
    code: code.toUpperCase(),
    isActive: true,
    validFrom: { $lte: new Date() },
    $or: [
      { validUntil: { $gte: new Date() } },
      { validUntil: null }
    ]
  });

  if (!promo) {
    return { valid: false, error: 'Invalid or expired promo code' };
  }

  // Check if applicable to plan
  if (promo.applicablePlans.length > 0 && !promo.applicablePlans.includes(planName)) {
    return { valid: false, error: 'Promo code not applicable to this plan' };
  }

  // Check minimum amount
  if (promo.minimumAmount && amount < promo.minimumAmount) {
    return { valid: false, error: `Minimum amount of $${promo.minimumAmount} required` };
  }

  // Check usage limits
  if (promo.usageLimit.total && promo.usageCount >= promo.usageLimit.total) {
    return { valid: false, error: 'Promo code usage limit exceeded' };
  }

  // Check per-user limit
  const userUsage = promo.usedBy.filter(usage => usage.userId.toString() === userId.toString());
  if (userUsage.length >= promo.usageLimit.perUser) {
    return { valid: false, error: 'You have already used this promo code' };
  }

  // Calculate discount
  let discount = 0;
  if (promo.type === 'percentage') {
    discount = (amount * promo.value) / 100;
  } else {
    discount = promo.value;
  }

  // Apply maximum discount limit
  if (promo.maximumDiscount && discount > promo.maximumDiscount) {
    discount = promo.maximumDiscount;
  }

  return {
    valid: true,
    promo,
    discount: Math.min(discount, amount)
  };
};

// Method to apply promo code
promoCodeSchema.methods.applyCode = function(userId, paymentId) {
  this.usageCount += 1;
  this.usedBy.push({
    userId,
    paymentId,
    usedAt: new Date()
  });
  return this.save();
};

// Method to calculate subscription features
subscriptionPlanSchema.methods.hasFeature = function(featureName) {
  const feature = this.features.find(f => f.name === featureName);
  return feature ? feature.included : false;
};

// Method to check usage limits
subscriptionPlanSchema.methods.checkLimit = function(limitName, currentUsage) {
  const limit = this.limits[limitName];
  if (limit === -1) return { allowed: true, unlimited: true };
  return { allowed: currentUsage < limit, remaining: limit - currentUsage, limit };
};

module.exports = {
  Payment: mongoose.model('Payment', paymentSchema),
  SubscriptionPlan: mongoose.model('SubscriptionPlan', subscriptionPlanSchema),
  PromoCode: mongoose.model('PromoCode', promoCodeSchema),
  BillingHistory: mongoose.model('BillingHistory', billingHistorySchema)
};
