import Attendance from '../models/Attendance.js'
import ClassModel from '../models/Class.js'
import asyncHandler from '../utils/asyncHandler.js'
import AppError from '../utils/appError.js'
import { addDays } from '../utils/date.js'
import { createPaginationMeta, getPagination } from '../utils/pagination.js'
import { reconcileAttendanceCredits } from '../utils/creditUtils.js'
import { serializeAttendance, serializeClass } from '../utils/serializers.js'
import { validate } from '../utils/validation.js'
import { attendanceSchema } from '../validation/portalSchemas.js'

function uniqueIds(values = []) {
  return Array.from(new Set(values.map((value) => value.toString())))
}

async function updateClassCompletionState(classId) {
  const attendances = await Attendance.find({ classId })
  const hasPendingAttendance = attendances.some((attendance) => attendance.status === 'scheduled')
  const nextStatus = attendances.length && !hasPendingAttendance ? 'completed' : 'scheduled'

  await ClassModel.findByIdAndUpdate(classId, { status: nextStatus })
}

function ensureAttendanceAccess(user, classItem, studentId) {
  if (user.role === 'admin') {
    return
  }

  if (
    user.role === 'instructor' &&
    classItem.instructorId.toString() !== user._id.toString()
  ) {
    throw new AppError('You can only manage attendance for your own classes.', 403)
  }

  if (
    user.role === 'student' &&
    studentId.toString() !== user._id.toString()
  ) {
    throw new AppError('You can only access your own attendance records.', 403)
  }
}

export const markAttendance = asyncHandler(async (request, response) => {
  const payload = validate(attendanceSchema, request.body)
  const classItem = await ClassModel.findById(payload.classId)

  if (!classItem) {
    throw new AppError('The requested class could not be found.', 404)
  }

  ensureAttendanceAccess(request.user, classItem, payload.studentId)

  if (!classItem.studentIds.some((studentId) => studentId.toString() === payload.studentId)) {
    throw new AppError('This student is not assigned to the selected class.', 400)
  }

  const attendance = await Attendance.findOneAndUpdate(
    {
      studentId: payload.studentId,
      classId: payload.classId,
    },
    {},
    {
      upsert: true,
      new: true,
      setDefaultsOnInsert: true,
    },
  )

  const creditState = await reconcileAttendanceCredits({
    attendance,
    nextStatus: payload.status,
    actorId: request.user._id,
  })

  attendance.status = payload.status
  attendance.creditApplied = creditState.creditApplied
  attendance.lastMarkedBy = request.user._id
  attendance.lastMarkedAt = new Date()
  await attendance.save()
  await updateClassCompletionState(payload.classId)

  response.status(201).json({
    success: true,
    attendance: serializeAttendance(attendance),
  })
})

export const getAttendance = asyncHandler(async (request, response) => {
  const { page, limit, skip } = getPagination(request.query)
  const query = {}

  if (request.query.status) {
    query.status = request.query.status
  }

  if (request.query.studentId) {
    query.studentId = request.query.studentId
  }

  if (request.query.classId) {
    query.classId = request.query.classId
  }

  if (request.user.role === 'student') {
    query.studentId = request.user._id
  }

  if (request.user.role === 'instructor') {
    const classIds = await ClassModel.find({ instructorId: request.user._id }).distinct('_id')
    query.classId = { $in: classIds }
  }

  const [attendance, total] = await Promise.all([
    Attendance.find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Attendance.countDocuments(query),
  ])

  response.json({
    success: true,
    attendance: attendance.map(serializeAttendance),
    pagination: createPaginationMeta(total, page, limit),
  })
})

export const requestReschedule = asyncHandler(async (request, response) => {
  const originalAttendance = await Attendance.findById(request.params.id)

  if (!originalAttendance) {
    throw new AppError('The requested attendance record could not be found.', 404)
  }

  const originalClass = await ClassModel.findById(originalAttendance.classId)

  if (!originalClass) {
    throw new AppError('The original class record could not be found.', 404)
  }

  ensureAttendanceAccess(request.user, originalClass, originalAttendance.studentId)

  if (request.user.role === 'instructor') {
    throw new AppError('Students or admins can request a reschedule.', 403)
  }

  if (originalAttendance.status !== 'missed') {
    throw new AppError('Only missed classes can be rescheduled.', 400)
  }

  if (originalAttendance.rescheduledToClassId) {
    throw new AppError('This attendance record has already been rescheduled.', 400)
  }

  await reconcileAttendanceCredits({
    attendance: originalAttendance,
    nextStatus: 'rescheduled',
    actorId: request.user._id,
  })

  let nextClass = await ClassModel.findOne({
    instructorId: originalClass.instructorId,
    startsAt: { $gt: originalClass.startsAt },
    status: 'scheduled',
  }).sort({ startsAt: 1 })

  if (!nextClass) {
    nextClass = await ClassModel.create({
      title: `${originalClass.title} Rescheduled`,
      date: addDays(originalClass.date, 7),
      time: originalClass.time,
      startsAt: addDays(originalClass.startsAt, 7),
      batchId: originalClass.batchId,
      instructorId: originalClass.instructorId,
      studentIds: [originalAttendance.studentId],
      meetingLink: originalClass.meetingLink,
      status: 'scheduled',
      rescheduledFromClassId: originalClass._id,
    })
  } else {
    nextClass.studentIds = uniqueIds([
      ...nextClass.studentIds,
      originalAttendance.studentId,
    ])
    await nextClass.save()
  }

  const existingAttendance = await Attendance.findOne({
    classId: nextClass._id,
    studentId: originalAttendance.studentId,
  })

  if (!existingAttendance) {
    await Attendance.create({
      classId: nextClass._id,
      studentId: originalAttendance.studentId,
      status: 'scheduled',
      creditApplied: false,
      linkedAttendanceId: originalAttendance._id,
    })
  }

  originalAttendance.status = 'rescheduled'
  originalAttendance.creditApplied = false
  originalAttendance.rescheduledToClassId = nextClass._id
  originalAttendance.lastMarkedBy = request.user._id
  originalAttendance.lastMarkedAt = new Date()
  await originalAttendance.save()
  await updateClassCompletionState(originalClass._id)
  await nextClass.populate('instructorId', 'name email role')

  response.status(201).json({
    success: true,
    attendance: serializeAttendance(originalAttendance),
    rescheduledClass: serializeClass(nextClass),
  })
})
