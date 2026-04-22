import AppError from '../utils/appError.js'

export function notFound(request, _response, next) {
  next(new AppError(`Route not found: ${request.method} ${request.originalUrl}`, 404))
}

export function errorHandler(error, _request, response, _next) {
  const statusCode = error.statusCode || 500
  const message = error.message || 'Something went wrong.'

  if (statusCode >= 500) {
    console.error(error)
  }

  response.status(statusCode).json({
    success: false,
    message,
    details: error.details ?? null,
    stack: process.env.NODE_ENV === 'production' ? undefined : error.stack,
  })
}
