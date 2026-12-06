const { query } = require( '../../db/query' );
const { assertFound } = require( '../../utils/http' );
const { getOperator } = require( '../operators/operators.service' );

// no schedules table, it's just the operator's ops joined with their business
// o.id is a tiebreaker so same-start ops stay in the order they were created
const getOperatorSchedule = async ( operatorId ) => {
    assertFound( await getOperator( operatorId ), `Operator ${ operatorId } not found` );

    const text = `
        SELECT b.name AS "businessName"
            , o.title AS "opTitle"
            , o.pay
            , o."startTime"
            , o."endTime"
            , b."addressLine1"
            , b."addressLine2"
            , b.city
            , b.state
            , b.zip
        FROM ops o
        JOIN businesses b ON b.id = o."businessId"
        WHERE o."operatorId" = $1
        ORDER BY o."startTime" ASC, o.id ASC;
    `;
    return query( text, [ operatorId ] );
};

module.exports = {
    getOperatorSchedule
}
