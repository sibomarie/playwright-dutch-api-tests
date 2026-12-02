import { APIRequest, APIRequestContext, expect, request, test } from '@playwright/test';

const BASE_URL = 'https://restful-booker.herokuapp.com';
const NEW_BOOKING = {
  firstname: 'Marie',
  lastname: 'Tester',
  totalprice: 150,
  depositpaid: true,
  bookingdates: { checkin: '2027-01-10', checkout: '2027-01-15' },
};

async function getToken(request: APIRequestContext): Promise<string> {
  const response = await request.post(`${BASE_URL}/auth`, {
    data: { username: 'admin', password: 'password123' },
  });
  expect(response.ok()).toBeTruthy();
  const body = await response.json();
  return body.token;
}

async function createBooking(request: APIRequestContext): Promise<number> {
  const response = await request.post(`${BASE_URL}/booking`, {
    data: NEW_BOOKING,
    headers: { Accept: 'application/json' },
  });
  expect(response.ok()).toBeTruthy();
  const body = await response.json();
  return body.bookingid;
}

test('POST /auth with valid credentials returns a token', async ({ request }) => {
  const response = await request.post(`${BASE_URL}/auth`, {
    data: { username: 'admin', password: 'password123' },
  });
  expect(response.ok()).toBeTruthy();

  const body = await response.json();
  expect(body).toHaveProperty('token');
  expect(typeof body.token).toBe('string');
  expect(body.token.length).toBeGreaterThan(0);
});

test.fail('POST/auth with invalid credentials returns 401', async ({ request }) => {
  const response = await request.post(`${BASE_URL}/auth`, {
    data: { username: 'wrongusername', password: 'password123' },
  });
  expect(response.status()).toBe(401);
  const body = await response.json();
  expect(body).not.toHaveProperty('token');
});

test('POST /booking creates a booking with the data that was sent', async ({ request }) => {
  const response = await request.post(`${BASE_URL}/booking`, {
    data: NEW_BOOKING,
    headers: { Accept: 'application/json' },
  });
  expect(response.ok()).toBeTruthy();
  const body = await response.json();
  expect(body.bookingid).toEqual(expect.any(Number));
  expect(body.booking).toEqual(NEW_BOOKING);
});

test('GET /booking/:id returns the booking that was created', async ({ request }) => {
  //Arrange
  const bookingid = await createBooking(request);

  //Act
  const response = await request.get(`${BASE_URL}/booking/${bookingid}`, {
    headers: { Accept: 'application/json' },
  });

  //Assert
  expect(response.ok()).toBeTruthy();
  expect(await response.json()).toEqual(NEW_BOOKING);
});

test('PUT /booking/:id with a token updates the whole booking', async ({ request }) => {
  const token = await getToken(request);
  const bookingId = await createBooking(request);

  const update = {
    ...NEW_BOOKING,
    firstname: 'Marie-Claire',
    totalprice: 200,
    bookingdates: { checkin: '2027-03-10', checkout: '2027-03-15' },
  };
  const response = await request.put(`${BASE_URL}/booking/${bookingId}`, {
    data: update,
    headers: { Accept: 'application/json', Cookie: `token=${token}` },
  });

  expect(response.ok()).toBeTruthy();
  expect(await response.json()).toEqual(update);
});

test('PATCH /booking/:id changes only the fields that were sent', async ({ request }) => {
  const token = await getToken(request);
  const bookingId = await createBooking(request);

  const response = await request.patch(`${BASE_URL}/booking/${bookingId}`, {
    data: { additionalneeds: 'Late checkout' },
    headers: { Accept: 'application/json', Cookie: `token=${token}` },
  });

  expect(response.ok()).toBeTruthy();

  const body = await response.json();
  expect(body.additionalneeds).toBe('Late checkout');

  expect(body.firstname).toBe(NEW_BOOKING.firstname);
  expect(body.totalprice).toBe(NEW_BOOKING.totalprice);
});

test('DELETE /booking/:id removes the booking', async ({ request }) => {
  const token = await getToken(request);
  const bookingId = await createBooking(request);

  await request.delete(`${BASE_URL}/booking/${bookingId}`, {
    headers: { Cookie: `token=${token}` },
  });

  const getResponse = await request.get(`${BASE_URL}/booking/${bookingId}`);
  expect(getResponse.status()).toBe(404);
});

// Known issue: DELETE returns 201 Created instead of 200 or 204 (see bugs-found.md)
test.fail('DELETE /booking/:id returns 200 or 204', async ({ request }) => {
  const token = await getToken(request);
  const bookingId = await createBooking(request);

  const deleteResponse = await request.delete(`${BASE_URL}/booking/${bookingId}`, {
    headers: { Cookie: `token=${token}` },
  });
  expect([200, 204]).toContain(deleteResponse.status());
});

test('booking lifecycle: create, read, update, delete', async ({ request }) => {
  const token = await getToken(request);
  let bookingId: number;

  await test.step('create', async () => {
    bookingId = await createBooking(request);
    expect(bookingId).toEqual(expect.any(Number));
  });

  await test.step('read', async () => {
    const response = await request.get(`${BASE_URL}/booking/${bookingId}`);
    expect(response.ok()).toBeTruthy();
  });

  await test.step('update', async () => {
    const response = await request.patch(`${BASE_URL}/booking/${bookingId}`, {
      data: { firstname: 'Updated' },
      headers: { Accept: 'application/json', Cookie: `token=${token}` },
    });
    expect(response.ok()).toBeTruthy();
    expect((await response.json()).firstname).toBe('Updated');
  });

  await test.step('delete', async () => {
    await request.delete(`${BASE_URL}/booking/${bookingId}`, {
      headers: { Cookie: `token=${token}` },
    });
    const response = await request.get(`${BASE_URL}/booking/${bookingId}`);
    expect(response.status()).toBe(404);
  });
});
