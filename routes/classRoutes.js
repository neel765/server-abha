import express from 'express'
import {
  createClass,
  getClasses,
  updateClass,
} from '../controllers/classController.js'
import { authorize, protect } from '../middleware/authMiddleware.js'

const router = express.Router()

router.route('/')
  .get(protect, getClasses)
  .post(protect, authorize('admin', 'instructor'), createClass)

router.route('/:id')
  .put(protect, authorize('admin', 'instructor'), updateClass)

export default router
