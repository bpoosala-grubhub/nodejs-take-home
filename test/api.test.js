// starts the real server and hits it over http
const { test, before, after } = require( 'node:test' );
const assert = require( 'node:assert/strict' );

// has to be set before app gets required
process.env.NODE_ENV = 'test';     // no log spam
process.env.DB_FILE = ':memory:';  // throwaway db

const { start } = require( '../app' );

let server;
let baseUrl;

before( async () => {
    server = await start( 0 ); // port 0 = any free port
    baseUrl = `http://localhost:${ server.address().port }`;
} );

after( () => {
    server.close();
} );

const request = async ( method, path, body ) => {
    const response = await fetch( `${ baseUrl }${ path }`, {
        method
        , headers: { 'Content-Type': 'application/json' }
        , body: body ? JSON.stringify( body ) : undefined
    } );
    return { status: response.status, body: await response.json() };
};

// helpers for creating test data
let counter = 0;

const createOperator = async () => {
    counter += 1;
    const { body } = await request( 'POST', '/operators', { firstName: 'Test', lastName: `Operator${ counter }` } );
    return body;
};

const createBusiness = async ( overrides = {} ) => {
    counter += 1;
    const { body } = await request( 'POST', '/businesses', {
        name: `Business ${ counter }`
        , addressLine1: '1 Main St'
        , addressLine2: 'Suite 2'
        , city: 'Dallas'
        , state: 'TX'
        , zip: '75001'
        , ...overrides
    } );
    return body;
};

const opBody = ( operator, business, overrides = {} ) => ( {
    operatorId: operator.id
    , businessId: business.id
    , title: 'Replacing Tires'
    , pay: 200
    , startTime: '2021-10-21 10:00:00'
    , endTime: '2021-10-21 15:55:00'
    , ...overrides
} );

// ---- errors not tied to one endpoint ----

test( 'a request body that is not valid JSON returns a JSON 400, not an HTML page', async () => {
    const response = await fetch( `${ baseUrl }/businesses`, {
        method: 'POST'
        , headers: { 'Content-Type': 'application/json' }
        , body: '{ "name": "Broken'
    } );

    assert.equal( response.status, 400 );
    assert.deepEqual( await response.json(), { error: 'Invalid JSON body' } );
} );

test( 'a URL that does not exist returns a JSON 404', async () => {
    const { status, body } = await request( 'GET', '/nothing-here' );

    assert.equal( status, 404 );
    assert.deepEqual( body, { error: 'Route not found' } );
} );

test( 'the database refuses an op that points at a missing operator or business', async () => {
    const { run } = require( '../db/query' );

    // skip the api and go straight to the db, so we know the foreign keys are really on
    await assert.rejects(
        run(
            'INSERT INTO ops ( "businessId", "operatorId", title, pay, "startTime", "endTime" ) VALUES ( 99999, 99999, \'x\', 1, \'2021-10-21 10:00:00\', \'2021-10-21 11:00:00\' )'
        )
        , /FOREIGN KEY/
    );
} );

test( 'starting a second server on a busy port fails with EADDRINUSE', async () => {
    await assert.rejects(
        start( server.address().port )
        , ( error ) => error.code === 'EADDRINUSE'
    );
} );

// ---- operators ----

test( 'POST /operators creates an operator and returns the saved row', async () => {
    const { status, body } = await request( 'POST', '/operators', { firstName: 'Zak', lastName: 'Millar' } );

    assert.equal( status, 201 );
    assert.equal( typeof body.id, 'number' );
    assert.equal( body.firstName, 'Zak' );
    assert.equal( body.lastName, 'Millar' );
} );

test( 'POST /operators works without a firstName', async () => {
    const { status, body } = await request( 'POST', '/operators', { lastName: 'Millar' } );

    assert.equal( status, 201 );
    assert.equal( body.firstName, null );
} );

test( 'POST /operators returns 400 without a lastName, and the server keeps running', async () => {
    const { status, body } = await request( 'POST', '/operators', { firstName: 'Zak' } );

    assert.equal( status, 400 );
    assert.match( body.error, /lastName/ );

    // the old code crashed the whole process here, so check the next request still works
    assert.equal( ( await request( 'GET', '/operators/1' ) ).status, 200 );
} );

test( 'GET /operators/:id returns the operator', async () => {
    const operator = await createOperator();

    const { status, body } = await request( 'GET', `/operators/${ operator.id }` );

    assert.equal( status, 200 );
    assert.equal( body.id, operator.id );
} );

test( 'GET /operators/:id returns 404 when the operator does not exist', async () => {
    const { status, body } = await request( 'GET', '/operators/99999' );

    assert.equal( status, 404 );
    assert.match( body.error, /Operator 99999 not found/ );
} );

// ---- POST /businesses ----

test( 'POST /businesses creates a business and returns the saved row', async () => {
    const { status, body } = await request( 'POST', '/businesses', {
        name: 'Tesla', addressLine1: '1 Main St', addressLine2: 'Suite 2', city: 'Dallas', state: 'TX', zip: '75001'
    } );

    assert.equal( status, 201 );
    assert.equal( typeof body.id, 'number' );
    assert.equal( body.name, 'Tesla' );
    assert.equal( body.addressLine2, 'Suite 2' );
    assert.ok( body.createdAt );
} );

test( 'POST /businesses works without addressLine2 and returns it as null', async () => {
    const { status, body } = await request( 'POST', '/businesses', {
        name: 'Goodwill', addressLine1: '9 Oak Ave', city: 'Irving', state: 'TX', zip: '75038'
    } );

    assert.equal( status, 201 );
    assert.equal( body.addressLine2, null );
} );

test( 'POST /businesses returns 400 and names the missing fields', async () => {
    const { status, body } = await request( 'POST', '/businesses', { name: 'No Address Inc' } );

    assert.equal( status, 400 );
    assert.match( body.error, /addressLine1, city, state, zip/ );
} );

test( 'POST /businesses returns 400 when a field is only spaces', async () => {
    const { status } = await request( 'POST', '/businesses', {
        name: '   ', addressLine1: '1 Main St', city: 'Dallas', state: 'TX', zip: '75001'
    } );

    assert.equal( status, 400 );
} );

test( 'POST /businesses gives each of 10 simultaneous requests its own row', async () => {
    const responses = await Promise.all(
        Array.from( { length: 10 }, ( _, i ) => createBusiness( { name: `Parallel ${ i }` } ) )
    );

    // each response should have the name we sent
    responses.forEach( ( business, i ) => assert.equal( business.name, `Parallel ${ i }` ) );
    // and no two should share an id
    assert.equal( new Set( responses.map( ( business ) => business.id ) ).size, 10 );
} );

// ---- POST /ops ----

test( 'POST /ops creates an op and returns the saved row', async () => {
    const operator = await createOperator();
    const business = await createBusiness();

    const { status, body } = await request( 'POST', '/ops', opBody( operator, business ) );

    assert.equal( status, 201 );
    assert.equal( typeof body.id, 'number' );
    assert.equal( body.operatorId, operator.id );
    assert.equal( body.businessId, business.id );
    assert.equal( body.pay, 200 );
    assert.equal( body.startTime, '2021-10-21 10:00:00' );
} );

test( 'POST /ops keeps decimal pay', async () => {
    const operator = await createOperator();
    const business = await createBusiness();

    const { body } = await request( 'POST', '/ops', opBody( operator, business, { pay: 105.5 } ) );

    assert.equal( body.pay, 105.5 );
} );

test( 'POST /ops returns 400 when required fields are missing', async () => {
    const { status, body } = await request( 'POST', '/ops', {} );

    assert.equal( status, 400 );
    assert.match( body.error, /operatorId/ );
    assert.match( body.error, /title/ );
} );

test( 'POST /ops returns 400 for ids that are 0 or negative', async () => {
    const operator = await createOperator();
    const business = await createBusiness();

    assert.equal( ( await request( 'POST', '/ops', opBody( { id: 0 }, business ) ) ).status, 400 );
    assert.equal( ( await request( 'POST', '/ops', opBody( operator, { id: -1 } ) ) ).status, 400 );
} );

test( 'POST /ops returns 400 for pay that is text or negative', async () => {
    const operator = await createOperator();
    const business = await createBusiness();

    assert.equal( ( await request( 'POST', '/ops', opBody( operator, business, { pay: '200' } ) ) ).status, 400 );
    assert.equal( ( await request( 'POST', '/ops', opBody( operator, business, { pay: -5 } ) ) ).status, 400 );
} );

test( 'POST /ops returns 400 for a wrong time format', async () => {
    const operator = await createOperator();
    const business = await createBusiness();

    const { status } = await request( 'POST', '/ops', opBody( operator, business, { startTime: '2021-10-21' } ) );

    assert.equal( status, 400 );
} );

test( 'POST /ops returns 400 for an impossible date', async () => {
    const operator = await createOperator();
    const business = await createBusiness();

    const { status } = await request( 'POST', '/ops', opBody( operator, business, {
        startTime: '2021-02-30 10:00:00', endTime: '2021-02-30 12:00:00'
    } ) );

    assert.equal( status, 400 );
} );

test( 'POST /ops returns 400 when endTime is not after startTime', async () => {
    const operator = await createOperator();
    const business = await createBusiness();

    const { status, body } = await request( 'POST', '/ops', opBody( operator, business, { endTime: '2021-10-21 09:00:00' } ) );

    assert.equal( status, 400 );
    assert.match( body.error, /after startTime/ );
} );

test( 'POST /ops returns 400 when the op spans two days', async () => {
    const operator = await createOperator();
    const business = await createBusiness();

    const { status, body } = await request( 'POST', '/ops', opBody( operator, business, { endTime: '2021-10-22 01:00:00' } ) );

    assert.equal( status, 400 );
    assert.match( body.error, /same day/ );
} );

test( 'POST /ops returns 404 when the operator does not exist', async () => {
    const business = await createBusiness();

    const { status, body } = await request( 'POST', '/ops', opBody( { id: 99999 }, business ) );

    assert.equal( status, 404 );
    assert.match( body.error, /Operator 99999 not found/ );
} );

test( 'POST /ops returns 404 when the business does not exist', async () => {
    const operator = await createOperator();

    const { status, body } = await request( 'POST', '/ops', opBody( operator, { id: 99999 } ) );

    assert.equal( status, 404 );
    assert.match( body.error, /Business 99999 not found/ );
} );

// ---- GET /operators/:operatorId/schedules ----

test( 'GET schedules returns the op joined with its business details', async () => {
    const operator = await createOperator();
    const business = await createBusiness( { name: 'Tesla' } );
    await request( 'POST', '/ops', opBody( operator, business ) );

    const { status, body } = await request( 'GET', `/operators/${ operator.id }/schedules` );

    assert.equal( status, 200 );
    assert.deepEqual( body, [ {
        businessName: 'Tesla'
        , opTitle: 'Replacing Tires'
        , pay: 200
        , startTime: '2021-10-21 10:00:00'
        , endTime: '2021-10-21 15:55:00'
        , addressLine1: '1 Main St'
        , addressLine2: 'Suite 2'
        , city: 'Dallas'
        , state: 'TX'
        , zip: '75001'
    } ] );
} );

test( 'GET schedules is sorted by startTime, earliest first', async () => {
    const operator = await createOperator();
    const business = await createBusiness();

    // create the later one first so we know it's actually sorting
    await request( 'POST', '/ops', opBody( operator, business, {
        title: 'Later', startTime: '2021-10-23 10:00:00', endTime: '2021-10-23 12:00:00'
    } ) );
    await request( 'POST', '/ops', opBody( operator, business, {
        title: 'Earlier', startTime: '2021-10-21 10:00:00', endTime: '2021-10-21 12:00:00'
    } ) );
    await request( 'POST', '/ops', opBody( operator, business, {
        title: 'Middle', startTime: '2021-10-22 10:00:00', endTime: '2021-10-22 12:00:00'
    } ) );

    const { body } = await request( 'GET', `/operators/${ operator.id }/schedules` );

    assert.deepEqual( body.map( ( item ) => item.opTitle ), [ 'Earlier', 'Middle', 'Later' ] );
} );

test( 'GET schedules keeps ops with the same startTime in the order they were created', async () => {
    const operator = await createOperator();
    const business = await createBusiness();

    for ( const title of [ 'First', 'Second', 'Third' ] ) {
        await request( 'POST', '/ops', opBody( operator, business, { title } ) ); // same times every time
    }

    const { body } = await request( 'GET', `/operators/${ operator.id }/schedules` );

    assert.deepEqual( body.map( ( item ) => item.opTitle ), [ 'First', 'Second', 'Third' ] );
} );

test( 'GET schedules only returns ops that belong to that operator', async () => {
    const operatorA = await createOperator();
    const operatorB = await createOperator();
    const business = await createBusiness();

    await request( 'POST', '/ops', opBody( operatorA, business, { title: 'For A' } ) );
    await request( 'POST', '/ops', opBody( operatorB, business, { title: 'For B' } ) );

    const { body } = await request( 'GET', `/operators/${ operatorA.id }/schedules` );

    assert.deepEqual( body.map( ( item ) => item.opTitle ), [ 'For A' ] );
} );

test( 'GET schedules combines different businesses for one operator', async () => {
    const operator = await createOperator();
    const tesla = await createBusiness( { name: 'Tesla' } );
    const goodwill = await createBusiness( { name: 'Goodwill', city: 'Irving' } );

    await request( 'POST', '/ops', opBody( operator, tesla, { startTime: '2021-10-21 10:00:00', endTime: '2021-10-21 11:00:00' } ) );
    await request( 'POST', '/ops', opBody( operator, goodwill, { startTime: '2021-10-22 10:00:00', endTime: '2021-10-22 11:00:00' } ) );

    const { body } = await request( 'GET', `/operators/${ operator.id }/schedules` );

    assert.deepEqual( body.map( ( item ) => [ item.businessName, item.city ] ), [ [ 'Tesla', 'Dallas' ], [ 'Goodwill', 'Irving' ] ] );
} );

test( 'GET schedules returns an empty list for an operator with no ops', async () => {
    const operator = await createOperator();

    const { status, body } = await request( 'GET', `/operators/${ operator.id }/schedules` );

    assert.equal( status, 200 );
    assert.deepEqual( body, [] );
} );

test( 'GET schedules returns 404 when the operator does not exist', async () => {
    const { status, body } = await request( 'GET', '/operators/99999/schedules' );

    assert.equal( status, 404 );
    assert.match( body.error, /Operator 99999 not found/ );
} );
