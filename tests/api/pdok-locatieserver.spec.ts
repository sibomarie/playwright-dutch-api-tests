import { test, expect} from '@playwright/test';

//URL
const PDOK_URL = 'https://api.pdok.nl/bzk/locatieserver/search/v3_1/free';
const PDOK_SUGGEST_URL = 'https://api.pdok.nl/bzk/locatieserver/search/v3_1/suggest';

test('search for an address returns at least one result', async ({ request }) => {
  const response = await request.get(PDOK_URL, {
    params: { q: 'Damrak 1 Amsterdam', rows: 5 },
  });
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

test('search with row: 3 returns maximal 3 at most 3 results', async({request}) => {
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
    expect(response.ok()).toBeTruthy();
    const body = await response.json();
    expect(body.response.docs[0].weergavenaam).toContain('5632DR');
 
    });

test ('rows above the maximum of 100 returns 400 Bad request', async({request}) => {
      const response = await request.get(PDOK_URL, {
        params:{q:  'Eindhoven', rows:101},
      });
          expect(response.status()).toBe(400);

    });
    
// q is optional for /free (official docs). Wiki §5.2 says otherwise: see finding 3.
test('search without q returns 200 (q is optional)', async({request}) => {
        const response = await request.get(PDOK_URL);
        expect(response.status()).toBe(200);
    });

test('q of exact 400 characters is accepted', async({request}) =>{
    const response =await request.get(PDOK_URL, {
        params: {q:'a'.repeat(400)}
     });
    expect(response.status()).toBe(200);

    });

test('q longer than 400 character is rejected', async({request}) =>{
  const response= await request.get( PDOK_URL, {
    params: {q: 'a'.repeat(401)}
  });
  expect(response.status()).toBe(400);

});

test('suggest without q returns 400', async({request})=> {
  const response = await request.get(PDOK_SUGGEST_URL);
  expect(response.status()).toBe(400);
  
});

test('suggest with empty q returns 400', async({request})=> {
  const response = await request.get(PDOK_SUGGEST_URL, {
    params:{q:''},
  });
  expect(response.status()).toBe(400);
  
});

test('suggest with q with 1 character returns 200', async({request})=> {
  const response = await request.get(PDOK_SUGGEST_URL, {
    params:{q:'U'},
  });
  expect(response.status()).toBe(200);
  
});

test('suggest with a partial word returns matching result', async({request})=> {
  const response = await request.get(PDOK_SUGGEST_URL, {
    params:{q:'Utre'},
  });
  expect(response.status()).toBe(200);
  const body = await response.json();
  expect(body.response.docs.length).toBeGreaterThan(0);
  expect(body.response.docs[0].weergavenaam).toContain('Utrecht');
  
});

