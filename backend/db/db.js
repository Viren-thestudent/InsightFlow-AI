const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function connectToDb() {
    await prisma.$connect();
    console.log('[PostgreSQL] Connected through Prisma');
}

async function disconnectFromDb() {
    await prisma.$disconnect();
}

module.exports = prisma;
module.exports.connectToDb = connectToDb;
module.exports.disconnectFromDb = disconnectFromDb;
