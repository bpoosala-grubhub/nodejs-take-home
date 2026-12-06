const { isNonEmptyString, isPositiveId, isValidDateTime } = require( '../../utils/validation' );

// returns a list of errors, empty means it's fine
const validateNewOp = ( body = {} ) => {
    const { operatorId, businessId, title, pay, startTime, endTime } = body;
    const errors = [];

    if ( !isPositiveId( operatorId ) ) errors.push( 'operatorId must be a positive integer' );
    if ( !isPositiveId( businessId ) ) errors.push( 'businessId must be a positive integer' );
    if ( !isNonEmptyString( title ) ) errors.push( 'title is required' );
    if ( typeof pay !== 'number' || pay < 0 ) errors.push( 'pay must be a number that is 0 or more' );
    if ( !isValidDateTime( startTime ) ) errors.push( 'startTime must be a real date like YYYY-MM-DD HH:MM:SS' );
    if ( !isValidDateTime( endTime ) ) errors.push( 'endTime must be a real date like YYYY-MM-DD HH:MM:SS' );

    // only compare once both times are valid
    if ( errors.length === 0 ) {
        // same format, so comparing as strings works
        if ( endTime <= startTime ) {
            errors.push( 'endTime must be after startTime' );
        }
        // README says an op is one day, first 10 chars are the date
        else if ( startTime.slice( 0, 10 ) !== endTime.slice( 0, 10 ) ) {
            errors.push( 'startTime and endTime must be on the same day' );
        }
    }

    return errors;
};

module.exports = {
    validateNewOp
}
