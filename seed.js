import 'dotenv/config'
import mongoose from 'mongoose'
import Announcement from './models/Announcement.js'
import Attendance from './models/Attendance.js'
import Batch from './models/Batch.js'
import ClassModel from './models/Class.js'
import CreditTransaction from './models/CreditTransaction.js'
import LearningContent from './models/LearningContent.js'
import TrialBooking from './models/TrialBooking.js'
import User from './models/User.js'
import { connectDatabase } from './config/db.js'

async function seed() {
  await connectDatabase()

  const existingUsers = await User.countDocuments()

  if (existingUsers > 0) {
    console.info('Seed skipped because users already exist in the database.')
    await mongoose.disconnect()
    return
  }

  const admin = await User.create({
    name: process.env.SEED_ADMIN_NAME || 'Abha Portal Admin',
    email: process.env.SEED_ADMIN_EMAIL || 'admin@abha.in',
    password: process.env.SEED_ADMIN_PASSWORD || 'ChangeThisAdminPassword123',
    role: 'admin',
  })

  const instructor = await User.create({
    name: 'Shreeya Ajarekar',
    email: 'shreeya@abha.in',
    password: 'InstructorPass123',
    role: 'instructor',
    expertise: 'Bharatanatyam, abhinaya, rhythm training',
  })

  const batch = await Batch.create({
    name: 'Evening Foundations',
    scheduleLabel: 'Tue & Thu, 6:00 PM IST',
    instructorId: instructor._id,
  })

  const student = await User.create({
    name: 'Ananya Raman',
    email: 'ananya@abha.in',
    password: 'StudentPass123',
    role: 'student',
    level: 'Intermediate',
    batchId: batch._id,
    assignedInstructor: instructor._id,
    location: 'San Jose, USA',
    phone: '+1 408 555 0192',
    feedback: 'Excellent improvement in posture control and expression. Continue daily rhythm practice for sharper jathis.',
    credits: {
      totalCredits: 12,
      usedCredits: 1,
      remainingCredits: 11,
    },
  })

  batch.studentIds = [student._id]
  await batch.save()

  const attendedClass = await ClassModel.create({
    title: 'Tatta Adavu Technique',
    date: new Date('2026-04-19T00:00:00'),
    time: '18:00',
    startsAt: new Date('2026-04-19T18:00:00+05:30'),
    batchId: batch._id,
    instructorId: instructor._id,
    studentIds: [student._id],
    meetingLink: 'https://meet.google.com/abha-tatta-001',
    status: 'completed',
  })

  const missedClass = await ClassModel.create({
    title: 'Natta Adavu Revision',
    date: new Date('2026-04-21T00:00:00'),
    time: '18:00',
    startsAt: new Date('2026-04-21T18:00:00+05:30'),
    batchId: batch._id,
    instructorId: instructor._id,
    studentIds: [student._id],
    meetingLink: 'https://meet.google.com/abha-natta-002',
    status: 'completed',
  })

  const upcomingClass = await ClassModel.create({
    title: 'Abhinaya and Expression Lab',
    date: new Date('2026-04-24T00:00:00'),
    time: '18:00',
    startsAt: new Date('2026-04-24T18:00:00+05:30'),
    batchId: batch._id,
    instructorId: instructor._id,
    studentIds: [student._id],
    meetingLink: 'https://zoom.us/j/abha-expression-003',
    status: 'scheduled',
  })

  await Attendance.insertMany([
    {
      studentId: student._id,
      classId: attendedClass._id,
      status: 'attended',
      creditApplied: true,
      lastMarkedBy: instructor._id,
      lastMarkedAt: new Date('2026-04-19T19:00:00+05:30'),
    },
    {
      studentId: student._id,
      classId: missedClass._id,
      status: 'missed',
      creditApplied: false,
      lastMarkedBy: instructor._id,
      lastMarkedAt: new Date('2026-04-21T19:00:00+05:30'),
    },
    {
      studentId: student._id,
      classId: upcomingClass._id,
      status: 'scheduled',
      creditApplied: false,
    },
  ])

  await LearningContent.insertMany([
    {
      title: 'Tatta Adavu Revision Video',
      type: 'video',
      targetBatchId: batch._id,
      addedBy: instructor._id,
      resourceLink: 'https://www.youtube.com/watch?v=2Vv-BfVoq4g',
      notes: 'Focus on shoulder softness and clean stamping.',
    },
    {
      title: 'Foundations Practice Notes',
      type: 'notes',
      targetBatchId: batch._id,
      addedBy: instructor._id,
      resourceLink: 'https://example.com/abha-notes',
      notes: 'Includes adavu counts, arm pathways, and home revision prompts.',
    },
  ])

  await CreditTransaction.create({
    studentId: student._id,
    amount: 12,
    type: 'purchase',
    reason: 'Initial class credits added for the student.',
    createdBy: admin._id,
  })

  await Announcement.create({
    title: 'Temple posture week',
    message: 'Please keep a dupatta or angavastram ready for this week’s posture and alignment classes.',
    audience: 'all',
    createdBy: admin._id,
  })

  await TrialBooking.create({
    name: 'Ira Mehta',
    email: 'ira.parent@example.com',
    phone: '+91 98765 43210',
    country: 'India',
    age: '9 years',
    experienceLevel: 'Beginner',
    preferredClassTime: 'Weekend mornings IST',
    message: 'Looking for a first Bharatanatyam trial class.',
    status: 'pending',
  })

  console.info('Seed data created successfully.')
  await mongoose.disconnect()
}

seed().catch(async (error) => {
  console.error('Seed failed.', error)
  await mongoose.disconnect()
  process.exit(1)
})
