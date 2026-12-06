const { query, run } = require( '../../db/query' );

const getOperator = async ( operatorId ) => {
    const text = `
        SELECT id
            , "firstName"
            , "lastName"
            , "createdAt"
        FROM operators
        WHERE id = $1;
    `;
    const [ operator ] = await query( text, [ operatorId ] );
    return operator;
};

const createOperator = async ( { firstName, lastName } ) => {
    const text = `
        INSERT INTO operators
        ( "firstName", "lastName" )
        VALUES ( $1, $2 )
    `;
    const operatorId = await run( text, [ firstName, lastName ] );

    return getOperator( operatorId );
};

module.exports = {
    getOperator
    , createOperator
}