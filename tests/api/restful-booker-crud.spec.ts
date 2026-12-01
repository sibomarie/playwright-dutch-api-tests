import { expect, test, APIRequestContext } from '@playwright/test';

const BASE_URL = 'https://restful-booker.herokuapp.com';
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



test('POST /auth with valid credentials return a token', async ({ request }) => {

    const response = await request.post(`${BASE_URL}/auth`, {
        data: { username: 'admin', password: 'password123' },
    });
    expect(response.ok()).toBeTruthy();

    const body = await response.json();
    expect(body).toHaveProperty('token');
    console.log(body.token);
    expect(typeof body.token).toBe('string');
    expect(body.token.length).toBeGreaterThan(0);
});

test.fail('POST/auth with invalid credentials return 401', async({request}) => {
    const response = await request.post(`${BASE_URL}/auth`, {
        data:{ username: 'wrongusername', password: 'password123'},
    });
    expect(response.status()).toBe(401);
    const body = await response.json();
    expect(body.token).not.toHaveProperty('token')
    
});

test('POST /booking create a booking with the data that was sent', async({request}) =>{
    const response = await request.post(`${BASE_URL}/booking`, {
        data: NEW_BOOKING,
        headers: { Accept: 'application/json'},
    });
    expect(response.ok()).toBeTruthy();
    const body = await response.json();
    console.log(body.booking);
    expect(body.bookingid).toEqual(expect.any(Number));
    expect(body.booking).toEqual(NEW_BOOKING)
});


test('GET /booking/:id returns the boooking that was created', async({request})=>{
    //Arrange
    const bookingid = await createBooking(request);

    //Act
    const response = await request.get(`${BASE_URL}/booking/${bookingid}`,{
        headers: {Accept : 'application/json'},
    });

    //Assert
    expect(response.ok()).toBeTruthy();
    expect(await response.json()).toEqual(NEW_BOOKING);
});
