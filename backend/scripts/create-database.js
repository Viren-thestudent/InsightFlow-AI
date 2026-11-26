require('dotenv').config();

const { PrismaClient } = require('@prisma/client');

async function main() {
    const configuredUrl = new URL(process.env.DATABASE_URL);
    const databaseName = decodeURIComponent(configuredUrl.pathname.replace(/^\//, ''));
    configuredUrl.pathname = '/postgres';
    const admin = new PrismaClient({ datasources: { db: { url: configuredUrl.toString() } } });
    try {
        const safeName = databaseName.replace(/"/g, '""');
        await admin.$executeRawUnsafe(`CREATE DATABASE "${safeName}"`);
        console.log('PostgreSQL database created.');
    } catch (error) {
        if (error.message.includes('already exists')) console.log('PostgreSQL database already exists.');
        else throw error;
    } finally {
        await admin.$disconnect();
    }
}

main().catch((error) => {
    console.error(`Unable to create PostgreSQL database: ${error.message.replace(process.env.DATABASE_URL, '[redacted]')}`);
    process.exitCode = 1;
});
