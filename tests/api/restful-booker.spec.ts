import { test, expect, APIRequestContext } from '@playwright/test';

const NEW_BOOKING = {
    firstname: 'Marie',
    lastname: 'Tester',
    totalprice: 150,
    depositpaid: true,
    bookingdates: {checkin: '2027-01-10', checkout: '2027-01-15'}
}

async function getToken(request: APIRequestContext): Promise<string> {
    const response = await request.post(`${BASE_URL}/auth`, {
        data: { username: 'admin', password: 'password123'},
    });
    expect(response.ok()).toBeTruthy();
    const body = await response.json();
    return body.token;
    
}

async function createBooking(request: APIRequestContext): Promise<number> {
    const response = await request.post(`${BASE_URL}/booking`,{
        data: NEW_BOOKING,
        headers: { Accept: 'application/json'},
    });
    expect(response.ok()).toBeTruthy();
    const body = await response.json();
    return body.bookingid;
    
}

// 1. Store the address of the API in one place
const BASE_URL = 'https://restful-booker.herokuapp.com';

// 2. First test
test('health check: /ping responds', async ({ request }) => {
  const response = await request.get(`${BASE_URL}/ping`);
  // Restful Booker returns 201 here instead of 200: one of its known quirks
  expect(response.status()).toBe(201);
});

// 3. Second test
test('GET /booking returns a list of booking ids', async ({ request }) => {
  const response = await request.get(`${BASE_URL}/booking`);
  expect(response.ok()).toBeTruthy();

  const body = await response.json();
  expect(Array.isArray(body)).toBe(true);
  expect(body.length).toBeGreaterThan(0);
  expect(body[0]).toHaveProperty('bookingid');
});

// 4. Third test
test('GET /booking/:id returns booking details', async ({ request }) => {
  //Arrange
  const bookingId = await createBooking(request);
  
  //Act
  const response = await request.get(`${BASE_URL}/booking/${bookingId}`, {
    headers: {Accept : 'application/json'}
  });

  //Assert
  expect(response.ok()).toBeTruthy();
  const body = await response.json();
  expect(body).toMatchObject({
    firstname: expect.any(String),
    lastname: expect.any(String),
    totalprice: expect.any(Number),
  });
});

// 5. Fourth test
test('GET /booking/9999999 returns 404 for a booking that does not exist', async ({ request }) => {
  const response = await request.get(`${BASE_URL}/booking/9999999`);
  expect(response.status()).toBe(404);

  const body = await response.text();
  expect(body).toBe('Not Found');
});
