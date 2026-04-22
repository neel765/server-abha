import express from 'express'
import jwt from 'jsonwebtoken'
import AppError from '../utils/appError.js'
import {
  addDemoCredits,
  buildDemoAdminDashboard,
  buildDemoCurrentUser,
  buildDemoInstructorDashboard,
  buildDemoStudentDashboard,
  convertDemoTrialToStudent,
  createDemoAnnouncement,
  createDemoClass,
  createDemoStudent,
  createDemoTrialBooking,
  createDemoUser,
  createDemoContent,
  deleteDemoUser,
  getDemoLoginResult,
  getDemoUserById,
  markDemoAttendance,
  requestDemoReschedule,
  updateDemoBatch,
  updateDemoTrialStatus,
  updateDemoUser,
} from './store.js'
import { signToken } from '../utils/token.js'
import { PORTAL_ROUTE_BY_ROLE } from '../utils/constants.js'
import {
  addCreditsSchema,
  attendanceSchema,
  convertTrialSchema,
  createAnnouncementSchema,
  createClassSchema,
  createContentSchema,
  createTrialSchema,
  createUserSchema,
  loginSchema,
  signupSchema,
  updateBatchSchema,
  updateTrialSchema,
  updateUserSchema,
} from '../validation/portalSchemas.js'
import { validate } from '../utils/validation.js'

const router = express.Router()

function getBearerToken(authorizationHeader = '') {
  if (!authorizationHeader.startsWith('Bearer ')) {
    return null
  }

  return authorizationHeader.slice(7).trim()
}

function sendError(response, status, message, details = null) {
  response.status(status).json({
    success: false,
    message,
    ...(details ? { details } : {}),
  })
}

function requireDemoAuth(request, response, next) {
  const token = getBearerToken(request.headers.authorization)

  if (!token) {
    sendError(response, 401, 'Authentication is required to access this resource.')
    return
  }

  let decodedToken

  try {
    decodedToken = jwt.verify(token, process.env.JWT_SECRET)
  } catch {
    sendError(response, 401, 'Your session is invalid or has expired. Please log in again.')
    return
  }

  const user = getDemoUserById(decodedToken.sub)

  if (!user) {
    sendError(response, 401, 'The authenticated user could not be found.')
    return
  }

  request.user = user
  next()
}

function authorizeDemo(...roles) {
  return function authorizeRole(request, response, next) {
    if (!request.user) {
      sendError(response, 401, 'Authentication is required to access this resource.')
      return
    }

    if (!roles.includes(request.user.role)) {
      sendError(response, 403, 'You do not have permission to perform this action.')
      return
    }

    next()
  }
}

function readOnlyResponse(_request, response) {
  sendError(response, 501, 'Demo mode is read-only. Connect MongoDB to enable changes.')
}

router.post('/auth/login', (request, response) => {
  const payload = validate(loginSchema, request.body)
  const result = getDemoLoginResult(payload.email, payload.password)

  if (!result) {
    throw new AppError('The email or password you entered is incorrect.', 401)
  }

  response.json({
    success: true,
    token: signToken(result.user.id),
    redirectTo: PORTAL_ROUTE_BY_ROLE[result.user.role],
    user: result.user,
  })
})

router.post('/auth/signup', (request, response) => {
  const payload = validate(signupSchema, request.body)
  const result = createDemoStudent(payload)

  if (result.error) {
    throw new AppError(result.error, result.status || 400)
  }

  response.status(201).json({
    success: true,
    token: signToken(result.user.id),
    redirectTo: result.redirectTo,
    user: result.user,
  })
})

router.get('/auth/me', requireDemoAuth, (request, response) => {
  const result = buildDemoCurrentUser(request.user.id)

  response.json({
    success: true,
    user: result.user,
    redirectTo: result.redirectTo,
  })
})

router.get('/dashboard/student', requireDemoAuth, authorizeDemo('student'), (request, response) => {
  response.json(buildDemoStudentDashboard(request.user.id))
})

router.get('/dashboard/instructor', requireDemoAuth, authorizeDemo('instructor'), (request, response) => {
  response.json(buildDemoInstructorDashboard(request.user.id))
})

router.get('/dashboard/admin', requireDemoAuth, authorizeDemo('admin'), (_request, response) => {
  response.json(buildDemoAdminDashboard())
})

router.post('/trials', (request, response) => {
  const payload = validate(createTrialSchema, request.body)
  response.status(201).json({
    success: true,
    ...createDemoTrialBooking(payload),
  })
})

router.post('/attendance', requireDemoAuth, authorizeDemo('admin', 'instructor'), (request, response) => {
  const payload = validate(attendanceSchema, request.body)
  response.status(201).json({
    success: true,
    ...markDemoAttendance(request.user, payload),
  })
})

router.post('/attendance/:id/reschedule', requireDemoAuth, authorizeDemo('admin', 'student'), (request, response) => {
  response.status(201).json({
    success: true,
    ...requestDemoReschedule(request.user, request.params.id),
  })
})

router.post('/classes', requireDemoAuth, authorizeDemo('admin', 'instructor'), (request, response) => {
  const payload = validate(createClassSchema, request.body)
  response.status(201).json({
    success: true,
    ...createDemoClass(request.user, payload),
  })
})

router.put('/classes/:id', requireDemoAuth, readOnlyResponse)

router.post('/content', requireDemoAuth, authorizeDemo('admin', 'instructor'), (request, response) => {
  const payload = validate(createContentSchema, request.body)
  response.status(201).json({
    success: true,
    ...createDemoContent(request.user, payload),
  })
})

router.post('/users', requireDemoAuth, authorizeDemo('admin'), (request, response) => {
  const payload = validate(createUserSchema, request.body)
  response.status(201).json({
    success: true,
    ...createDemoUser(request.user, payload),
  })
})

function handleUpdateUser(request, response) {
  const payload = validate(updateUserSchema, request.body)
  response.json({
    success: true,
    ...updateDemoUser(request.user, request.params.id, payload),
  })
}

router.put('/users/:id', requireDemoAuth, handleUpdateUser)
router.patch('/users/:id', requireDemoAuth, handleUpdateUser)

router.delete('/users/:id', requireDemoAuth, authorizeDemo('admin'), (request, response) => {
  response.json({
    success: true,
    ...deleteDemoUser(request.user, request.params.id),
  })
})

function handleUpdateBatch(request, response) {
  const payload = validate(updateBatchSchema, request.body)
  response.json({
    success: true,
    ...updateDemoBatch(request.user, request.params.id, payload),
  })
}

router.put('/batches/:id', requireDemoAuth, authorizeDemo('admin'), handleUpdateBatch)
router.patch('/batches/:id', requireDemoAuth, authorizeDemo('admin'), handleUpdateBatch)

router.post('/credits/add', requireDemoAuth, authorizeDemo('admin'), (request, response) => {
  const payload = validate(addCreditsSchema, request.body)
  response.status(201).json({
    success: true,
    ...addDemoCredits(request.user, payload),
  })
})

function handleUpdateTrial(request, response) {
  const payload = validate(updateTrialSchema, request.body)
  response.json({
    success: true,
    ...updateDemoTrialStatus(request.user, request.params.id, payload),
  })
}

router.put('/trials/:id', requireDemoAuth, authorizeDemo('admin'), handleUpdateTrial)
router.patch('/trials/:id', requireDemoAuth, authorizeDemo('admin'), handleUpdateTrial)

router.post('/trials/:id/convert', requireDemoAuth, authorizeDemo('admin'), (request, response) => {
  const payload = validate(convertTrialSchema, request.body)
  response.status(201).json({
    success: true,
    ...convertDemoTrialToStudent(request.user, request.params.id, payload),
  })
})

router.post('/announcements', requireDemoAuth, authorizeDemo('admin'), (request, response) => {
  const payload = validate(createAnnouncementSchema, request.body)
  response.status(201).json({
    success: true,
    ...createDemoAnnouncement(request.user, payload),
  })
})

export default router
