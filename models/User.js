import mongoose from 'mongoose'
import bcrypt from 'bcrypt'
import { USER_ROLES } from '../utils/constants.js'

const creditsSchema = new mongoose.Schema(
  {
    totalCredits: {
      type: Number,
      default: 0,
      min: 0,
    },
    usedCredits: {
      type: Number,
      default: 0,
      min: 0,
    },
    remainingCredits: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  {
    _id: false,
  },
)

const userSchema = new mongoose.Schema(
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
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    password: {
      type: String,
      required: true,
      minlength: 8,
      select: false,
    },
    role: {
      type: String,
      enum: USER_ROLES,
      default: 'student',
      index: true,
    },
    credits: {
      type: creditsSchema,
      default: () => ({
        totalCredits: 0,
        usedCredits: 0,
        remainingCredits: 0,
      }),
    },
    level: {
      type: String,
      default: 'Beginner',
      trim: true,
    },
    batchId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Batch',
      default: null,
    },
    assignedInstructor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    location: {
      type: String,
      default: '',
      trim: true,
    },
    phone: {
      type: String,
      default: '',
      trim: true,
    },
    expertise: {
      type: String,
      default: '',
      trim: true,
    },
    feedback: {
      type: String,
      default: '',
      trim: true,
    },
    mustChangePassword: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  },
)

userSchema.index({ role: 1, email: 1 })

userSchema.pre('save', async function hashPassword(next) {
  if (!this.isModified('password')) {
    next()
    return
  }

  this.password = await bcrypt.hash(this.password, 12)
  next()
})

userSchema.methods.comparePassword = function comparePassword(candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password)
}

export default mongoose.model('User', userSchema)
