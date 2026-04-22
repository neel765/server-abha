import Attendance from '../models/Attendance.js'
import Batch from '../models/Batch.js'
import ClassModel from '../models/Class.js'
import CreditTransaction from '../models/CreditTransaction.js'
import User from '../models/User.js'
import asyncHandler from '../utils/asyncHandler.js'
import AppError from '../utils/appError.js'
import { createPaginationMeta, getPagination } from '../utils/pagination.js'
import { generateTemporaryPassword } from '../utils/password.js'
import { serializeUser } from '../utils/serializers.js'
import { validate } from '../utils/validation.js'
import {
  createUserSchema,
  updateUserSchema,
} from '../validation/portalSchemas.js'

async function getInstructorBatchIds(instructorId) {
  return Batch.find({ instructorId }).distinct('_id')
}

async function assertInstructor(instructorId) {
  if (!instructorId) {
    return null
  }

  const instructor = await User.findById(instructorId)

  if (!instructor || instructor.role !== 'instructor') {
    throw new AppError('The selected instructor could not be found.', 400)
  }

  return instructor
}

async function assertBatch(batchId) {
  if (!batchId) {
    return null
  }

  const batch = await Batch.findById(batchId)

  if (!batch) {
    throw new AppError('The selected batch could not be found.', 404)
  }

  return batch
}

function applyAllowedFields(targetUser, payload, fields) {
  fields.forEach((field) => {
    if (field in payload) {
      targetUser[field] = payload[field]
    }
  })
}

export const getUsers = asyncHandler(async (request, response) => {
  const { page, limit, skip } = getPagination(request.query)
  const query = {}

  if (request.query.search) {
    query.$or = [
      { name: { $regex: request.query.search, $options: 'i' } },
      { email: { $regex: request.query.search, $options: 'i' } },
    ]
  }

  if (request.user.role === 'admin') {
    if (request.query.role) {
      query.role = request.query.role
    }
  } else if (request.user.role === 'instructor') {
    const batchIds = await getInstructorBatchIds(request.user._id)

    if (request.query.role && request.query.role !== 'student') {
      query._id = request.user._id
    } else {
      query.role = 'student'
      query.$and = [
        ...(query.$and || []),
        {
          $or: [
            { assignedInstructor: request.user._id },
            { batchId: { $in: batchIds } },
          ],
        },
      ]
    }
  } else {
    query._id = request.user._id
  }

  const [users, total] = await Promise.all([
    User.find(query)
      .populate('assignedInstructor', 'name email role')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    User.countDocuments(query),
  ])

  response.json({
    success: true,
    users: users.map(serializeUser),
    pagination: createPaginationMeta(total, page, limit),
  })
})

export const createUser = asyncHandler(async (request, response) => {
  const payload = validate(createUserSchema, request.body)
  const existingUser = await User.findOne({ email: payload.email.toLowerCase() })

  if (existingUser) {
    throw new AppError('A user with that email already exists.', 409)
  }

  const batch = payload.role === 'student'
    ? await assertBatch(payload.batchId)
    : null

  const assignedInstructor = payload.role === 'student'
    ? await assertInstructor(payload.assignedInstructor || batch?.instructorId || null)
    : null

  const temporaryPassword = payload.password || generateTemporaryPassword()
  const initialCredits = payload.role === 'student' ? payload.initialCredits || 0 : 0

  const user = await User.create({
    name: payload.name,
    email: payload.email.toLowerCase(),
    password: temporaryPassword,
    role: payload.role,
    level: payload.level || (payload.role === 'student' ? 'Beginner' : ''),
    batchId: batch?._id || null,
    assignedInstructor: assignedInstructor?._id || null,
    location: payload.location || '',
    phone: payload.phone || '',
    expertise: payload.expertise || '',
    feedback: payload.feedback || '',
    mustChangePassword: !payload.password,
    credits: {
      totalCredits: initialCredits,
      usedCredits: 0,
      remainingCredits: initialCredits,
    },
  })

  if (batch && !batch.studentIds.some((studentId) => studentId.toString() === user._id.toString())) {
    batch.studentIds.push(user._id)
    await batch.save()
  }

  if (initialCredits > 0) {
    await CreditTransaction.create({
      studentId: user._id,
      amount: initialCredits,
      type: 'purchase',
      reason: 'Initial credits added when the student profile was created.',
      createdBy: request.user._id,
    })
  }

  await user.populate('assignedInstructor', 'name email role')

  response.status(201).json({
    success: true,
    user: serializeUser(user),
    temporaryPassword: payload.password ? null : temporaryPassword,
  })
})

export const updateUser = asyncHandler(async (request, response) => {
  const payload = validate(updateUserSchema, request.body)
  const targetUser = await User.findById(request.params.id)
    .populate('assignedInstructor', 'name email role')

  if (!targetUser) {
    throw new AppError('The requested user could not be found.', 404)
  }

  const isSelf = targetUser._id.toString() === request.user._id.toString()
  const previousBatchId = targetUser.batchId?.toString() || null

  if (payload.role && payload.role !== targetUser.role) {
    throw new AppError('Changing roles on an existing user is not supported.', 400)
  }

  if (request.user.role === 'student' && !isSelf) {
    throw new AppError('Students can only update their own profiles.', 403)
  }

  if (request.user.role === 'instructor') {
    const batchIds = await getInstructorBatchIds(request.user._id)
    const canManageStudent =
      targetUser.role === 'student' &&
      (
        targetUser.assignedInstructor?._id?.toString() === request.user._id.toString() ||
        targetUser.assignedInstructor?.toString?.() === request.user._id.toString() ||
        batchIds.some((batchId) => batchId.toString() === targetUser.batchId?.toString())
      )

    if (!canManageStudent) {
      throw new AppError('You can only update feedback for your assigned students.', 403)
    }

    applyAllowedFields(targetUser, payload, ['feedback', 'level'])
  } else if (request.user.role === 'student') {
    applyAllowedFields(targetUser, payload, ['name', 'email', 'password', 'phone', 'location'])
  } else {
    const nextBatchId = targetUser.role === 'student'
      ? ('batchId' in payload ? payload.batchId : targetUser.batchId)
      : null
    const nextBatch = targetUser.role === 'student'
      ? await assertBatch(nextBatchId)
      : null
    let nextAssignedInstructorId = targetUser.assignedInstructor?._id || targetUser.assignedInstructor || null

    if ('assignedInstructor' in payload) {
      nextAssignedInstructorId = payload.assignedInstructor
    } else if ('batchId' in payload) {
      nextAssignedInstructorId = nextBatch?.instructorId || null
    }

    const nextAssignedInstructor = targetUser.role === 'student'
      ? await assertInstructor(nextAssignedInstructorId)
      : null

    applyAllowedFields(targetUser, payload, [
      'name',
      'email',
      'password',
      'level',
      'location',
      'phone',
      'expertise',
      'feedback',
      'mustChangePassword',
    ])

    if (targetUser.role === 'student') {
      if ('batchId' in payload) {
        targetUser.batchId = nextBatch?._id || null
      }

      if ('assignedInstructor' in payload || 'batchId' in payload) {
        targetUser.assignedInstructor = nextAssignedInstructor?._id || null
      }
    }
  }

  if (payload.email && payload.email.toLowerCase() !== targetUser.email) {
    const existingUser = await User.findOne({
      email: payload.email.toLowerCase(),
      _id: { $ne: targetUser._id },
    })

    if (existingUser) {
      throw new AppError('Another user already uses that email address.', 409)
    }

    targetUser.email = payload.email.toLowerCase()
  }

  await targetUser.save()

  if (targetUser.role === 'student' && request.user.role === 'admin') {
    const nextBatchId = targetUser.batchId?.toString() || null

    if (previousBatchId && previousBatchId !== nextBatchId) {
      await Batch.findByIdAndUpdate(previousBatchId, {
        $pull: { studentIds: targetUser._id },
      })
    }

    if (nextBatchId) {
      await Batch.findByIdAndUpdate(nextBatchId, {
        $addToSet: { studentIds: targetUser._id },
      })
    }
  }

  await targetUser.populate('assignedInstructor', 'name email role')

  response.json({
    success: true,
    user: serializeUser(targetUser),
  })
})

export const deleteUser = asyncHandler(async (request, response) => {
  const user = await User.findById(request.params.id)

  if (!user) {
    throw new AppError('The requested user could not be found.', 404)
  }

  if (user.role === 'admin') {
    const adminCount = await User.countDocuments({ role: 'admin' })

    if (adminCount <= 1) {
      throw new AppError('You cannot remove the last admin account.', 400)
    }
  }

  if (user.role === 'instructor') {
    const classCount = await ClassModel.countDocuments({ instructorId: user._id })

    if (classCount > 0) {
      throw new AppError('Reassign this instructor’s classes before removing the account.', 400)
    }

    await Batch.updateMany(
      { instructorId: user._id },
      { $set: { instructorId: null } },
    )
    await User.updateMany(
      { assignedInstructor: user._id },
      { $set: { assignedInstructor: null } },
    )
  }

  if (user.role === 'student') {
    await Batch.updateMany(
      { studentIds: user._id },
      { $pull: { studentIds: user._id } },
    )
    await ClassModel.updateMany(
      { studentIds: user._id },
      { $pull: { studentIds: user._id } },
    )
    await Attendance.deleteMany({ studentId: user._id })
    await CreditTransaction.deleteMany({ studentId: user._id })
  }

  await user.deleteOne()

  response.json({
    success: true,
    message: 'User removed successfully.',
  })
})
