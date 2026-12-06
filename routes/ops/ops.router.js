const express = require( 'express' );
const logger = require( '../../utils/logger' );
const { HttpError, asyncHandler } = require( '../../utils/http' );
const { validateNewOp } = require( './ops.validation' );
const { createOp } = require( './ops.service' );

const opsRouter = express.Router();

opsRouter
    .post(
        '/'
        , asyncHandler( async ( req, res ) => {
            // 400 for bad input, the service handles the 404s
            const errors = validateNewOp( req.body );
            if ( errors.length > 0 ) throw new HttpError( 400, errors.join( '; ' ) );

            const { operatorId, businessId, title, pay, startTime, endTime } = req.body;

            const createdOp = await createOp( { businessId, operatorId, title, pay, startTime, endTime } );
            logger.info( `Created op ${ createdOp.id } for operator ${ operatorId } at business ${ businessId }` );

            return res
                .status( 201 )
                .json( createdOp );
        } )
    );

module.exports = {
    opsRouter
}
