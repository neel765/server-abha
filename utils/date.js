import AppError from './appError.js'

function assertValidDate(date, message) {
  if (Number.isNaN(date.getTime())) {
    throw new AppError(message, 400)
  }
}

export function buildStartsAt(dateValue, timeValue) {
  const normalizedTime = timeValue?.length === 5 ? `${timeValue}:00` : timeValue
  const startsAt = new Date(`${dateValue}T${normalizedTime}`)

  assertValidDate(startsAt, 'Please provide a valid class date and time.')
  return startsAt
}

export function buildDateOnly(dateValue) {
  const date = new Date(`${dateValue}T00:00:00`)
  assertValidDate(date, 'Please provide a valid class date.')
  return date
}

export function addDays(dateValue, days) {
  const nextDate = new Date(dateValue)
  nextDate.setDate(nextDate.getDate() + days)
  return nextDate
}

export function toDateInput(dateValue) {
  return new Date(dateValue).toISOString().slice(0, 10)
}
