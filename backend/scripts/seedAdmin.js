import bcrypt from 'bcryptjs';
import readline from 'readline/promises';
import { stdin as input, stdout as output } from 'process';
import { connectDatabase, disconnectDatabase } from '../config/db.js';
import { User } from '../models/index.js';

const STRONG_PASSWORD_REGEX =
  /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*(),.?":{}|<>_\-\\[\]/~`+=;]).{8,72}$/;

async function promptForMissingFields() {
  const rl = readline.createInterface({ input, output });
  try {
    const name =
      process.env.ADMIN_SEED_NAME || (await rl.question('Admin Full Name: '));
    const username =
      process.env.ADMIN_SEED_USERNAME || (await rl.question('Admin Username: '));
    const email =
      process.env.ADMIN_SEED_EMAIL || (await rl.question('Admin Email: '));
    const password =
      process.env.ADMIN_SEED_PASSWORD || (await rl.question('Admin Password: '));
    return { name, username, email, password };
  } finally {
    rl.close();
  }
}

async function seedAdmin() {
  const shouldUpdate = process.argv.includes('--update');
  const dbResult = await connectDatabase();
  if (!dbResult.connected) {
    console.error(
      'Cannot seed admin: MongoDB is not connected. Set MONGODB_URI in backend/.env.'
    );
    process.exit(1);
  }

  try {
    const existing = await User.findOne({ role: 'admin' })
      .select('_id username email')
      .lean();
    if (existing && !shouldUpdate) {
      console.log(
        `Admin account already exists (${existing.email || existing.username}). Skipping seed.`
      );
      return;
    }

    const { name, username, email, password } = await promptForMissingFields();
    const cleanPassword = (password || '').trim();

    if (!name?.trim() || !username?.trim() || !email?.trim() || !cleanPassword) {
      console.error('All fields (name, username, email, password) are required.');
      process.exit(1);
    }

    if (!STRONG_PASSWORD_REGEX.test(cleanPassword) || cleanPassword.includes('replace_with_')) {
      console.error(
        'Password must be 8–72 characters with uppercase, lowercase, number, and special character (and not a placeholder).'
      );
      process.exit(1);
    }

    const passwordHash = await bcrypt.hash(cleanPassword, 12);

    if (existing && shouldUpdate) {
      const updated = await User.findByIdAndUpdate(
        existing._id,
        {
          $set: {
            name: name.trim(),
            username: username.trim().toLowerCase(),
            email: email.trim().toLowerCase(),
            passwordHash,
          },
        },
        { new: true }
      );
      console.log(
        `✓ Admin credentials updated successfully: ${updated.username} (${updated.email})`
      );
      return;
    }

    const created = await User.create({
      name: name.trim(),
      username: username.trim().toLowerCase(),
      email: email.trim().toLowerCase(),
      passwordHash,
      role: 'admin',
      status: 'active',
    });

    console.log(
      `✓ Initial admin created successfully: ${created.username} (${created.email})`
    );
  } finally {
    await disconnectDatabase();
  }
}

seedAdmin().catch((err) => {
  console.error('Admin seed failed:', err);
  process.exit(1);
});
