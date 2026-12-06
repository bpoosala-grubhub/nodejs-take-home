const { test } = require( 'node:test' );
const assert = require( 'node:assert/strict' );

const { isNonEmptyString, isPositiveId, isValidDateTime } = require( '../utils/validation' );
const { validateNewBusiness } = require( '../routes/businesses/businesses.validation' );
const { validateNewOp } = require( '../routes/ops/ops.validation' );
const { validateNewOperator } = require( '../routes/operators/operators.validation' );

test( 'isNonEmptyString accepts text and rejects empty, spaces and non-strings', () => {
    assert.equal( isNonEmptyString( 'Tesla' ), true );
    assert.equal( isNonEmptyString( '' ), false );
    assert.equal( isNonEmptyString( '   ' ), false );
    assert.equal( isNonEmptyString( 42 ), false );
    assert.equal( isNonEmptyString( undefined ), false );
} );

test( 'isPositiveId accepts whole numbers of 1 or more', () => {
    assert.equal( isPositiveId( 1 ), true );
    assert.equal( isPositiveId( 12345 ), true );
} );

test( 'isPositiveId rejects 0, negatives, decimals, text and unsafe numbers', () => {
    assert.equal( isPositiveId( 0 ), false );
    assert.equal( isPositiveId( -5 ), false );
    assert.equal( isPositiveId( 1.5 ), false );
    assert.equal( isPositiveId( '1' ), false );
    assert.equal( isPositiveId( 1e300 ), false );
    assert.equal( isPositiveId( null ), false );
} );

test( 'isValidDateTime accepts real dates, including a leap day', () => {
    assert.equal( isValidDateTime( '2021-10-21 10:00:00' ), true );
    assert.equal( isValidDateTime( '2024-02-29 08:00:00' ), true );
} );

test( 'isValidDateTime rejects wrong shapes and impossible dates', () => {
    assert.equal( isValidDateTime( '2021-10-21' ), false );          // no time
    assert.equal( isValidDateTime( '2021-10-21T10:00:00' ), false ); // "T" instead of a space
    assert.equal( isValidDateTime( '2021-13-45 10:00:00' ), false ); // month 13
    assert.equal( isValidDateTime( '2021-02-30 10:00:00' ), false ); // Feb 30
    assert.equal( isValidDateTime( '2023-02-29 10:00:00' ), false ); // 2023 is not a leap year
    assert.equal( isValidDateTime( '2021-10-21 25:00:00' ), false ); // hour 25
    assert.equal( isValidDateTime( '2021-10-21 10:61:00' ), false ); // minute 61
    assert.equal( isValidDateTime( 20211021 ), false );              // not a string
} );

test( 'validateNewBusiness passes with all required fields and no addressLine2', () => {
    const body = { name: 'Tesla', addressLine1: '1 Main St', city: 'Dallas', state: 'TX', zip: '75001' };
    assert.deepEqual( validateNewBusiness( body ), [] );
} );

test( 'validateNewBusiness names every missing field', () => {
    const [ message ] = validateNewBusiness( { name: 'Tesla' } );
    assert.match( message, /addressLine1, city, state, zip/ );
} );

test( 'validateNewBusiness does not crash when there is no body', () => {
    assert.equal( validateNewBusiness( undefined ).length, 1 );
} );

const validOp = {
    operatorId: 1
    , businessId: 1
    , title: 'Replacing Tires'
    , pay: 200
    , startTime: '2021-10-21 10:00:00'
    , endTime: '2021-10-21 15:55:00'
};

test( 'validateNewOp passes for a valid op', () => {
    assert.deepEqual( validateNewOp( validOp ), [] );
} );

test( 'validateNewOp allows pay of 0 but not negative or text', () => {
    assert.deepEqual( validateNewOp( { ...validOp, pay: 0 } ), [] );
    assert.equal( validateNewOp( { ...validOp, pay: -1 } ).length, 1 );
    assert.equal( validateNewOp( { ...validOp, pay: '200' } ).length, 1 );
} );

test( 'validateNewOp requires integer ids and a title', () => {
    assert.equal( validateNewOp( { ...validOp, operatorId: '1' } ).length, 1 );
    assert.equal( validateNewOp( { ...validOp, businessId: 1.5 } ).length, 1 );
    assert.equal( validateNewOp( { ...validOp, operatorId: 0 } ).length, 1 );
    assert.equal( validateNewOp( { ...validOp, businessId: -3 } ).length, 1 );
    assert.equal( validateNewOp( { ...validOp, title: '  ' } ).length, 1 );
} );

test( 'validateNewOp rejects endTime that is not after startTime', () => {
    const [ message ] = validateNewOp( { ...validOp, endTime: '2021-10-21 10:00:00' } );
    assert.match( message, /after startTime/ );
} );

test( 'validateNewOp rejects an op that spans two days', () => {
    const [ message ] = validateNewOp( { ...validOp, endTime: '2021-10-22 01:00:00' } );
    assert.match( message, /same day/ );
} );

test( 'validateNewOp reports several problems at once', () => {
    assert.equal( validateNewOp( {} ).length, 6 );
} );

test( 'validateNewOperator needs a lastName but firstName is optional', () => {
    assert.deepEqual( validateNewOperator( { lastName: 'Millar' } ), [] );
    assert.deepEqual( validateNewOperator( { firstName: 'Zak', lastName: 'Millar' } ), [] );
    assert.equal( validateNewOperator( { firstName: 'Zak' } ).length, 1 );
    assert.equal( validateNewOperator( { lastName: '   ' } ).length, 1 );
    assert.equal( validateNewOperator( undefined ).length, 1 );
} );

test( 'validateNewOperator rejects a firstName that is not text', () => {
    assert.equal( validateNewOperator( { firstName: 42, lastName: 'Millar' } ).length, 1 );
} );
