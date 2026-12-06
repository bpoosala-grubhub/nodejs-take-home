const { query }  = require('./query');

const createOperators = async () => {
    await query( 
        `
            CREATE TABLE IF NOT EXISTS operators (
                id INTEGER PRIMARY KEY NOT NULL
                , "firstName" TEXT
                , "lastName" TEXT NOT NULL
                , "createdAt" DATE DEFAULT CURRENT_TIMESTAMP
            );
        `
    );
}

const createBusinesses = async () => {
    await query(
        `
            CREATE TABLE IF NOT EXISTS businesses (
                id INTEGER PRIMARY KEY NOT NULL
                , name TEXT NOT NULL
                , "addressLine1" TEXT NOT NULL
                , "addressLine2" TEXT
                , city TEXT NOT NULL
                , state TEXT NOT NULL
                , zip TEXT NOT NULL
                , "createdAt" DATE DEFAULT CURRENT_TIMESTAMP
            );
        `
    );
}

const createOps = async () => {
    await query(
        `
            CREATE TABLE IF NOT EXISTS ops (
                id INTEGER PRIMARY KEY NOT NULL
                , "businessId" INTEGER NOT NULL
                , "operatorId" INTEGER NOT NULL
                , title TEXT NOT NULL
                , pay REAL NOT NULL
                , "startTime" TEXT NOT NULL
                , "endTime" TEXT NOT NULL
                , "createdAt" DATE DEFAULT CURRENT_TIMESTAMP
                , FOREIGN KEY ( "businessId" ) REFERENCES businesses ( id )
                , FOREIGN KEY ( "operatorId" ) REFERENCES operators ( id )
            );
        `
    );
}

const seed = async () => {
    console.log( 'Seeding...' );

    await createOperators();
    await createBusinesses();
    await createOps();

    console.log( 'Seeding Completed.' );
}

module.exports = {
    seed
}