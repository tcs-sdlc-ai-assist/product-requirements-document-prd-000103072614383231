import bcrypt from 'bcryptjs';
import User from './models/User.js';
import CsnpRules from './models/CsnpRules.js';
import { logger } from './middleware/logger.js';

/**
 * Seeds the database with demo users and CSNP rules.
 *
 * Idempotent: skips if users already exist, and upserts CSNP rules
 * by conditionCode so re-runs on subsequent boots are no-ops.
 */
export default async function seed() {
  // ── Users ──────────────────────────────────────────────────────────
  const userCount = await User.countDocuments();

  if (userCount > 0) {
    logger.info(`Seed skipped: ${userCount} user(s) already exist`);
  } else {
    const salt = bcrypt.genSaltSync(10);

    const users = [
      {
        email: 'admin@csnp.com',
        passwordHash: bcrypt.hashSync('Admin123!', salt),
        name: 'Admin User',
        role: 'payer_ops',
      },
      {
        email: 'ops@csnp.com',
        passwordHash: bcrypt.hashSync('Ops12345!', salt),
        name: 'Ops User',
        role: 'payer_ops',
      },
      {
        email: 'claims@csnp.com',
        passwordHash: bcrypt.hashSync('Claims123!', salt),
        name: 'Claims User',
        role: 'claims',
      },
      {
        email: 'care@csnp.com',
        passwordHash: bcrypt.hashSync('Care12345!', salt),
        name: 'Care Manager',
        role: 'care_management',
      },
      {
        email: 'qa@csnp.com',
        passwordHash: bcrypt.hashSync('QaRead123!', salt),
        name: 'QA Reviewer',
        role: 'qa_readonly',
      },
    ];

    await User.insertMany(users);
    logger.info(`Seed: ${users.length} demo users created`);
  }

  // ── CSNP Rules ─────────────────────────────────────────────────────
  const rules = [
    {
      conditionCode: 'I25',
      icd10Pattern: '^I2[0-5]',
      csnpCategory: 'cardiac',
      priority: 10,
    },
    {
      conditionCode: 'E11',
      icd10Pattern: '^E1[0-3]',
      csnpCategory: 'diabetes',
      priority: 10,
    },
    {
      conditionCode: 'J44',
      icd10Pattern: '^J4[0-7]',
      csnpCategory: 'chronic_lung',
      priority: 10,
    },
    {
      conditionCode: 'N18',
      icd10Pattern: '^N18',
      csnpCategory: 'esrd',
      priority: 10,
    },
  ];

  let rulesCreated = 0;

  for (const rule of rules) {
    const result = await CsnpRules.updateOne(
      { conditionCode: rule.conditionCode },
      { $setOnInsert: rule },
      { upsert: true },
    );

    if (result.upsertedCount > 0) {
      rulesCreated += 1;
    }
  }

  if (rulesCreated > 0) {
    logger.info(`Seed: ${rulesCreated} CSNP rule(s) created`);
  } else {
    logger.info('Seed: CSNP rules already exist, skipped');
  }
}
