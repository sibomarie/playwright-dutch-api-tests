import { APIRequestContext } from '@playwright/test';
import { CreateBookingResponse } from '../../src/types/booking';
import { test, expect } from '../../src/fixtures/api-fixtures';
import { buildBooking } from '../../src/data/booking-factory';
import { Booking } from '../../src/types/booking';

const BASE_URL = 'https://restful-booker.herokuapp.com';
const NEW_BOOKING: Booking = {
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
  const body: CreateBookingResponse = await response.json();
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

// E1
// Known issue: #2
test.fail('POST /auth with invalid credentials returns 401', async ({ request }) => {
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
  const body: CreateBookingResponse = await response.json();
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

//Known issue: #3 (returns 201 Created)
test.fail('DELETE /booking/:id returns 200 or 204', async ({ request }) => {
  const token = await getToken(request);
  const bookingId = await createBooking(request);

  const deleteResponse = await request.delete(`${BASE_URL}/booking/${bookingId}`, {
    headers: { Cookie: `token=${token}` },
  });
  expect([200, 204]).toContain(deleteResponse.status());
});

//E2 PUT without token returns 403
// Known issue: #4
test.fail('PUT /booking/:id without token returns 401', async ({ request }) => {
  const bookingId = await createBooking(request);

  const update = {
    ...NEW_BOOKING,
    firstname: 'Marie-Jeanne',
  };

  const response = await request.put(`${BASE_URL}/booking/${bookingId}`, {
    data: update,
    headers: { Accept: 'application/json' },
  });
  expect(response.status()).toEqual(401);
});

//E3 PUT with a fake token returns 403
// Known issue: #4
test.fail('PUT /booking/:id with a fake token returns 401', async ({ request }) => {
  const bookingId = await createBooking(request);
  const token = 'abcd1234';
  const update = {
    ...NEW_BOOKING,
    firstname: 'Marie-Jeanine',
  };

  const response = await request.put(`${BASE_URL}/booking/${bookingId}`, {
    data: update,
    headers: { Accept: 'application/json', Cookie: `token=${token}` },
  });
  expect(response.status()).toEqual(401);
});

//E4 DELETE without a token returns 403
// Known issue: #4
test.fail('DELETE /booking/:id without token returns 401', async ({ request }) => {
  const bookingId = await createBooking(request);

  const response = await request.delete(`${BASE_URL}/booking/${bookingId}`, {
    headers: { Accept: 'application/json' },
  });
  expect(response.status()).toEqual(401);
});

//E5 DELETE a booking that does not exist returns 405
// Known issue: #8
test.fail('DELETE a booking that does not exist returns 404', async ({ request }) => {
  const bookingId = 999999999999;
  const token = await getToken(request);

  const response = await request.delete(`${BASE_URL}/booking/${bookingId}`, {
    headers: { Accept: 'application/json', Cookie: `token=${token}` },
  });

  expect(response.status()).toEqual(404);
});

//E6 POST /booking with missing required fields returns 500 Internal Server Error instead of 400
// Known issue: #6
test.fail('POST /booking without lastname returns 400', async ({ request }) => {
  const MISSING_FIELD_BOOKING = {
    firstname: 'Marie',
    totalprice: 200,
    depositpaid: false,
    bookingdates: { checkin: '2027-01-10', checkout: '2027-01-15' },
  };

  const response = await request.post(`${BASE_URL}/booking`, {
    data: MISSING_FIELD_BOOKING,
    headers: { Accept: 'application/json' },
  });
  expect(response.status()).toEqual(400);
});

//E7 POST /booking with totalprice: -50 returns 200
// Known issue: #9
test.fail('POST /booking with totalprice: -50 returns 400 or 422', async ({ request }) => {
  const WRONG_Value_BOOKING = {
    firstname: 'Marie',
    lastname: 'Tester',
    totalprice: -50,
    depositpaid: true,
    bookingdates: { checkin: '2027-01-10', checkout: '2027-01-15' },
  };

  const response = await request.post(`${BASE_URL}/booking`, {
    data: WRONG_Value_BOOKING,
    headers: { Accept: 'application/json' },
  });
  expect([400, 422]).toContain(response.status());
});

//E8 POST /booking with checkout before checkin returns 200
// Known issue: #9
test.fail('POST /booking with checkout before checkin returns 400 or 422', async ({ request }) => {
  const WRONG_DATE_BOOKING = {
    firstname: 'Marie',
    lastname: 'Tester',
    totalprice: 100,
    depositpaid: false,
    bookingdates: { checkin: '2027-01-20', checkout: '2027-01-15' },
  };

  const response = await request.post(`${BASE_URL}/booking`, {
    data: WRONG_DATE_BOOKING,
    headers: { Accept: 'application/json' },
  });
  expect([400, 422]).toContain(response.status());
});

//E9 POST /booking with totalprice: 'abc' (text instead of a number) returns 200
// Known issue: #7
test.fail(
  'POST /booking with totalprice: abc (text instead of a number) returns 400',
  async ({ request }) => {
    const WRONG_TYPE_BOOKING = {
      firstname: 'Larissa',
      lastname: 'Kare',
      totalprice: 'abcd',
      depositpaid: false,
      bookingdates: { checkin: '2027-01-10', checkout: '2027-01-15' },
    };
    const response = await request.post(`${BASE_URL}/booking`, {
      data: WRONG_TYPE_BOOKING,
      headers: { Accept: 'application/json' },
    });
    expect(response.status()).toEqual(400);
  },
);
//E10 POST /booking with an empty body {} returns 500
// Known issue: #6

test.fail('POST /booking with an empty body {} returns 400', async ({ request }) => {
  const response = await request.post(`${BASE_URL}/booking`, { data: {} });
  expect(response.status()).toEqual(400);
});

//E11 GET /booking/akl (text instead of an id) returns 404
test('GET /booking/akl (text instead of an id)	returns 404', async ({ request }) => {
  const response = await request.get(`${BASE_URL}/booking/akl`);
  expect(response.status()).toEqual(404);
});

// Known issue: #10 (Accept header is case-sensitive, returns 418).
test.fail('GET /booking/:id accepts the Accept header in any letter case', async ({ request }) => {
  const bookingId = await createBooking(request);
  const response = await request.get(`${BASE_URL}/booking/${bookingId}`, {
    headers: { Accept: 'Application/json' },
  });
  expect(response.status()).toEqual(200);
});

test('booking lifecycle: create, read, update, delete', async ({ bookingApi, token }) => {
  const booking = buildBooking();
  const updatedbooking = { ...booking, firstname: 'updated' };
  let bookingId: number;

  await test.step('create', async () => {
    const response = await bookingApi.create(booking);
    expect(response.status()).toBe(200);
    const body: CreateBookingResponse = await response.json();
    bookingId = body.bookingid;
    expect(bookingId).toEqual(expect.any(Number));
  });

  await test.step('read', async () => {
    const response = await bookingApi.get(bookingId);
    expect(response.status()).toBe(200);
  });

  await test.step('update', async () => {
    const response = await bookingApi.update(bookingId, updatedbooking, token);
    expect(response.status()).toBe(200);
    expect((await response.json()).firstname).toBe('updated');
  });

  await test.step('delete', async () => {
    await bookingApi.delete(bookingId, token);
    const response = await bookingApi.get(bookingId);
    expect(response.status()).toBe(404);
  });
});
