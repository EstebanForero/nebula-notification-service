import { beforeAll, afterAll } from "bun:test";

process.env.NODE_ENV = process.env.NODE_ENV || "test";
process.env.JWT_SECRET = process.env.JWT_SECRET || "test-jwt-secret-for-testing";

beforeAll(() => {
  if (process.env.CI || process.env.CLAUDECODE) {
    global.console = {
      ...console,
      log: () => {},
      info: () => {},
    };
  }
});

afterAll(() => {
  delete process.env.NODE_ENV;
  delete process.env.JWT_SECRET;
});
