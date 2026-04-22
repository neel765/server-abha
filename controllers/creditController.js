import CreditTransaction from '../models/CreditTransaction.js'
import User from '../models/User.js'
import asyncHandler from '../utils/asyncHandler.js'
import AppError from '../utils/appError.js'
import { addCreditsToStudent } from '../utils/creditUtils.js'
import {
  serializeCreditTransaction,
  serializeUser,
} from '../utils/serializers.js'
import { validate } from '../utils/validation.js'
import { addCreditsSchema } from '../validation/portalSchemas.js'

export const addCredits = asyncHandler(async (request, response) => {
  const payload = validate(addCreditsSchema, request.body)

  const student = await addCreditsToStudent({
    studentId: payload.studentId,
    amount: payload.amount,
    createdBy: request.user._id,
    reason: payload.reason || 'Admin credit adjustment.',
  })

  response.status(201).json({
    success: true,
    student: serializeUser(student),
  })
})

export const getCredits = asyncHandler(async (request, response) => {
  const { studentId } = request.params

  if (
    request.user.role === 'student' &&
    request.user._id.toString() !== studentId
  ) {
    throw new AppError('Students can only view their own credit history.', 403)
  }

  const student = await User.findById(studentId)
    .populate('assignedInstructor', 'name email role')

  if (!student || student.role !== 'student') {
    throw new AppError('The requested student could not be found.', 404)
  }

  if (
    request.user.role === 'instructor' &&
    student.assignedInstructor?._id?.toString() !== request.user._id.toString() &&
    student.assignedInstructor?.toString?.() !== request.user._id.toString()
  ) {
    throw new AppError('You can only view credits for your assigned students.', 403)
  }

  const transactions = await CreditTransaction.find({ studentId })
    .sort({ createdAt: -1 })
    .limit(25)

  response.json({
    success: true,
    student: serializeUser(student),
    transactions: transactions.map(serializeCreditTransaction),
  })
})
