import { Brand } from '../types/brand';

export function buildBrand(overrides: Partial<Brand> = {}): Brand {
  const unique = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  return {
    name: `Marie Brand ${unique}`,
    slug: `marie-brand-${unique}`,
    ...overrides,
  };
}
