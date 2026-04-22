import { addDays, buildStartsAt, toDateInput } from '../utils/date.js'
import AppError from '../utils/appError.js'
import { generateTemporaryPassword } from '../utils/password.js'
import { PORTAL_ROUTE_BY_ROLE } from '../utils/constants.js'

let demoState = null
const ID_PREFIX_BY_KIND = {
  user: '10',
  batch: '20',
  class: '30',
  attendance: '40',
  content: '50',
  announcement: '60',
  credit: '70',
  trial: '80',
}

function clone(value) {
  return JSON.parse(JSON.stringify(value))
}

function createInitialState() {
  const adminEmail = process.env.SEED_ADMIN_EMAIL?.trim().toLowerCase() || 'admin@abha.in'
  const adminPassword = process.env.SEED_ADMIN_PASSWORD?.trim() || 'ChangeThisAdminPassword123'
  const adminName = process.env.SEED_ADMIN_NAME?.trim() || 'Abha Portal Admin'

  const users = [
    {
      id: '100000000000000000000001',
      name: adminName,
      email: adminEmail,
      password: adminPassword,
      role: 'admin',
      level: '',
      credits: {
        totalCredits: 0,
        usedCredits: 0,
        remainingCredits: 0,
      },
      batchId: null,
      assignedInstructorId: null,
      location: '',
      phone: '',
      expertise: '',
      feedback: '',
      mustChangePassword: false,
      createdAt: '2026-04-18T09:00:00.000Z',
    },
    {
      id: '100000000000000000000002',
      name: 'Shreeya Ajarekar',
      email: 'shreeya@abha.in',
      password: 'InstructorPass123',
      role: 'instructor',
      level: '',
      credits: {
        totalCredits: 0,
        usedCredits: 0,
        remainingCredits: 0,
      },
      batchId: null,
      assignedInstructorId: null,
      location: 'Mumbai, India',
      phone: '',
      expertise: 'Bharatanatyam, abhinaya, rhythm training',
      feedback: '',
      mustChangePassword: false,
      createdAt: '2026-04-18T10:00:00.000Z',
    },
    {
      id: '100000000000000000000003',
      name: 'Ananya Raman',
      email: 'ananya@abha.in',
      password: 'StudentPass123',
      role: 'student',
      level: 'Intermediate',
      credits: {
        totalCredits: 12,
        usedCredits: 1,
        remainingCredits: 11,
      },
      batchId: '200000000000000000000001',
      assignedInstructorId: '100000000000000000000002',
      location: 'San Jose, USA',
      phone: '+1 408 555 0192',
      expertise: '',
      feedback: 'Excellent improvement in posture control and expression. Continue daily rhythm practice for sharper jathis.',
      mustChangePassword: false,
      createdAt: '2026-04-18T11:00:00.000Z',
    },
  ]

  return {
    users,
    batches: [
      {
        id: '200000000000000000000001',
        name: 'Evening Foundations',
        scheduleLabel: 'Tue & Thu, 6:00 PM IST',
        description: '',
        instructorId: '100000000000000000000002',
        studentIds: ['100000000000000000000003'],
        createdAt: '2026-04-18T10:30:00.000Z',
      },
    ],
    classes: [
      {
        id: '300000000000000000000001',
        title: 'Tatta Adavu Technique',
        date: '2026-04-19',
        time: '18:00',
        startsAt: '2026-04-19T12:30:00.000Z',
        batchId: '200000000000000000000001',
        instructorId: '100000000000000000000002',
        studentIds: ['100000000000000000000003'],
        meetingLink: 'https://meet.google.com/abha-tatta-001',
        status: 'completed',
        rescheduledFromClassId: null,
        createdAt: '2026-04-18T12:00:00.000Z',
        updatedAt: '2026-04-19T13:30:00.000Z',
      },
      {
        id: '300000000000000000000002',
        title: 'Natta Adavu Revision',
        date: '2026-04-21',
        time: '18:00',
        startsAt: '2026-04-21T12:30:00.000Z',
        batchId: '200000000000000000000001',
        instructorId: '100000000000000000000002',
        studentIds: ['100000000000000000000003'],
        meetingLink: 'https://meet.google.com/abha-natta-002',
        status: 'completed',
        rescheduledFromClassId: null,
        createdAt: '2026-04-19T12:00:00.000Z',
        updatedAt: '2026-04-21T13:30:00.000Z',
      },
      {
        id: '300000000000000000000003',
        title: 'Abhinaya and Expression Lab',
        date: '2026-04-24',
        time: '18:00',
        startsAt: '2026-04-24T12:30:00.000Z',
        batchId: '200000000000000000000001',
        instructorId: '100000000000000000000002',
        studentIds: ['100000000000000000000003'],
        meetingLink: 'https://zoom.us/j/abha-expression-003',
        status: 'scheduled',
        rescheduledFromClassId: null,
        createdAt: '2026-04-20T12:00:00.000Z',
        updatedAt: '2026-04-20T12:00:00.000Z',
      },
    ],
    attendanceRecords: [
      {
        id: '400000000000000000000001',
        studentId: '100000000000000000000003',
        classId: '300000000000000000000001',
        status: 'attended',
        creditApplied: true,
        linkedAttendanceId: null,
        rescheduledToClassId: null,
        lastMarkedAt: '2026-04-19T13:30:00.000Z',
        createdAt: '2026-04-19T13:30:00.000Z',
      },
      {
        id: '400000000000000000000002',
        studentId: '100000000000000000000003',
        classId: '300000000000000000000002',
        status: 'missed',
        creditApplied: false,
        linkedAttendanceId: null,
        rescheduledToClassId: null,
        lastMarkedAt: '2026-04-21T13:30:00.000Z',
        createdAt: '2026-04-21T13:30:00.000Z',
      },
      {
        id: '400000000000000000000003',
        studentId: '100000000000000000000003',
        classId: '300000000000000000000003',
        status: 'scheduled',
        creditApplied: false,
        linkedAttendanceId: null,
        rescheduledToClassId: null,
        lastMarkedAt: null,
        createdAt: '2026-04-20T12:00:00.000Z',
      },
    ],
    learningContent: [
      {
        id: '500000000000000000000001',
        title: 'Tatta Adavu Revision Video',
        type: 'video',
        targetBatchId: '200000000000000000000001',
        addedBy: '100000000000000000000002',
        resourceLink: 'https://www.youtube.com/watch?v=2Vv-BfVoq4g',
        notes: 'Focus on shoulder softness and clean stamping.',
        createdAt: '2026-04-19T15:00:00.000Z',
      },
      {
        id: '500000000000000000000002',
        title: 'Foundations Practice Notes',
        type: 'notes',
        targetBatchId: '200000000000000000000001',
        addedBy: '100000000000000000000002',
        resourceLink: 'https://example.com/abha-notes',
        notes: 'Includes adavu counts, arm pathways, and home revision prompts.',
        createdAt: '2026-04-20T15:00:00.000Z',
      },
    ],
    announcements: [
      {
        id: '600000000000000000000001',
        title: 'Temple posture week',
        message: 'Please keep a dupatta or angavastram ready for this week posture and alignment class.',
        audience: 'all',
        createdAt: '2026-04-20T08:00:00.000Z',
      },
    ],
    creditTransactions: [
      {
        id: '700000000000000000000001',
        studentId: '100000000000000000000003',
        amount: 12,
        type: 'purchase',
        reason: 'Initial class credits added for the student.',
        classId: null,
        createdAt: '2026-04-18T14:00:00.000Z',
      },
    ],
    trials: [
      {
        id: '800000000000000000000001',
        name: 'Ira Mehta',
        email: 'ira.parent@example.com',
        phone: '+91 98765 43210',
        country: 'India',
        age: '9 years',
        experienceLevel: 'Beginner',
        preferredClassTime: 'Weekend mornings IST',
        message: 'Looking for a first Bharatanatyam trial class.',
        status: 'pending',
        createdAt: '2026-04-20T09:00:00.000Z',
      },
    ],
    counters: {
      user: 3,
      batch: 1,
      class: 3,
      attendance: 3,
      content: 2,
      announcement: 1,
      credit: 1,
      trial: 1,
    },
  }
}

function getState() {
  if (!demoState) {
    demoState = createInitialState()
  }

  return demoState
}

function nowIso() {
  return new Date().toISOString()
}

function nextCounter(key) {
  const state = getState()
  state.counters[key] = (state.counters[key] || 0) + 1
  return state.counters[key]
}

function createId(kind, key = kind) {
  return `${ID_PREFIX_BY_KIND[kind]}${nextCounter(key).toString(16).padStart(22, '0')}`
}

function sortByDateDesc(items, field = 'createdAt') {
  return [...items].sort((left, right) => new Date(right[field]).getTime() - new Date(left[field]).getTime())
}

function uniqueIds(values = []) {
  return Array.from(new Set(values.filter(Boolean)))
}

function getVisibleAudiences(role) {
  if (role === 'student') {
    return ['all', 'students']
  }

  if (role === 'instructor') {
    return ['all', 'instructors']
  }

  return ['all', 'admins']
}

function findUserById(id) {
  return getState().users.find((user) => user.id === id) || null
}

function findBatchById(id) {
  return getState().batches.find((batch) => batch.id === id) || null
}

function findClassById(id) {
  return getState().classes.find((classItem) => classItem.id === id) || null
}

function findAttendanceById(id) {
  return getState().attendanceRecords.find((attendance) => attendance.id === id) || null
}

function findTrialById(id) {
  return getState().trials.find((trial) => trial.id === id) || null
}

function findUserByEmail(email) {
  return getState().users.find((user) => user.email === email) || null
}

function assertEmailAvailable(email, excludedUserId = null) {
  const existingUser = findUserByEmail(email)

  if (existingUser && existingUser.id !== excludedUserId) {
    throw new AppError('A user with that email already exists.', 409)
  }
}

function assertInstructor(instructorId) {
  if (!instructorId) {
    return null
  }

  const instructor = findUserById(instructorId)

  if (!instructor || instructor.role !== 'instructor') {
    throw new AppError('The selected instructor could not be found.', 400)
  }

  return instructor
}

function assertStudent(studentId) {
  const student = findUserById(studentId)

  if (!student || student.role !== 'student') {
    throw new AppError('The requested student could not be found.', 404)
  }

  return student
}

function assertBatch(batchId) {
  if (!batchId) {
    return null
  }

  const batch = findBatchById(batchId)

  if (!batch) {
    throw new AppError('The selected batch could not be found.', 404)
  }

  return batch
}

function assertClass(classId) {
  const classItem = findClassById(classId)

  if (!classItem) {
    throw new AppError('The requested class could not be found.', 404)
  }

  return classItem
}

function assertTrial(trialId) {
  const trial = findTrialById(trialId)

  if (!trial) {
    throw new AppError('The requested trial booking could not be found.', 404)
  }

  return trial
}

function assertUser(userId) {
  const user = findUserById(userId)

  if (!user) {
    throw new AppError('The requested user could not be found.', 404)
  }

  return user
}

function ensureBatchMembership(studentId, nextBatchId) {
  const state = getState()

  state.batches.forEach((batch) => {
    batch.studentIds = batch.studentIds.filter((id) => id !== studentId)
  })

  if (nextBatchId) {
    const batch = assertBatch(nextBatchId)

    if (!batch.studentIds.includes(studentId)) {
      batch.studentIds.push(studentId)
    }
  }
}

function updateBatchClassStudentMembership(studentId, previousBatchId, nextBatchId) {
  const state = getState()

  state.classes.forEach((classItem) => {
    const belongsToPreviousBatch = previousBatchId && classItem.batchId === previousBatchId
    const belongsToNextBatch = nextBatchId && classItem.batchId === nextBatchId

    if (belongsToPreviousBatch && previousBatchId !== nextBatchId) {
      classItem.studentIds = classItem.studentIds.filter((id) => id !== studentId)
    }

    if (belongsToNextBatch && !classItem.studentIds.includes(studentId)) {
      classItem.studentIds.push(studentId)
    }
  })
}

function syncAttendanceForStudentMembership(studentId, previousBatchId, nextBatchId) {
  const state = getState()

  state.classes.forEach((classItem) => {
    const hasStudent = classItem.studentIds.includes(studentId)
    const existingAttendanceIndex = state.attendanceRecords.findIndex(
      (attendance) => attendance.classId === classItem.id && attendance.studentId === studentId,
    )

    if (!hasStudent && existingAttendanceIndex >= 0) {
      state.attendanceRecords.splice(existingAttendanceIndex, 1)
      updateClassCompletionState(classItem.id)
    }

    if (hasStudent && existingAttendanceIndex < 0) {
      state.attendanceRecords.push({
        id: createId('attendance', 'attendance'),
        studentId,
        classId: classItem.id,
        status: 'scheduled',
        creditApplied: false,
        linkedAttendanceId: null,
        rescheduledToClassId: null,
        lastMarkedAt: null,
        createdAt: nowIso(),
      })
      updateClassCompletionState(classItem.id)
    }
  })

  if (previousBatchId !== nextBatchId) {
    updateBatchClassStudentMembership(studentId, previousBatchId, nextBatchId)
  }
}

function updateClassCompletionState(classId) {
  const classItem = findClassById(classId)

  if (!classItem) {
    return
  }

  const attendances = getState().attendanceRecords.filter((attendance) => attendance.classId === classId)
  const hasPendingAttendance = attendances.some((attendance) => attendance.status === 'scheduled')
  classItem.status = attendances.length && !hasPendingAttendance ? 'completed' : 'scheduled'
  classItem.updatedAt = nowIso()
}

function createCreditTransaction({ studentId, amount, type, reason, classId = null }) {
  getState().creditTransactions.push({
    id: createId('credit', 'credit'),
    studentId,
    amount,
    type,
    reason,
    classId,
    createdAt: nowIso(),
  })
}

function applyAttendanceCreditChange(attendance, nextStatus) {
  const student = assertStudent(attendance.studentId)
  const isCurrentlyApplied = Boolean(attendance.creditApplied)
  const shouldApply = nextStatus === 'attended'

  if (isCurrentlyApplied && !shouldApply) {
    student.credits.usedCredits = Math.max(0, student.credits.usedCredits - 1)
    student.credits.remainingCredits += 1
    attendance.creditApplied = false
  }

  if (!isCurrentlyApplied && shouldApply) {
    if (student.credits.remainingCredits <= 0) {
      throw new AppError('The student does not have enough remaining credits.', 400)
    }

    student.credits.usedCredits += 1
    student.credits.remainingCredits -= 1
    attendance.creditApplied = true
    createCreditTransaction({
      studentId: student.id,
      amount: 1,
      type: 'deduction',
      reason: 'Credit used for an attended class.',
      classId: attendance.classId,
    })
  }

  if (!shouldApply) {
    attendance.creditApplied = false
  }
}

function ensureAttendanceAccess(actor, classItem, studentId) {
  if (actor.role === 'admin') {
    return
  }

  if (actor.role === 'instructor' && classItem.instructorId !== actor.id) {
    throw new AppError('You can only manage attendance for your own classes.', 403)
  }

  if (actor.role === 'student' && studentId !== actor.id) {
    throw new AppError('You can only access your own attendance records.', 403)
  }
}

function ensureInstructorStudentAccess(actor, student) {
  const batch = findBatchById(student.batchId)

  if (
    actor.role === 'instructor' &&
    student.assignedInstructorId !== actor.id &&
    batch?.instructorId !== actor.id
  ) {
    throw new AppError('You can only update feedback for your assigned students.', 403)
  }
}

function createAttendanceRecord(classId, studentId, linkedAttendanceId = null) {
  const attendance = {
    id: createId('attendance', 'attendance'),
    studentId,
    classId,
    status: 'scheduled',
    creditApplied: false,
    linkedAttendanceId,
    rescheduledToClassId: null,
    lastMarkedAt: null,
    createdAt: nowIso(),
  }

  getState().attendanceRecords.push(attendance)
  updateClassCompletionState(classId)
  return attendance
}

function createStartsAtIso(dateValue, timeValue) {
  return buildStartsAt(dateValue, timeValue).toISOString()
}

function toUserRef(user) {
  if (!user) {
    return null
  }

  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
  }
}

function toPublicUser(user) {
  if (!user) {
    return null
  }

  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    level: user.level,
    credits: clone(user.credits),
    batchId: user.batchId,
    assignedInstructor: toUserRef(findUserById(user.assignedInstructorId)),
    location: user.location || '',
    phone: user.phone || '',
    expertise: user.expertise || '',
    feedback: user.feedback || '',
    mustChangePassword: Boolean(user.mustChangePassword),
    createdAt: user.createdAt,
  }
}

function toPublicBatch(batch) {
  if (!batch) {
    return null
  }

  return {
    id: batch.id,
    name: batch.name,
    scheduleLabel: batch.scheduleLabel || '',
    description: batch.description || '',
    instructorId: batch.instructorId,
    instructor: toUserRef(findUserById(batch.instructorId)),
    studentIds: [...(batch.studentIds || [])],
  }
}

function toPublicClass(classItem) {
  if (!classItem) {
    return null
  }

  return {
    id: classItem.id,
    title: classItem.title,
    date: classItem.date,
    time: classItem.time,
    startsAt: classItem.startsAt,
    batchId: classItem.batchId,
    instructorId: classItem.instructorId,
    instructor: toUserRef(findUserById(classItem.instructorId)),
    studentIds: [...(classItem.studentIds || [])],
    meetingLink: classItem.meetingLink || '',
    status: classItem.status,
    rescheduledFromClassId: classItem.rescheduledFromClassId,
    createdAt: classItem.createdAt,
    updatedAt: classItem.updatedAt,
  }
}

function toPublicAttendance(attendance) {
  if (!attendance) {
    return null
  }

  return {
    id: attendance.id,
    studentId: attendance.studentId,
    classId: attendance.classId,
    status: attendance.status,
    creditApplied: Boolean(attendance.creditApplied),
    linkedAttendanceId: attendance.linkedAttendanceId,
    rescheduledToClassId: attendance.rescheduledToClassId,
    lastMarkedAt: attendance.lastMarkedAt,
  }
}

function toPublicContent(content) {
  return {
    id: content.id,
    title: content.title,
    type: content.type,
    targetBatchId: content.targetBatchId,
    addedBy: content.addedBy,
    resourceLink: content.resourceLink,
    notes: content.notes || '',
    createdAt: content.createdAt,
  }
}

function toPublicAnnouncement(announcement) {
  return {
    id: announcement.id,
    title: announcement.title,
    message: announcement.message,
    audience: announcement.audience,
    createdAt: announcement.createdAt,
  }
}

function toPublicCreditTransaction(transaction) {
  return {
    id: transaction.id,
    studentId: transaction.studentId,
    amount: transaction.amount,
    type: transaction.type,
    reason: transaction.reason,
    classId: transaction.classId,
    createdAt: transaction.createdAt,
  }
}

function toPublicTrial(trial) {
  return {
    id: trial.id,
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

export function getDemoUserById(id) {
  const user = findUserById(id)
  return user ? clone(user) : null
}

export function getDemoLoginResult(email, password) {
  const normalizedEmail = email.trim().toLowerCase()
  const user = getState().users.find((entry) => entry.email === normalizedEmail)

  if (!user || user.password !== password) {
    return null
  }

  return {
    user: toPublicUser(user),
    redirectTo: PORTAL_ROUTE_BY_ROLE[user.role],
  }
}

export function createDemoStudent(payload) {
  const state = getState()
  const normalizedEmail = payload.email.trim().toLowerCase()
  const existingUser = state.users.find((user) => user.email === normalizedEmail)

  if (existingUser) {
    return { error: 'An account with that email already exists.', status: 409 }
  }

  const batch = payload.batchId ? findBatchById(payload.batchId) : null
  const assignedInstructor = payload.assignedInstructor
    ? findUserById(payload.assignedInstructor)
    : findUserById(batch?.instructorId || null)

  const user = {
    id: createId('user', 'user'),
    name: payload.name.trim(),
    email: normalizedEmail,
    password: payload.password,
    role: 'student',
    level: payload.level || 'Beginner',
    credits: {
      totalCredits: 0,
      usedCredits: 0,
      remainingCredits: 0,
    },
    batchId: batch?.id || null,
    assignedInstructorId: assignedInstructor?.id || null,
    location: payload.location || '',
    phone: payload.phone || '',
    expertise: '',
    feedback: '',
    mustChangePassword: false,
    createdAt: new Date().toISOString(),
  }

  state.users.push(user)

  if (batch && !batch.studentIds.includes(user.id)) {
    batch.studentIds.push(user.id)
  }

  return {
    user: toPublicUser(user),
    redirectTo: PORTAL_ROUTE_BY_ROLE.student,
  }
}

export function buildDemoCurrentUser(userId) {
  const user = findUserById(userId)

  if (!user) {
    return null
  }

  return {
    user: toPublicUser(user),
    redirectTo: PORTAL_ROUTE_BY_ROLE[user.role],
  }
}

export function buildDemoStudentDashboard(userId) {
  const state = getState()
  const student = findUserById(userId)
  const batch = findBatchById(student?.batchId)
  const classes = state.classes.filter((classItem) => classItem.studentIds.includes(userId))
  const attendanceRecords = state.attendanceRecords.filter((attendance) => attendance.studentId === userId)
  const attendanceByClass = new Map(attendanceRecords.map((attendance) => [attendance.classId, attendance]))
  const announcements = sortByDateDesc(
    state.announcements.filter((announcement) => getVisibleAudiences('student').includes(announcement.audience)),
  ).slice(0, 10)
  const creditHistory = sortByDateDesc(
    state.creditTransactions.filter((transaction) => transaction.studentId === userId),
  ).slice(0, 10)
  const learningContent = batch
    ? sortByDateDesc(state.learningContent.filter((content) => content.targetBatchId === batch.id))
    : []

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

  return {
    success: true,
    student: toPublicUser(student),
    batch: toPublicBatch(batch),
    credits: clone(student?.credits || {
      totalCredits: 0,
      usedCredits: 0,
      remainingCredits: 0,
    }),
    classes: classes
      .map((classItem) => ({
        ...toPublicClass(classItem),
        attendance: toPublicAttendance(attendanceByClass.get(classItem.id)),
      }))
      .sort((left, right) => new Date(left.startsAt).getTime() - new Date(right.startsAt).getTime()),
    attendanceSummary,
    learningContent: learningContent.map(toPublicContent),
    announcements: announcements.map(toPublicAnnouncement),
    creditHistory: creditHistory.map(toPublicCreditTransaction),
  }
}

export function buildDemoInstructorDashboard(userId) {
  const state = getState()
  const instructor = findUserById(userId)
  const batches = sortByDateDesc(state.batches.filter((batch) => batch.instructorId === userId))
  const batchIds = new Set(batches.map((batch) => batch.id))
  const students = [...state.users]
    .filter((user) => user.role === 'student' && (user.assignedInstructorId === userId || batchIds.has(user.batchId)))
    .sort((left, right) => left.name.localeCompare(right.name))
  const classes = [...state.classes]
    .filter((classItem) => classItem.instructorId === userId)
    .sort((left, right) => new Date(left.startsAt).getTime() - new Date(right.startsAt).getTime())
  const classIds = new Set(classes.map((classItem) => classItem.id))
  const attendanceByClass = new Map()

  state.attendanceRecords
    .filter((attendance) => classIds.has(attendance.classId))
    .forEach((attendance) => {
      const records = attendanceByClass.get(attendance.classId) || []
      records.push(attendance)
      attendanceByClass.set(attendance.classId, records)
    })

  return {
    success: true,
    instructor: toPublicUser(instructor),
    batches: batches.map(toPublicBatch),
    students: students.map(toPublicUser),
    classes: classes.map((classItem) => ({
      ...toPublicClass(classItem),
      attendanceRecords: (attendanceByClass.get(classItem.id) || []).map(toPublicAttendance),
    })),
    learningContent: sortByDateDesc(
      state.learningContent.filter((content) => batchIds.has(content.targetBatchId)),
    ).map(toPublicContent),
    announcements: sortByDateDesc(
      state.announcements.filter((announcement) => getVisibleAudiences('instructor').includes(announcement.audience)),
    ).slice(0, 10).map(toPublicAnnouncement),
  }
}

export function buildDemoAdminDashboard() {
  const state = getState()
  const students = sortByDateDesc(state.users.filter((user) => user.role === 'student'))
  const instructors = sortByDateDesc(state.users.filter((user) => user.role === 'instructor'))
  const batches = sortByDateDesc(state.batches)
  const trials = sortByDateDesc(state.trials)
  const announcements = sortByDateDesc(state.announcements).slice(0, 25)
  const creditTransactions = sortByDateDesc(state.creditTransactions).slice(0, 25)

  return {
    success: true,
    stats: {
      studentCount: students.length,
      instructorCount: instructors.length,
      classCount: state.classes.length,
      pendingTrialCount: state.trials.filter((trial) => trial.status === 'pending').length,
      announcementCount: state.announcements.length,
      batchCount: batches.length,
    },
    students: students.map(toPublicUser),
    instructors: instructors.map(toPublicUser),
    batches: batches.map(toPublicBatch),
    trials: trials.map(toPublicTrial),
    announcements: announcements.map(toPublicAnnouncement),
    creditTransactions: creditTransactions.map(toPublicCreditTransaction),
  }
}

export function createDemoUser(actor, payload) {
  if (actor.role !== 'admin') {
    throw new AppError('You do not have permission to perform this action.', 403)
  }

  const normalizedEmail = payload.email.trim().toLowerCase()
  assertEmailAvailable(normalizedEmail)

  const batch = payload.role === 'student' ? assertBatch(payload.batchId) : null
  const assignedInstructor = payload.role === 'student'
    ? assertInstructor(payload.assignedInstructor || batch?.instructorId || null)
    : null
  const temporaryPassword = payload.password || generateTemporaryPassword()
  const initialCredits = payload.role === 'student' ? payload.initialCredits || 0 : 0

  const user = {
    id: createId('user', 'user'),
    name: payload.name.trim(),
    email: normalizedEmail,
    password: temporaryPassword,
    role: payload.role,
    level: payload.level || (payload.role === 'student' ? 'Beginner' : ''),
    credits: {
      totalCredits: initialCredits,
      usedCredits: 0,
      remainingCredits: initialCredits,
    },
    batchId: batch?.id || null,
    assignedInstructorId: assignedInstructor?.id || null,
    location: payload.location || '',
    phone: payload.phone || '',
    expertise: payload.expertise || '',
    feedback: payload.feedback || '',
    mustChangePassword: !payload.password,
    createdAt: nowIso(),
  }

  getState().users.push(user)

  if (batch && !batch.studentIds.includes(user.id)) {
    batch.studentIds.push(user.id)
  }

  if (user.role === 'student' && initialCredits > 0) {
    createCreditTransaction({
      studentId: user.id,
      amount: initialCredits,
      type: 'purchase',
      reason: 'Initial credits added when the student profile was created.',
    })
  }

  return {
    user: toPublicUser(user),
    temporaryPassword: payload.password ? null : temporaryPassword,
  }
}

export function updateDemoUser(actor, userId, payload) {
  const targetUser = assertUser(userId)
  const isSelf = targetUser.id === actor.id
  const previousBatchId = targetUser.batchId

  if (payload.role && payload.role !== targetUser.role) {
    throw new AppError('Changing roles on an existing user is not supported.', 400)
  }

  if (actor.role === 'student') {
    if (!isSelf) {
      throw new AppError('Students can only update their own profiles.', 403)
    }

    ;['name', 'email', 'password', 'phone', 'location'].forEach((field) => {
      if (field in payload) {
        targetUser[field] = payload[field]
      }
    })
  } else if (actor.role === 'instructor') {
    if (targetUser.role !== 'student') {
      throw new AppError('You can only update feedback for students.', 403)
    }

    ensureInstructorStudentAccess(actor, targetUser)
    ;['feedback', 'level'].forEach((field) => {
      if (field in payload) {
        targetUser[field] = payload[field]
      }
    })
  } else {
    let nextBatchId = targetUser.role === 'student'
      ? ('batchId' in payload ? payload.batchId : targetUser.batchId)
      : null
    const nextBatch = targetUser.role === 'student' ? assertBatch(nextBatchId) : null
    let nextAssignedInstructorId = targetUser.assignedInstructorId || null

    if ('assignedInstructor' in payload) {
      nextAssignedInstructorId = payload.assignedInstructor
    } else if ('batchId' in payload) {
      nextAssignedInstructorId = nextBatch?.instructorId || null
    }

    const nextAssignedInstructor = targetUser.role === 'student'
      ? assertInstructor(nextAssignedInstructorId)
      : null

    ;[
      'name',
      'email',
      'password',
      'level',
      'location',
      'phone',
      'expertise',
      'feedback',
      'mustChangePassword',
    ].forEach((field) => {
      if (field in payload) {
        targetUser[field] = payload[field]
      }
    })

    if (targetUser.role === 'student') {
      if ('batchId' in payload) {
        targetUser.batchId = nextBatch?.id || null
      }

      if ('assignedInstructor' in payload || 'batchId' in payload) {
        targetUser.assignedInstructorId = nextAssignedInstructor?.id || null
      }
    }
  }

  if (payload.email) {
    const normalizedEmail = payload.email.toLowerCase()
    assertEmailAvailable(normalizedEmail, targetUser.id)
    targetUser.email = normalizedEmail
  }

  if (targetUser.role === 'student' && actor.role === 'admin' && previousBatchId !== targetUser.batchId) {
    ensureBatchMembership(targetUser.id, targetUser.batchId)
    syncAttendanceForStudentMembership(targetUser.id, previousBatchId, targetUser.batchId)
  }

  return {
    user: toPublicUser(targetUser),
  }
}

export function deleteDemoUser(actor, userId) {
  if (actor.role !== 'admin') {
    throw new AppError('You do not have permission to perform this action.', 403)
  }

  const state = getState()
  const user = assertUser(userId)

  if (user.role === 'admin') {
    const adminCount = state.users.filter((entry) => entry.role === 'admin').length

    if (adminCount <= 1) {
      throw new AppError('You cannot remove the last admin account.', 400)
    }
  }

  if (user.role === 'instructor') {
    const classCount = state.classes.filter((classItem) => classItem.instructorId === user.id).length

    if (classCount > 0) {
      throw new AppError('Reassign this instructor\'s classes before removing the account.', 400)
    }

    state.batches.forEach((batch) => {
      if (batch.instructorId === user.id) {
        batch.instructorId = null
      }
    })

    state.users.forEach((entry) => {
      if (entry.assignedInstructorId === user.id) {
        entry.assignedInstructorId = null
      }
    })
  }

  if (user.role === 'student') {
    ensureBatchMembership(user.id, null)
    state.classes.forEach((classItem) => {
      classItem.studentIds = classItem.studentIds.filter((id) => id !== user.id)
      updateClassCompletionState(classItem.id)
    })
    state.attendanceRecords = state.attendanceRecords.filter((attendance) => attendance.studentId !== user.id)
    state.creditTransactions = state.creditTransactions.filter((transaction) => transaction.studentId !== user.id)
  }

  state.users = state.users.filter((entry) => entry.id !== user.id)

  return {
    message: 'User removed successfully.',
  }
}

export function updateDemoBatch(actor, batchId, payload) {
  if (actor.role !== 'admin') {
    throw new AppError('You do not have permission to perform this action.', 403)
  }

  const batch = assertBatch(batchId)
  const previousStudentIds = [...batch.studentIds]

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
    batch.instructorId = assertInstructor(payload.instructorId)?.id || null
  }

  if ('studentIds' in payload) {
    const nextStudentIds = uniqueIds(payload.studentIds)
    nextStudentIds.forEach((studentId) => assertStudent(studentId))
    batch.studentIds = nextStudentIds

    previousStudentIds
      .filter((studentId) => !nextStudentIds.includes(studentId))
      .forEach((studentId) => {
        const student = assertStudent(studentId)
        if (student.batchId === batch.id) {
          student.batchId = null
          student.assignedInstructorId = null
        }
      })

    nextStudentIds.forEach((studentId) => {
      const student = assertStudent(studentId)
      student.batchId = batch.id
      student.assignedInstructorId = batch.instructorId || null
    })
  }

  if ('instructorId' in payload) {
    getState().users.forEach((user) => {
      if (user.role === 'student' && user.batchId === batch.id) {
        user.assignedInstructorId = batch.instructorId || null
      }
    })
  }

  return {
    batch: toPublicBatch(batch),
  }
}

export function addDemoCredits(actor, payload) {
  if (actor.role !== 'admin') {
    throw new AppError('You do not have permission to perform this action.', 403)
  }

  const student = assertStudent(payload.studentId)
  student.credits.totalCredits += payload.amount
  student.credits.remainingCredits += payload.amount

  createCreditTransaction({
    studentId: student.id,
    amount: payload.amount,
    type: 'adjustment',
    reason: payload.reason || 'Admin credit adjustment.',
  })

  return {
    student: toPublicUser(student),
  }
}

export function updateDemoTrialStatus(actor, trialId, payload) {
  if (actor.role !== 'admin') {
    throw new AppError('You do not have permission to perform this action.', 403)
  }

  const trial = assertTrial(trialId)
  trial.status = payload.status

  return {
    trial: toPublicTrial(trial),
  }
}

export function convertDemoTrialToStudent(actor, trialId, payload) {
  if (actor.role !== 'admin') {
    throw new AppError('You do not have permission to perform this action.', 403)
  }

  const trial = assertTrial(trialId)

  if (trial.status === 'converted') {
    throw new AppError('This trial booking has already been converted.', 400)
  }

  assertEmailAvailable(trial.email.toLowerCase())

  const batch = payload.batchId ? assertBatch(payload.batchId) : null
  const temporaryPassword = payload.password || generateTemporaryPassword()
  const assignedInstructor = assertInstructor(payload.assignedInstructor || batch?.instructorId || null)

  const student = {
    id: createId('user', 'user'),
    name: trial.name,
    email: trial.email.toLowerCase(),
    password: temporaryPassword,
    role: 'student',
    batchId: batch?.id || null,
    assignedInstructorId: assignedInstructor?.id || null,
    location: trial.country || '',
    phone: trial.phone || '',
    level: 'Beginner',
    feedback: 'Welcome to Abha. Your instructor feedback will appear here after the first review cycle.',
    expertise: '',
    mustChangePassword: !payload.password,
    credits: {
      totalCredits: 0,
      usedCredits: 0,
      remainingCredits: 0,
    },
    createdAt: nowIso(),
  }

  getState().users.push(student)

  if (batch && !batch.studentIds.includes(student.id)) {
    batch.studentIds.push(student.id)
  }

  trial.status = 'converted'

  return {
    student: toPublicUser(student),
    temporaryPassword: payload.password ? null : temporaryPassword,
  }
}

export function createDemoAnnouncement(actor, payload) {
  if (actor.role !== 'admin') {
    throw new AppError('You do not have permission to perform this action.', 403)
  }

  const announcement = {
    id: createId('announcement', 'announcement'),
    title: payload.title,
    message: payload.message,
    audience: payload.audience,
    createdAt: nowIso(),
  }

  getState().announcements.push(announcement)

  return {
    announcement: toPublicAnnouncement(announcement),
  }
}

export function createDemoTrialBooking(payload) {
  const trial = {
    id: createId('trial', 'trial'),
    name: payload.name,
    email: payload.email.toLowerCase(),
    phone: payload.phone || '',
    country: payload.country || '',
    age: payload.age || '',
    experienceLevel: payload.experienceLevel || '',
    preferredClassTime: payload.preferredClassTime || '',
    message: payload.message || '',
    status: 'pending',
    createdAt: nowIso(),
  }

  getState().trials.push(trial)

  return {
    message: 'Your free trial request has been received.',
    trial: toPublicTrial(trial),
  }
}

export function createDemoContent(actor, payload) {
  if (!['admin', 'instructor'].includes(actor.role)) {
    throw new AppError('You do not have permission to perform this action.', 403)
  }

  const batch = assertBatch(payload.targetBatchId)

  if (actor.role === 'instructor' && batch?.instructorId && batch.instructorId !== actor.id) {
    throw new AppError('You can only publish content for your own batches.', 403)
  }

  const content = {
    id: createId('content', 'content'),
    title: payload.title,
    type: payload.type,
    targetBatchId: payload.targetBatchId,
    addedBy: actor.id,
    resourceLink: payload.resourceLink,
    notes: payload.notes || '',
    createdAt: nowIso(),
  }

  getState().learningContent.push(content)

  return {
    content: toPublicContent(content),
  }
}

export function createDemoClass(actor, payload) {
  if (!['admin', 'instructor'].includes(actor.role)) {
    throw new AppError('You do not have permission to perform this action.', 403)
  }

  const batch = payload.batchId ? assertBatch(payload.batchId) : null
  const instructorId = actor.role === 'instructor'
    ? actor.id
    : (payload.instructorId || batch?.instructorId)

  if (!instructorId) {
    throw new AppError('An instructor is required to schedule a class.', 400)
  }

  assertInstructor(instructorId)

  if (actor.role === 'instructor' && batch?.instructorId && batch.instructorId !== actor.id) {
    throw new AppError('You can only schedule classes for your own batches.', 403)
  }

  const studentIds = payload.studentIds?.length
    ? uniqueIds(payload.studentIds)
    : uniqueIds(batch?.studentIds || [])

  studentIds.forEach((studentId) => assertStudent(studentId))

  const classItem = {
    id: createId('class', 'class'),
    title: payload.title,
    date: payload.date,
    time: payload.time,
    startsAt: createStartsAtIso(payload.date, payload.time),
    batchId: payload.batchId || null,
    instructorId,
    studentIds,
    meetingLink: payload.meetingLink || '',
    status: payload.status || 'scheduled',
    rescheduledFromClassId: payload.rescheduledFromClassId || null,
    createdAt: nowIso(),
    updatedAt: nowIso(),
  }

  getState().classes.push(classItem)
  studentIds.forEach((studentId) => createAttendanceRecord(classItem.id, studentId))

  return {
    class: toPublicClass(classItem),
  }
}

export function markDemoAttendance(actor, payload) {
  const classItem = assertClass(payload.classId)
  ensureAttendanceAccess(actor, classItem, payload.studentId)

  if (!classItem.studentIds.includes(payload.studentId)) {
    throw new AppError('This student is not assigned to the selected class.', 400)
  }

  let attendance = getState().attendanceRecords.find(
    (entry) => entry.classId === payload.classId && entry.studentId === payload.studentId,
  )

  if (!attendance) {
    attendance = createAttendanceRecord(payload.classId, payload.studentId)
  }

  applyAttendanceCreditChange(attendance, payload.status)
  attendance.status = payload.status
  attendance.lastMarkedAt = nowIso()
  updateClassCompletionState(payload.classId)

  return {
    attendance: toPublicAttendance(attendance),
  }
}

export function requestDemoReschedule(actor, attendanceId) {
  const originalAttendance = findAttendanceById(attendanceId)

  if (!originalAttendance) {
    throw new AppError('The requested attendance record could not be found.', 404)
  }

  const originalClass = assertClass(originalAttendance.classId)
  ensureAttendanceAccess(actor, originalClass, originalAttendance.studentId)

  if (actor.role === 'instructor') {
    throw new AppError('Students or admins can request a reschedule.', 403)
  }

  if (originalAttendance.status !== 'missed') {
    throw new AppError('Only missed classes can be rescheduled.', 400)
  }

  if (originalAttendance.rescheduledToClassId) {
    throw new AppError('This attendance record has already been rescheduled.', 400)
  }

  let nextClass = sortByDateDesc(
    getState().classes.filter(
      (classItem) =>
        classItem.instructorId === originalClass.instructorId &&
        new Date(classItem.startsAt).getTime() > new Date(originalClass.startsAt).getTime() &&
        classItem.status === 'scheduled',
    ),
    'startsAt',
  ).at(-1)

  if (!nextClass) {
    const nextDateObject = addDays(originalClass.date, 7)
    const nextDate = toDateInput(nextDateObject)
    nextClass = {
      id: createId('class', 'class'),
      title: `${originalClass.title} Rescheduled`,
      date: nextDate,
      time: originalClass.time,
      startsAt: createStartsAtIso(nextDate, originalClass.time),
      batchId: originalClass.batchId,
      instructorId: originalClass.instructorId,
      studentIds: [originalAttendance.studentId],
      meetingLink: originalClass.meetingLink,
      status: 'scheduled',
      rescheduledFromClassId: originalClass.id,
      createdAt: nowIso(),
      updatedAt: nowIso(),
    }
    getState().classes.push(nextClass)
  } else if (!nextClass.studentIds.includes(originalAttendance.studentId)) {
    nextClass.studentIds.push(originalAttendance.studentId)
    nextClass.updatedAt = nowIso()
  }

  let rescheduledAttendance = getState().attendanceRecords.find(
    (attendance) =>
      attendance.classId === nextClass.id &&
      attendance.studentId === originalAttendance.studentId,
  )

  if (!rescheduledAttendance) {
    rescheduledAttendance = createAttendanceRecord(
      nextClass.id,
      originalAttendance.studentId,
      originalAttendance.id,
    )
  }

  applyAttendanceCreditChange(originalAttendance, 'rescheduled')
  originalAttendance.status = 'rescheduled'
  originalAttendance.creditApplied = false
  originalAttendance.rescheduledToClassId = nextClass.id
  originalAttendance.lastMarkedAt = nowIso()
  updateClassCompletionState(originalClass.id)
  updateClassCompletionState(nextClass.id)

  return {
    attendance: toPublicAttendance(originalAttendance),
    rescheduledClass: toPublicClass(nextClass),
  }
}
