import Batch from '../models/Batch.js'
import LearningContent from '../models/LearningContent.js'
import asyncHandler from '../utils/asyncHandler.js'
import AppError from '../utils/appError.js'
import { getPagination, createPaginationMeta } from '../utils/pagination.js'
import { serializeLearningContent } from '../utils/serializers.js'
import { validate } from '../utils/validation.js'
import { createContentSchema } from '../validation/portalSchemas.js'

export const createContent = asyncHandler(async (request, response) => {
  const payload = validate(createContentSchema, request.body)
  const batch = await Batch.findById(payload.targetBatchId)

  if (!batch) {
    throw new AppError('The selected batch could not be found.', 404)
  }

  if (
    request.user.role === 'instructor' &&
    batch.instructorId?.toString() !== request.user._id.toString()
  ) {
    throw new AppError('You can only upload content for your own batches.', 403)
  }

  const content = await LearningContent.create({
    ...payload,
    addedBy: request.user._id,
  })

  response.status(201).json({
    success: true,
    content: serializeLearningContent(content),
  })
})

export const getContent = asyncHandler(async (request, response) => {
  const { page, limit, skip } = getPagination(request.query)
  const query = {}

  if (request.query.targetBatchId) {
    query.targetBatchId = request.query.targetBatchId
  }

  if (request.user.role === 'student') {
    query.targetBatchId = request.user.batchId
  }

  if (request.user.role === 'instructor') {
    const batchIds = await Batch.find({ instructorId: request.user._id }).distinct('_id')
    query.targetBatchId = { $in: batchIds }
  }

  const [items, total] = await Promise.all([
    LearningContent.find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    LearningContent.countDocuments(query),
  ])

  response.json({
    success: true,
    items: items.map(serializeLearningContent),
    pagination: createPaginationMeta(total, page, limit),
  })
})
