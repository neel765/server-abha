import Batch from '../models/Batch.js'
import User from '../models/User.js'
import asyncHandler from '../utils/asyncHandler.js'
import AppError from '../utils/appError.js'
import { PORTAL_ROUTE_BY_ROLE } from '../utils/constants.js'
import { serializeUser } from '../utils/serializers.js'
import { signToken } from '../utils/token.js'
import { validate } from '../utils/validation.js'
import { loginSchema, signupSchema } from '../validation/portalSchemas.js'

export const login = asyncHandler(async (request, response) => {
  const payload = validate(loginSchema, request.body)

  const user = await User.findOne({ email: payload.email.toLowerCase() })
    .select('+password')
    .populate('assignedInstructor', 'name email role')

  if (!user || !(await user.comparePassword(payload.password))) {
    throw new AppError('The email or password you entered is incorrect.', 401)
  }

  const token = signToken(user._id.toString())

  response.json({
    success: true,
    token,
    redirectTo: PORTAL_ROUTE_BY_ROLE[user.role],
    user: serializeUser(user),
  })
})

export const signup = asyncHandler(async (request, response) => {
  const payload = validate(signupSchema, request.body)

  const existingUser = await User.findOne({ email: payload.email.toLowerCase() })

  if (existingUser) {
    throw new AppError('An account with that email already exists.', 409)
  }

  let batch = null

  if (payload.batchId) {
    batch = await Batch.findById(payload.batchId)

    if (!batch) {
      throw new AppError('The selected batch could not be found.', 404)
    }
  }

  const assignedInstructorId = payload.assignedInstructor || batch?.instructorId || null

  if (assignedInstructorId) {
    const instructor = await User.findById(assignedInstructorId)

    if (!instructor || instructor.role !== 'instructor') {
      throw new AppError('The assigned instructor could not be found.', 400)
    }
  }

  const user = await User.create({
    name: payload.name,
    email: payload.email.toLowerCase(),
    password: payload.password,
    role: 'student',
    level: payload.level || 'Beginner',
    batchId: batch?._id || null,
    assignedInstructor: assignedInstructorId,
    location: payload.location || '',
    phone: payload.phone || '',
    credits: {
      totalCredits: 0,
      usedCredits: 0,
      remainingCredits: 0,
    },
  })

  if (batch && !batch.studentIds.some((studentId) => studentId.toString() === user._id.toString())) {
    batch.studentIds.push(user._id)
    await batch.save()
  }

  await user.populate('assignedInstructor', 'name email role')

  response.status(201).json({
    success: true,
    token: signToken(user._id.toString()),
    redirectTo: PORTAL_ROUTE_BY_ROLE.student,
    user: serializeUser(user),
  })
})

export const getCurrentUser = asyncHandler(async (request, response) => {
  const user = await User.findById(request.user._id)
    .populate('assignedInstructor', 'name email role')

  response.json({
    success: true,
    user: serializeUser(user),
    redirectTo: PORTAL_ROUTE_BY_ROLE[user.role],
  })
})
