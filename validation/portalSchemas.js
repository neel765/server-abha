import { z } from 'zod'
import {
  ANNOUNCEMENT_AUDIENCES,
  ATTENDANCE_STATUSES,
  CLASS_STATUSES,
  CONTENT_TYPES,
  TRIAL_STATUSES,
  USER_ROLES,
} from '../utils/constants.js'

const objectIdPattern = /^[a-f\d]{24}$/i
const datePattern = /^\d{4}-\d{2}-\d{2}$/
const timePattern = /^\d{2}:\d{2}$/

const objectIdSchema = z
  .string()
  .trim()
  .regex(objectIdPattern, 'Invalid identifier.')

const optionalObjectIdSchema = z
  .union([objectIdSchema, z.literal(''), z.null(), z.undefined()])
  .transform((value) => value || null)

const optionalUrlSchema = z
  .union([z.string().trim().url('Please enter a valid URL.'), z.literal('')])
  .transform((value) => value.trim())

export const loginSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address.'),
  password: z.string().min(8, 'Password must be at least 8 characters long.'),
})

export const signupSchema = z.object({
  name: z.string().trim().min(2, 'Name is required.').max(120),
  email: z.string().trim().email('Please enter a valid email address.'),
  password: z.string().min(8, 'Password must be at least 8 characters long.').max(72),
  level: z.string().trim().max(80).optional(),
  assignedInstructor: optionalObjectIdSchema,
  batchId: optionalObjectIdSchema,
  location: z.string().trim().max(120).optional(),
  phone: z.string().trim().max(40).optional(),
})

export const createUserSchema = z.object({
  role: z.enum(USER_ROLES),
  name: z.string().trim().min(2, 'Name is required.').max(120),
  email: z.string().trim().email('Please enter a valid email address.'),
  password: z.string().min(8, 'Password must be at least 8 characters long.').max(72).optional(),
  level: z.string().trim().max(80).optional(),
  assignedInstructor: optionalObjectIdSchema,
  batchId: optionalObjectIdSchema,
  location: z.string().trim().max(120).optional(),
  phone: z.string().trim().max(40).optional(),
  expertise: z.string().trim().max(240).optional(),
  feedback: z.string().trim().max(2000).optional(),
  initialCredits: z.coerce.number().int().min(0).max(1000).optional(),
})

export const updateUserSchema = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  email: z.string().trim().email('Please enter a valid email address.').optional(),
  password: z.string().min(8).max(72).optional(),
  role: z.enum(USER_ROLES).optional(),
  level: z.string().trim().max(80).optional(),
  assignedInstructor: optionalObjectIdSchema,
  batchId: optionalObjectIdSchema,
  location: z.string().trim().max(120).optional(),
  phone: z.string().trim().max(40).optional(),
  expertise: z.string().trim().max(240).optional(),
  feedback: z.string().trim().max(2000).optional(),
  mustChangePassword: z.boolean().optional(),
})

export const createClassSchema = z.object({
  title: z.string().trim().min(2, 'Class title is required.').max(160),
  date: z.string().regex(datePattern, 'Please provide a valid class date.'),
  time: z.string().regex(timePattern, 'Please provide a valid class time.'),
  batchId: optionalObjectIdSchema,
  instructorId: optionalObjectIdSchema,
  studentIds: z.array(objectIdSchema).default([]),
  meetingLink: optionalUrlSchema,
  status: z.enum(CLASS_STATUSES).optional(),
  rescheduledFromClassId: optionalObjectIdSchema,
})

export const updateClassSchema = z.object({
  title: z.string().trim().min(2).max(160).optional(),
  date: z.string().regex(datePattern, 'Please provide a valid class date.').optional(),
  time: z.string().regex(timePattern, 'Please provide a valid class time.').optional(),
  batchId: optionalObjectIdSchema,
  instructorId: optionalObjectIdSchema,
  studentIds: z.array(objectIdSchema).optional(),
  meetingLink: optionalUrlSchema.optional(),
  status: z.enum(CLASS_STATUSES).optional(),
})

export const attendanceSchema = z.object({
  studentId: objectIdSchema,
  classId: objectIdSchema,
  status: z.enum(ATTENDANCE_STATUSES),
})

export const addCreditsSchema = z.object({
  studentId: objectIdSchema,
  amount: z.coerce.number().int().positive('Credits must be greater than zero.').max(1000),
  reason: z.string().trim().min(2).max(240).optional(),
})

export const createContentSchema = z.object({
  title: z.string().trim().min(2, 'Title is required.').max(160),
  type: z.enum(CONTENT_TYPES),
  targetBatchId: objectIdSchema,
  resourceLink: z.string().trim().url('Please enter a valid URL.'),
  notes: z.string().trim().max(2000).optional(),
})

export const createAnnouncementSchema = z.object({
  title: z.string().trim().min(2, 'Title is required.').max(160),
  message: z.string().trim().min(5, 'Message is required.').max(2000),
  audience: z.enum(ANNOUNCEMENT_AUDIENCES),
})

export const createTrialSchema = z.object({
  name: z.string().trim().min(2, 'Name is required.').max(120),
  email: z.string().trim().email('Please enter a valid email address.'),
  phone: z.string().trim().max(40).optional(),
  country: z.string().trim().max(120).optional(),
  age: z.string().trim().max(40).optional(),
  experienceLevel: z.string().trim().max(120).optional(),
  preferredClassTime: z.string().trim().max(120).optional(),
  message: z.string().trim().max(2000).optional(),
})

export const updateTrialSchema = z.object({
  status: z.enum(TRIAL_STATUSES),
})

export const convertTrialSchema = z.object({
  batchId: optionalObjectIdSchema,
  password: z.string().min(8).max(72).optional(),
  assignedInstructor: optionalObjectIdSchema,
})

export const updateBatchSchema = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  scheduleLabel: z.string().trim().max(160).optional(),
  description: z.string().trim().max(400).optional(),
  instructorId: optionalObjectIdSchema,
  studentIds: z.array(objectIdSchema).optional(),
})
