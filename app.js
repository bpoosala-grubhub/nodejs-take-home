const express = require('express' );
const { seed } = require('./db');
const logger = require('./utils/logger');
const { notFound, handleErrors } = require('./utils/http');
const { operatorsRouter, businessesRouter, opsRouter, schedulesRouter } = require('./routes');

const app = express();
const PORT = 3000;

app.use( logger.requestLogger );

app.get('/', (req, res) => {
  res.send('Hello World!')
});

app.use( express.json() )
app.use( '/operators', operatorsRouter );
app.use( '/businesses', businessesRouter );
app.use( '/ops', opsRouter );
app.use( '/operators/:operatorId/schedules', schedulesRouter );

// keep these last, they only catch what the routes above didn't
app.use( notFound );
app.use( handleErrors );

// seed first so the tables exist before we take any requests
// returns the server so tests can get the port and close it
const start = async ( port = PORT ) => {
  await seed();

  return new Promise( ( resolve, reject ) => {
    const server = app.listen( port, () => {
      logger.info( `App listening at http://localhost:${port}` );
      resolve( server );
    } );

    // listen() reports problems (like a busy port) as an event, so pass them on
    server.once( 'error', reject );
  } );
};

module.exports = {
  start
}

// only auto-start with `node app.js`, not when a test requires this file
if ( require.main === module ) {
  start().catch( ( error ) => {
    if ( error.code === 'EADDRINUSE' ) {
      logger.error( `Port ${PORT} is already in use. Stop the other server (or program) and try again.` );
    } else {
      logger.error( 'Could not start the server', error );
    }
    process.exit( 1 );
  } );
}