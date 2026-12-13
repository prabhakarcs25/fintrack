import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    hookTimeout: 30_000,
    fileParallelism: false, // test files share one database
    env: {
      NODE_ENV: "test",
      MONGODB_URI:
        "mongodb://fintrack:fintrack_dev_pw@localhost:27017/fintrack_test?authSource=admin",
      JWT_ACCESS_SECRET: "test-access-secret-123456",
      JWT_REFRESH_SECRET: "test-refresh-secret-123456",
      BCRYPT_COST: "4",
      LOG_LEVEL: "silent",
    },
  },
});
