// Runs before each test file. Tests use their own secret, never the one in .env.
process.env.JWT_SECRET = 'test-secret';
process.env.JWT_EXPIRES_IN = '1h';
