const { isNonEmptyString } = require( '../../utils/validation' );

// returns a list of errors, empty means it's fine
const validateNewOperator = ( body = {} ) => {
    const { firstName, lastName } = body;
    const errors = [];

    if ( !isNonEmptyString( lastName ) ) errors.push( 'lastName is required' );

    // the table allows no firstName, but if there is one it has to be text
    if ( firstName != null && typeof firstName !== 'string' ) errors.push( 'firstName must be text' );

    return errors;
};

module.exports = {
    validateNewOperator
}
