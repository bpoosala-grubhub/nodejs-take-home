const express = require( 'express' );
const logger = require( '../../utils/logger' );
const { HttpError, asyncHandler, assertFound } = require( '../../utils/http' );
const { validateNewOperator } = require( './operators.validation' );
const { getOperator, createOperator } = require( './operators.service' );

const operatorsRouter = express.Router();

operatorsRouter
    .get(
        '/:operatorId'
        , asyncHandler( async ( req, res ) => {
            const operatorId = req.params.operatorId;
            const operator = assertFound( await getOperator( operatorId ), `Operator ${ operatorId } not found` );

            return res
                .status( 200 )
                .json( operator );
        } )
    )
    .post(
        '/'
        , asyncHandler( async ( req, res ) => {
            const errors = validateNewOperator( req.body );
            if ( errors.length > 0 ) throw new HttpError( 400, errors.join( '; ' ) );

            const createdOperator = await createOperator( {
                firstName: req.body.firstName || null
                , lastName: req.body.lastName
            } );
            logger.info( `Created operator ${ createdOperator.id }` );

            return res
                .status( 201 )
                .json( createdOperator );
        } )
    );

module.exports = {
    operatorsRouter
}
