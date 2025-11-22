// Bun test configuration file
// This file configures Bun's test runner

export default {
  // Test files to include
  testMatch: [
    "**/*.test.{js,jsx,ts,tsx}",
    "**/*.{test,spec}.{js,jsx,ts,tsx}",
  ],

  // Files to ignore
  testIgnore: [
    "node_modules/",
    "dist/",
    ".git/",
  ],

  // Preload test setup file
  preload: ["./tests/setup.ts"],

  // Test environment
  // "node" is default for Bun, which works well for our backend service

  // Coverage configuration
  coverageThreshold: {
    global: {
      branches: 80,
      functions: 80,
      lines: 80,
      statements: 80,
    },
  },

  // Coverage reporters
  coverageReporters: ["text", "lcov"],

  // Coverage directory
  coverageDirectory: "coverage",

  // Files to include in coverage
  collectCoverageFrom: [
    "src/**/*.{js,jsx,ts,tsx}",
    "!src/**/*.d.ts",
    "!src/main.ts", // Usually not worth testing entry points
  ],
};