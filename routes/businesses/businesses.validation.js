const { isNonEmptyString } = require( '../../utils/validation' );

// returns a list of errors, empty means it's fine
const validateNewBusiness = ( body = {} ) => {
    // addressLine2 is the only optional one
    const requiredFields = [ 'name', 'addressLine1', 'city', 'state', 'zip' ];
    const missing = requiredFields.filter( ( field ) => !isNonEmptyString( body[ field ] ) );

    return missing.length > 0
        ? [ `Missing or invalid fields: ${ missing.join( ', ' ) }` ]
        : [];
};

module.exports = {
    validateNewBusiness
}
