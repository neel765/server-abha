import Announcement from '../models/Announcement.js'
import asyncHandler from '../utils/asyncHandler.js'
import {
  createPaginationMeta,
  getPagination,
} from '../utils/pagination.js'
import { serializeAnnouncement } from '../utils/serializers.js'
import { validate } from '../utils/validation.js'
import { createAnnouncementSchema } from '../validation/portalSchemas.js'

function getVisibleAudiences(role) {
  if (role === 'student') {
    return ['all', 'students']
  }

  if (role === 'instructor') {
    return ['all', 'instructors']
  }

  return ['all', 'admins']
}

export const createAnnouncement = asyncHandler(async (request, response) => {
  const payload = validate(createAnnouncementSchema, request.body)

  const announcement = await Announcement.create({
    ...payload,
    createdBy: request.user._id,
  })

  response.status(201).json({
    success: true,
    announcement: serializeAnnouncement(announcement),
  })
})

export const getAnnouncements = asyncHandler(async (request, response) => {
  const { page, limit, skip } = getPagination(request.query)
  const query = {
    audience: {
      $in: getVisibleAudiences(request.user.role),
    },
  }

  const [announcements, total] = await Promise.all([
    Announcement.find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Announcement.countDocuments(query),
  ])

  response.json({
    success: true,
    announcements: announcements.map(serializeAnnouncement),
    pagination: createPaginationMeta(total, page, limit),
  })
})
