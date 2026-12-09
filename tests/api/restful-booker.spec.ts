import { test, expect, APIRequestContext } from '@playwright/test';

// 1. Store the address of the API in one place
const BASE_URL = 'https://restful-booker.herokuapp.com';
const NEW_BOOKING = {
  firstname: 'Marie',
  lastname: 'Tester',
  totalprice: 150,
  depositpaid: true,
  bookingdates: { checkin: '2027-01-10', checkout: '2027-01-15' },
};

async function createBooking(request: APIRequestContext): Promise<number> {
  const response = await request.post(`${BASE_URL}/booking`, {
    data: NEW_BOOKING,
    headers: { Accept: 'application/json' },
  });
  expect(response.ok()).toBeTruthy();
  const body = await response.json();
  return body.bookingid;
}

// GET /ping returns 201
// Known issue: #1 (returns 201 instead of 200)
test.fail('GET /ping returns 200', async ({ request }) => {
  const response = await request.get(`${BASE_URL}/ping`);
  expect(response.status()).toBe(200);
});

// GET /booking returns a list of booking ids
test('GET /booking returns a list of booking ids', async ({ request }) => {
  const response = await request.get(`${BASE_URL}/booking`);
  expect(response.ok()).toBeTruthy();

  const body = await response.json();
  expect(Array.isArray(body)).toBe(true);
  expect(body.length).toBeGreaterThan(0);
  expect(body[0]).toHaveProperty('bookingid');
});

//GET /booking/:id returns booking details
test('GET /booking/:id returns booking details', async ({ request }) => {
  //Arrange
  const bookingId = await createBooking(request);

  //Act
  const response = await request.get(`${BASE_URL}/booking/${bookingId}`, {
    headers: { Accept: 'application/json' },
  });

  //Assert
  expect(response.ok()).toBeTruthy();
  expect(await response.json()).toEqual(NEW_BOOKING);
});

// GET /booking/:id with not existing id returns 404
test('GET /booking/9999999 returns 404 for a booking that does not exist', async ({ request }) => {
  const response = await request.get(`${BASE_URL}/booking/9999999`);
  expect(response.status()).toBe(404);

  const body = await response.text();
  expect(body).toBe('Not Found');
});
