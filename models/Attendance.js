import mongoose from 'mongoose'
import { ATTENDANCE_STATUSES } from '../utils/constants.js'

const attendanceSchema = new mongoose.Schema(
  {
    studentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    classId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Class',
      required: true,
      index: true,
    },
    status: {
      type: String,
      enum: ATTENDANCE_STATUSES,
      default: 'scheduled',
      index: true,
    },
    creditApplied: {
      type: Boolean,
      default: false,
    },
    linkedAttendanceId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Attendance',
      default: null,
    },
    rescheduledToClassId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Class',
      default: null,
    },
    lastMarkedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    lastMarkedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  },
)

attendanceSchema.index({ studentId: 1, classId: 1 }, { unique: true })
attendanceSchema.index({ studentId: 1, status: 1 })

export default mongoose.model('Attendance', attendanceSchema)
