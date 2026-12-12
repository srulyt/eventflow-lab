import { z } from 'zod'

export const DEMO_EMAIL_PATTERN = '[^@]+@(?:[a-zA-Z0-9\\x2d]+\\.)*example\\.com'
export const demoEmail = z.string().trim().email().regex(new RegExp(`^${DEMO_EMAIL_PATTERN}$`, 'i'), 'Use an example.com email address.')
export const demoPhone = z.string().trim().regex(/^555-01\d{2}$/, 'Use a fictional 555-01xx phone number.')
