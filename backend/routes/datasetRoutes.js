const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const express = require('express');
const multer = require('multer');
const requireAuth = require('../middlewares/authMiddleware');
const {
    listDatasets,
    uploadDataset,
    selectWorksheet,
    previewDataset,
    profileDataset,
    missingValues,
    analyseTypeCorrection,
    previewTypeCorrection,
    applyTypeCorrection,
    analyseOutliers,
    previewOutlierCleaning,
    applyOutlierCleaning,
    analyseTransformations,
    previewTransformations,
    applyTransformations,
    analyseDuplicates,
    previewDuplicateCleaning,
    applyDuplicateCleaning,
    previewCleaning,
    applyCleaning,
    listCleanedDatasets,
    previewCleanedDataset,
    downloadCleanedDataset,
    exportCleanedDataset,
    downloadDataset,
    deleteDataset,
} = require('../controllers/datasetController');

const router = express.Router();
const uploadDirectory = path.join(__dirname, '..', 'uploads', 'datasets');
fs.mkdirSync(uploadDirectory, { recursive: true });

const upload = multer({
    storage: multer.diskStorage({
        destination: uploadDirectory,
        filename: (req, file, callback) => callback(null, `${crypto.randomUUID()}${path.extname(file.originalname).toLowerCase()}`),
    }),
    limits: { fileSize: 25 * 1024 * 1024, files: 1 },
    fileFilter: (req, file, callback) => {
        const isSupported = ['.csv', '.xlsx', '.xls'].includes(path.extname(file.originalname).toLowerCase());
        if (!isSupported) return callback(new Error('Only CSV, XLSX and XLS files are supported'));
        return callback(null, true);
    },
});

function handleUploadError(error, req, res, next) {
    if (!error) return next();
    if (error instanceof multer.MulterError && error.code === 'LIMIT_FILE_SIZE') return res.status(413).json({ message: 'CSV files must be 25 MB or smaller' });
    return res.status(400).json({ message: error.message || 'Unable to upload this file' });
}

router.use(requireAuth);
router.get('/', listDatasets);
router.post('/', upload.single('file'), handleUploadError, uploadDataset);
router.post('/:id/worksheet', selectWorksheet);
router.get('/:id/preview', previewDataset);
router.get('/:id/profile', profileDataset);
router.get('/:id/missing-values', missingValues);
router.get('/:id/type-correction', analyseTypeCorrection);
router.post('/:id/type-correction/preview', previewTypeCorrection);
router.post('/:id/type-correction', applyTypeCorrection);
router.post('/:id/outliers/analyse', analyseOutliers);
router.post('/:id/outliers/preview', previewOutlierCleaning);
router.post('/:id/outliers', applyOutlierCleaning);
router.get('/:id/transformations', analyseTransformations);
router.post('/:id/transformations/preview', previewTransformations);
router.post('/:id/transformations', applyTransformations);
router.post('/:id/duplicates/analyse', analyseDuplicates);
router.post('/:id/duplicates/preview', previewDuplicateCleaning);
router.post('/:id/duplicates', applyDuplicateCleaning);
router.post('/:id/clean/preview', previewCleaning);
router.post('/:id/clean', applyCleaning);
router.get('/:id/cleaned', listCleanedDatasets);
router.get('/:id/cleaned/:cleanedId', previewCleanedDataset);
router.get('/:id/cleaned/:cleanedId/export', exportCleanedDataset);
router.get('/:id/cleaned/:cleanedId/download', downloadCleanedDataset);
router.get('/:id/download', downloadDataset);
router.delete('/:id', deleteDataset);

module.exports = router;
