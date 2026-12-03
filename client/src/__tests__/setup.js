import '@testing-library/jest-dom/vitest';
import { afterEach, vi } from 'vitest';
import { cleanup } from '@testing-library/react';

globalThis.ResizeObserver = class { observe() {} unobserve() {} disconnect() {} };
globalThis.IntersectionObserver = class { observe() {} unobserve() {} disconnect() {} takeRecords() { return []; } }; // jsdom lacks it (used by scroll animations)
window.scrollTo = () => {};
vi.mock('../components/common/MapView', () => ({ default: () => null })); // Leaflet needs a real browser
afterEach(() => { cleanup(); localStorage.clear(); });
