import * as matchers from '@testing-library/jest-dom/matchers'

// Extend the global `expect` directly (the jest-dom/vitest entry targets a different expect instance under vitest 5).
expect.extend(matchers)
