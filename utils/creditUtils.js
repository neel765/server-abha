import CreditTransaction from '../models/CreditTransaction.js'
import User from '../models/User.js'
import AppError from './appError.js'

function ensureStudent(user) {
  if (!user || user.role !== 'student') {
    throw new AppError('Credits can only be applied to student accounts.', 400)
  }
}

export async function addCreditsToStudent({
  studentId,
  amount,
  createdBy,
  reason,
}) {
  const student = await User.findById(studentId)
  ensureStudent(student)

  student.credits.totalCredits += amount
  student.credits.remainingCredits += amount

  await student.save()
  await CreditTransaction.create({
    studentId,
    amount,
    type: 'purchase',
    reason,
    createdBy,
  })

  return student
}

export async function reconcileAttendanceCredits({
  attendance,
  nextStatus,
  actorId,
}) {
  const student = await User.findById(attendance.studentId)
  ensureStudent(student)

  const currentStatus = attendance.status
  const nextCreditApplied = nextStatus === 'attended'
  const shouldDeduct = nextCreditApplied && !attendance.creditApplied
  const shouldRefund = !nextCreditApplied && attendance.creditApplied

  if (shouldDeduct) {
    if (student.credits.remainingCredits <= 0) {
      throw new AppError('The student does not have enough remaining credits.', 400)
    }

    student.credits.usedCredits += 1
    student.credits.remainingCredits -= 1

    await student.save()
    await CreditTransaction.create({
      studentId: student._id,
      amount: 1,
      type: 'deduction',
      classId: attendance.classId,
      reason: `Credit used after attendance changed from ${currentStatus} to ${nextStatus}.`,
      createdBy: actorId,
    })
  }

  if (shouldRefund) {
    student.credits.usedCredits = Math.max(student.credits.usedCredits - 1, 0)
    student.credits.remainingCredits += 1

    await student.save()
    await CreditTransaction.create({
      studentId: student._id,
      amount: 1,
      type: 'refund',
      classId: attendance.classId,
      reason: `Credit restored after attendance changed from ${currentStatus} to ${nextStatus}.`,
      createdBy: actorId,
    })
  }

  return {
    student,
    creditApplied: nextCreditApplied,
  }
}
