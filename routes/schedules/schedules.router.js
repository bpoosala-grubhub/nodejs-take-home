const express = require( 'express' );
const { asyncHandler } = require( '../../utils/http' );
const { getOperatorSchedule } = require( './schedules.service' );

// mergeParams so we can read :operatorId from app.js
const schedulesRouter = express.Router( { mergeParams: true } );

schedulesRouter
    .get(
        '/'
        , asyncHandler( async ( req, res ) => {
            const schedule = await getOperatorSchedule( req.params.operatorId );

            return res
                .status( 200 )
                .json( schedule );
        } )
    );

module.exports = {
    schedulesRouter
}
