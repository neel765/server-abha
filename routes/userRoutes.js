import express from 'express'
import {
  createUser,
  deleteUser,
  getUsers,
  updateUser,
} from '../controllers/userController.js'
import { authorize, protect } from '../middleware/authMiddleware.js'

const router = express.Router()

router.route('/')
  .get(protect, getUsers)
  .post(protect, authorize('admin'), createUser)

router.route('/:id')
  .put(protect, updateUser)
  .delete(protect, authorize('admin'), deleteUser)

export default router
