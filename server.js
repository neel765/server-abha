import { pathToFileURL } from 'node:url'
import 'dotenv/config'
import cors from 'cors'
import express from 'express'
import rateLimit from 'express-rate-limit'
import helmet from 'helmet'
import morgan from 'morgan'
import { isDemoModeEnabled } from './config/runtime.js'
import { ensureBootstrapAdmin } from './config/bootstrap.js'
import { connectDatabase } from './config/db.js'
import demoRoutes from './demo/routes.js'
import { errorHandler, notFound } from './middleware/errorMiddleware.js'
import announcementRoutes from './routes/announcementRoutes.js'
import attendanceRoutes from './routes/attendanceRoutes.js'
import authRoutes from './routes/authRoutes.js'
import batchRoutes from './routes/batchRoutes.js'
import classRoutes from './routes/classRoutes.js'
import contentRoutes from './routes/contentRoutes.js'
import creditRoutes from './routes/creditRoutes.js'
import dashboardRoutes from './routes/dashboardRoutes.js'
import trialRoutes from './routes/trialRoutes.js'
import userRoutes from './routes/userRoutes.js'

export function createApp({ demoMode = isDemoModeEnabled() } = {}) {
  const app = express()
  const allowedOrigins = process.env.CLIENT_ORIGIN
    ? process.env.CLIENT_ORIGIN.split(',').map((value) => value.trim()).filter(Boolean)
    : []

  app.use(cors({
    origin: allowedOrigins.length ? allowedOrigins : true,
    credentials: true,
  }))
  app.use(helmet())
  app.use(rateLimit({
    windowMs: 15 * 60 * 1000,
    max: Number(process.env.RATE_LIMIT_MAX) || 200,
  }))
  app.use(express.json({ limit: '1mb' }))
  app.use(express.urlencoded({ extended: true }))

  if (process.env.NODE_ENV !== 'production') {
    app.use(morgan('dev'))
  }

  app.get('/api/health', (_request, response) => {
    response.json({
      success: true,
      message: demoMode
        ? 'Abha portal API is running in demo mode.'
        : 'Abha portal API is running.',
    })
  })

  if (demoMode) {
    app.use('/api', demoRoutes)
  } else {
    app.use('/api/auth', authRoutes)
    app.use('/api/users', userRoutes)
    app.use('/api/classes', classRoutes)
    app.use('/api/attendance', attendanceRoutes)
    app.use('/api/credits', creditRoutes)
    app.use('/api/content', contentRoutes)
    app.use('/api/announcements', announcementRoutes)
    app.use('/api/batches', batchRoutes)
    app.use('/api/trials', trialRoutes)
    app.use('/api/dashboard', dashboardRoutes)
  }

  app.use(notFound)
  app.use(errorHandler)

  return app
}

export async function startServer({
  port = Number(process.env.PORT) || 5000,
  demoMode = isDemoModeEnabled(),
} = {}) {
  if (!demoMode) {
    await connectDatabase()
    await ensureBootstrapAdmin()
  }

  const app = createApp({ demoMode })

  return new Promise((resolve) => {
    const server = app.listen(port, () => {
      console.info(
        demoMode
          ? `API server listening on port ${port} in demo mode`
          : `API server listening on port ${port}`,
      )

      resolve({ app, server, port, demoMode })
    })
  })
}

const isDirectRun = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href

if (isDirectRun) {
  startServer().catch((error) => {
    console.error('Failed to start API server.', error)
    process.exit(1)
  })
}
