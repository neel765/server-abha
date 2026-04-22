import mongoose from 'mongoose'
import { ANNOUNCEMENT_AUDIENCES } from '../utils/constants.js'

const announcementSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 160,
    },
    message: {
      type: String,
      required: true,
      trim: true,
      maxlength: 2000,
    },
    audience: {
      type: String,
      enum: ANNOUNCEMENT_AUDIENCES,
      default: 'all',
      index: true,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
  },
  {
    timestamps: true,
  },
)

export default mongoose.model('Announcement', announcementSchema)
