import Batch from '../models/Batch.js'
import TrialBooking from '../models/TrialBooking.js'
import User from '../models/User.js'
import asyncHandler from '../utils/asyncHandler.js'
import AppError from '../utils/appError.js'
import { createPaginationMeta, getPagination } from '../utils/pagination.js'
import { generateTemporaryPassword } from '../utils/password.js'
import { serializeTrialBooking, serializeUser } from '../utils/serializers.js'
import { validate } from '../utils/validation.js'
import {
  convertTrialSchema,
  createTrialSchema,
  updateTrialSchema,
} from '../validation/portalSchemas.js'

export const createTrialBooking = asyncHandler(async (request, response) => {
  const payload = validate(createTrialSchema, request.body)

  const trial = await TrialBooking.create({
    ...payload,
    email: payload.email.toLowerCase(),
  })

  response.status(201).json({
    success: true,
    message: 'Your free trial request has been received.',
    trial: serializeTrialBooking(trial),
  })
})

export const getTrials = asyncHandler(async (request, response) => {
  const { page, limit, skip } = getPagination(request.query)
  const query = {}

  if (request.query.status) {
    query.status = request.query.status
  }

  const [trials, total] = await Promise.all([
    TrialBooking.find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    TrialBooking.countDocuments(query),
  ])

  response.json({
    success: true,
    trials: trials.map(serializeTrialBooking),
    pagination: createPaginationMeta(total, page, limit),
  })
})

export const updateTrialStatus = asyncHandler(async (request, response) => {
  const payload = validate(updateTrialSchema, request.body)

  const trial = await TrialBooking.findByIdAndUpdate(
    request.params.id,
    { status: payload.status },
    { new: true },
  )

  if (!trial) {
    throw new AppError('The requested trial booking could not be found.', 404)
  }

  response.json({
    success: true,
    trial: serializeTrialBooking(trial),
  })
})

export const convertTrialToStudent = asyncHandler(async (request, response) => {
  const payload = validate(convertTrialSchema, request.body)
  const trial = await TrialBooking.findById(request.params.id)

  if (!trial) {
    throw new AppError('The requested trial booking could not be found.', 404)
  }

  if (trial.status === 'converted') {
    throw new AppError('This trial booking has already been converted.', 400)
  }

  const existingUser = await User.findOne({ email: trial.email })

  if (existingUser) {
    throw new AppError('A user account already exists for this email address.', 409)
  }

  let batch = null

  if (payload.batchId) {
    batch = await Batch.findById(payload.batchId)

    if (!batch) {
      throw new AppError('The selected batch could not be found.', 404)
    }
  }

  const temporaryPassword = payload.password || generateTemporaryPassword()
  const assignedInstructorId = payload.assignedInstructor || batch?.instructorId || null

  const student = await User.create({
    name: trial.name,
    email: trial.email,
    password: temporaryPassword,
    role: 'student',
    batchId: batch?._id || null,
    assignedInstructor: assignedInstructorId,
    location: trial.country,
    phone: trial.phone,
    level: 'Beginner',
    feedback: 'Welcome to Abha. Your instructor feedback will appear here after the first review cycle.',
    mustChangePassword: !payload.password,
  })

  if (batch && !batch.studentIds.some((studentId) => studentId.toString() === student._id.toString())) {
    batch.studentIds.push(student._id)
    await batch.save()
  }

  trial.status = 'converted'
  await trial.save()

  await student.populate('assignedInstructor', 'name email role')

  response.status(201).json({
    success: true,
    student: serializeUser(student),
    temporaryPassword: payload.password ? null : temporaryPassword,
  })
})
