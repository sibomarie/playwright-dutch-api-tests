import { APIRequestContext, expect, test } from '@playwright/test';
import { env } from '../../src/config/env';
import { Brand, BrandResponse, UpdateResponse } from '../../src/types/brand';

const BASE_URL = env.toolshop.baseUrl.replace(/\/$/, '');
const ADMIN = env.toolshop.admin;
const CUSTOMER = env.toolshop.customer;

function newBrand(): Brand {
  const unique = Date.now();
  return { name: `Marie Brand ${unique}`, slug: `marie-brand-${unique}` };
}

// Helper 1: log in as a user and return the access token.
async function getToken(
  request: APIRequestContext,
  user: { email: string; password: string },
): Promise<string> {
  const response = await request.post(`${BASE_URL}/users/login`, { data: user });
  expect(response.status()).toBe(200);
  const body = await response.json();
  return body.access_token;
}

// Helper 2: create a brand and return its id.
// NEW: the id is a string here, not a number.

async function createBrand(request: APIRequestContext, brand: Brand): Promise<string> {
  const response = await request.post(`${BASE_URL}/brands`, { data: brand });
  expect(response.status()).toBe(201);
  const body = await response.json();
  return body.id;
}

// Helper 3: delete a brand (cleanup). Needs an admin token.
async function deleteBrand(request: APIRequestContext, brandId: string): Promise<void> {
  const token = await getToken(request, ADMIN);
  const response = await request.delete(`${BASE_URL}/brands/${brandId}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  expect(response.status()).toBe(204);
}

test('POST /brands creates a brand and returns 201', async ({ request }) => {
  const brand = newBrand();
  const response = await request.post(`${BASE_URL}/brands`, { data: brand });
  expect(response.status()).toBe(201);

  const body: BrandResponse = await response.json();
  expect(body.id).toEqual(expect.any(String));
  expect(body).toMatchObject({ ...brand });

  // Cleanup: we created it, so we delete it
  await deleteBrand(request, body.id);
});

test('GET /brands/{brandId} returns brand that was created', async ({ request }) => {
  const brand = newBrand();
  const brandId = await createBrand(request, brand);

  const response = await request.get(`${BASE_URL}/brands/${brandId}`);

  expect(response.status()).toBe(200);
  const body = await response.json();
  const brand_id = body.id;
  expect(body).toMatchObject({ id: brand_id, ...brand });

  //clean
  await deleteBrand(request, brandId);
});

test('GET /brands/search?q=... finds the brand that was created', async ({ request }) => {
  const brand = newBrand();
  const brandId = await createBrand(request, brand);

  const response = await request.get(`${BASE_URL}/brands/search`, {
    params: { q: brand.name },
  });

  const body = await response.json();
  //clean
  await deleteBrand(request, brandId);

  expect(response.status()).toBe(200);
  expect(body).toContainEqual(expect.objectContaining({ id: brandId }));
});

test('PUT /brands/:id updates name and slug', async ({ request }) => {
  const brand = newBrand();
  const brandId = await createBrand(request, brand);
  const updateBrand = newBrand();

  const response = await request.put(`${BASE_URL}/brands/${brandId}`, {
    data: updateBrand,
  });
  expect(response.status()).toBe(200);
  const body: UpdateResponse = await response.json();
  expect(body.success).toBe(true);

  const afterUpdateResponse = await request.get(`${BASE_URL}/brands/${brandId}`);
  const afterUpdateBody: UpdateResponse = await afterUpdateResponse.json();

  // clean
  await deleteBrand(request, brandId);

  expect(afterUpdateResponse.status()).toBe(200);
  expect(afterUpdateBody).toMatchObject({ id: brandId, ...updateBrand });
});

test('PATCH /brands/:id changes only the name', async ({ request }) => {
  const brand = newBrand();
  const brandId = await createBrand(request, brand);
  const updateBrand = newBrand();
  const expectedBrand = { ...brand, name: updateBrand.name };

  const response = await request.patch(`${BASE_URL}/brands/${brandId}`, {
    data: { name: updateBrand.name },
  });
  expect(response.status()).toBe(200);
  const body: UpdateResponse = await response.json();
  expect(body.success).toBe(true);

  const afterUpdateResponse = await request.get(`${BASE_URL}/brands/${brandId}`);
  const afterUpdateBody = await afterUpdateResponse.json();

  // clean
  await deleteBrand(request, brandId);

  expect(afterUpdateResponse.status()).toBe(200);
  expect(afterUpdateBody).toMatchObject({ id: brandId, ...expectedBrand });
});

test('PUT /brands/:id with only a name returns 200', async ({ request }) => {
  const brand = newBrand();
  const brandId = await createBrand(request, brand);
  const updateBrand = newBrand();

  const response = await request.put(`${BASE_URL}/brands/${brandId}`, {
    data: { name: updateBrand.name },
  });

  // clean
  await deleteBrand(request, brandId);

  expect(response.status()).toBe(200);
});

test('PUT /brands/:id without a body does not change the brand', async ({ request }) => {
  const brand = newBrand();
  const brandId = await createBrand(request, brand);

  await request.put(`${BASE_URL}/brands/${brandId}`);

  const getResponse = await request.get(`${BASE_URL}/brands/${brandId}`);
  const body = await getResponse.json();

  // clean
  await deleteBrand(request, brandId);

  expect(body).toMatchObject({ id: brandId, ...brand });
});

test('DELETE /brands/:id with an admin token removes the brand', async ({ request }) => {
  const brand = newBrand();
  const brandId = await createBrand(request, brand);

  const token = await getToken(request, ADMIN);
  const deleteResponse = await request.delete(`${BASE_URL}/brands/${brandId}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  expect(deleteResponse.status()).toBe(204);

  const response = await request.get(`${BASE_URL}/brands/${brandId}`);
  const body = await response.json();

  expect(response.status()).toBe(404);
  expect(body.message).toBe('Requested item not found');
});

// eslint-disable-next-line playwright/expect-expect, playwright/no-skipped-test -- emergency cleanup tool, not a test; run by hand when brands are left over
test.skip('cleanup: delete my leftover brands', async ({ request }) => {
  // Find my brands with the search (it searches on name)
  const response = await request.get(`${BASE_URL}/brands/search`, {
    params: { q: 'Marie Brand' },
  });
  const brands = await response.json();

  // Safety: only names that START with "Marie Brand"
  const myBrands = brands.filter((b: { name: string }) => b.name.startsWith('Marie Brand'));
  console.log(`Found ${myBrands.length} brands:`, myBrands);

  for (const brand of myBrands) {
    await deleteBrand(request, brand.id);
  }
});

test('Lifecycle of a brand create, read, update, read again, delete, read gives 404', async ({
  request,
}) => {
  const token = await getToken(request, ADMIN);
  const brand = newBrand();
  const updateBrand = newBrand();
  let brandId: string;

  await test.step('create', async () => {
    brandId = await createBrand(request, brand);
    expect(brandId).toEqual(expect.any(String));
  });

  await test.step('read', async () => {
    const response = await request.get(`${BASE_URL}/brands/${brandId}`);
    expect(response.status()).toBe(200);
    expect(await response.json()).toMatchObject({ id: brandId, ...brand });
  });

  await test.step('update', async () => {
    const response = await request.put(`${BASE_URL}/brands/${brandId}`, {
      data: updateBrand,
    });
    expect(response.status()).toBe(200);
    expect((await response.json()).success).toBe(true);
  });

  await test.step('read again', async () => {
    const response = await request.get(`${BASE_URL}/brands/${brandId}`);
    expect(response.status()).toBe(200);
    expect(await response.json()).toMatchObject({ id: brandId, ...updateBrand });
  });

  await test.step('delete', async () => {
    const response = await request.delete(`${BASE_URL}/brands/${brandId}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    expect(response.status()).toBe(204);
  });

  await test.step('read gives 404', async () => {
    const response = await request.get(`${BASE_URL}/brands/${brandId}`);
    expect(response.status()).toBe(404);
  });
});

// T11: correct behaviour (403); the docs don't list 403, see finding 16.
test('DELETE /brands/:id with a customer token returns 403', async ({ request }) => {
  const token = await getToken(request, CUSTOMER);
  const brand = newBrand();
  const brandId = await createBrand(request, brand);

  const deleteResponse = await request.delete(`${BASE_URL}/brands/${brandId}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  expect(await deleteResponse.json()).toEqual({ message: 'Forbidden' });

  const getResponse = await request.get(`${BASE_URL}/brands/${brandId}`);
  const getBody = await getResponse.json();

  //clean
  await deleteBrand(request, brandId);

  expect(deleteResponse.status()).toBe(403);
  expect(getResponse.status()).toBe(200);
  expect(getBody).toMatchObject({ id: brandId, ...brand });
});

//T4
test('POST /brands with an empty body returns 422 with field errors', async ({ request }) => {
  const response = await request.post(`${BASE_URL}/brands`, { data: {} });
  expect(response.status()).toBe(422);
});

//T2
test('POST /brands with a duplicate slug returns 409', async ({ request }) => {
  const brand = newBrand();
  const brandId = await createBrand(request, brand);
  const updateBrand = { ...brand, name: newBrand().name };

  const response = await request.post(`${BASE_URL}/brands`, { data: updateBrand });
  const body = await response.json();

  // clean
  await deleteBrand(request, brandId);

  expect(response.status()).toBe(409);
  expect(body.slug).toEqual(['A brand already exists with this slug.']);
});

//Known issue: #12 PUT /brands/:id without any body returns 200
test.fail('PUT /brands/:id without any body returns 400/422', async ({ request }) => {
  const brand = newBrand();
  const brandId = await createBrand(request, brand);
  const response = await request.put(`${BASE_URL}/brands/${brandId}`);

  //clean
  await deleteBrand(request, brandId);

  expect([400, 422]).toContain(response.status());
});

test('DELETE /brands/:id without a token', async ({ request }) => {
  const brand = newBrand();
  const brandId = await createBrand(request, brand);
  await request.delete(`${BASE_URL}/brands/${brandId}`);

  const getResponse = await request.get(`${BASE_URL}/brands/${brandId}`);
  expect(getResponse.status()).toBe(200);

  //clean
  await deleteBrand(request, brandId);

  expect((await request.get(`${BASE_URL}/brands/${brandId}`)).status()).toBe(404);
});

test('GET /brands/:id with id that does not exist returns 404', async ({ request }) => {
  const response = await request.get(`${BASE_URL}/brands/01ZZZZZZZZZZZZZZZZZZZZZZZZ`);
  const body = await response.json();
  expect(response.status()).toBe(404);
  expect(body.message).toBe('Requested item not found');
});

test('DELETE /brands/:id twice returns 204, then 404', async ({ request }) => {
  const token = await getToken(request, ADMIN);
  const brand = newBrand();
  const brandId = await createBrand(request, brand);

  const response = await request.delete(`${BASE_URL}/brands/${brandId}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  const deleteResponse = await request.delete(`${BASE_URL}/brands/${brandId}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  expect(response.status()).toBe(204);
  expect(deleteResponse.status()).toBe(404);
});

test('POST /brands with a name with 120 characters returns 201', async ({ request }) => {
  const brand = newBrand();
  const name120 = `Marie Brand ${Date.now()}`.padEnd(120, 'a');
  const brand120 = { ...brand, name: name120 };
  const response = await request.post(`${BASE_URL}/brands`, {
    data: brand120,
  });
  const body = await response.json();

  //clean
  if (response.status() === 201) {
    await deleteBrand(request, body.id);
  }

  expect(response.status()).toBe(201);
  expect(body.name).toBe(name120);
});

test('POST /brands with a name longer than 120 characters returns 422', async ({ request }) => {
  const brand = newBrand();
  const name121 = `Marie Brand ${Date.now()}`.padEnd(121, 'a');
  const brand121 = { ...brand, name: name121 };
  const response = await request.post(`${BASE_URL}/brands`, {
    data: brand121,
  });

  const body = await response.json();
  if (response.status() === 201) {
    await deleteBrand(request, body.id);
  }
  expect(response.status()).toBe(422);
  expect(body.name).toEqual(['The name field must not be greater than 120 characters.']);
});
