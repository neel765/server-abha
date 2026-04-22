import Batch from '../models/Batch.js'
import User from '../models/User.js'
import asyncHandler from '../utils/asyncHandler.js'
import AppError from '../utils/appError.js'
import { serializeBatch } from '../utils/serializers.js'
import { validate } from '../utils/validation.js'
import { updateBatchSchema } from '../validation/portalSchemas.js'

async function assertStudents(studentIds = []) {
  if (!studentIds.length) {
    return []
  }

  const students = await User.find({
    _id: { $in: studentIds },
    role: 'student',
  })

  if (students.length !== new Set(studentIds).size) {
    throw new AppError('One or more selected students could not be found.', 400)
  }

  return students
}

export const getBatches = asyncHandler(async (request, response) => {
  const query = {}

  if (request.user.role === 'student') {
    query._id = request.user.batchId
  }

  if (request.user.role === 'instructor') {
    query.instructorId = request.user._id
  }

  const batches = await Batch.find(query)
    .populate('instructorId', 'name email role')
    .sort({ createdAt: -1 })

  response.json({
    success: true,
    batches: batches.map(serializeBatch),
  })
})

export const updateBatch = asyncHandler(async (request, response) => {
  const payload = validate(updateBatchSchema, request.body)
  const batch = await Batch.findById(request.params.id)

  if (!batch) {
    throw new AppError('The requested batch could not be found.', 404)
  }

  const previousStudentIds = batch.studentIds.map((studentId) => studentId.toString())

  if ('name' in payload) {
    batch.name = payload.name
  }

  if ('scheduleLabel' in payload) {
    batch.scheduleLabel = payload.scheduleLabel
  }

  if ('description' in payload) {
    batch.description = payload.description
  }

  if ('instructorId' in payload) {
    if (payload.instructorId) {
      const instructor = await User.findById(payload.instructorId)

      if (!instructor || instructor.role !== 'instructor') {
        throw new AppError('The selected instructor could not be found.', 400)
      }
    }

    batch.instructorId = payload.instructorId
  }

  if ('studentIds' in payload) {
    await assertStudents(payload.studentIds)
    batch.studentIds = payload.studentIds
  }

  await batch.save()

  if ('studentIds' in payload) {
    const nextStudentIds = payload.studentIds

    await Batch.updateMany(
      {
        _id: { $ne: batch._id },
        studentIds: { $in: nextStudentIds },
      },
      {
        $pull: {
          studentIds: { $in: nextStudentIds },
        },
      },
    )

    await User.updateMany(
      {
        _id: { $in: previousStudentIds.filter((studentId) => !nextStudentIds.includes(studentId)) },
        batchId: batch._id,
      },
      { $set: { batchId: null } },
    )

    await User.updateMany(
      { _id: { $in: nextStudentIds } },
      {
        $set: {
          batchId: batch._id,
          assignedInstructor: batch.instructorId || null,
        },
      },
    )
  }

  if ('instructorId' in payload) {
    await User.updateMany(
      { batchId: batch._id, role: 'student' },
      { $set: { assignedInstructor: batch.instructorId || null } },
    )
  }

  await batch.populate('instructorId', 'name email role')

  response.json({
    success: true,
    batch: serializeBatch(batch),
  })
})
