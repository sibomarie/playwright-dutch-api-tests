// 1. Load two tools from Playwright
import { test, expect, request } from '@playwright/test';

// 2. Store the address of the API in one place
const BASE_URL = 'https://restful-booker.herokuapp.com';

// 3. First test
test('health check: /ping responds', async ({ request }) => {
  const response = await request.get(`${BASE_URL}/ping`);
  // Restful Booker returns 201 here instead of 200: one of its known quirks
  expect(response.status()).toBe(200);
});

// 4. Second test
test('GET /booking returns a list of booking ids', async ({ request }) => {
  const response = await request.get(`${BASE_URL}/booking`);
  expect(response.ok()).toBeTruthy();

  const body = await response.json();
  expect(Array.isArray(body)).toBe(true);
  expect(body.length).toBeGreaterThan(0);
  expect(body[0]).toHaveProperty('bookingid');
});

// 5. Third test
test('Get /booking/:id returns booking details', async({ request}) => {
    const response = await request.get(`${BASE_URL}/booking/1`);
    expect(response.ok()).toBeTruthy();

    const body = await response.json();
    expect(body).toMatchObject({
        firstname:expect.any(String),
        lastname:expect.any(String),
        totalprice:expect.any(Number)
    })

});

// 6. Fourth test
test('GET /booking/9999999 returns not found', async({ request }) =>{
    const response = await request.get(`${BASE_URL}/booking/9999999`);
    expect(response.status()).toBe(404);

    const body = await response.text();
    expect(body).toMatch('Not Found');
});