// small logger, timestamp + level on every line
const write = ( level, message, details ) => {
    if ( process.env.NODE_ENV === 'test' ) return; // quiet during tests

    const line = `${ new Date().toISOString() } [${ level }] ${ message }`;
    const print = level === 'ERROR' ? console.error : console.log;

    if ( details ) {
        print( line, details );
    } else {
        print( line );
    }
};

const info = ( message, details ) => write( 'INFO', message, details );
const warn = ( message, details ) => write( 'WARN', message, details );
const error = ( message, details ) => write( 'ERROR', message, details );

// logs one line per request once it's done, like: GET /ops 201 4ms
const requestLogger = ( req, res, next ) => {
    const startedAt = Date.now();

    res.on( 'finish', () => {
        const message = `${ req.method } ${ req.originalUrl } ${ res.statusCode } ${ Date.now() - startedAt }ms`;

        if ( res.statusCode >= 500 ) return error( message );
        if ( res.statusCode >= 400 ) return warn( message );
        return info( message );
    } );

    next();
};

module.exports = {
    info
    , warn
    , error
    , requestLogger
}
