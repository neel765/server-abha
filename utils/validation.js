import { ZodError } from 'zod'
import AppError from './appError.js'

export function validate(schema, payload) {
  try {
    return schema.parse(payload)
  } catch (error) {
    if (error instanceof ZodError) {
      throw new AppError(
        error.issues[0]?.message || 'Invalid request data.',
        400,
        { issues: error.flatten() },
      )
    }

    throw error
  }
}
