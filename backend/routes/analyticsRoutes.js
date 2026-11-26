const express = require('express');
const requireAuth = require('../middlewares/authMiddleware');
const { listDatasets, getSummary, chart, ask, forecast, anomalies, exportAnomalies, report, reportCsv } = require('../controllers/analyticsController');

const router = express.Router();
router.use(requireAuth);
router.get('/datasets', listDatasets);
router.get('/summary', getSummary);
router.post('/chart', chart);
router.post('/ask', ask);
router.post('/forecast', forecast);
router.post('/anomalies', anomalies);
router.post('/anomalies/export', exportAnomalies);
router.post('/reports', report);
router.post('/reports/export', reportCsv);

module.exports = router;
