import Announcement from '../models/Announcement.js'
import Attendance from '../models/Attendance.js'
import Batch from '../models/Batch.js'
import ClassModel from '../models/Class.js'
import CreditTransaction from '../models/CreditTransaction.js'
import LearningContent from '../models/LearningContent.js'
import TrialBooking from '../models/TrialBooking.js'
import User from '../models/User.js'
import asyncHandler from '../utils/asyncHandler.js'
import {
  serializeAnnouncement,
  serializeAttendance,
  serializeBatch,
  serializeClass,
  serializeCreditTransaction,
  serializeLearningContent,
  serializeTrialBooking,
  serializeUser,
} from '../utils/serializers.js'

function getVisibleAudiences(role) {
  if (role === 'student') {
    return ['all', 'students']
  }

  if (role === 'instructor') {
    return ['all', 'instructors']
  }

  return ['all', 'admins']
}

function mapAttendanceByClass(attendanceRecords) {
  return new Map(
    attendanceRecords.map((attendance) => [attendance.classId.toString(), attendance]),
  )
}

function mapAttendancesByClass(attendanceRecords) {
  const attendanceMap = new Map()

  attendanceRecords.forEach((attendance) => {
    const key = attendance.classId.toString()

    if (!attendanceMap.has(key)) {
      attendanceMap.set(key, [])
    }

    attendanceMap.get(key).push(attendance)
  })

  return attendanceMap
}

export const getStudentDashboard = asyncHandler(async (request, response) => {
  const student = await User.findById(request.user._id)
    .populate('assignedInstructor', 'name email role')

  const [batch, classes, attendanceRecords, content, announcements, transactions] = await Promise.all([
    student.batchId
      ? Batch.findById(student.batchId).populate('instructorId', 'name email role')
      : Promise.resolve(null),
    ClassModel.find({ studentIds: request.user._id })
      .populate('instructorId', 'name email role')
      .sort({ startsAt: 1 }),
    Attendance.find({ studentId: request.user._id }).sort({ createdAt: -1 }),
    student.batchId
      ? LearningContent.find({ targetBatchId: student.batchId }).sort({ createdAt: -1 })
      : Promise.resolve([]),
    Announcement.find({ audience: { $in: getVisibleAudiences('student') } })
      .sort({ createdAt: -1 })
      .limit(10),
    CreditTransaction.find({ studentId: request.user._id })
      .sort({ createdAt: -1 })
      .limit(10),
  ])

  const attendanceByClass = mapAttendanceByClass(attendanceRecords)
  const serializedClasses = classes.map((classItem) => ({
    ...serializeClass(classItem),
    attendance: serializeAttendance(attendanceByClass.get(classItem._id.toString())),
  }))

  const attendanceSummary = attendanceRecords.reduce(
    (summary, attendance) => {
      if (attendance.status === 'attended') {
        summary.attended += 1
      }

      if (attendance.status === 'missed') {
        summary.missed += 1
      }

      if (attendance.status === 'rescheduled') {
        summary.rescheduled += 1
      }

      return summary
    },
    { attended: 0, missed: 0, rescheduled: 0 },
  )

  response.json({
    success: true,
    student: serializeUser(student),
    batch: serializeBatch(batch),
    credits: student.credits,
    classes: serializedClasses,
    attendanceSummary,
    learningContent: content.map(serializeLearningContent),
    announcements: announcements.map(serializeAnnouncement),
    creditHistory: transactions.map(serializeCreditTransaction),
  })
})

export const getInstructorDashboard = asyncHandler(async (request, response) => {
  const instructor = await User.findById(request.user._id)
  const batches = await Batch.find({ instructorId: request.user._id })
    .populate('instructorId', 'name email role')
    .sort({ createdAt: -1 })
  const batchIds = batches.map((batch) => batch._id)
  const classes = await ClassModel.find({ instructorId: request.user._id })
    .populate('instructorId', 'name email role')
    .sort({ startsAt: 1 })
  const classIds = classes.map((classItem) => classItem._id)

  const [students, attendanceRecords, content, announcements] = await Promise.all([
    User.find({
      role: 'student',
      $or: [
        { assignedInstructor: request.user._id },
        { batchId: { $in: batchIds } },
      ],
    })
      .populate('assignedInstructor', 'name email role')
      .sort({ name: 1 }),
    Attendance.find({
      classId: { $in: classIds },
    }).sort({ createdAt: -1 }),
    LearningContent.find({
      targetBatchId: { $in: batchIds },
    }).sort({ createdAt: -1 }),
    Announcement.find({ audience: { $in: getVisibleAudiences('instructor') } })
      .sort({ createdAt: -1 })
      .limit(10),
  ])

  const attendanceByClass = mapAttendancesByClass(attendanceRecords)

  response.json({
    success: true,
    instructor: serializeUser(instructor),
    batches: batches.map(serializeBatch),
    students: students.map(serializeUser),
    classes: classes.map((classItem) => ({
      ...serializeClass(classItem),
      attendanceRecords: (attendanceByClass.get(classItem._id.toString()) || []).map(serializeAttendance),
    })),
    learningContent: content.map(serializeLearningContent),
    announcements: announcements.map(serializeAnnouncement),
  })
})

export const getAdminDashboard = asyncHandler(async (_request, response) => {
  const [students, instructors, batches, trials, announcements, transactions, stats] = await Promise.all([
    User.find({ role: 'student' })
      .populate('assignedInstructor', 'name email role')
      .sort({ createdAt: -1 })
      .limit(100),
    User.find({ role: 'instructor' })
      .sort({ createdAt: -1 })
      .limit(100),
    Batch.find({})
      .populate('instructorId', 'name email role')
      .sort({ createdAt: -1 })
      .limit(100),
    TrialBooking.find({})
      .sort({ createdAt: -1 })
      .limit(100),
    Announcement.find({})
      .sort({ createdAt: -1 })
      .limit(25),
    CreditTransaction.find({})
      .sort({ createdAt: -1 })
      .limit(25),
    Promise.all([
      User.countDocuments({ role: 'student' }),
      User.countDocuments({ role: 'instructor' }),
      ClassModel.countDocuments({}),
      TrialBooking.countDocuments({ status: 'pending' }),
      Announcement.countDocuments({}),
    ]),
  ])

  const [studentCount, instructorCount, classCount, pendingTrialCount, announcementCount] = stats

  response.json({
    success: true,
    stats: {
      studentCount,
      instructorCount,
      classCount,
      pendingTrialCount,
      announcementCount,
      batchCount: batches.length,
    },
    students: students.map(serializeUser),
    instructors: instructors.map(serializeUser),
    batches: batches.map(serializeBatch),
    trials: trials.map(serializeTrialBooking),
    announcements: announcements.map(serializeAnnouncement),
    creditTransactions: transactions.map(serializeCreditTransaction),
  })
})
