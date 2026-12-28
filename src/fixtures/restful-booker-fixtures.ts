import { test as base } from '@playwright/test';
import { BookingClient } from '../clients/booking-client';
import { env } from '../config/env';
import { buildBooking } from '../data/booking-factory';
import { Booking, CreateBookingResponse } from '../types/booking';

type RestfulBookerFixtures = {
  bookingApi: BookingClient;
  token: string;
  createdBooking: { id: number; data: Booking };
};

export const test = base.extend<RestfulBookerFixtures>({
  //A request context with the base URL and Accept header build in.
  bookingApi: async ({ playwright }, use) => {
    const context = await playwright.request.newContext({
      baseURL: env.restfulBooker.baseUrl,
      extraHTTPHeaders: { Accept: 'application/json' },
    });
    await use(new BookingClient(context));
    await context.dispose(); //teardown: close the connection
  },

  //A fresh token. Fixtures can use other fixture (here: bookingApi)
  token: async ({ bookingApi }, use) => {
    const { username, password } = env.restfulBooker;
    const response = await bookingApi.createToken(username, password);
    const body = await response.json();

    //Not response.ok(): wrong credentials ALSO return 200 (finding 6)!
    if (!body.token) {
      throw new Error(`Setup failed: no token from POST /auth: ${JSON.stringify(body)}`);
    }
    await use(body.token);
  },
  // A booking that exists before the test starts, and is deleted after it.
  createdBooking: async ({ bookingApi, token }, use) => {
    const data = buildBooking();
    const response = await bookingApi.create(data);
    if (response.status() !== 200) {
      throw new Error(`Setup failed: POST /booking returned ${response.status()}`);
    }
    const body: CreateBookingResponse = await response.json();
    await use({ id: body.bookingid, data });

    //Teardown. No assertion: if the test already deleted it, this returns 405 (finding 10), and that 's fine.
    await bookingApi.delete(body.bookingid, token);
  },
});

export { expect } from '@playwright/test';
