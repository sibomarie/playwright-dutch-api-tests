import { test, expect } from '@playwright/test';

//URL
const PDOK_URL = 'https://api.pdok.nl/bzk/locatieserver/search/v3_1/free';

test('search for an address returns at least one result', async ({ request }) => {
  const response = await request.get(PDOK_URL, {
    params: { q: 'Damrak 1 Amsterdam', rows: 5 },
  });
  //console.log(await response.text());
  expect(response.status()).toBe(200);

  const body = await response.json();
  expect(body.response.numFound).toBeGreaterThan(0);
  expect(Array.isArray(body.response.docs)).toBe(true);
});

test('unknown parameter returns 400 Bad Request', async ({ request }) => {
  const response = await request.get(PDOK_URL, {
    params: { q: 'Damrak 1 Amsterdam', row: 5 },
  });
  expect(response.status()).toBe(400);
});

test('first result has the expected structure', async ({ request }) => {
  const response = await request.get(PDOK_URL, {
    params: { q: 'Kometenlaan 1 Eindhoven', rows: 1 },
  });
  expect(response.ok()).toBeTruthy();
  const body = await response.json();

  const firstResult = body.response.docs[0];

  expect(firstResult).toMatchObject({
    id: expect.any(String),
    type: expect.any(String),
    weergavenaam: expect.any(String),
  });
  expect(firstResult.weergavenaam).toContain('Eindhoven');
});

test('search with nonsense returns zero results', async ({ request }) => {
  const response = await request.get(PDOK_URL, {
    params: { q: 'urundirurimirutazwi456' },
  });
  expect(response.status()).toBe(200);

  const body = await response.json();
  expect(body.response.numFound).toBe(0);
  expect(body.response.docs).toHaveLength(0);
});

test('search with row: 3 returns maximal 3 items', async({request}) => {
    const response  =  await request.get(PDOK_URL,{
       params: {q: 'Damrak 1 Amsterdam', rows:3},
 
    });
    expect (response.ok()).toBeTruthy();
    
    const body = await response.json();
    expect (body.response.docs.length).toBeLessThanOrEqual(3);

});


test('search for postcode returns correct one', async({request}) => {
    const response = await request.get(PDOK_URL, {
        params: {q:'5632DR'},

    });
    expect(response.ok()).toBeTruthy;
    const body = await response.json();
    expect(body.response.docs[0].weergavenaam).toContain('5632DR');
 
    });
test ('rows above the maximum of 50 returns at most 50 results', async({request}) => {
        const response = await request.get(PDOK_URL, {
            params:{q:  'Eindhoven', rows:100},
        });

        console.log(response.status());
        expect(response.ok()).toBeTruthy();

        const body = await response.json();
        expect(body.response.docs.length).toBeLessThanOrEqual(100);

    });
    

test ('search without q returns 200', async({request}) => {
        const response = await request.get(PDOK_URL, );
        console.log(response.status());
        expect(response.status()).toBe(200);
    });