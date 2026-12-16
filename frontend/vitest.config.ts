import { defineConfig } from 'vitest/config';

// Keep the development servers usable while running the suite on low-memory machines.
export default defineConfig({ test: { fileParallelism: false } });
