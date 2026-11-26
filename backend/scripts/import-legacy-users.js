require('dotenv').config();

const fs = require('fs');
const path = require('path');
const prisma = require('../db/db');

async function main() {
    const input = process.argv[2];
    if (!input) throw new Error('Usage: npm run data:import-users -- path\\to\\users.json');

    const filePath = path.resolve(process.cwd(), input);
    const records = JSON.parse(await fs.promises.readFile(filePath, 'utf8'));
    if (!Array.isArray(records)) throw new Error('The import file must contain a JSON array');

    let imported = 0;
    let skipped = 0;
    for (const record of records) {
        const name = String(record.name || '').trim();
        const email = String(record.email || '').trim().toLowerCase();
        const password = String(record.password || '');
        if (!name || !email || !password) throw new Error('Every record must contain name, email, and an existing password hash');

        const existing = await prisma.user.findUnique({ where: { email } });
        if (existing) {
            skipped += 1;
            continue;
        }

        await prisma.user.create({ data: { name, email, password } });
        imported += 1;
    }

    console.log(`Legacy user import complete: ${imported} imported, ${skipped} already present.`);
}

main()
    .catch((error) => {
        console.error(`Legacy user import failed: ${error.message}`);
        process.exitCode = 1;
    })
    .finally(async () => prisma.$disconnect());
