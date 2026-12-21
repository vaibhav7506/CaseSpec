import '@testing-library/jest-dom';
import { toHaveNoViolations } from 'jest-axe';
import { resetSeedData, setForceNextError } from '@mocks/db';
import { server } from '@mocks/server';

expect.extend(toHaveNoViolations);

beforeAll(() => {
  server.listen({ onUnhandledRequest: 'error' });
});

afterEach(() => {
  server.resetHandlers();
  setForceNextError(false);
  resetSeedData();
});

afterAll(() => {
  server.close();
});
