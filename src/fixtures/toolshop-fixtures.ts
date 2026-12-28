import { test as base } from '@playwright/test';
import { BrandClient } from '../clients/brand-client';
import { env } from '../config/env';
import { buildBrand } from '../data/brand-factory.ts';
import { Brand, BrandResponse } from '../types/brand';

type ToolshopFixture = {
  brandApi: BrandClient;
  adminToken: string;
  customerToken: string;
  createdBrand: { id: string; data: Brand };
  brandsToDelete: string[];
};

export const test = base.extend<ToolshopFixture>({
  brandApi: async ({ playwright }, use) => {
    const context = await playwright.request.newContext({
      baseURL: env.toolshop.baseUrl,
      extraHTTPHeaders: { Accept: 'application/json' },
    });
    await use(new BrandClient(context));
    await context.dispose();
  },

  adminToken: async ({ brandApi }, use) => {
    const { email, password } = env.toolshop.admin;
    const response = await brandApi.login(email, password);
    const body = await response.json();

    if (!body.access_token) {
      throw new Error(`Setup failed: no token from POST /user/login: ${JSON.stringify(body)}`);
    }
    await use(body.access_token);
  },

  customerToken: async ({ brandApi }, use) => {
    const { email, password } = env.toolshop.customer;
    const response = await brandApi.login(email, password);
    const body = await response.json();

    if (!body.access_token) {
      throw new Error(`Setup failed: no token from POST /user/login: ${JSON.stringify(body)}`);
    }
    await use(body.access_token);
  },

  createdBrand: async ({ brandApi, adminToken }, use) => {
    const data = buildBrand();
    const response = await brandApi.create(data);
    if (response.status() !== 201) {
      throw new Error(`Setup failed: POST /brands returned ${response.status()}`);
    }

    const body: BrandResponse = await response.json();

    await use({ id: body.id, data });

    //Teardown
    await brandApi.delete(body.id, adminToken);
  },

  brandsToDelete: async ({ brandApi, adminToken }, use) => {
    const ids: string[] = [];

    await use(ids);

    for (const id of ids.filter(Boolean)) {
      await brandApi.delete(id, adminToken);
    }
  },
});

export { expect } from '@playwright/test';
