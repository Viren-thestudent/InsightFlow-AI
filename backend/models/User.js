const prisma = require('../db/db');

function toUser(record) {
    if (!record) return null;
    return {
        ...record,
        _id: record.id,
        id: record.id,
    };
}

const User = {
    async findOne(where, options = {}) {
        const record = await prisma.user.findUnique({
            where: { email: where.email },
            select: options.includePassword === false
                ? { id: true, name: true, email: true, createdAt: true, updatedAt: true }
                : undefined,
        });
        return toUser(record);
    },

    async findById(id, options = {}) {
        const record = await prisma.user.findUnique({
            where: { id },
            select: options.includePassword === false
                ? { id: true, name: true, email: true, createdAt: true, updatedAt: true }
                : undefined,
        });
        return toUser(record);
    },

    async create(data) {
        return toUser(await prisma.user.create({ data }));
    },
};

module.exports = User;
