import jwt from 'jsonwebtoken'
import User from '../models/User.js'
import asyncHandler from '../utils/asyncHandler.js'
import AppError from '../utils/appError.js'

function getBearerToken(authorizationHeader = '') {
  if (!authorizationHeader.startsWith('Bearer ')) {
    return null
  }

  return authorizationHeader.slice(7).trim()
}

export const protect = asyncHandler(async (request, _response, next) => {
  const token = getBearerToken(request.headers.authorization)

  if (!token) {
    throw new AppError('Authentication is required to access this resource.', 401)
  }

  let decodedToken

  try {
    decodedToken = jwt.verify(token, process.env.JWT_SECRET)
  } catch {
    throw new AppError('Your session is invalid or has expired. Please log in again.', 401)
  }

  const user = await User.findById(decodedToken.sub)
    .populate('assignedInstructor', 'name email')

  if (!user) {
    throw new AppError('The authenticated user could not be found.', 401)
  }

  request.user = user
  next()
})

export function authorize(...roles) {
  return function authorizeRole(request, _response, next) {
    if (!request.user) {
      next(new AppError('Authentication is required to access this resource.', 401))
      return
    }

    if (!roles.includes(request.user.role)) {
      next(new AppError('You do not have permission to perform this action.', 403))
      return
    }

    next()
  }
}
