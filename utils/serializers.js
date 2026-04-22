import { toDateInput } from './date.js'

function normalizeId(value) {
  if (!value) {
    return null
  }

  if (typeof value === 'string') {
    return value
  }

  if (value._id) {
    return value._id.toString()
  }

  if (value.id) {
    return value.id.toString()
  }

  return value.toString()
}

function serializeUserRef(user) {
  if (!user || typeof user !== 'object') {
    return null
  }

  return {
    id: normalizeId(user),
    name: user.name,
    email: user.email,
    role: user.role,
  }
}

export function serializeUser(user) {
  if (!user) {
    return null
  }

  return {
    id: normalizeId(user),
    name: user.name,
    email: user.email,
    role: user.role,
    level: user.level,
    credits: user.credits,
    batchId: normalizeId(user.batchId),
    assignedInstructor: serializeUserRef(user.assignedInstructor),
    location: user.location || '',
    phone: user.phone || '',
    expertise: user.expertise || '',
    feedback: user.feedback || '',
    mustChangePassword: Boolean(user.mustChangePassword),
    createdAt: user.createdAt,
  }
}

export function serializeBatch(batch) {
  if (!batch) {
    return null
  }

  return {
    id: normalizeId(batch),
    name: batch.name,
    scheduleLabel: batch.scheduleLabel || '',
    description: batch.description || '',
    instructorId: normalizeId(batch.instructorId),
    instructor: serializeUserRef(batch.instructorId),
    studentIds: (batch.studentIds || []).map(normalizeId),
  }
}

export function serializeClass(classItem) {
  if (!classItem) {
    return null
  }

  return {
    id: normalizeId(classItem),
    title: classItem.title,
    date: toDateInput(classItem.date),
    time: classItem.time,
    startsAt: classItem.startsAt,
    batchId: normalizeId(classItem.batchId),
    instructorId: normalizeId(classItem.instructorId),
    instructor: serializeUserRef(classItem.instructorId),
    studentIds: (classItem.studentIds || []).map(normalizeId),
    meetingLink: classItem.meetingLink || '',
    status: classItem.status,
    rescheduledFromClassId: normalizeId(classItem.rescheduledFromClassId),
    createdAt: classItem.createdAt,
    updatedAt: classItem.updatedAt,
  }
}

export function serializeAttendance(attendance) {
  if (!attendance) {
    return null
  }

  return {
    id: normalizeId(attendance),
    studentId: normalizeId(attendance.studentId),
    classId: normalizeId(attendance.classId),
    status: attendance.status,
    creditApplied: Boolean(attendance.creditApplied),
    linkedAttendanceId: normalizeId(attendance.linkedAttendanceId),
    rescheduledToClassId: normalizeId(attendance.rescheduledToClassId),
    lastMarkedAt: attendance.lastMarkedAt,
  }
}

export function serializeLearningContent(content) {
  if (!content) {
    return null
  }

  return {
    id: normalizeId(content),
    title: content.title,
    type: content.type,
    targetBatchId: normalizeId(content.targetBatchId),
    addedBy: normalizeId(content.addedBy),
    resourceLink: content.resourceLink,
    notes: content.notes || '',
    createdAt: content.createdAt,
  }
}

export function serializeAnnouncement(announcement) {
  if (!announcement) {
    return null
  }

  return {
    id: normalizeId(announcement),
    title: announcement.title,
    message: announcement.message,
    audience: announcement.audience,
    createdAt: announcement.createdAt,
  }
}

export function serializeTrialBooking(trial) {
  if (!trial) {
    return null
  }

  return {
    id: normalizeId(trial),
    name: trial.name,
    email: trial.email,
    phone: trial.phone || '',
    country: trial.country || '',
    age: trial.age || '',
    experienceLevel: trial.experienceLevel || '',
    preferredClassTime: trial.preferredClassTime || '',
    message: trial.message || '',
    status: trial.status,
    createdAt: trial.createdAt,
  }
}

export function serializeCreditTransaction(transaction) {
  if (!transaction) {
    return null
  }

  return {
    id: normalizeId(transaction),
    studentId: normalizeId(transaction.studentId),
    amount: transaction.amount,
    type: transaction.type,
    reason: transaction.reason,
    classId: normalizeId(transaction.classId),
    createdAt: transaction.createdAt,
  }
}
