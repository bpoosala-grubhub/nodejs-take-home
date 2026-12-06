const { test } = require( 'node:test' );
const assert = require( 'node:assert/strict' );

process.env.NODE_ENV = 'test'; // no log spam

const { HttpError, assertFound, asyncHandler, notFound, handleErrors } = require( '../utils/http' );

// fake res that remembers what was called on it
const fakeResponse = ( headersSent = false ) => {
    const res = { headersSent };
    res.status = ( code ) => { res.statusCode = code; return res; };
    res.json = ( body ) => { res.body = body; return res; };
    return res;
};
const fakeRequest = { method: 'GET', originalUrl: '/test' };

test( 'assertFound returns the record when it exists', () => {
    const record = { id: 1 };
    assert.equal( assertFound( record, 'missing' ), record );
} );

test( 'assertFound throws a 404 HttpError when the record is missing', () => {
    assert.throws(
        () => assertFound( undefined, 'Thing 5 not found' )
        , ( error ) => error instanceof HttpError && error.status === 404 && error.message === 'Thing 5 not found'
    );
} );

test( 'asyncHandler passes a thrown error to next()', async () => {
    const failure = new Error( 'boom' );
    let received;

    await asyncHandler( async () => { throw failure; } )( fakeRequest, fakeResponse(), ( error ) => { received = error; } );

    assert.equal( received, failure );
} );

test( 'asyncHandler does not call next() when the handler succeeds', async () => {
    let nextCalled = false;

    await asyncHandler( async () => {} )( fakeRequest, fakeResponse(), () => { nextCalled = true; } );

    assert.equal( nextCalled, false );
} );

test( 'notFound answers with a JSON 404', () => {
    const res = fakeResponse();
    notFound( fakeRequest, res );

    assert.equal( res.statusCode, 404 );
    assert.deepEqual( res.body, { error: 'Route not found' } );
} );

test( 'handleErrors turns an HttpError into its own status and message', () => {
    const res = fakeResponse();
    handleErrors( new HttpError( 400, 'bad input' ), fakeRequest, res, () => {} );

    assert.equal( res.statusCode, 400 );
    assert.deepEqual( res.body, { error: 'bad input' } );
} );

test( 'handleErrors turns a JSON parse failure into a 400', () => {
    const res = fakeResponse();
    const parseError = Object.assign( new SyntaxError( 'Unexpected token' ), { type: 'entity.parse.failed' } );
    handleErrors( parseError, fakeRequest, res, () => {} );

    assert.equal( res.statusCode, 400 );
    assert.deepEqual( res.body, { error: 'Invalid JSON body' } );
} );

test( 'handleErrors keeps other client errors as 4xx with a standard message', () => {
    const res = fakeResponse();
    const tooLarge = Object.assign( new Error( 'request entity too large: 1234 bytes' ), { status: 413, expose: true } );
    handleErrors( tooLarge, fakeRequest, res, () => {} );

    assert.equal( res.statusCode, 413 );
    assert.deepEqual( res.body, { error: 'Payload Too Large' } );
} );

test( 'handleErrors hides the details of unexpected errors behind a generic 500', () => {
    const res = fakeResponse();
    handleErrors( new Error( 'SQLITE_ERROR: secret table name' ), fakeRequest, res, () => {} );

    assert.equal( res.statusCode, 500 );
    assert.deepEqual( res.body, { error: 'Something went wrong' } );
} );

test( 'handleErrors hands the error on if the response has already started', () => {
    const failure = new Error( 'late' );
    let received;

    handleErrors( failure, fakeRequest, fakeResponse( true ), ( error ) => { received = error; } );

    assert.equal( received, failure );
} );
