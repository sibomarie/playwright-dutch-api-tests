import{test, expect, request, Expect} from '@playwright/test';

const RDW_URL = 'https://opendata.rdw.nl/resource/m9d7-ebf2.json';

// E1: the response is a list, and $limit controls how many items you get
test('$limit: 1 returns a list with one vihecle', async({request})=>{
    const response = await request.get(RDW_URL, {params: {$limit: 1}});
    expect(response.ok()).toBeTruthy();

    const body = await response.json();
    expect(Array.isArray(body)).toBe(true);
    expect(body).toHaveLength(1);
    expect(body[0]).toHaveProperty('voertuigsoort');  
});

// E2: CHAINING. Use the answer of call 1 as the input for call 2
test('look up a vehicle by kenteken returns that vehicle',async({request}) => {
    const listResponse = await request.get(RDW_URL, {params: {$limit: 4}});
    expect(listResponse.ok()).toBeTruthy();

    const list = await listResponse.json();
    const kenteken = list[3].kenteken;

    const response =  await request.get(RDW_URL, {params: {kenteken}});
    expect(response.ok()).toBeTruthy();

    const body = await response.json();
    expect(body.length).toBeGreaterThan(0);
    expect(body[0].kenteken).toBe(kenteken);
});

// E3: negative test. A search with no match is 200 with an empty list, not 404
test('unknown kenteken returns an empty list', async ({request}) => {

    const response = await request.get(RDW_URL, {params: {kenteken : 'kwito678'}});
    expect(response.status()).toBe(200);

    const body = await response.json();
    expect(body).toEqual([]);
});

// E4: data types. Look at "aantal_zitplaatsen" in the browser: is it "5" or 5?
test('aantal_zitplaatsen is returnes as text',async({request}) =>{

    const response = await request.get(RDW_URL, { params: { $where: 'aantal_zitplaatsen IS NOT NULL', $limit: 1} });
    expect(response.ok()).toBeTruthy();

    const body = await response.json();
    expect(typeof body[0].aantal_zitplaatsen).toBe('string');

})

// E5: lowercase. Users often type plates in lowercase. Does RDW still find it?
test('look up a kenteken in lowercase',async({request}) => {
    const listResponse =  await request.get(RDW_URL, {params: {$limit:1}})
    const list = await listResponse.json();
    const kenteken = list[0].kenteken;

    const response = await request.get(RDW_URL, {params: { kenteken: kenteken.toLowerCase() }});
    expect(response.ok()).toBeTruthy();
    const body = await response.json();
    expect(body.length).toEqual(0);

})

//E6: loop. EVERY vehicle must follow the rule, not just the first one
test('$limit: 5 returns 5 vehicles that all have a merk', async({request})=> {
    const response = await request.get(RDW_URL, { params: {$limit: 5 },});
    expect(response.ok()).toBeTruthy();

    const body = await response.json();
    expect(body).toHaveLength(5);

    for(const vehicle of body){
        expect( vehicle).toMatchObject({
            
                kenteken: expect.any(String),
                merk: expect.any(String),
        })
    };

});

test('datum_eerste_tenaamstelling_in_nederland_dt is a valid date', async ({request}) =>{

    const response = await request.get(RDW_URL, {
    params: { $where: 'datum_eerste_tenaamstelling_in_nederland_dt IS NOT NULL', $limit: 5 },
  });
  expect(response.ok()).toBeTruthy();

  const body = await response.json();
  expect(body).toHaveLength(5);
  
  for (const vehicle of body){

        const date = vehicle.datum_eerste_tenaamstelling_in_nederland_dt;
        expect(typeof date).toBe('string')

        expect (date).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}$/);
        expect(Number.isNaN(Date.parse(date))).toBe(false);

    }
});

// E7: dashes. People write plates as "AB-123-C". Does RDW understand that?
test('look up a kenteken written with dashes', async ({ request }) => {
  const listResponse = await request.get(RDW_URL, { params: { $limit: 1 } });
  const list = await listResponse.json();
  const kenteken = list[0].kenteken;

  const withDashes = `${kenteken.slice(0, 2)}-${kenteken.slice(2, 5)}-${kenteken.slice(5)}`;

  const response = await request.get(RDW_URL, { params: { kenteken: withDashes } });
  expect(response.ok()).toBeTruthy();

  const body = await response.json();
  expect(body).toEqual([]);
 
});