import '@testing-library/jest-dom/vitest';
import { cleanup, configure } from '@testing-library/react';
import { afterEach } from 'vitest';

// Give findBy... queries more time than the 1 second default, for slower machines.
configure({ asyncUtilTimeout: 5000 });

// Remove rendered components and saved logins between tests so they cannot affect each other.
afterEach(() => {
  cleanup();
  localStorage.clear();
});
