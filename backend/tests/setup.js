// Environment for the test suite (runs before every test file).
// The database is never touched: repositories are mocked in each test file.
process.env.NODE_ENV = "test";
process.env.DB_USER = "test";
process.env.DB_PASSWORD = "test";
process.env.DB_NAME = "boost_test";
process.env.JWT_SECRET = "test-secret-only-for-jest";
process.env.APP_URL = "http://localhost:3000";
process.env.SMTP_HOST = "";
