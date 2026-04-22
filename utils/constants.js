export const USER_ROLES = ['admin', 'instructor', 'student']

export const CLASS_STATUSES = ['scheduled', 'completed']

export const ATTENDANCE_STATUSES = ['scheduled', 'attended', 'missed', 'rescheduled']

export const CONTENT_TYPES = ['video', 'notes', 'practice']

export const ANNOUNCEMENT_AUDIENCES = ['all', 'students', 'instructors', 'admins']

export const TRIAL_STATUSES = ['pending', 'approved', 'rejected', 'converted']

export const CREDIT_TRANSACTION_TYPES = ['purchase', 'adjustment', 'deduction', 'refund']

export const DEFAULT_PAGE = 1

export const DEFAULT_PAGE_SIZE = 10

export const MAX_PAGE_SIZE = 50

export const PORTAL_ROUTE_BY_ROLE = {
  admin: '/portal/admin',
  instructor: '/portal/instructor',
  student: '/portal/student',
}
