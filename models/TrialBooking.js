import mongoose from 'mongoose'
import { TRIAL_STATUSES } from '../utils/constants.js'

const trialBookingSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    email: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      index: true,
    },
    phone: {
      type: String,
      default: '',
      trim: true,
    },
    country: {
      type: String,
      default: '',
      trim: true,
    },
    age: {
      type: String,
      default: '',
      trim: true,
    },
    experienceLevel: {
      type: String,
      default: '',
      trim: true,
    },
    preferredClassTime: {
      type: String,
      default: '',
      trim: true,
    },
    message: {
      type: String,
      default: '',
      trim: true,
    },
    status: {
      type: String,
      enum: TRIAL_STATUSES,
      default: 'pending',
      index: true,
    },
  },
  {
    timestamps: true,
  },
)

export default mongoose.model('TrialBooking', trialBookingSchema)
