
const isNonEmptyString = ( value ) => typeof value === 'string' && value.trim() !== '';

// ids start at 1, so no 0, negatives or decimals
const isPositiveId = ( value ) => Number.isSafeInteger( value ) && value > 0;

// like "2021-10-21 10:00:00", same as the README
const DATE_TIME_FORMAT = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/;

// js rolls impossible dates over (feb 30 turns into mar 2),
// so convert back to text and check it didn't change
const isValidDateTime = ( value ) => {
    if ( typeof value !== 'string' || !DATE_TIME_FORMAT.test( value ) ) return false;

    const parsed = new Date( value.replace( ' ', 'T' ) + 'Z' );
    if ( Number.isNaN( parsed.getTime() ) ) return false;

    return parsed.toISOString().slice( 0, 19 ).replace( 'T', ' ' ) === value;
};

module.exports = {
    isNonEmptyString
    , isPositiveId
    , isValidDateTime
}
