const { query, run } = require( '../../db/query' );
const { assertFound } = require( '../../utils/http' );
const { getOperator } = require( '../operators/operators.service' );
const { getBusiness } = require( '../businesses/businesses.service' );

const getOp = async ( opId ) => {
    const text = `
        SELECT id
            , "businessId"
            , "operatorId"
            , title
            , pay
            , "startTime"
            , "endTime"
            , "createdAt"
        FROM ops
        WHERE id = $1;
    `;
    const [ op ] = await query( text, [ opId ] );
    return op;
};

// operator and business have to exist, 404 if they don't
const createOp = async ( { businessId, operatorId, title, pay, startTime, endTime } ) => {
    assertFound( await getOperator( operatorId ), `Operator ${ operatorId } not found` );
    assertFound( await getBusiness( businessId ), `Business ${ businessId } not found` );

    const text = `
        INSERT INTO ops
        ( "businessId", "operatorId", title, pay, "startTime", "endTime" )
        VALUES ( $1, $2, $3, $4, $5, $6 )
    `;
    const opId = await run( text, [ businessId, operatorId, title, pay, startTime, endTime ] );

    return getOp( opId );
};

module.exports = {
    getOp
    , createOp
}
