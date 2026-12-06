const { STATUS_CODES } = require( 'node:http' );
const logger = require( './logger' );

// an error with a status code, handleErrors turns it into the response
class HttpError extends Error {
    constructor( status, message ) {
        super( message );
        this.status = status;
    }
}

// express 4 doesn't catch errors from async handlers,
// so catch them here and pass them to next()
const asyncHandler = ( handler ) => async ( req, res, next ) => {
    try {
        await handler( req, res );
    } catch ( error ) {
        next( error );
    }
};

// 404 if the record isn't there
const assertFound = ( record, message ) => {
    if ( !record ) throw new HttpError( 404, message );
    return record;
};

// nothing matched the url
const notFound = ( req, res ) => {
    return res
        .status( 404 )
        .json( { error: 'Route not found' } );
};

// every error ends up here (express treats a 4-arg function as an error handler)
const handleErrors = ( error, req, res, next ) => {
    // too late to send another response
    if ( res.headersSent ) return next( error );

    // our own errors (400, 404, ...)
    if ( error instanceof HttpError ) {
        return res
            .status( error.status )
            .json( { error: error.message } );
    }

    // bad json from express.json()
    if ( error.type === 'entity.parse.failed' ) {
        return res
            .status( 400 )
            .json( { error: 'Invalid JSON body' } );
    }

    // other 4xx errors from express, like a body that's too big
    if ( error.expose && error.status >= 400 && error.status < 500 ) {
        return res
            .status( error.status )
            .json( { error: STATUS_CODES[ error.status ] } );
    }

    // anything else is a bug or db problem, log it but don't show the client
    logger.error( `Unexpected error on ${ req.method } ${ req.originalUrl }`, error );
    return res
        .status( 500 )
        .json( { error: 'Something went wrong' } );
};

module.exports = {
    HttpError
    , asyncHandler
    , assertFound
    , notFound
    , handleErrors
}
