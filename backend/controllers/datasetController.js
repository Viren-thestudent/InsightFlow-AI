const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const XLSX = require('xlsx');
const Dataset = require('../models/Dataset');

const MAX_COLUMNS = 200;
const MAX_CELL_LENGTH = 10000;
const storageDirectory = path.resolve(__dirname, '..', 'uploads', 'datasets');

function detectFormat(fileName) {
    const extension = path.extname(fileName).toLowerCase();
    if (extension === '.csv') return 'csv';
    if (extension === '.xlsx') return 'xlsx';
    if (extension === '.xls') return 'xls';
    throw new Error('Only CSV, XLSX and XLS files are supported');
}

function parseCsv(content) {
    const text = content.replace(/^\uFEFF/, '');
    const rows = [];
    let row = [];
    let cell = '';
    let inQuotes = false;

    for (let index = 0; index < text.length; index += 1) {
        const character = text[index];
        if (inQuotes) {
            if (character === '"') {
                if (text[index + 1] === '"') {
                    cell += '"';
                    index += 1;
                } else {
                    inQuotes = false;
                }
            } else {
                cell += character;
            }
        } else if (character === '"' && cell.length === 0) {
            inQuotes = true;
        } else if (character === ',') {
            row.push(cell);
            cell = '';
        } else if (character === '\n' || character === '\r') {
            if (character === '\r' && text[index + 1] === '\n') index += 1;
            row.push(cell);
            if (!(row.length === 1 && row[0].trim() === '')) rows.push(row);
            row = [];
            cell = '';
        } else {
            cell += character;
        }
    }

    if (inQuotes) throw new Error('The CSV contains an unclosed quoted value');
    if (cell.length > 0 || row.length > 0) {
        row.push(cell);
        if (!(row.length === 1 && row[0].trim() === '')) rows.push(row);
    }
    return rows;
}

function analyseCsv(content) {
    const rows = parseCsv(content);
    if (rows.length < 1) throw new Error('The CSV file is empty');

    const columns = rows[0].map((column) => column.trim());
    if (columns.length === 0 || columns.length > MAX_COLUMNS) throw new Error(`CSV files must contain between 1 and ${MAX_COLUMNS} columns`);
    if (columns.some((column) => !column)) throw new Error('Every column must have a name');
    if (columns.some((column) => column.length > MAX_CELL_LENGTH)) throw new Error(`Column names cannot exceed ${MAX_CELL_LENGTH} characters`);
    const normalizedColumns = columns.map((column) => column.toLowerCase());
    if (new Set(normalizedColumns).size !== normalizedColumns.length) throw new Error('Column names must be unique');

    const dataRows = rows.slice(1);
    for (const dataRow of dataRows) {
        if (dataRow.length !== columns.length) throw new Error('Every row must contain the same number of columns as the header');
        if (dataRow.some((value) => value.length > MAX_CELL_LENGTH)) throw new Error(`Cell values cannot exceed ${MAX_CELL_LENGTH} characters`);
    }

    return { columns, rowCount: dataRows.length, preview: dataRows.slice(0, 10) };
}

function normalizeCell(value) {
    if (value === null || value === undefined) return '';
    if (value instanceof Date) return value.toISOString();
    return String(value);
}

function prepareRows(rows, sourceLabel, { ignoreBlankRows = false } = {}) {
    const normalizedRows = rows.map((row) => row.map(normalizeCell));
    const usableRows = ignoreBlankRows
        ? normalizedRows.filter((row) => row.some((value) => value.trim() !== ''))
        : normalizedRows;
    if (!usableRows.length) throw new Error(`The ${sourceLabel} is empty`);

    const columns = usableRows[0].map((column) => column.trim());
    if (columns.length === 0 || columns.length > MAX_COLUMNS) throw new Error(`${sourceLabel} must contain between 1 and ${MAX_COLUMNS} columns`);
    if (columns.some((column) => !column)) throw new Error('Every column must have a name');
    if (columns.some((column) => column.length > MAX_CELL_LENGTH)) throw new Error(`Column names cannot exceed ${MAX_CELL_LENGTH} characters`);
    const normalizedColumns = columns.map((column) => column.toLowerCase());
    if (new Set(normalizedColumns).size !== normalizedColumns.length) throw new Error('Column names must be unique');

    const dataRows = usableRows.slice(1).map((dataRow) => {
        const normalizedDataRow = [...dataRow];
        while (normalizedDataRow.length > columns.length && normalizedDataRow.at(-1).trim() === '') normalizedDataRow.pop();
        if (normalizedDataRow.length > columns.length) throw new Error(`Every row in the ${sourceLabel} must contain no more than ${columns.length} columns with non-empty values`);
        while (normalizedDataRow.length < columns.length) normalizedDataRow.push('');
        return normalizedDataRow;
    });
    for (const dataRow of dataRows) {
        if (dataRow.some((value) => value.length > MAX_CELL_LENGTH)) throw new Error(`Cell values cannot exceed ${MAX_CELL_LENGTH} characters`);
    }
    return { columns, dataRows };
}

function analyseRows(rows, sourceLabel, options = {}) {
    const { columns, dataRows } = prepareRows(rows, sourceLabel, options);
    return { columns, rowCount: dataRows.length, preview: dataRows.slice(0, 10) };
}

function readWorkbook(buffer) {
    try {
        const workbook = XLSX.read(buffer, { type: 'buffer', cellDates: true });
        if (!workbook.SheetNames.length) throw new Error('The Excel file does not contain any worksheets');
        return workbook;
    } catch (error) {
        if (error.message.includes('does not contain')) throw error;
        throw new Error('The Excel file could not be read. Please upload a valid XLSX or XLS file');
    }
}

function analyseExcel(buffer, worksheetName) {
    const workbook = readWorkbook(buffer);
    if (!worksheetName) throw new Error('Please select a worksheet');
    if (!workbook.SheetNames.includes(worksheetName)) throw new Error('The selected worksheet was not found');
    const worksheet = workbook.Sheets[worksheetName];
    const rows = XLSX.utils.sheet_to_json(worksheet, { header: 1, defval: '', raw: true, blankrows: false });
    return { ...analyseRows(rows, 'worksheet', { ignoreBlankRows: true }), worksheetNames: workbook.SheetNames, worksheetName };
}

function isMissing(value) {
    return value === null || value === undefined || String(value).trim() === '';
}

function isNumeric(value) {
    const text = String(value).trim();
    return text !== '' && Number.isFinite(Number(text));
}

function isBoolean(value) {
    return ['true', 'false'].includes(String(value).trim().toLowerCase());
}

function isDateLike(value) {
    const text = String(value).trim();
    if (!/[\d][-/T][\d]/.test(text)) return false;
    return !Number.isNaN(Date.parse(text));
}

function roundNumber(value) {
    return Number(value.toFixed(6));
}

function median(values) {
    const sorted = [...values].sort((left, right) => left - right);
    const middle = Math.floor(sorted.length / 2);
    return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
}

function profileRows(columns, dataRows) {
    const metrics = columns.map((name, index) => ({
        name,
        index,
        missingCount: 0,
        values: [],
        numericValues: [],
        booleanValues: 0,
        dateValues: 0,
        frequencies: new Map(),
    }));
    const duplicateKeys = new Set();
    let duplicateRowCount = 0;

    for (const row of dataRows) {
        const rowKey = JSON.stringify(row);
        if (duplicateKeys.has(rowKey)) duplicateRowCount += 1;
        else duplicateKeys.add(rowKey);

        row.forEach((value, index) => {
            const metric = metrics[index];
            if (isMissing(value)) {
                metric.missingCount += 1;
                return;
            }
            const normalizedValue = String(value).trim();
            metric.values.push(normalizedValue);
            metric.frequencies.set(normalizedValue, (metric.frequencies.get(normalizedValue) || 0) + 1);
            if (isNumeric(normalizedValue)) metric.numericValues.push(Number(normalizedValue));
            if (isBoolean(normalizedValue)) metric.booleanValues += 1;
            if (isDateLike(normalizedValue)) metric.dateValues += 1;
        });
    }

    const columnsProfile = metrics.map((metric) => {
        const totalRows = dataRows.length;
        const nonMissingCount = metric.values.length;
        let dataType = 'empty';
        if (nonMissingCount > 0) {
            if (metric.numericValues.length === nonMissingCount) dataType = 'numeric';
            else if (metric.booleanValues === nonMissingCount) dataType = 'boolean';
            else if (metric.dateValues === nonMissingCount) dataType = 'date';
            else if (metric.numericValues.length === 0 && metric.dateValues === 0) dataType = 'categorical';
            else dataType = 'mixed';
        }

        const sortedFrequencies = [...metric.frequencies.entries()].sort((left, right) => right[1] - left[1] || left[0].localeCompare(right[0]));
        const mostFrequent = sortedFrequencies[0] || null;
        const numericMean = metric.numericValues.length
            ? metric.numericValues.reduce((sum, value) => sum + value, 0) / metric.numericValues.length
            : 0;
        const numericMin = metric.numericValues.reduce((minimum, value) => Math.min(minimum, value), Infinity);
        const numericMax = metric.numericValues.reduce((maximum, value) => Math.max(maximum, value), -Infinity);
        const result = {
            name: metric.name,
            index: metric.index,
            dataType,
            totalValues: totalRows,
            missingCount: metric.missingCount,
            missingPercentage: totalRows ? roundNumber((metric.missingCount / totalRows) * 100) : 0,
            uniqueValues: metric.frequencies.size,
            categorical: dataType === 'categorical' || dataType === 'boolean' || dataType === 'mixed'
                ? {
                    uniqueCategories: metric.frequencies.size,
                    mostFrequentValue: mostFrequent?.[0] || null,
                    mostFrequentCount: mostFrequent?.[1] || 0,
                }
                : null,
            numeric: dataType === 'numeric'
                ? {
                    min: roundNumber(numericMin),
                    max: roundNumber(numericMax),
                    mean: roundNumber(numericMean),
                    median: roundNumber(median(metric.numericValues)),
                    standardDeviation: roundNumber(Math.sqrt(metric.numericValues.reduce((sum, value) => sum + ((value - numericMean) ** 2), 0) / metric.numericValues.length)),
                }
                : null,
        };
        return result;
    });

    const totalCells = dataRows.length * columns.length;
    const totalMissingValues = columnsProfile.reduce((sum, column) => sum + column.missingCount, 0);
    const completeness = totalCells ? ((totalCells - totalMissingValues) / totalCells) * 100 : 0;
    const uniqueness = dataRows.length ? ((dataRows.length - duplicateRowCount) / dataRows.length) * 100 : 0;
    const typeConsistency = columnsProfile.length
        ? columnsProfile.reduce((sum, column) => sum + (column.dataType === 'mixed' ? 50 : column.dataType === 'empty' ? 0 : 100), 0) / columnsProfile.length
        : 0;
    const qualityScore = roundNumber((completeness * 0.5) + (uniqueness * 0.25) + (typeConsistency * 0.25));

    return {
        columns: columnsProfile,
        totalRows: dataRows.length,
        totalColumns: columns.length,
        totalMissingValues,
        duplicateRowCount,
        qualityScore,
        qualityComponents: {
            completeness: roundNumber(completeness),
            uniqueness: roundNumber(uniqueness),
            typeConsistency: roundNumber(typeConsistency),
        },
        qualityCalculation: '50% completeness + 25% uniqueness + 25% type consistency',
    };
}

async function readRowsForProfiling(dataset) {
    const resolvedPath = path.resolve(dataset.storagePath);
    if (!resolvedPath.startsWith(`${storageDirectory}${path.sep}`)) throw new Error('Dataset storage path is invalid');

    if (dataset.format === 'csv') {
        const rows = parseCsv(await fs.promises.readFile(resolvedPath, 'utf8'));
        return prepareRows(rows, 'CSV file');
    }

    if (!dataset.worksheetName) throw new Error('Select a worksheet before profiling this Excel dataset');
    const workbook = readWorkbook(await fs.promises.readFile(resolvedPath));
    if (!workbook.SheetNames.includes(dataset.worksheetName)) throw new Error('The selected worksheet is no longer available');
    const worksheet = workbook.Sheets[dataset.worksheetName];
    const rows = XLSX.utils.sheet_to_json(worksheet, { header: 1, defval: '', raw: true, blankrows: false });
    return prepareRows(rows, 'worksheet', { ignoreBlankRows: true });
}

async function profileDataset(req, res) {
    try {
        const dataset = await Dataset.findOne({ _id: req.params.id, user: req.user._id });
        if (!dataset) return res.status(404).json({ message: 'Dataset not found' });
        const { columns, dataRows } = await readRowsForProfiling(dataset);
        const profile = profileRows(columns, dataRows);
        return res.json({
            profile: {
                dataset: {
                    id: dataset._id.toString(),
                    name: dataset.originalName,
                    format: dataset.format || detectFormat(dataset.originalName),
                    worksheetName: dataset.worksheetName || null,
                    worksheets: dataset.worksheetNames || [],
                    size: dataset.size,
                    createdAt: dataset.createdAt,
                },
                ...profile,
            },
        });
    } catch (error) {
        if (error.name === 'CastError') return res.status(400).json({ message: 'Invalid dataset id' });
        if (error.code === 'ENOENT') return res.status(500).json({ message: 'The original dataset file is unavailable' });
        return res.status(400).json({ message: error.message || 'Unable to profile this dataset' });
    }
}

function missingSummary(columns, dataRows) {
    const profile = profileRows(columns, dataRows);
    const affectedRows = dataRows.reduce((count, row) => count + (row.some(isMissing) ? 1 : 0), 0);
    const totalCells = dataRows.length * columns.length;
    return {
        totalMissingValues: profile.totalMissingValues,
        affectedRows,
        missingPercentage: totalCells ? roundNumber((profile.totalMissingValues / totalCells) * 100) : 0,
        columns: profile.columns.map((column) => ({
            name: column.name,
            index: column.index,
            dataType: column.dataType,
            missingCount: column.missingCount,
            missingPercentage: column.missingPercentage,
            uniqueValues: column.uniqueValues,
            hasMissing: column.missingCount > 0,
        })),
        completeColumns: profile.columns.filter((column) => column.missingCount === 0).map((column) => column.name),
    };
}

function normalizeCleaningMethod(method) {
    const aliases = {
        removeMissingRows: 'remove',
        removeRows: 'remove',
        remove: 'remove',
        mean: 'mean',
        median: 'median',
        mode: 'mode',
        custom: 'custom',
    };
    return aliases[String(method || '').trim()];
}

function compareValues(left, right) {
    return left < right ? -1 : left > right ? 1 : 0;
}

function getMostFrequentValue(values) {
    const frequencies = new Map();
    values.filter((value) => !isMissing(value)).forEach((value) => {
        const normalizedValue = String(value).trim();
        frequencies.set(normalizedValue, (frequencies.get(normalizedValue) || 0) + 1);
    });
    const sorted = [...frequencies.entries()].sort((left, right) => right[1] - left[1] || compareValues(left[0], right[0]));
    return sorted[0]?.[0] ?? null;
}

function validateCustomValue(value, dataType, columnName) {
    if (isMissing(value)) throw new Error(`A custom value is required for ${columnName}`);
    const normalizedValue = normalizeCell(value).trim();
    if (dataType === 'numeric' && !isNumeric(normalizedValue)) throw new Error(`The custom value for ${columnName} must be numeric`);
    if (dataType === 'boolean' && !isBoolean(normalizedValue)) throw new Error(`The custom value for ${columnName} must be true or false`);
    if (dataType === 'date' && !isDateLike(normalizedValue)) throw new Error(`The custom value for ${columnName} must be a valid date`);
    return normalizedValue;
}

function validateCleaningOperations(rawOperations, columns, dataRows) {
    if (!Array.isArray(rawOperations) || rawOperations.length === 0) throw new Error('Select at least one column and cleaning method');
    const profile = profileRows(columns, dataRows);
    const profileByName = new Map(profile.columns.map((column) => [column.name, column]));
    const seenColumns = new Set();
    const operations = rawOperations.map((rawOperation) => {
        const columnName = normalizeCell(rawOperation?.column).trim();
        const method = normalizeCleaningMethod(rawOperation?.method);
        if (!columnName || !profileByName.has(columnName)) throw new Error('Every selected column must exist in the dataset');
        if (seenColumns.has(columnName)) throw new Error(`Only one cleaning method can be selected for ${columnName}`);
        seenColumns.add(columnName);
        if (!method) throw new Error(`Choose a valid cleaning method for ${columnName}`);

        const columnProfile = profileByName.get(columnName);
        if (method !== 'remove' && columnProfile.missingCount === 0) throw new Error(`${columnName} has no missing values`);
        if (['mean', 'median'].includes(method) && columnProfile.dataType !== 'numeric') {
            throw new Error(`${method === 'mean' ? 'Mean' : 'Median'} imputation is only available for numeric columns: ${columnName}`);
        }
        if (method === 'mode' && !['categorical', 'boolean', 'date'].includes(columnProfile.dataType)) {
            throw new Error(`Mode imputation is only available for categorical columns: ${columnName}`);
        }

        return {
            column: columnName,
            index: columnProfile.index,
            method,
            value: method === 'custom' ? validateCustomValue(rawOperation?.value, columnProfile.dataType, columnName) : null,
        };
    });
    if (!operations.some((operation) => profileByName.get(operation.column).missingCount > 0)) {
        throw new Error('The selected columns do not contain missing values');
    }
    return operations;
}

function calculateReplacement(operation, rows) {
    const values = rows.map((row) => row[operation.index]).filter((value) => !isMissing(value));
    if (operation.method === 'custom') return operation.value;
    if (operation.method === 'mode') {
        const mode = getMostFrequentValue(values);
        if (mode === null) throw new Error(`Cannot calculate a mode for ${operation.column}`);
        return mode;
    }
    const numericValues = values.filter(isNumeric).map(Number);
    if (!numericValues.length) throw new Error(`Cannot calculate a numeric replacement for ${operation.column}`);
    if (operation.method === 'mean') return String(roundNumber(numericValues.reduce((sum, value) => sum + value, 0) / numericValues.length));
    return String(roundNumber(median(numericValues)));
}

function executeCleaning(columns, dataRows, operations) {
    const removeIndexes = operations.filter((operation) => operation.method === 'remove').map((operation) => operation.index);
    let cleanedRows = dataRows.map((row) => [...row]);
    const originalRowCount = cleanedRows.length;
    if (removeIndexes.length) {
        cleanedRows = cleanedRows.filter((row) => !removeIndexes.some((index) => isMissing(row[index])));
    }
    for (const operation of operations.filter((item) => item.method !== 'remove')) {
        const replacement = calculateReplacement(operation, cleanedRows);
        cleanedRows = cleanedRows.map((row) => {
            if (!isMissing(row[operation.index])) return row;
            const nextRow = [...row];
            nextRow[operation.index] = replacement;
            return nextRow;
        });
    }
    return { columns, dataRows: cleanedRows, rowsRemoved: originalRowCount - cleanedRows.length };
}

function normalizeDuplicateMethod(method) {
    const methods = {
        'keep-first': 'keep-first',
        keepFirst: 'keep-first',
        first: 'keep-first',
        'keep-last': 'keep-last',
        keepLast: 'keep-last',
        last: 'keep-last',
        'remove-all': 'remove-all',
        removeAll: 'remove-all',
        all: 'remove-all',
    };
    return methods[String(method || '').trim()];
}

function normalizeDuplicateColumns(rawColumns, columns) {
    if (rawColumns === undefined) return columns;
    if (!Array.isArray(rawColumns) || rawColumns.length === 0) throw new Error('Select at least one column for duplicate detection');
    const selectedColumns = rawColumns.map((column) => normalizeCell(column).trim());
    if (selectedColumns.some((column) => !column || !columns.includes(column))) throw new Error('Every duplicate-detection column must exist in the dataset');
    if (new Set(selectedColumns).size !== selectedColumns.length) throw new Error('Duplicate-detection columns must be unique');
    return selectedColumns;
}

function buildDuplicateGroups(columns, dataRows, selectedColumns) {
    const selectedIndexes = selectedColumns.map((column) => columns.indexOf(column));
    const groupedRows = new Map();
    dataRows.forEach((row, rowIndex) => {
        const key = JSON.stringify(selectedIndexes.map((index) => row[index] ?? ''));
        const group = groupedRows.get(key) || { key, rowIndices: [], rows: [] };
        group.rowIndices.push(rowIndex);
        group.rows.push(row);
        groupedRows.set(key, group);
    });
    const groups = [...groupedRows.values()].filter((group) => group.rowIndices.length > 1);
    const duplicateRowCount = groups.reduce((total, group) => total + group.rowIndices.length - 1, 0);
    const duplicateRecordCount = groups.reduce((total, group) => total + group.rowIndices.length, 0);
    return {
        selectedColumns,
        selectedIndexes,
        groups,
        duplicateGroupCount: groups.length,
        duplicateRowCount,
        duplicateRecordCount,
        uniqueRecordCount: groupedRows.size,
    };
}

function serializeDuplicateGroups(groups, columns, limit = 25) {
    return groups.slice(0, limit).map((group) => ({
        rowIndices: group.rowIndices,
        rows: group.rows.slice(0, 10),
        columns,
    }));
}

function duplicateSummary(columns, dataRows, selectedColumns) {
    const result = buildDuplicateGroups(columns, dataRows, selectedColumns);
    return {
        selectedColumns: result.selectedColumns,
        totalRows: dataRows.length,
        duplicateGroupCount: result.duplicateGroupCount,
        duplicateRowCount: result.duplicateRowCount,
        duplicateRecordCount: result.duplicateRecordCount,
        uniqueRecordCount: result.uniqueRecordCount,
        groups: serializeDuplicateGroups(result.groups, columns),
        groupsTruncated: result.groups.length > 25,
    };
}

function executeDuplicateRemoval(dataRows, groups, method) {
    const removeIndexes = new Set();
    groups.forEach((group) => {
        if (method === 'keep-first') group.rowIndices.slice(1).forEach((index) => removeIndexes.add(index));
        if (method === 'keep-last') group.rowIndices.slice(0, -1).forEach((index) => removeIndexes.add(index));
        if (method === 'remove-all') group.rowIndices.forEach((index) => removeIndexes.add(index));
    });
    return {
        dataRows: dataRows.filter((row, index) => !removeIndexes.has(index)),
        rowsRemoved: removeIndexes.size,
    };
}

async function prepareDuplicateCleaning(dataset, rawColumns, rawMethod) {
    const { columns, dataRows } = await readRowsForProfiling(dataset);
    const selectedColumns = normalizeDuplicateColumns(rawColumns, columns);
    const method = normalizeDuplicateMethod(rawMethod);
    if (!method) throw new Error('Choose keep first, keep last, or remove all duplicate records');
    const before = buildDuplicateGroups(columns, dataRows, selectedColumns);
    const result = executeDuplicateRemoval(dataRows, before.groups, method);
    const beforeSummary = duplicateSummary(columns, dataRows, selectedColumns);
    const afterSummary = duplicateSummary(columns, result.dataRows, selectedColumns);
    return {
        dataset,
        columns,
        beforeRows: dataRows,
        dataRows: result.dataRows,
        selectedColumns,
        method,
        rowsRemoved: result.rowsRemoved,
        before: beforeSummary,
        after: afterSummary,
    };
}

function serializeDuplicatePreview(prepared) {
    return {
        selectedColumns: prepared.selectedColumns,
        method: prepared.method,
        rowsRemoved: prepared.rowsRemoved,
        before: { rowCount: prepared.beforeRows.length, ...prepared.before },
        after: { rowCount: prepared.dataRows.length, ...prepared.after },
        sampleDuplicateGroups: prepared.before.groups,
        sampleBefore: { columns: prepared.columns, rows: prepared.beforeRows.slice(0, 10) },
        sampleAfter: { columns: prepared.columns, rows: prepared.dataRows.slice(0, 10) },
    };
}

const TYPE_CORRECTION_TARGETS = ['integer', 'decimal', 'date', 'boolean', 'text'];

function isBooleanTypeValue(value) {
    return ['true', 'false', 'yes', 'no', 'y', 'n', '1', '0'].includes(String(value).trim().toLowerCase());
}

function normalizeBooleanTypeValue(value) {
    return ['true', 'yes', 'y', '1'].includes(String(value).trim().toLowerCase()) ? 'true' : 'false';
}

function detectTypeCorrectionType(values) {
    const nonMissingValues = values.filter((value) => !isMissing(value)).map((value) => String(value).trim());
    if (!nonMissingValues.length) return 'empty';
    if (nonMissingValues.every((value) => isNumeric(value) && Number.isInteger(Number(value)))) return 'integer';
    if (nonMissingValues.every((value) => isNumeric(value))) return 'decimal';
    if (nonMissingValues.every((value) => isBooleanTypeValue(value))) return 'boolean';
    if (nonMissingValues.every((value) => isDateLike(value))) return 'date';
    const hasRecognizedValues = nonMissingValues.some((value) => isNumeric(value) || isBooleanTypeValue(value) || isDateLike(value));
    return hasRecognizedValues ? 'mixed' : 'text';
}

function suggestedTypeFor(currentType, values) {
    if (TYPE_CORRECTION_TARGETS.includes(currentType)) return currentType;
    const nonMissingValues = values.filter((value) => !isMissing(value)).map((value) => String(value).trim());
    if (!nonMissingValues.length) return 'text';
    const threshold = Math.ceil(nonMissingValues.length * 0.6);
    const numericValues = nonMissingValues.filter(isNumeric);
    const booleanValues = nonMissingValues.filter(isBooleanTypeValue);
    const dateValues = nonMissingValues.filter(isDateLike);
    if (numericValues.length >= threshold) return numericValues.every((value) => Number.isInteger(Number(value))) ? 'integer' : 'decimal';
    if (booleanValues.length >= threshold) return 'boolean';
    if (dateValues.length >= threshold) return 'date';
    return 'text';
}

function typeCorrectionAnalysis(columns, dataRows) {
    const columnAnalysis = columns.map((name, index) => {
        const values = dataRows.map((row) => row[index]);
        const currentType = detectTypeCorrectionType(values);
        return { name, index, currentType, suggestedType: suggestedTypeFor(currentType, values), totalValues: dataRows.length };
    });
    return { columns: columnAnalysis, totalRows: dataRows.length, totalColumns: columns.length };
}

function normalizeTypeCorrectionTarget(targetType) {
    const normalized = String(targetType || '').trim().toLowerCase();
    if (!TYPE_CORRECTION_TARGETS.includes(normalized)) throw new Error('Choose a valid target type: integer, decimal, date, boolean, or text');
    return normalized;
}

function normalizeInvalidHandling(invalidHandling) {
    const normalized = String(invalidHandling || 'keep-original').trim().toLowerCase();
    if (!['keep-original', 'empty'].includes(normalized)) throw new Error('Invalid values must be kept or replaced with empty values');
    return normalized;
}

function convertTypeValue(value, targetType) {
    if (isMissing(value)) return { value: '', valid: true, missing: true };
    const text = String(value).trim();
    if (targetType === 'text') return { value: String(value), valid: true, missing: false };
    if (targetType === 'integer' && isNumeric(text) && Number.isInteger(Number(text))) return { value: String(Number(text)), valid: true, missing: false };
    if (targetType === 'decimal' && isNumeric(text)) return { value: String(Number(text)), valid: true, missing: false };
    if (targetType === 'boolean' && isBooleanTypeValue(text)) return { value: normalizeBooleanTypeValue(text), valid: true, missing: false };
    if (targetType === 'date' && isDateLike(text)) return { value: new Date(text).toISOString(), valid: true, missing: false };
    return { value: String(value), valid: false, missing: false };
}

function validateTypeConversions(rawConversions, columns, dataRows) {
    if (!Array.isArray(rawConversions) || rawConversions.length === 0) throw new Error('Select at least one column and target type');
    const analysis = typeCorrectionAnalysis(columns, dataRows);
    const byName = new Map(analysis.columns.map((column) => [column.name, column]));
    const seen = new Set();
    return rawConversions.map((rawConversion) => {
        const column = normalizeCell(rawConversion?.column).trim();
        if (!column || !byName.has(column)) throw new Error('Every type-correction column must exist in the dataset');
        if (seen.has(column)) throw new Error(`Only one target type can be selected for ${column}`);
        seen.add(column);
        return {
            column,
            index: byName.get(column).index,
            currentType: byName.get(column).currentType,
            targetType: normalizeTypeCorrectionTarget(rawConversion?.targetType),
            invalidHandling: normalizeInvalidHandling(rawConversion?.invalidHandling),
        };
    });
}

function executeTypeConversions(columns, dataRows, conversions) {
    const invalidSamples = [];
    const details = conversions.map((conversion) => ({
        column: conversion.column,
        currentType: conversion.currentType,
        targetType: conversion.targetType,
        invalidHandling: conversion.invalidHandling,
        validCount: 0,
        invalidCount: 0,
        convertedCount: 0,
    }));
    const convertedRows = dataRows.map((row, rowIndex) => {
        const nextRow = [...row];
        conversions.forEach((conversion, conversionIndex) => {
            const result = convertTypeValue(row[conversion.index], conversion.targetType);
            if (result.missing) return;
            if (result.valid) {
                details[conversionIndex].validCount += 1;
                details[conversionIndex].convertedCount += 1;
                nextRow[conversion.index] = result.value;
            } else {
                details[conversionIndex].invalidCount += 1;
                if (invalidSamples.length < 50) invalidSamples.push({ rowNumber: rowIndex + 2, column: conversion.column, value: String(row[conversion.index]) });
                nextRow[conversion.index] = conversion.invalidHandling === 'empty' ? '' : String(row[conversion.index]);
            }
        });
        return nextRow;
    });
    return {
        dataRows: convertedRows,
        details,
        invalidSamples,
        totalInvalidValues: details.reduce((total, detail) => total + detail.invalidCount, 0),
        totalConvertedValues: details.reduce((total, detail) => total + detail.convertedCount, 0),
    };
}

async function prepareTypeCorrection(dataset, rawConversions) {
    const { columns, dataRows } = await readRowsForProfiling(dataset);
    const conversions = validateTypeConversions(rawConversions, columns, dataRows);
    const result = executeTypeConversions(columns, dataRows, conversions);
    return { dataset, columns, beforeRows: dataRows, conversions, ...result };
}

function serializeTypeCorrectionPreview(prepared) {
    return {
        conversions: prepared.details,
        totalInvalidValues: prepared.totalInvalidValues,
        totalConvertedValues: prepared.totalConvertedValues,
        invalidSamples: prepared.invalidSamples,
        sampleBefore: { columns: prepared.columns, rows: prepared.beforeRows.slice(0, 10) },
        sampleAfter: { columns: prepared.columns, rows: prepared.dataRows.slice(0, 10) },
    };
}

const OUTLIER_METHODS = ['iqr', 'z-score'];
const OUTLIER_HANDLING = ['keep', 'remove', 'cap'];

function normalizeOutlierMethod(method) {
    const normalized = String(method || '').trim().toLowerCase();
    if (normalized === 'zscore' || normalized === 'z_score') return 'z-score';
    if (OUTLIER_METHODS.includes(normalized)) return normalized;
    throw new Error('Choose IQR or Z-Score as the outlier detection method');
}

function normalizeOutlierHandling(handling) {
    const normalized = String(handling || 'keep').trim().toLowerCase();
    if (!OUTLIER_HANDLING.includes(normalized)) throw new Error('Choose keep, remove, or cap for outlier handling');
    return normalized;
}

function normalizeOutlierThreshold(method, threshold) {
    if (method === 'iqr') return 1.5;
    const value = threshold === undefined || threshold === '' ? 3 : Number(threshold);
    if (!Number.isFinite(value) || value <= 0 || value > 20) throw new Error('Z-Score threshold must be greater than 0 and no more than 20');
    return value;
}

function percentile(sortedValues, fraction) {
    if (!sortedValues.length) return null;
    const position = (sortedValues.length - 1) * fraction;
    const lower = Math.floor(position);
    const upper = Math.ceil(position);
    if (lower === upper) return sortedValues[lower];
    return sortedValues[lower] + ((sortedValues[upper] - sortedValues[lower]) * (position - lower));
}

function normalizeOutlierColumns(rawColumns, columns, dataRows) {
    const numericColumns = columns.filter((name, index) => {
        const values = dataRows.map((row) => row[index]).filter((value) => !isMissing(value));
        return values.length > 0 && values.every(isNumeric);
    });
    if (rawColumns === undefined) return numericColumns;
    if (!Array.isArray(rawColumns) || rawColumns.length === 0) throw new Error('Select at least one numerical column');
    const selectedColumns = rawColumns.map((column) => normalizeCell(column).trim());
    if (selectedColumns.some((column) => !numericColumns.includes(column))) throw new Error('Outlier detection is only available for numerical columns');
    if (new Set(selectedColumns).size !== selectedColumns.length) throw new Error('Outlier columns must be unique');
    return selectedColumns;
}

function analyzeOutlierColumns(columns, dataRows, selectedColumns, method, threshold) {
    const selectedIndexes = selectedColumns.map((column) => columns.indexOf(column));
    const allOutlierValues = [];
    const affectedRows = new Set();
    const columnStats = selectedColumns.map((column, selectedIndex) => {
        const index = selectedIndexes[selectedIndex];
        const values = dataRows.map((row) => Number(row[index])).filter((value) => Number.isFinite(value));
        const sortedValues = [...values].sort((left, right) => left - right);
        const minimum = sortedValues.length ? sortedValues[0] : null;
        const maximum = sortedValues.length ? sortedValues[sortedValues.length - 1] : null;
        const mean = values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : null;
        const standardDeviation = values.length ? Math.sqrt(values.reduce((sum, value) => sum + ((value - mean) ** 2), 0) / values.length) : null;
        const q1 = percentile(sortedValues, 0.25);
        const q3 = percentile(sortedValues, 0.75);
        const iqr = q1 === null || q3 === null ? null : q3 - q1;
        const lowerBound = method === 'iqr' ? (q1 === null ? null : q1 - (threshold * iqr)) : (mean === null ? null : mean - (threshold * standardDeviation));
        const upperBound = method === 'iqr' ? (q3 === null ? null : q3 + (threshold * iqr)) : (mean === null ? null : mean + (threshold * standardDeviation));
        const outliers = [];
        dataRows.forEach((row, rowIndex) => {
            if (isMissing(row[index])) return;
            const value = Number(row[index]);
            if (!Number.isFinite(value) || lowerBound === null || upperBound === null) return;
            const isOutlier = value < lowerBound || value > upperBound;
            if (!isOutlier) return;
            affectedRows.add(rowIndex);
            const direction = value < lowerBound ? 'lower' : 'upper';
            const item = { rowNumber: rowIndex + 2, rowIndex, column, value, direction, boundary: direction === 'lower' ? lowerBound : upperBound };
            outliers.push(item);
            if (allOutlierValues.length < 100) allOutlierValues.push(item);
        });
        return {
            column,
            index,
            validCount: values.length,
            outlierCount: outliers.length,
            outlierPercentage: values.length ? roundNumber((outliers.length / values.length) * 100) : 0,
            minimum: minimum === null ? null : roundNumber(minimum),
            maximum: maximum === null ? null : roundNumber(maximum),
            q1: q1 === null ? null : roundNumber(q1),
            q3: q3 === null ? null : roundNumber(q3),
            iqr: iqr === null ? null : roundNumber(iqr),
            mean: mean === null ? null : roundNumber(mean),
            standardDeviation: standardDeviation === null ? null : roundNumber(standardDeviation),
            lowerBound: lowerBound === null ? null : roundNumber(lowerBound),
            upperBound: upperBound === null ? null : roundNumber(upperBound),
        };
    });
    return {
        selectedColumns,
        method,
        threshold,
        columns: columnStats,
        outlierValues: allOutlierValues,
        outlierValueCount: columnStats.reduce((total, column) => total + column.outlierCount, 0),
        affectedRowCount: affectedRows.size,
        affectedRowIndexes: affectedRows,
    };
}

function executeOutlierHandling(dataRows, analysis, handling) {
    if (handling === 'remove') {
        const data = dataRows.filter((row, rowIndex) => !analysis.affectedRowIndexes.has(rowIndex));
        return { dataRows: data, rowsRemoved: dataRows.length - data.length, valuesCapped: 0 };
    }
    if (handling === 'keep') return { dataRows: dataRows.map((row) => [...row]), rowsRemoved: 0, valuesCapped: 0 };
    const columnsByName = new Map(analysis.columns.map((column) => [column.column, column]));
    let valuesCapped = 0;
    const data = dataRows.map((row) => {
        const nextRow = [...row];
        analysis.selectedColumns.forEach((column) => {
            const columnStats = columnsByName.get(column);
            const index = columnStats.index;
            const value = Number(row[index]);
            if (!Number.isFinite(value) || columnStats.lowerBound === null || columnStats.upperBound === null) return;
            if (value < columnStats.lowerBound) { nextRow[index] = String(columnStats.lowerBound); valuesCapped += 1; }
            if (value > columnStats.upperBound) { nextRow[index] = String(columnStats.upperBound); valuesCapped += 1; }
        });
        return nextRow;
    });
    return { dataRows: data, rowsRemoved: 0, valuesCapped };
}

async function prepareOutlierCleaning(dataset, rawColumns, rawMethod, rawThreshold, rawHandling) {
    const { columns, dataRows } = await readRowsForProfiling(dataset);
    const method = normalizeOutlierMethod(rawMethod || 'iqr');
    const threshold = normalizeOutlierThreshold(method, rawThreshold);
    const selectedColumns = normalizeOutlierColumns(rawColumns, columns, dataRows);
    if (!selectedColumns.length) return { dataset, columns, beforeRows: dataRows, selectedColumns, method, threshold, handling: normalizeOutlierHandling(rawHandling), analysis: { selectedColumns, method, threshold, columns: [], outlierValues: [], outlierValueCount: 0, affectedRowCount: 0, affectedRowIndexes: new Set() }, dataRows, rowsRemoved: 0, valuesCapped: 0 };
    const analysis = analyzeOutlierColumns(columns, dataRows, selectedColumns, method, threshold);
    const handling = normalizeOutlierHandling(rawHandling);
    const result = executeOutlierHandling(dataRows, analysis, handling);
    return { dataset, columns, beforeRows: dataRows, selectedColumns, method, threshold, handling, analysis, ...result };
}

function serializeOutlierPreview(prepared) {
    const afterAnalysis = analyzeOutlierColumns(prepared.columns, prepared.dataRows, prepared.selectedColumns, prepared.method, prepared.threshold);
    return {
        method: prepared.method,
        threshold: prepared.threshold,
        handling: prepared.handling,
        selectedColumns: prepared.selectedColumns,
        rowsRemoved: prepared.rowsRemoved,
        valuesCapped: prepared.valuesCapped,
        before: { rowCount: prepared.beforeRows.length, ...prepared.analysis, affectedRowIndexes: undefined },
        after: { rowCount: prepared.dataRows.length, ...afterAnalysis, affectedRowIndexes: undefined },
        outlierSamples: prepared.analysis.outlierValues,
        sampleBefore: { columns: prepared.columns, rows: prepared.beforeRows.slice(0, 10) },
        sampleAfter: { columns: prepared.columns, rows: prepared.dataRows.slice(0, 10) },
    };
}

const TRANSFORMATION_METHODS = ['min-max', 'z-score', 'log', 'one-hot', 'label'];
const MAX_ONE_HOT_CATEGORIES = 50;

function normalizeTransformationMethod(method) {
    const normalized = String(method || '').trim().toLowerCase();
    const aliases = {
        minmax: 'min-max',
        'min_max': 'min-max',
        standardize: 'z-score',
        zscore: 'z-score',
        z_score: 'z-score',
        logarithm: 'log',
        onehot: 'one-hot',
        one_hot: 'one-hot',
        labelencode: 'label',
        label_encoding: 'label',
    };
    const value = aliases[normalized] || normalized;
    if (!TRANSFORMATION_METHODS.includes(value)) throw new Error('Choose a valid transformation method');
    return value;
}

function transformationAnalysis(columns, dataRows) {
    const columnAnalysis = columns.map((name, index) => {
        const values = dataRows.map((row) => row[index]);
        const nonMissing = values.filter((value) => !isMissing(value)).map((value) => String(value).trim());
        const numeric = nonMissing.length > 0 && nonMissing.every(isNumeric);
        const categorical = nonMissing.length > 0 && nonMissing.every((value) => !isNumeric(value));
        const uniqueValues = [...new Set(nonMissing)].sort((left, right) => left.localeCompare(right));
        const numbers = numeric ? nonMissing.map(Number) : [];
        const mean = numbers.length ? numbers.reduce((sum, value) => sum + value, 0) / numbers.length : null;
        const standardDeviation = numbers.length ? Math.sqrt(numbers.reduce((sum, value) => sum + ((value - mean) ** 2), 0) / numbers.length) : null;
        return {
            name,
            index,
            sourceType: numeric ? 'numeric' : categorical ? 'categorical' : 'unsupported',
            totalValues: values.length,
            validCount: nonMissing.length,
            missingCount: values.length - nonMissing.length,
            uniqueCount: uniqueValues.length,
            categories: categorical ? uniqueValues.slice(0, MAX_ONE_HOT_CATEGORIES + 1) : [],
            minimum: numbers.length ? roundNumber(numbers.reduce((minimum, value) => Math.min(minimum, value), Infinity)) : null,
            maximum: numbers.length ? roundNumber(numbers.reduce((maximum, value) => Math.max(maximum, value), -Infinity)) : null,
            mean: mean === null ? null : roundNumber(mean),
            standardDeviation: standardDeviation === null ? null : roundNumber(standardDeviation),
            supportedMethods: numeric ? ['min-max', 'z-score', 'log'] : categorical ? ['one-hot', 'label'] : [],
        };
    });
    return {
        columns: columnAnalysis,
        numericalColumns: columnAnalysis.filter((column) => column.sourceType === 'numeric').map((column) => column.name),
        categoricalColumns: columnAnalysis.filter((column) => column.sourceType === 'categorical').map((column) => column.name),
        totalRows: dataRows.length,
        totalColumns: columns.length,
    };
}

function safeGeneratedColumnName(column, category, existingNames, generatedNames) {
    const categoryToken = String(category)
        .trim()
        .replace(/[^a-zA-Z0-9]+/g, '_')
        .replace(/^_+|_+$/g, '')
        .slice(0, 70) || 'empty';
    const base = `${column}__${categoryToken}`.slice(0, MAX_CELL_LENGTH);
    let candidate = base;
    let suffix = 2;
    const isTaken = (name) => existingNames.has(name.toLowerCase()) || generatedNames.has(name.toLowerCase());
    while (isTaken(candidate)) {
        candidate = `${base.slice(0, Math.max(1, MAX_CELL_LENGTH - String(suffix).length - 1))}__${suffix}`;
        suffix += 1;
    }
    generatedNames.add(candidate.toLowerCase());
    return candidate;
}

function validateTransformations(rawTransformations, columns, dataRows) {
    if (!Array.isArray(rawTransformations) || rawTransformations.length === 0) throw new Error('Select at least one column and transformation');
    const analysis = transformationAnalysis(columns, dataRows);
    const byName = new Map(analysis.columns.map((column) => [column.name, column]));
    const seen = new Set();
    const transformations = rawTransformations.map((rawTransformation) => {
        const column = normalizeCell(rawTransformation?.column).trim();
        if (!column || !byName.has(column)) throw new Error('Every selected transformation column must exist in the dataset');
        if (seen.has(column)) throw new Error(`Only one transformation can be selected for ${column}`);
        seen.add(column);
        const method = normalizeTransformationMethod(rawTransformation?.method);
        const source = byName.get(column);
        if (!source.supportedMethods.includes(method)) throw new Error(`${method} is not suitable for ${column}. Choose a supported transformation for its ${source.sourceType} type.`);
        if (method === 'one-hot' && source.uniqueCount > MAX_ONE_HOT_CATEGORIES) {
            throw new Error(`${column} has ${source.uniqueCount} categories. One-hot encoding is limited to ${MAX_ONE_HOT_CATEGORIES} categories to protect workbook size.`);
        }
        return { column, index: source.index, sourceType: source.sourceType, method };
    });
    const generatedColumnCount = transformations.reduce((count, transformation) => {
        if (transformation.method !== 'one-hot') return count;
        return count + byName.get(transformation.column).uniqueCount;
    }, 0);
    if (columns.length + generatedColumnCount > MAX_COLUMNS) {
        throw new Error(`One-hot encoding would create ${columns.length + generatedColumnCount} columns. The current export limit is ${MAX_COLUMNS}; select fewer categories or columns.`);
    }
    return transformations;
}

function executeTransformations(columns, dataRows, transformations) {
    const existingNames = new Set(columns.map((column) => column.toLowerCase()));
    const generatedNames = new Set();
    const nextColumns = [...columns];
    const nextRows = dataRows.map((row) => [...row]);
    const details = [];
    const warnings = [];
    let totalTransformedValues = 0;
    let totalInvalidValues = 0;
    let totalMissingValues = 0;

    transformations.forEach((transformation) => {
        const values = dataRows.map((row) => row[transformation.index]);
        const nonMissing = values.filter((value) => !isMissing(value));
        const numbers = nonMissing.map(Number).filter(Number.isFinite);
        const missingCount = values.length - nonMissing.length;
        const detail = {
            column: transformation.column,
            sourceType: transformation.sourceType,
            method: transformation.method,
            parameters: {},
            validCount: nonMissing.length,
            missingCount,
            transformedCount: 0,
            invalidCount: 0,
            minimum: null,
            maximum: null,
            mean: null,
            standardDeviation: null,
            categoryCount: 0,
            generatedColumns: [],
            mapping: [],
            warnings: [],
        };
        totalMissingValues += missingCount;

        if (transformation.sourceType === 'numeric') {
            const minimum = numbers.reduce((current, value) => Math.min(current, value), Infinity);
            const maximum = numbers.reduce((current, value) => Math.max(current, value), -Infinity);
            const mean = numbers.reduce((sum, value) => sum + value, 0) / numbers.length;
            const standardDeviation = Math.sqrt(numbers.reduce((sum, value) => sum + ((value - mean) ** 2), 0) / numbers.length);
            detail.minimum = roundNumber(minimum);
            detail.maximum = roundNumber(maximum);
            detail.mean = roundNumber(mean);
            detail.standardDeviation = roundNumber(standardDeviation);
            if (transformation.method === 'min-max') {
                detail.parameters = { minimum: detail.minimum, maximum: detail.maximum };
                if (maximum === minimum) detail.warnings.push('Constant column: values were kept unchanged because minimum equals maximum.');
                else dataRows.forEach((row, rowIndex) => { if (!isMissing(row[transformation.index])) { nextRows[rowIndex][transformation.index] = String(roundNumber((Number(row[transformation.index]) - minimum) / (maximum - minimum))); detail.transformedCount += 1; } });
            }
            if (transformation.method === 'z-score') {
                detail.parameters = { mean: detail.mean, standardDeviation: detail.standardDeviation };
                if (standardDeviation === 0) detail.warnings.push('Constant column: values were kept unchanged because standard deviation is zero.');
                else dataRows.forEach((row, rowIndex) => { if (!isMissing(row[transformation.index])) { nextRows[rowIndex][transformation.index] = String(roundNumber((Number(row[transformation.index]) - mean) / standardDeviation)); detail.transformedCount += 1; } });
            }
            if (transformation.method === 'log') {
                detail.parameters = { base: 'natural', rule: 'positive values only' };
                dataRows.forEach((row, rowIndex) => {
                    if (isMissing(row[transformation.index])) return;
                    const value = Number(row[transformation.index]);
                    if (value > 0) { nextRows[rowIndex][transformation.index] = String(roundNumber(Math.log(value))); detail.transformedCount += 1; }
                    else { detail.invalidCount += 1; if (detail.invalidCount === 1) detail.warnings.push('Zero and negative values were kept unchanged because natural log is defined only for positive values.'); }
                });
            }
        } else {
            const categories = [...new Set(nonMissing.map((value) => String(value).trim()))].sort((left, right) => left.localeCompare(right));
            detail.categoryCount = categories.length;
            if (transformation.method === 'label') {
                const mapping = new Map(categories.map((category, index) => [category, index]));
                detail.mapping = categories.map((category, index) => ({ category, label: index, generatedColumn: null }));
                detail.parameters = { ordering: 'lexicographic', labelsStartAt: 0 };
                dataRows.forEach((row, rowIndex) => { if (!isMissing(row[transformation.index])) { nextRows[rowIndex][transformation.index] = String(mapping.get(String(row[transformation.index]).trim())); detail.transformedCount += 1; } });
            }
            if (transformation.method === 'one-hot') {
                const mappings = categories.map((category) => ({ category, label: null, generatedColumn: safeGeneratedColumnName(transformation.column, category, existingNames, generatedNames) }));
                detail.mapping = mappings;
                detail.generatedColumns = mappings.map((item) => item.generatedColumn);
                detail.parameters = { categoryLimit: MAX_ONE_HOT_CATEGORIES, preservesOriginalColumn: true };
                nextColumns.push(...detail.generatedColumns);
                mappings.forEach((mapping) => {
                    const generatedIndex = nextColumns.indexOf(mapping.generatedColumn);
                    dataRows.forEach((row, rowIndex) => {
                        nextRows[rowIndex][generatedIndex] = !isMissing(row[transformation.index]) && String(row[transformation.index]).trim() === mapping.category ? '1' : '0';
                    });
                });
                detail.transformedCount = nonMissing.length;
            }
        }
        totalTransformedValues += detail.transformedCount;
        totalInvalidValues += detail.invalidCount;
        warnings.push(...detail.warnings.map((warning) => `${transformation.column}: ${warning}`));
        details.push(detail);
    });
    return { columns: nextColumns, dataRows: nextRows, details, generatedColumns: details.flatMap((detail) => detail.generatedColumns), warnings, totalTransformedValues, totalInvalidValues, totalMissingValues };
}

async function prepareTransformation(dataset, rawTransformations) {
    const { columns, dataRows } = await readRowsForProfiling(dataset);
    const transformations = validateTransformations(rawTransformations, columns, dataRows);
    const result = executeTransformations(columns, dataRows, transformations);
    return { dataset, beforeColumns: columns, beforeRows: dataRows, transformations, ...result };
}

function serializeTransformationPreview(prepared) {
    return {
        transformations: prepared.details,
        generatedColumns: prepared.generatedColumns,
        warnings: prepared.warnings,
        totalTransformedValues: prepared.totalTransformedValues,
        totalInvalidValues: prepared.totalInvalidValues,
        totalMissingValues: prepared.totalMissingValues,
        sampleBefore: { columns: prepared.beforeColumns, rows: prepared.beforeRows.slice(0, 10) },
        sampleAfter: { columns: prepared.columns, rows: prepared.dataRows.slice(0, 10) },
    };
}

async function prepareCleaning(dataset, rawOperations) {
    const { columns, dataRows } = await readRowsForProfiling(dataset);
    const operations = validateCleaningOperations(rawOperations, columns, dataRows);
    const result = executeCleaning(columns, dataRows, operations);
    return {
        dataset,
        columns,
        beforeRows: dataRows,
        operations,
        ...result,
    };
}

function serializeCleaningOperation(operation) {
    return { column: operation.column, method: operation.method, value: operation.value ?? null };
}

function serializeCleaningPreview(prepared) {
    return {
        operations: prepared.operations.map(serializeCleaningOperation),
        rowsRemoved: prepared.rowsRemoved,
        before: { rowCount: prepared.beforeRows.length, ...missingSummary(prepared.columns, prepared.beforeRows) },
        after: { rowCount: prepared.dataRows.length, ...missingSummary(prepared.columns, prepared.dataRows) },
        sampleBefore: { columns: prepared.columns, rows: prepared.beforeRows.slice(0, 10) },
        sampleAfter: { columns: prepared.columns, rows: prepared.dataRows.slice(0, 10) },
    };
}

function csvValue(value) {
    const text = normalizeCell(value);
    return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

function csvContent(columns, dataRows) {
    return [columns, ...dataRows].map((row) => row.map(csvValue).join(',')).join('\r\n') + '\r\n';
}

function cleanedName(dataset) {
    const extension = path.extname(dataset.originalName).toLowerCase();
    const base = path.basename(dataset.originalName, extension).replace(/[^a-zA-Z0-9._ -]/g, '_') || 'dataset';
    return `${base}-cleaned-${Date.now()}${extension}`;
}

async function writeCleanedArtifact(dataset, columns, dataRows) {
    const originalBuffer = ['xlsx', 'xls'].includes(dataset.format)
        ? await fs.promises.readFile(dataset.storagePath)
        : null;
    const fileName = `cleaned-${crypto.randomUUID()}${path.extname(dataset.originalName).toLowerCase()}`;
    const outputPath = path.join(storageDirectory, fileName);
    let output;
    if (dataset.format === 'csv') {
        output = Buffer.from(csvContent(columns, dataRows), 'utf8');
    } else {
        const workbook = readWorkbook(originalBuffer);
        if (!dataset.worksheetName || !workbook.SheetNames.includes(dataset.worksheetName)) throw new Error('The selected worksheet is no longer available');
        workbook.Sheets[dataset.worksheetName] = XLSX.utils.aoa_to_sheet([columns, ...dataRows]);
        output = XLSX.write(workbook, { type: 'buffer', bookType: dataset.format === 'xls' ? 'biff8' : 'xlsx' });
    }
    await fs.promises.writeFile(outputPath, output);
    return { fileName, outputPath, size: output.length, originalName: cleanedName(dataset) };
}

function serializeCleanedVersion(dataset, version) {
    return {
        id: version._id.toString(),
        sourceDatasetId: dataset._id.toString(),
        name: version.originalName,
        format: version.format,
        size: version.size,
        rowCount: version.rowCount,
        columnCount: version.columnCount,
        columns: version.columns,
        worksheetNames: version.worksheetNames || [],
        worksheetName: version.worksheetName || null,
        operations: (version.operations || []).map(serializeCleaningOperation),
        operationType: version.operationType || 'missing-values',
        duplicateDetails: version.duplicateDetails || null,
        typeCorrectionDetails: version.typeCorrectionDetails || null,
        outlierDetails: version.outlierDetails || null,
        transformationDetails: version.transformationDetails || null,
        preview: version.preview,
        createdAt: version.createdAt,
        downloadUrl: `/api/datasets/${dataset._id.toString()}/cleaned/${version._id.toString()}/download`,
    };
}

async function missingValues(req, res) {
    try {
        const dataset = await Dataset.findOne({ _id: req.params.id, user: req.user._id });
        if (!dataset) return res.status(404).json({ message: 'Dataset not found' });
        if (dataset.status === 'pending') return res.status(400).json({ message: 'Select a worksheet before analyzing missing values' });
        const { columns, dataRows } = await readRowsForProfiling(dataset);
        return res.json({
            analysis: {
                dataset: {
                    id: dataset._id.toString(),
                    name: dataset.originalName,
                    format: dataset.format || detectFormat(dataset.originalName),
                    worksheetName: dataset.worksheetName || null,
                    worksheets: dataset.worksheetNames || [],
                    rowCount: dataRows.length,
                    columnCount: columns.length,
                },
                ...missingSummary(columns, dataRows),
            },
        });
    } catch (error) {
        if (error.name === 'CastError') return res.status(400).json({ message: 'Invalid dataset id' });
        return res.status(error.code === 'ENOENT' ? 500 : 400).json({ message: error.code === 'ENOENT' ? 'The original dataset file is unavailable' : error.message || 'Unable to analyze missing values' });
    }
}

async function analyseTypeCorrection(req, res) {
    try {
        const dataset = await Dataset.findOne({ _id: req.params.id, user: req.user._id });
        if (!dataset) return res.status(404).json({ message: 'Dataset not found' });
        if (dataset.status === 'pending') return res.status(400).json({ message: 'Select a worksheet before correcting data types' });
        const { columns, dataRows } = await readRowsForProfiling(dataset);
        const analysis = typeCorrectionAnalysis(columns, dataRows);
        return res.json({ analysis: { dataset: duplicateDatasetInfo(dataset, columns, dataRows.length), ...analysis } });
    } catch (error) {
        if (error.name === 'CastError') return res.status(400).json({ message: 'Invalid dataset id' });
        return res.status(error.code === 'ENOENT' ? 500 : 400).json({ message: error.code === 'ENOENT' ? 'The original dataset file is unavailable' : error.message || 'Unable to analyze data types' });
    }
}

async function previewTypeCorrection(req, res) {
    try {
        const dataset = await Dataset.findOne({ _id: req.params.id, user: req.user._id });
        if (!dataset) return res.status(404).json({ message: 'Dataset not found' });
        const prepared = await prepareTypeCorrection(dataset, req.body?.conversions);
        return res.json({ preview: { dataset: duplicateDatasetInfo(dataset, prepared.columns, prepared.beforeRows.length), ...serializeTypeCorrectionPreview(prepared) } });
    } catch (error) {
        if (error.name === 'CastError') return res.status(400).json({ message: 'Invalid dataset id' });
        return res.status(error.code === 'ENOENT' ? 500 : 400).json({ message: error.code === 'ENOENT' ? 'The original dataset file is unavailable' : error.message || 'Unable to preview type corrections' });
    }
}

async function applyTypeCorrection(req, res) {
    let artifact;
    try {
        const dataset = await Dataset.findOne({ _id: req.params.id, user: req.user._id });
        if (!dataset) return res.status(404).json({ message: 'Dataset not found' });
        const prepared = await prepareTypeCorrection(dataset, req.body?.conversions);
        artifact = await writeCleanedArtifact(dataset, prepared.columns, prepared.dataRows);
        const version = dataset.cleanedVersions.create({
            originalName: artifact.originalName,
            storedName: artifact.fileName,
            storagePath: artifact.outputPath,
            format: dataset.format,
            mimeType: dataset.mimeType,
            size: artifact.size,
            rowCount: prepared.dataRows.length,
            columnCount: prepared.columns.length,
            columns: prepared.columns,
            preview: prepared.dataRows.slice(0, 10),
            worksheetNames: dataset.worksheetNames || [],
            worksheetName: dataset.worksheetName || null,
            operations: [],
            operationType: 'type-correction',
            typeCorrectionDetails: {
                columns: prepared.details,
                totalInvalidValues: prepared.totalInvalidValues,
                totalConvertedValues: prepared.totalConvertedValues,
            },
        });
        await dataset.save();
        return res.status(201).json({ cleanedDataset: serializeCleanedVersion(dataset, version), typeCorrection: serializeTypeCorrectionPreview(prepared) });
    } catch (error) {
        if (artifact?.outputPath) await removeFile(artifact.outputPath);
        if (error.name === 'CastError') return res.status(400).json({ message: 'Invalid dataset id' });
        return res.status(error.code === 'ENOENT' ? 500 : 400).json({ message: error.code === 'ENOENT' ? 'The original dataset file is unavailable' : error.message || 'Unable to apply type corrections' });
    }
}

async function analyseOutliers(req, res) {
    try {
        const dataset = await Dataset.findOne({ _id: req.params.id, user: req.user._id });
        if (!dataset) return res.status(404).json({ message: 'Dataset not found' });
        if (dataset.status === 'pending') return res.status(400).json({ message: 'Select a worksheet before detecting outliers' });
        const { columns, dataRows } = await readRowsForProfiling(dataset);
        const method = normalizeOutlierMethod(req.body?.method || 'iqr');
        const threshold = normalizeOutlierThreshold(method, req.body?.threshold);
        const numericColumns = normalizeOutlierColumns(undefined, columns, dataRows);
        const selectedColumns = normalizeOutlierColumns(req.body?.columns, columns, dataRows);
        const analysis = selectedColumns.length ? analyzeOutlierColumns(columns, dataRows, selectedColumns, method, threshold) : { selectedColumns: [], method, threshold, columns: [], outlierValues: [], outlierValueCount: 0, affectedRowCount: 0 };
        return res.json({ analysis: { dataset: duplicateDatasetInfo(dataset, columns, dataRows.length), numericColumns, selectedColumns, ...analysis } });
    } catch (error) {
        if (error.name === 'CastError') return res.status(400).json({ message: 'Invalid dataset id' });
        return res.status(error.code === 'ENOENT' ? 500 : 400).json({ message: error.code === 'ENOENT' ? 'The original dataset file is unavailable' : error.message || 'Unable to analyze outliers' });
    }
}

async function previewOutlierCleaning(req, res) {
    try {
        const dataset = await Dataset.findOne({ _id: req.params.id, user: req.user._id });
        if (!dataset) return res.status(404).json({ message: 'Dataset not found' });
        const prepared = await prepareOutlierCleaning(dataset, req.body?.columns, req.body?.method, req.body?.threshold, req.body?.handling);
        return res.json({ preview: { dataset: duplicateDatasetInfo(dataset, prepared.columns, prepared.beforeRows.length), ...serializeOutlierPreview(prepared) } });
    } catch (error) {
        if (error.name === 'CastError') return res.status(400).json({ message: 'Invalid dataset id' });
        return res.status(error.code === 'ENOENT' ? 500 : 400).json({ message: error.code === 'ENOENT' ? 'The original dataset file is unavailable' : error.message || 'Unable to preview outlier handling' });
    }
}

async function applyOutlierCleaning(req, res) {
    let artifact;
    try {
        const dataset = await Dataset.findOne({ _id: req.params.id, user: req.user._id });
        if (!dataset) return res.status(404).json({ message: 'Dataset not found' });
        const prepared = await prepareOutlierCleaning(dataset, req.body?.columns, req.body?.method, req.body?.threshold, req.body?.handling);
        artifact = await writeCleanedArtifact(dataset, prepared.columns, prepared.dataRows);
        const version = dataset.cleanedVersions.create({
            originalName: artifact.originalName,
            storedName: artifact.fileName,
            storagePath: artifact.outputPath,
            format: dataset.format,
            mimeType: dataset.mimeType,
            size: artifact.size,
            rowCount: prepared.dataRows.length,
            columnCount: prepared.columns.length,
            columns: prepared.columns,
            preview: prepared.dataRows.slice(0, 10),
            worksheetNames: dataset.worksheetNames || [],
            worksheetName: dataset.worksheetName || null,
            operations: [],
            operationType: 'outliers',
            outlierDetails: {
                method: prepared.method,
                threshold: prepared.threshold,
                handling: prepared.handling,
                selectedColumns: prepared.selectedColumns,
                affectedRowCount: prepared.analysis.affectedRowCount,
                outlierValueCount: prepared.analysis.outlierValueCount,
                rowsRemoved: prepared.rowsRemoved,
                valuesCapped: prepared.valuesCapped,
                columns: prepared.analysis.columns,
            },
        });
        await dataset.save();
        return res.status(201).json({ cleanedDataset: serializeCleanedVersion(dataset, version), outlierCleaning: serializeOutlierPreview(prepared) });
    } catch (error) {
        if (artifact?.outputPath) await removeFile(artifact.outputPath);
        if (error.name === 'CastError') return res.status(400).json({ message: 'Invalid dataset id' });
        return res.status(error.code === 'ENOENT' ? 500 : 400).json({ message: error.code === 'ENOENT' ? 'The original dataset file is unavailable' : error.message || 'Unable to apply outlier handling' });
    }
}

async function analyseTransformations(req, res) {
    try {
        const dataset = await Dataset.findOne({ _id: req.params.id, user: req.user._id });
        if (!dataset) return res.status(404).json({ message: 'Dataset not found' });
        if (dataset.status === 'pending') return res.status(400).json({ message: 'Select a worksheet before transforming data' });
        const { columns, dataRows } = await readRowsForProfiling(dataset);
        const analysis = transformationAnalysis(columns, dataRows);
        return res.json({ analysis: { dataset: duplicateDatasetInfo(dataset, columns, dataRows.length), ...analysis } });
    } catch (error) {
        if (error.name === 'CastError') return res.status(400).json({ message: 'Invalid dataset id' });
        return res.status(error.code === 'ENOENT' ? 500 : 400).json({ message: error.code === 'ENOENT' ? 'The original dataset file is unavailable' : error.message || 'Unable to analyze transformation candidates' });
    }
}

async function previewTransformations(req, res) {
    try {
        const dataset = await Dataset.findOne({ _id: req.params.id, user: req.user._id });
        if (!dataset) return res.status(404).json({ message: 'Dataset not found' });
        const prepared = await prepareTransformation(dataset, req.body?.transformations);
        return res.json({ preview: { dataset: duplicateDatasetInfo(dataset, prepared.beforeColumns, prepared.beforeRows.length), ...serializeTransformationPreview(prepared) } });
    } catch (error) {
        if (error.name === 'CastError') return res.status(400).json({ message: 'Invalid dataset id' });
        return res.status(error.code === 'ENOENT' ? 500 : 400).json({ message: error.code === 'ENOENT' ? 'The original dataset file is unavailable' : error.message || 'Unable to preview transformations' });
    }
}

async function applyTransformations(req, res) {
    let artifact;
    try {
        const dataset = await Dataset.findOne({ _id: req.params.id, user: req.user._id });
        if (!dataset) return res.status(404).json({ message: 'Dataset not found' });
        const prepared = await prepareTransformation(dataset, req.body?.transformations);
        artifact = await writeCleanedArtifact(dataset, prepared.columns, prepared.dataRows);
        const version = dataset.cleanedVersions.create({
            originalName: artifact.originalName,
            storedName: artifact.fileName,
            storagePath: artifact.outputPath,
            format: dataset.format,
            mimeType: dataset.mimeType,
            size: artifact.size,
            rowCount: prepared.dataRows.length,
            columnCount: prepared.columns.length,
            columns: prepared.columns,
            preview: prepared.dataRows.slice(0, 10),
            worksheetNames: dataset.worksheetNames || [],
            worksheetName: dataset.worksheetName || null,
            operations: [],
            operationType: 'transformation',
            transformationDetails: {
                selectedColumns: prepared.transformations.map((item) => item.column),
                transformations: prepared.details,
                generatedColumns: prepared.generatedColumns,
                warnings: prepared.warnings,
                totalTransformedValues: prepared.totalTransformedValues,
                totalInvalidValues: prepared.totalInvalidValues,
                totalMissingValues: prepared.totalMissingValues,
            },
        });
        await dataset.save();
        return res.status(201).json({ cleanedDataset: serializeCleanedVersion(dataset, version), transformation: serializeTransformationPreview(prepared) });
    } catch (error) {
        if (artifact?.outputPath) await removeFile(artifact.outputPath);
        if (error.name === 'CastError') return res.status(400).json({ message: 'Invalid dataset id' });
        return res.status(error.code === 'ENOENT' ? 500 : 400).json({ message: error.code === 'ENOENT' ? 'The original dataset file is unavailable' : error.message || 'Unable to apply transformations' });
    }
}

function duplicateDatasetInfo(dataset, columns, rowCount) {
    return {
        id: dataset._id.toString(),
        name: dataset.originalName,
        format: dataset.format || detectFormat(dataset.originalName),
        worksheetName: dataset.worksheetName || null,
        worksheets: dataset.worksheetNames || [],
        rowCount,
        columnCount: columns.length,
    };
}

async function analyseDuplicates(req, res) {
    try {
        const dataset = await Dataset.findOne({ _id: req.params.id, user: req.user._id });
        if (!dataset) return res.status(404).json({ message: 'Dataset not found' });
        if (dataset.status === 'pending') return res.status(400).json({ message: 'Select a worksheet before detecting duplicates' });
        const { columns, dataRows } = await readRowsForProfiling(dataset);
        const selectedColumns = normalizeDuplicateColumns(req.body?.columns, columns);
        const summary = duplicateSummary(columns, dataRows, selectedColumns);
        return res.json({ analysis: { dataset: duplicateDatasetInfo(dataset, columns, dataRows.length), columns: columns.map((name, index) => ({ name, index })), ...summary } });
    } catch (error) {
        if (error.name === 'CastError') return res.status(400).json({ message: 'Invalid dataset id' });
        return res.status(error.code === 'ENOENT' ? 500 : 400).json({ message: error.code === 'ENOENT' ? 'The original dataset file is unavailable' : error.message || 'Unable to detect duplicate records' });
    }
}

async function previewDuplicateCleaning(req, res) {
    try {
        const dataset = await Dataset.findOne({ _id: req.params.id, user: req.user._id });
        if (!dataset) return res.status(404).json({ message: 'Dataset not found' });
        const prepared = await prepareDuplicateCleaning(dataset, req.body?.columns, req.body?.method);
        return res.json({ preview: { dataset: duplicateDatasetInfo(dataset, prepared.columns, prepared.beforeRows.length), ...serializeDuplicatePreview(prepared) } });
    } catch (error) {
        if (error.name === 'CastError') return res.status(400).json({ message: 'Invalid dataset id' });
        return res.status(error.code === 'ENOENT' ? 500 : 400).json({ message: error.code === 'ENOENT' ? 'The original dataset file is unavailable' : error.message || 'Unable to preview duplicate removal' });
    }
}

async function applyDuplicateCleaning(req, res) {
    let artifact;
    try {
        const dataset = await Dataset.findOne({ _id: req.params.id, user: req.user._id });
        if (!dataset) return res.status(404).json({ message: 'Dataset not found' });
        const prepared = await prepareDuplicateCleaning(dataset, req.body?.columns, req.body?.method);
        if (!prepared.before.duplicateGroupCount) return res.status(400).json({ message: 'No duplicate groups were found for the selected columns' });
        artifact = await writeCleanedArtifact(dataset, prepared.columns, prepared.dataRows);
        const version = dataset.cleanedVersions.create({
            originalName: artifact.originalName,
            storedName: artifact.fileName,
            storagePath: artifact.outputPath,
            format: dataset.format,
            mimeType: dataset.mimeType,
            size: artifact.size,
            rowCount: prepared.dataRows.length,
            columnCount: prepared.columns.length,
            columns: prepared.columns,
            preview: prepared.dataRows.slice(0, 10),
            worksheetNames: dataset.worksheetNames || [],
            worksheetName: dataset.worksheetName || null,
            operations: [],
            operationType: 'duplicates',
            duplicateDetails: {
                selectedColumns: prepared.selectedColumns,
                method: prepared.method,
                duplicateGroupCount: prepared.before.duplicateGroupCount,
                duplicateRowCount: prepared.before.duplicateRowCount,
                rowsRemoved: prepared.rowsRemoved,
            },
        });
        await dataset.save();
        return res.status(201).json({ cleanedDataset: serializeCleanedVersion(dataset, version), duplicateCleaning: serializeDuplicatePreview(prepared) });
    } catch (error) {
        if (artifact?.outputPath) await removeFile(artifact.outputPath);
        if (error.name === 'CastError') return res.status(400).json({ message: 'Invalid dataset id' });
        return res.status(error.code === 'ENOENT' ? 500 : 400).json({ message: error.code === 'ENOENT' ? 'The original dataset file is unavailable' : error.message || 'Unable to remove duplicate records' });
    }
}

async function previewCleaning(req, res) {
    try {
        const dataset = await Dataset.findOne({ _id: req.params.id, user: req.user._id });
        if (!dataset) return res.status(404).json({ message: 'Dataset not found' });
        const prepared = await prepareCleaning(dataset, req.body?.operations);
        return res.json({ preview: { dataset: { id: dataset._id.toString(), name: dataset.originalName, worksheetName: dataset.worksheetName || null }, ...serializeCleaningPreview(prepared) } });
    } catch (error) {
        if (error.name === 'CastError') return res.status(400).json({ message: 'Invalid dataset id' });
        return res.status(error.code === 'ENOENT' ? 500 : 400).json({ message: error.code === 'ENOENT' ? 'The original dataset file is unavailable' : error.message || 'Unable to preview these changes' });
    }
}

async function applyCleaning(req, res) {
    let artifact;
    try {
        const dataset = await Dataset.findOne({ _id: req.params.id, user: req.user._id });
        if (!dataset) return res.status(404).json({ message: 'Dataset not found' });
        const prepared = await prepareCleaning(dataset, req.body?.operations);
        artifact = await writeCleanedArtifact(dataset, prepared.columns, prepared.dataRows);
        const version = dataset.cleanedVersions.create({
            originalName: artifact.originalName,
            storedName: artifact.fileName,
            storagePath: artifact.outputPath,
            format: dataset.format,
            mimeType: dataset.mimeType,
            size: artifact.size,
            rowCount: prepared.dataRows.length,
            columnCount: prepared.columns.length,
            columns: prepared.columns,
            preview: prepared.dataRows.slice(0, 10),
            worksheetNames: dataset.worksheetNames || [],
            worksheetName: dataset.worksheetName || null,
            operations: prepared.operations.map(serializeCleaningOperation),
        });
        await dataset.save();
        return res.status(201).json({ cleanedDataset: serializeCleanedVersion(dataset, version), cleaning: serializeCleaningPreview(prepared) });
    } catch (error) {
        if (artifact?.outputPath) await removeFile(artifact.outputPath);
        if (error.name === 'CastError') return res.status(400).json({ message: 'Invalid dataset id' });
        return res.status(error.code === 'ENOENT' ? 500 : 400).json({ message: error.code === 'ENOENT' ? 'The original dataset file is unavailable' : error.message || 'Unable to apply these changes' });
    }
}

async function listCleanedDatasets(req, res) {
    try {
        const dataset = await Dataset.findOne({ _id: req.params.id, user: req.user._id });
        if (!dataset) return res.status(404).json({ message: 'Dataset not found' });
        const versions = [...(dataset.cleanedVersions || [])].sort((left, right) => right.createdAt - left.createdAt);
        return res.json({ cleanedDatasets: versions.map((version) => serializeCleanedVersion(dataset, version)) });
    } catch (error) {
        if (error.name === 'CastError') return res.status(400).json({ message: 'Invalid dataset id' });
        return res.status(500).json({ message: 'Unable to load cleaned datasets right now' });
    }
}

async function findCleanedDataset(req, res, action) {
    const dataset = await Dataset.findOne({ _id: req.params.id, user: req.user._id });
    if (!dataset) return { response: res.status(404).json({ message: 'Dataset not found' }) };
    const version = (dataset.cleanedVersions || []).find((item) => item._id.toString() === req.params.cleanedId);
    if (!version) return { response: res.status(404).json({ message: 'Cleaned dataset not found' }) };
    return action(dataset, version, res);
}

async function previewCleanedDataset(req, res) {
    try {
        return await findCleanedDataset(req, res, async (dataset, version) => {
            let sourceStats = {
                rowCount: dataset.rowCount,
                columnCount: dataset.columnCount,
                size: dataset.size,
                format: dataset.format,
            };
            if (dataset.format !== 'csv' && version.worksheetName && version.worksheetName !== dataset.worksheetName) {
                const source = await readRowsForProfiling({
                    storagePath: dataset.storagePath,
                    format: dataset.format,
                    worksheetName: version.worksheetName,
                });
                sourceStats = { ...sourceStats, rowCount: source.dataRows.length, columnCount: source.columns.length };
            }
            return res.json({ cleanedDataset: serializeCleanedVersion(dataset, version), sourceStats });
        });
    } catch (error) {
        if (error.name === 'CastError') return res.status(400).json({ message: 'Invalid dataset id' });
        return res.status(500).json({ message: 'Unable to load the cleaned dataset right now' });
    }
}

async function downloadCleanedDataset(req, res) {
    try {
        return await findCleanedDataset(req, res, (dataset, version) => {
            const resolvedPath = path.resolve(version.storagePath);
            if (!resolvedPath.startsWith(`${storageDirectory}${path.sep}`)) return res.status(404).json({ message: 'The cleaned dataset file is unavailable' });
            return res.download(resolvedPath, path.basename(version.originalName), (error) => {
                if (error && !res.headersSent) return res.status(error.code === 'ENOENT' ? 404 : 500).json({ message: 'The cleaned dataset file is unavailable' });
                return undefined;
            });
        });
    } catch (error) {
        if (error.name === 'CastError') return res.status(400).json({ message: 'Invalid dataset id' });
        return res.status(500).json({ message: 'Unable to download the cleaned dataset right now' });
    }
}

function exportFileName(version, format) {
    const base = path.basename(version.originalName, path.extname(version.originalName)) || 'cleaned-dataset';
    const safeBase = base.replace(/[<>:"/\\|?*\u0000-\u001f]/g, '_').slice(0, 150) || 'cleaned-dataset';
    return `${safeBase}.${format}`;
}

function contentTypeForFormat(format) {
    return {
        csv: 'text/csv; charset=utf-8',
        xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        xls: 'application/vnd.ms-excel',
    }[format];
}

async function exportCleanedDataset(req, res) {
    try {
        return await findCleanedDataset(req, res, async (dataset, version) => {
            const format = String(req.query.format || version.format || '').trim().toLowerCase();
            const scope = String(req.query.scope || (format === 'csv' ? 'worksheet' : 'workbook')).trim().toLowerCase();
            if (!['csv', 'xlsx', 'xls'].includes(format)) return res.status(400).json({ message: 'Choose CSV, XLSX, or XLS as the export format' });
            if (!['worksheet', 'workbook'].includes(scope)) return res.status(400).json({ message: 'Choose worksheet or workbook export scope' });

            const resolvedPath = path.resolve(version.storagePath);
            if (!resolvedPath.startsWith(`${storageDirectory}${path.sep}`)) return res.status(404).json({ message: 'The cleaned dataset file is unavailable' });
            if (scope === 'workbook' && (format === 'csv' || !['xlsx', 'xls'].includes(version.format))) {
                return res.status(400).json({ message: 'Complete-workbook export requires an Excel version and an XLSX or XLS output. Choose the selected worksheet for CSV.' });
            }

            const fileName = exportFileName(version, format);
            if (scope === 'workbook' && format === version.format) {
                return res.download(resolvedPath, fileName, (error) => {
                    if (error && !res.headersSent) return res.status(error.code === 'ENOENT' ? 404 : 500).json({ message: 'The cleaned dataset file is unavailable' });
                    return undefined;
                });
            }

            let output;
            if (scope === 'workbook') {
                const sourceBuffer = await fs.promises.readFile(resolvedPath);
                const workbook = readWorkbook(sourceBuffer);
                output = XLSX.write(workbook, { type: 'buffer', bookType: format === 'xls' ? 'biff8' : 'xlsx' });
            } else if (format === 'csv' && version.format === 'csv') {
                return res.download(resolvedPath, fileName, (error) => {
                    if (error && !res.headersSent) return res.status(error.code === 'ENOENT' ? 404 : 500).json({ message: 'The cleaned dataset file is unavailable' });
                    return undefined;
                });
            } else {
                const worksheetName = version.worksheetName || dataset.worksheetName || (version.format === 'csv' ? 'Data' : null);
                if (version.format !== 'csv') {
                    const sourceBuffer = await fs.promises.readFile(resolvedPath);
                    const workbook = readWorkbook(sourceBuffer);
                    if (!worksheetName || !workbook.SheetNames.includes(worksheetName)) return res.status(400).json({ message: 'The worksheet stored with this cleaned version is unavailable' });
                }
                const { columns, dataRows } = await readRowsForProfiling({
                    storagePath: resolvedPath,
                    format: version.format,
                    worksheetName,
                    originalName: version.originalName,
                });
                if (format === 'csv') {
                    output = Buffer.from(csvContent(columns, dataRows), 'utf8');
                } else {
                    const workbook = XLSX.utils.book_new();
                    const sheet = XLSX.utils.aoa_to_sheet([columns, ...dataRows]);
                    const safeSheetName = String(worksheetName || path.basename(version.originalName, path.extname(version.originalName)) || 'Data').slice(0, 31);
                    XLSX.utils.book_append_sheet(workbook, sheet, safeSheetName);
                    output = XLSX.write(workbook, { type: 'buffer', bookType: format === 'xls' ? 'biff8' : 'xlsx' });
                }
            }

            res.setHeader('Content-Type', contentTypeForFormat(format));
            res.setHeader('Content-Disposition', `attachment; filename="${fileName.replace(/"/g, '')}"`);
            res.setHeader('Content-Length', output.length);
            return res.send(output);
        });
    } catch (error) {
        if (error.name === 'CastError') return res.status(400).json({ message: 'Invalid dataset or cleaned version id' });
        if (error.code === 'ENOENT') return res.status(404).json({ message: 'The cleaned dataset file is unavailable' });
        return res.status(400).json({ message: error.message || 'Unable to export this cleaned dataset' });
    }
}

function serialize(dataset) {
    return {
        id: dataset._id.toString(),
        name: dataset.originalName,
        format: dataset.format || detectFormat(dataset.originalName),
        size: dataset.size,
        rowCount: dataset.rowCount,
        columnCount: dataset.columnCount,
        columns: dataset.columns,
        worksheets: dataset.worksheetNames || [],
        worksheetName: dataset.worksheetName || null,
        status: dataset.status || 'ready',
        createdAt: dataset.createdAt,
        downloadUrl: `/api/datasets/${dataset._id.toString()}/download`,
    };
}

async function removeFile(storagePath) {
    const resolvedPath = path.resolve(storagePath);
    if (!resolvedPath.startsWith(`${storageDirectory}${path.sep}`)) return;
    try {
        await fs.promises.unlink(resolvedPath);
    } catch (error) {
        if (error.code !== 'ENOENT') console.error('Unable to remove dataset file:', error.message);
    }
}

async function listDatasets(req, res) {
    try {
        const datasets = await Dataset.find({ user: req.user._id });
        return res.json({ datasets: datasets.map(serialize) });
    } catch (error) {
        return res.status(500).json({ message: 'Unable to load your datasets right now' });
    }
}

async function uploadDataset(req, res) {
    if (!req.file) return res.status(400).json({ message: 'Please choose a CSV, XLSX or XLS file to upload' });
    let format;
    try {
        format = detectFormat(req.file.originalname);
    } catch (error) {
        await removeFile(req.file.path);
        return res.status(400).json({ message: error.message });
    }

    if (format !== 'csv' && !req.body.worksheet) {
        try {
            const workbook = readWorkbook(await fs.promises.readFile(req.file.path));
            const dataset = await Dataset.create({
                user: req.user._id,
                originalName: req.file.originalname,
                storedName: req.file.filename,
                storagePath: path.join(storageDirectory, req.file.filename),
                format,
                mimeType: req.file.mimetype,
                size: req.file.size,
                rowCount: 0,
                columnCount: 0,
                columns: [],
                preview: [],
                worksheetNames: workbook.SheetNames,
                status: 'pending',
            });
            return res.status(201).json({ dataset: serialize(dataset), requiresWorksheetSelection: true });
        } catch (error) {
            await removeFile(req.file.path);
            return res.status(400).json({ message: error.message || 'Unable to read this Excel file' });
        }
    }

    let analysis;
    try {
        if (format === 'csv') analysis = analyseRows(parseCsv(await fs.promises.readFile(req.file.path, 'utf8')), 'CSV file');
        else analysis = analyseExcel(await fs.promises.readFile(req.file.path), req.body.worksheet);
    } catch (error) {
        await removeFile(req.file.path);
        return res.status(400).json({ message: error.message || 'Unable to read this dataset' });
    }

    try {
        const dataset = await Dataset.create({
            user: req.user._id,
            originalName: req.file.originalname,
            storedName: req.file.filename,
            storagePath: path.join(storageDirectory, req.file.filename),
            format,
            mimeType: req.file.mimetype,
            size: req.file.size,
            rowCount: analysis.rowCount,
            columnCount: analysis.columns.length,
            columns: analysis.columns,
            preview: analysis.preview,
            worksheetNames: analysis.worksheetNames || [],
            worksheetName: analysis.worksheetName || null,
            status: 'ready',
        });
        return res.status(201).json({ dataset: serialize(dataset) });
    } catch (error) {
        await removeFile(req.file.path);
        return res.status(500).json({ message: 'Unable to save this dataset right now' });
    }
}

async function previewDataset(req, res) {
    try {
        const dataset = await Dataset.findOne({ _id: req.params.id, user: req.user._id });
        if (!dataset) return res.status(404).json({ message: 'Dataset not found' });
        return res.json({ dataset: { ...serialize(dataset), preview: dataset.preview } });
    } catch (error) {
        if (error.name === 'CastError') return res.status(400).json({ message: 'Invalid dataset id' });
        return res.status(500).json({ message: 'Unable to load this dataset right now' });
    }
}

async function selectWorksheet(req, res) {
    if (!req.body?.worksheet) return res.status(400).json({ message: 'Please select a worksheet' });
    try {
        const dataset = await Dataset.findOne({ _id: req.params.id, user: req.user._id });
        if (!dataset) return res.status(404).json({ message: 'Dataset not found' });
        if (!['xlsx', 'xls'].includes(dataset.format)) return res.status(400).json({ message: 'Worksheet selection is only available for Excel files' });
        const analysis = analyseExcel(await fs.promises.readFile(dataset.storagePath), req.body.worksheet);
        dataset.rowCount = analysis.rowCount;
        dataset.columnCount = analysis.columns.length;
        dataset.columns = analysis.columns;
        dataset.preview = analysis.preview;
        dataset.worksheetNames = analysis.worksheetNames;
        dataset.worksheetName = analysis.worksheetName;
        dataset.status = 'ready';
        await dataset.save();
        return res.json({ dataset: serialize(dataset) });
    } catch (error) {
        if (error.name === 'CastError') return res.status(400).json({ message: 'Invalid dataset id' });
        return res.status(400).json({ message: error.message || 'Unable to process this worksheet' });
    }
}

async function deleteDataset(req, res) {
    try {
        const dataset = await Dataset.findOneAndDelete({ _id: req.params.id, user: req.user._id });
        if (!dataset) return res.status(404).json({ message: 'Dataset not found' });
        await removeFile(dataset.storagePath);
        await Promise.all((dataset.cleanedVersions || []).map((version) => removeFile(version.storagePath)));
        return res.json({ message: 'Dataset deleted successfully' });
    } catch (error) {
        if (error.name === 'CastError') return res.status(400).json({ message: 'Invalid dataset id' });
        return res.status(500).json({ message: 'Unable to delete this dataset right now' });
    }
}

async function downloadDataset(req, res) {
    try {
        const dataset = await Dataset.findOne({ _id: req.params.id, user: req.user._id });
        if (!dataset) return res.status(404).json({ message: 'Dataset not found' });
        const downloadName = path.basename(dataset.originalName).replace(/[^a-zA-Z0-9._ -]/g, '_') || `dataset.${dataset.format || 'csv'}`;
        return res.download(dataset.storagePath, downloadName, (error) => {
            if (error && !res.headersSent) return res.status(error.code === 'ENOENT' ? 404 : 500).json({ message: 'The dataset file is unavailable' });
            return undefined;
        });
    } catch (error) {
        if (error.name === 'CastError') return res.status(400).json({ message: 'Invalid dataset id' });
        return res.status(500).json({ message: 'Unable to download this dataset right now' });
    }
}

module.exports = {
    readRowsForProfiling,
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
};
