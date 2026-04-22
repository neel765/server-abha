import {
  DEFAULT_PAGE,
  DEFAULT_PAGE_SIZE,
  MAX_PAGE_SIZE,
} from './constants.js'

export function getPagination(query = {}) {
  const page = Math.max(Number(query.page) || DEFAULT_PAGE, 1)
  const limit = Math.min(Math.max(Number(query.limit) || DEFAULT_PAGE_SIZE, 1), MAX_PAGE_SIZE)

  return {
    page,
    limit,
    skip: (page - 1) * limit,
  }
}

export function createPaginationMeta(total, page, limit) {
  return {
    total,
    page,
    limit,
    totalPages: Math.max(Math.ceil(total / limit), 1),
  }
}
