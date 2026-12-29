import { vi } from 'vitest';

vi.mock('three', async (importOriginal) =>
  (await import('./fake-three.js')).withFakeRenderer(importOriginal),
);
