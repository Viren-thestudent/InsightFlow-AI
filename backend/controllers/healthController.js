const prisma = require('../db/db');

function liveness(req, res) {
    res.json({ service: 'InsightFlow-AI API', status: 'ok' });
}

async function readiness(req, res) {
    try {
        await prisma.$queryRaw`SELECT 1`;
        return res.status(200).json({
            service: 'InsightFlow-AI API',
            status: 'ready',
            database: 'connected',
        });
    } catch (error) {
        return res.status(503).json({
            service: 'InsightFlow-AI API',
            status: 'not_ready',
            database: 'disconnected',
        });
    }
}

module.exports = { liveness, readiness };
