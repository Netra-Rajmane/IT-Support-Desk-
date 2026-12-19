const mongoose = require('mongoose');
const Counter = require('./Counter');
const { CATEGORIES, PRIORITIES, STATUSES } = require('../utils/constants');

const photoSchema = new mongoose.Schema(
  {
    filename: { type: String, required: true },
    url: { type: String, required: true },
    uploadedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    uploadedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const problemSchema = new mongoose.Schema(
  {
    problemId: {
      type: String,
      unique: true,
      index: true,
    },
    title: {
      type: String,
      required: [true, 'Problem title is required.'],
      trim: true,
      minlength: [5, 'Title must be at least 5 characters long.'],
      maxlength: [120, 'Title cannot exceed 120 characters.'],
    },
    category: {
      type: String,
      required: [true, 'Category is required.'],
      enum: {
        values: CATEGORIES,
        message: `Category must be one of: ${CATEGORIES.join(', ')}.`,
      },
    },
    description: {
      type: String,
      required: [true, 'Description is required.'],
      trim: true,
      minlength: [10, 'Description must be at least 10 characters long.'],
      maxlength: [2000, 'Description cannot exceed 2000 characters.'],
    },
    priority: {
      type: String,
      enum: {
        values: PRIORITIES,
        message: `Priority must be one of: ${PRIORITIES.join(', ')}.`,
      },
      default: 'Unassigned',
    },
    status: {
      type: String,
      enum: {
        values: STATUSES,
        message: `Status must be one of: ${STATUSES.join(', ')}.`,
      },
      default: 'Pending',
    },
    reportedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Reported by user is required.'],
    },
    resolutionNotes: {
      type: String,
      trim: true,
      maxlength: [2000, 'Resolution notes cannot exceed 2000 characters.'],
      default: '',
    },
    beforePhoto: {
      type: photoSchema,
      default: null,
    },
    afterPhoto: {
      type: photoSchema,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

problemSchema.pre('save', async function assignProblemId(next) {
  if (this.problemId) {
    return next();
  }

  try {
    const counter = await Counter.findByIdAndUpdate(
      { _id: 'problemId' },
      { $inc: { seq: 1 } },
      { new: true, upsert: true }
    );
    this.problemId = `PRB-${1000 + counter.seq}`;
    return next();
  } catch (error) {
    return next(error);
  }
});

problemSchema.set('toJSON', {
  transform: (_doc, ret) => {
    delete ret.__v;
    return ret;
  },
});

problemSchema.index({ createdAt: -1 });
problemSchema.index({ reportedBy: 1, createdAt: -1 });
problemSchema.index({ status: 1, category: 1, priority: 1 });

module.exports = mongoose.model('Problem', problemSchema);
