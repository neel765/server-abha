import Attendance from '../models/Attendance.js'
import Batch from '../models/Batch.js'
import ClassModel from '../models/Class.js'
import User from '../models/User.js'
import asyncHandler from '../utils/asyncHandler.js'
import AppError from '../utils/appError.js'
import { buildDateOnly, buildStartsAt, toDateInput } from '../utils/date.js'
import { createPaginationMeta, getPagination } from '../utils/pagination.js'
import { serializeClass } from '../utils/serializers.js'
import { validate } from '../utils/validation.js'
import {
  createClassSchema,
  updateClassSchema,
} from '../validation/portalSchemas.js'

function uniqueIds(values = []) {
  return Array.from(new Set(values.map((value) => value.toString())))
}

async function assertInstructor(instructorId) {
  const instructor = await User.findById(instructorId)

  if (!instructor || instructor.role !== 'instructor') {
    throw new AppError('The selected instructor could not be found.', 400)
  }

  return instructor
}

async function assertStudentIds(studentIds = []) {
  if (!studentIds.length) {
    return []
  }

  const normalizedIds = uniqueIds(studentIds)
  const students = await User.find({
    _id: { $in: normalizedIds },
    role: 'student',
  })

  if (students.length !== normalizedIds.length) {
    throw new AppError('One or more selected students could not be found.', 400)
  }

  return normalizedIds
}

async function syncAttendancesForClass(classItem) {
  const nextStudentIds = uniqueIds(classItem.studentIds)
  const existingAttendances = await Attendance.find({ classId: classItem._id })
  const existingStudentIds = existingAttendances.map((attendance) => attendance.studentId.toString())

  const missingStudentIds = nextStudentIds.filter((studentId) => !existingStudentIds.includes(studentId))

  if (missingStudentIds.length) {
    await Attendance.insertMany(
      missingStudentIds.map((studentId) => ({
        studentId,
        classId: classItem._id,
        status: 'scheduled',
        creditApplied: false,
      })),
    )
  }

  const removableAttendances = existingAttendances.filter(
    (attendance) => !nextStudentIds.includes(attendance.studentId.toString()),
  )

  for (const attendance of removableAttendances) {
    await attendance.deleteOne()
  }
}

async function assertStudentRemovalSafe(classId, nextStudentIds) {
  const existingAttendances = await Attendance.find({ classId })
  const removableAttendances = existingAttendances.filter(
    (attendance) => !nextStudentIds.includes(attendance.studentId.toString()),
  )

  const hasRecordedAttendance = removableAttendances.some(
    (attendance) => attendance.status !== 'scheduled' || attendance.creditApplied,
  )

  if (hasRecordedAttendance) {
    throw new AppError(
      'You cannot remove a student after attendance has been recorded for the class.',
      400,
    )
  }
}

function ensureClassAccess(user, classItem) {
  if (user.role === 'admin') {
    return
  }

  if (
    user.role === 'instructor' &&
    classItem.instructorId.toString() !== user._id.toString()
  ) {
    throw new AppError('You can only manage your own classes.', 403)
  }

  if (
    user.role === 'student' &&
    !classItem.studentIds.some((studentId) => studentId.toString() === user._id.toString())
  ) {
    throw new AppError('You can only view your own classes.', 403)
  }
}

export const createClass = asyncHandler(async (request, response) => {
  const payload = validate(createClassSchema, request.body)
  const batch = payload.batchId ? await Batch.findById(payload.batchId) : null

  if (payload.batchId && !batch) {
    throw new AppError('The selected batch could not be found.', 404)
  }

  const instructorId = request.user.role === 'instructor'
    ? request.user._id.toString()
    : payload.instructorId

  if (!instructorId) {
    throw new AppError('An instructor is required to schedule a class.', 400)
  }

  await assertInstructor(instructorId)

  if (
    request.user.role === 'instructor' &&
    batch?.instructorId &&
    batch.instructorId.toString() !== request.user._id.toString()
  ) {
    throw new AppError('You can only schedule classes for your own batches.', 403)
  }

  const studentIds = payload.studentIds.length
    ? await assertStudentIds(payload.studentIds)
    : uniqueIds(batch?.studentIds || [])

  const classItem = await ClassModel.create({
    title: payload.title,
    date: buildDateOnly(payload.date),
    time: payload.time,
    startsAt: buildStartsAt(payload.date, payload.time),
    batchId: payload.batchId,
    instructorId,
    studentIds,
    meetingLink: payload.meetingLink,
    status: payload.status || 'scheduled',
    rescheduledFromClassId: payload.rescheduledFromClassId,
  })

  if (studentIds.length) {
    await Attendance.insertMany(
      studentIds.map((studentId) => ({
        studentId,
        classId: classItem._id,
        status: 'scheduled',
        creditApplied: false,
      })),
    )
  }

  await classItem.populate('instructorId', 'name email role')

  response.status(201).json({
    success: true,
    class: serializeClass(classItem),
  })
})

export const getClasses = asyncHandler(async (request, response) => {
  const { page, limit, skip } = getPagination(request.query)
  const query = {}

  if (request.query.instructorId) {
    query.instructorId = request.query.instructorId
  }

  if (request.query.studentId) {
    query.studentIds = request.query.studentId
  }

  if (request.query.status) {
    query.status = request.query.status
  }

  if (request.query.batchId) {
    query.batchId = request.query.batchId
  }

  if (request.query.upcoming === 'true') {
    query.startsAt = { $gte: new Date() }
  }

  if (request.user.role === 'student') {
    query.studentIds = request.user._id
  }

  if (request.user.role === 'instructor') {
    query.instructorId = request.user._id
  }

  const [classes, total] = await Promise.all([
    ClassModel.find(query)
      .populate('instructorId', 'name email role')
      .sort({ startsAt: 1 })
      .skip(skip)
      .limit(limit),
    ClassModel.countDocuments(query),
  ])

  response.json({
    success: true,
    classes: classes.map(serializeClass),
    pagination: createPaginationMeta(total, page, limit),
  })
})

export const updateClass = asyncHandler(async (request, response) => {
  const payload = validate(updateClassSchema, request.body)
  const classItem = await ClassModel.findById(request.params.id)

  if (!classItem) {
    throw new AppError('The requested class could not be found.', 404)
  }

  ensureClassAccess(request.user, classItem)

  const nextInstructorId = request.user.role === 'instructor'
    ? request.user._id.toString()
    : ('instructorId' in payload ? payload.instructorId : classItem.instructorId.toString())

  if (!nextInstructorId) {
    throw new AppError('An instructor is required to update this class.', 400)
  }

  await assertInstructor(nextInstructorId)

  const batch = 'batchId' in payload
    ? (payload.batchId ? await Batch.findById(payload.batchId) : null)
    : await Batch.findById(classItem.batchId)

  if ('batchId' in payload && payload.batchId && !batch) {
    throw new AppError('The selected batch could not be found.', 404)
  }

  if (
    request.user.role === 'instructor' &&
    batch?.instructorId &&
    batch.instructorId.toString() !== request.user._id.toString()
  ) {
    throw new AppError('You can only manage classes for your own batches.', 403)
  }

  if ('title' in payload) {
    classItem.title = payload.title
  }

  if ('batchId' in payload) {
    classItem.batchId = payload.batchId
  }

  if ('instructorId' in payload || request.user.role === 'instructor') {
    classItem.instructorId = nextInstructorId
  }

  if ('meetingLink' in payload) {
    classItem.meetingLink = payload.meetingLink
  }

  if ('status' in payload) {
    classItem.status = payload.status
  }

  if ('studentIds' in payload) {
    const nextStudentIds = await assertStudentIds(payload.studentIds)
    await assertStudentRemovalSafe(classItem._id, nextStudentIds)
    classItem.studentIds = nextStudentIds
  }

  const nextDate = payload.date || toDateInput(classItem.date)
  const nextTime = payload.time || classItem.time

  if ('date' in payload || 'time' in payload) {
    classItem.date = buildDateOnly(nextDate)
    classItem.time = nextTime
    classItem.startsAt = buildStartsAt(nextDate, nextTime)
  }

  await classItem.save()
  await syncAttendancesForClass(classItem)
  await classItem.populate('instructorId', 'name email role')

  response.json({
    success: true,
    class: serializeClass(classItem),
  })
})
