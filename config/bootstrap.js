import User from '../models/User.js'

export async function ensureBootstrapAdmin() {
  const email = process.env.SEED_ADMIN_EMAIL?.trim().toLowerCase()
  const password = process.env.SEED_ADMIN_PASSWORD?.trim()

  if (!email || !password) {
    return
  }

  const existingAdmin = await User.findOne({ email })

  if (existingAdmin) {
    return
  }

  const name = process.env.SEED_ADMIN_NAME?.trim() || 'Abha Portal Admin'

  await User.create({
    name,
    email,
    password,
    role: 'admin',
    credits: {
      totalCredits: 0,
      usedCredits: 0,
      remainingCredits: 0,
    },
  })

  console.info(`Bootstrap admin created for ${email}`)
}
