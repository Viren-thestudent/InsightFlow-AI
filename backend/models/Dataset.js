const prisma = require('../db/db');

function toJsonValue(value) {
    return value === undefined ? null : value;
}

function toVersion(record) {
    return {
        ...record,
        _id: record.id,
    };
}

function toDataset(record) {
    if (!record) return null;
    const versions = (record.cleanedVersions || []).map(toVersion);
    const dataset = {
        ...record,
        _id: record.id,
        user: record.userId,
        cleanedVersions: versions,
    };
    dataset.cleanedVersions.create = (data) => {
        const version = { ...data, _id: undefined, id: undefined, createdAt: new Date(), updatedAt: new Date() };
        delete version._id;
        delete version.id;
        versions.push({ ...version, _id: null });
        return versions[versions.length - 1];
    };
    dataset.save = async () => {
        const { id, _id, cleanedVersions, save, user, userId, createdAt, updatedAt, ...data } = dataset;
        const updated = await prisma.$transaction(async (tx) => {
            await tx.dataset.update({
                where: { id: dataset._id },
                data: {
                    ...data,
                    preview: toJsonValue(data.preview),
                    worksheetNames: data.worksheetNames || [],
                },
            });
            const existing = await tx.cleanedVersion.findMany({ where: { datasetId: dataset._id }, select: { id: true } });
            const existingIds = new Set(existing.map((item) => item.id));
            for (const version of versions) {
                const versionData = {
                    originalName: version.originalName,
                    storedName: version.storedName,
                    storagePath: version.storagePath,
                    format: version.format,
                    mimeType: version.mimeType || 'text/csv',
                    size: version.size,
                    rowCount: version.rowCount,
                    columnCount: version.columnCount,
                    columns: version.columns || [],
                    preview: toJsonValue(version.preview || []),
                    worksheetNames: version.worksheetNames || [],
                    worksheetName: version.worksheetName || null,
                    operations: toJsonValue(version.operations || []),
                    operationType: version.operationType || 'missing-values',
                    duplicateDetails: toJsonValue(version.duplicateDetails),
                    typeCorrectionDetails: toJsonValue(version.typeCorrectionDetails),
                    outlierDetails: toJsonValue(version.outlierDetails),
                    transformationDetails: toJsonValue(version.transformationDetails),
                };
                if (version._id && existingIds.has(version._id)) {
                    await tx.cleanedVersion.update({ where: { id: version._id }, data: versionData });
                } else {
                    const created = await tx.cleanedVersion.create({ data: { ...versionData, datasetId: dataset._id } });
                    version._id = created.id;
                }
            }
            return tx.dataset.findUnique({ where: { id: dataset._id }, include: { cleanedVersions: true } });
        });
        Object.assign(dataset, toDataset(updated));
        return dataset;
    };
    return dataset;
}

function whereForQuery(query) {
    const where = {};
    if (query?._id) where.id = query._id;
    if (query?.user) where.userId = query.user;
    return where;
}

const Dataset = {
    async findOne(query) {
        return toDataset(await prisma.dataset.findFirst({
            where: whereForQuery(query),
            include: { cleanedVersions: true },
        }));
    },

    async find(query) {
        const records = await prisma.dataset.findMany({
            where: whereForQuery(query),
            include: { cleanedVersions: true },
            orderBy: { createdAt: 'desc' },
        });
        return records.map(toDataset);
    },

    async create(data) {
        const record = await prisma.dataset.create({
            data: {
                userId: data.user,
                originalName: data.originalName,
                storedName: data.storedName,
                storagePath: data.storagePath,
                format: data.format || 'csv',
                mimeType: data.mimeType || 'text/csv',
                size: data.size,
                rowCount: data.rowCount,
                columnCount: data.columnCount,
                columns: data.columns || [],
                preview: data.preview || [],
                worksheetNames: data.worksheetNames || [],
                worksheetName: data.worksheetName || null,
                status: data.status || 'ready',
            },
            include: { cleanedVersions: true },
        });
        return toDataset(record);
    },

    async findOneAndDelete(query) {
        const record = await prisma.dataset.findFirst({ where: whereForQuery(query), include: { cleanedVersions: true } });
        if (!record) return null;
        await prisma.dataset.delete({ where: { id: record.id } });
        return toDataset(record);
    },
};

module.exports = Dataset;
