import mongoose from 'mongoose'
import { CLASS_STATUSES } from '../utils/constants.js'

const classSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 160,
    },
    date: {
      type: Date,
      required: true,
    },
    time: {
      type: String,
      required: true,
      trim: true,
    },
    startsAt: {
      type: Date,
      required: true,
      index: true,
    },
    batchId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Batch',
      default: null,
    },
    instructorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    studentIds: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      },
    ],
    meetingLink: {
      type: String,
      default: '',
      trim: true,
    },
    status: {
      type: String,
      enum: CLASS_STATUSES,
      default: 'scheduled',
      index: true,
    },
    rescheduledFromClassId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Class',
      default: null,
    },
  },
  {
    timestamps: true,
  },
)

classSchema.index({ instructorId: 1, startsAt: 1 })
classSchema.index({ studentIds: 1, startsAt: 1 })

export default mongoose.model('Class', classSchema)
