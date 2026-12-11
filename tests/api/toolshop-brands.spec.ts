import { APIRequestContext, expect, test } from '@playwright/test';
const BASE_URL = 'https://api.practicesoftwaretesting.com';

const ADMIN = { email: 'admin@practicesoftwaretesting.com', password: 'welcome01' };
const CUSTOMER = { email: 'customer@practicesoftwaretesting.com', password: 'welcome01' };

function newBrand() {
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

async function createBrand(
  request: APIRequestContext,
  brand: { name: string; slug: string },
): Promise<string> {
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

  const body = await response.json();
  expect(body.id).toEqual(expect.any(String));
  expect(body).toMatchObject(brand);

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
  expect(response.status()).toBe(200);
  const body = await response.json();
  expect(body).toContainEqual(expect.objectContaining({ id: brandId }));

  //clean
  await deleteBrand(request, brandId);
});

test('PUT /brands/:id updates name and slug', async ({ request }) => {
  const brand = newBrand();
  const brandId = await createBrand(request, brand);
  const updateBrand = newBrand();

  const response = await request.put(`${BASE_URL}/brands/${brandId}`, {
    data: updateBrand,
  });
  expect(response.status()).toBe(200);
  const body = await response.json();
  expect(body.success).toBe(true);

  const afterUpdateResponse = await request.get(`${BASE_URL}/brands/${brandId}`);
  expect(afterUpdateResponse.status()).toBe(200);
  const afterUpdateBody = await afterUpdateResponse.json();
  expect(afterUpdateBody).toMatchObject({ id: brandId, ...updateBrand });

  //clean
  await deleteBrand(request, brandId);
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
  const body = await response.json();
  expect(body.success).toBe(true);

  const afterUpdateResponse = await request.get(`${BASE_URL}/brands/${brandId}`);
  expect(afterUpdateResponse.status()).toBe(200);
  const afterUpdateBody = await afterUpdateResponse.json();
  expect(afterUpdateBody).toMatchObject({ id: brandId, ...expectedBrand });

  //clean
  await deleteBrand(request, brandId);
});

test('PUT /brands/:id with only a name returns 200', async ({ request }) => {
  const brand = newBrand();
  const brandId = await createBrand(request, brand);
  const updateBrand = newBrand();
  const expectedBrand = { ...brand, name: updateBrand.name };

  const response = await request.put(`${BASE_URL}/brands/${brandId}`, {
    data: { name: updateBrand.name },
  });
  expect(response.status()).toBe(200);

  //clean
  await deleteBrand(request, brandId);
});

test('PUT /brands/:id without a body does not change the brand', async ({ request }) => {
  const brand = newBrand();
  const brandId = await createBrand(request, brand);

  await request.put(`${BASE_URL}/brands/${brandId}`);

  const getResponse = await request.get(`${BASE_URL}/brands/${brandId}`);
  const body = await getResponse.json();
  expect(body).toMatchObject({ id: brandId, ...brand });

  //clean
  await deleteBrand(request, brandId);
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

test('DELETE /brands/:id with an admin token removes the brand', async ({ request }) => {
  const brand = newBrand();
  const brandId = await createBrand(request, brand);

  const token = await getToken(request, ADMIN);
  const deleteResponse = await request.delete(`${BASE_URL}/brands/${brandId}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  expect(deleteResponse.status()).toBe(204);

  const response = await request.get(`${BASE_URL}/brands/${brandId}`);
  expect(response.status()).toBe(404);
  const body = await response.json();
  expect(body.message).toBe('Requested item not found');
});

test('cleanup: delete my leftover brands', async ({ request }) => {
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
