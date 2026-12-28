import bcrypt from "bcryptjs";

const BCRYPT_COST_FACTOR = 12;

// Precomputed valid bcrypt hash (cost 12) used when a user email is not found
// so login responses take comparable time and mitigate user-enumeration timing attacks.
const DUMMY_PASSWORD_HASH =
  "$2b$12$CwTycUXWue0Thq9StjUM0uJ8l6p3e8W1cN8X8oQ9hS0v4tK2bM5Hy";

export async function hashPassword(plainPassword: string): Promise<string> {
  return bcrypt.hash(plainPassword, BCRYPT_COST_FACTOR);
}

export async function verifyPassword(
  plainPassword: string,
  passwordHash: string,
): Promise<boolean> {
  return bcrypt.compare(plainPassword, passwordHash);
}

export async function verifyAgainstDummyHash(
  plainPassword: string,
): Promise<void> {
  await bcrypt.compare(plainPassword, DUMMY_PASSWORD_HASH);
}
