const { Database } = require( 'sqlite3' );
const logger = require( '../utils/logger' );

// sqlite has foreign keys off by default, and it's per connection,
// so turn them on right after opening
const openDatabase = () => {
    return new Promise( ( resolve, reject ) => {
        // tests set DB_FILE to :memory:
        const connection = new Database( process.env.DB_FILE || './store.db', ( error ) => {
            if ( error ) return reject( error );

            connection.run( 'PRAGMA foreign_keys = ON', ( pragmaError ) => {
                if ( pragmaError ) return reject( pragmaError );

                logger.info( 'Connected to SQlite DB' );
                return resolve( connection );
            } );
        } );
    } );
}

// queries wait on this so nothing runs before the db is open
const ready = openDatabase();

const query = async ( text, values = [] ) => {
    const db = await ready;

    return new Promise( ( resolve, reject ) => {
        db.all(
            text
            , values
            , ( error, rows ) => {
                if ( error ) return reject( error );
                return resolve( rows );
            }
        )
    } );
}

// for inserts. lastID belongs to this statement, so parallel requests can't mix up ids
// needs to be a normal function, arrow functions don't have `this`
const run = async ( text, values = [] ) => {
    const db = await ready;

    return new Promise( ( resolve, reject ) => {
        db.run(
            text
            , values
            , function ( error ) {
                if ( error ) return reject( error );
                return resolve( this.lastID );
            }
        )
    } );
}

module.exports = {
    query
    , run
}
