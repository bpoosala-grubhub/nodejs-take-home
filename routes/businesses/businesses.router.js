const express = require( 'express' );
const logger = require( '../../utils/logger' );
const { HttpError, asyncHandler } = require( '../../utils/http' );
const { validateNewBusiness } = require( './businesses.validation' );
const { createBusiness } = require( './businesses.service' );

const businessesRouter = express.Router();

businessesRouter
    .post(
        '/'
        , asyncHandler( async ( req, res ) => {
            const errors = validateNewBusiness( req.body );
            if ( errors.length > 0 ) throw new HttpError( 400, errors.join( '; ' ) );

            const { name, addressLine1, addressLine2, city, state, zip } = req.body;

            const createdBusiness = await createBusiness( {
                name
                , addressLine1
                , addressLine2: addressLine2 || null
                , city
                , state
                , zip
            } );
            logger.info( `Created business ${ createdBusiness.id }` );

            return res
                .status( 201 )
                .json( createdBusiness );
        } )
    );

module.exports = {
    businessesRouter
}
