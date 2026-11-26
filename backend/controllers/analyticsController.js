const Dataset = require('../models/Dataset');
const { readRowsForProfiling } = require('./datasetController');
const PDFDocument = require('pdfkit');

const CHART_TYPES = ['pie', 'bar', 'line', 'scatter'];
const AGGREGATIONS = ['sum', 'average', 'count', 'minimum', 'maximum'];

function number(value) {
    if (value === null || value === undefined || String(value).trim() === '') return null;
    const parsed = Number(String(value).replace(/,/g, '').trim());
    return Number.isFinite(parsed) ? parsed : null;
}

function isDate(value) {
    if (!value || number(value) !== null) return false;
    const parsed = Date.parse(String(value));
    return Number.isFinite(parsed) && /[-/:]|\d{4}/.test(String(value));
}

function round(value, digits = 2) {
    if (value === null || value === undefined || !Number.isFinite(value)) return null;
    const factor = 10 ** digits;
    return Math.round(value * factor) / factor;
}

function average(values) {
    return values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : null;
}

function median(values) {
    if (!values.length) return null;
    const sorted = [...values].sort((left, right) => left - right);
    const middle = Math.floor(sorted.length / 2);
    return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
}

function standardDeviation(values) {
    const mean = average(values);
    return mean === null ? null : Math.sqrt(average(values.map((value) => (value - mean) ** 2)));
}

function profileColumns(columns, dataRows) {
    return columns.map((name, index) => {
        const values = dataRows.map((row) => String(row[index] ?? '').trim());
        const present = values.filter(Boolean);
        const numericValues = present.map(number).filter((value) => value !== null);
        const numeric = present.length > 0 && numericValues.length === present.length;
        const dates = present.filter(isDate);
        const categorical = !numeric && present.length > 0;
        const frequencies = new Map();
        present.forEach((value) => frequencies.set(value, (frequencies.get(value) || 0) + 1));
        const topValues = [...frequencies.entries()].sort((left, right) => right[1] - left[1]).slice(0, 5);
        return {
            name,
            index,
            type: numeric ? 'numeric' : dates.length === present.length ? 'date' : categorical ? 'categorical' : 'empty',
            missingCount: values.length - present.length,
            uniqueCount: frequencies.size,
            topValues: topValues.map(([value, count]) => ({ value, count })),
            numeric: numeric ? {
                min: round(Math.min(...numericValues)),
                max: round(Math.max(...numericValues)),
                mean: round(average(numericValues)),
                median: round(median(numericValues)),
                standardDeviation: round(standardDeviation(numericValues)),
            } : null,
        };
    });
}

function correlation(left, right) {
    if (left.length < 2 || left.length !== right.length) return null;
    const leftMean = average(left);
    const rightMean = average(right);
    const numerator = left.reduce((sum, value, index) => sum + ((value - leftMean) * (right[index] - rightMean)), 0);
    const leftVariance = left.reduce((sum, value) => sum + ((value - leftMean) ** 2), 0);
    const rightVariance = right.reduce((sum, value) => sum + ((value - rightMean) ** 2), 0);
    const denominator = Math.sqrt(leftVariance * rightVariance);
    return denominator ? round(numerator / denominator, 3) : null;
}

function getCorrelations(columns, dataRows, profiles) {
    const numericProfiles = profiles.filter((profile) => profile.type === 'numeric');
    const results = [];
    for (let leftIndex = 0; leftIndex < numericProfiles.length; leftIndex += 1) {
        for (let rightIndex = leftIndex + 1; rightIndex < numericProfiles.length; rightIndex += 1) {
            const left = numericProfiles[leftIndex];
            const right = numericProfiles[rightIndex];
            const paired = dataRows.map((row) => [number(row[left.index]), number(row[right.index])]).filter(([a, b]) => a !== null && b !== null);
            const value = correlation(paired.map(([a]) => a), paired.map(([, b]) => b));
            if (value !== null) results.push({ columns: [left.name, right.name], correlation: value, strength: Math.abs(value) >= 0.7 ? 'strong' : Math.abs(value) >= 0.4 ? 'moderate' : 'weak' });
        }
    }
    return results.sort((left, right) => Math.abs(right.correlation) - Math.abs(left.correlation)).slice(0, 10);
}

function buildInsights(columns, dataRows, profiles, correlations) {
    const insights = [];
    const numericProfiles = profiles.filter((profile) => profile.type === 'numeric' && profile.numeric);
    numericProfiles.slice(0, 5).forEach((profile) => {
        insights.push(`${profile.name} averages ${profile.numeric.mean ?? '—'} with values ranging from ${profile.numeric.min ?? '—'} to ${profile.numeric.max ?? '—'}.`);
    });
    correlations.slice(0, 3).forEach((item) => {
        insights.push(`${item.columns[0]} and ${item.columns[1]} have a ${item.strength} ${item.correlation > 0 ? 'positive' : 'negative'} relationship (r = ${item.correlation}).`);
    });
    const categorical = profiles.find((profile) => profile.type === 'categorical' && profile.topValues.length);
    if (categorical) insights.push(`${categorical.name} has ${categorical.uniqueCount} distinct values; ${categorical.topValues[0].value} is the most common (${categorical.topValues[0].count} rows).`);
    if (!insights.length) insights.push('This dataset is ready for exploration. Add more complete rows to reveal stronger patterns.');
    return insights.slice(0, 8);
}

function buildSummary(columns, dataRows) {
    const profiles = profileColumns(columns, dataRows);
    const totalCells = dataRows.length * columns.length;
    const missing = profiles.reduce((sum, profile) => sum + profile.missingCount, 0);
    const duplicateKeys = new Map();
    dataRows.forEach((row) => duplicateKeys.set(row.join('\u001f'), (duplicateKeys.get(row.join('\u001f')) || 0) + 1));
    const duplicateRows = [...duplicateKeys.values()].reduce((sum, count) => sum + (count > 1 ? count : 0), 0);
    const correlations = getCorrelations(columns, dataRows, profiles);
    const recommendedCharts = [];
    const categorical = profiles.find((profile) => profile.type === 'categorical');
    const numeric = profiles.find((profile) => profile.type === 'numeric');
    const date = profiles.find((profile) => profile.type === 'date');
    if (categorical && numeric) recommendedCharts.push({ type: 'bar', reason: `${numeric.name} by ${categorical.name}`, xColumn: categorical.name, yColumn: numeric.name });
    if (date && numeric) recommendedCharts.push({ type: 'line', reason: `${numeric.name} over ${date.name}`, xColumn: date.name, yColumn: numeric.name });
    if (numeric && profiles.filter((profile) => profile.type === 'numeric').length > 1) recommendedCharts.push({ type: 'scatter', reason: 'Compare numeric relationships', xColumn: numeric.name, yColumn: profiles.find((profile) => profile.type === 'numeric' && profile.name !== numeric.name)?.name });
    if (categorical && numeric) recommendedCharts.push({ type: 'pie', reason: `${numeric.name} share by ${categorical.name}`, xColumn: categorical.name, yColumn: numeric.name });
    return {
        totalRows: dataRows.length,
        totalColumns: columns.length,
        missingValues: missing,
        missingPercentage: totalCells ? round((missing / totalCells) * 100) : 0,
        duplicateRows,
        qualityScore: round((totalCells ? ((totalCells - missing) / totalCells) * 70 : 0) + (dataRows.length ? ((dataRows.length - duplicateRows) / dataRows.length) * 30 : 0)),
        columns: profiles,
        correlations,
        insights: buildInsights(columns, dataRows, profiles, correlations),
        recommendedCharts,
    };
}

async function resolveSource(req) {
    const datasetId = req.body?.datasetId || req.query.datasetId;
    const cleanedVersionId = req.body?.cleanedVersionId || req.query.cleanedVersionId || '';
    if (!datasetId) throw new Error('Choose a dataset first');
    const dataset = await Dataset.findOne({ _id: datasetId, user: req.user._id });
    if (!dataset) throw new Error('Dataset not found');
    const version = cleanedVersionId ? (dataset.cleanedVersions || []).find((item) => item._id.toString() === cleanedVersionId) : null;
    if (cleanedVersionId && !version) throw new Error('Cleaned version not found');
    const source = version ? {
        ...dataset,
        _id: version._id,
        originalName: version.originalName,
        storagePath: version.storagePath,
        format: version.format,
        worksheetName: version.worksheetName,
        columns: version.columns,
        rowCount: version.rowCount,
    } : dataset;
    const parsed = await readRowsForProfiling(source);
    return { dataset, version, source, ...parsed };
}

function columnIndex(columns, name, message) {
    const index = columns.indexOf(name);
    if (index < 0) throw new Error(message || `Column not found: ${name}`);
    return index;
}

function aggregate(values, aggregation) {
    const numericValues = values.map(number).filter((value) => value !== null);
    if (aggregation === 'count') return values.filter((value) => String(value ?? '').trim() !== '').length;
    if (!numericValues.length) return 0;
    if (aggregation === 'average') return average(numericValues);
    if (aggregation === 'minimum') return Math.min(...numericValues);
    if (aggregation === 'maximum') return Math.max(...numericValues);
    return numericValues.reduce((sum, value) => sum + value, 0);
}

function createChart(columns, dataRows, config) {
    const type = String(config.type || 'bar').toLowerCase();
    if (!CHART_TYPES.includes(type)) throw new Error('Choose a supported chart type');
    const xColumn = config.xColumn || columns[0];
    const yColumn = config.yColumn || columns.find((name, index) => dataRows.some((row) => number(row[index]) !== null)) || columns[1];
    const aggregation = String(config.aggregation || 'sum').toLowerCase();
    if (!AGGREGATIONS.includes(aggregation)) throw new Error('Choose a supported aggregation');
    const xIndex = columnIndex(columns, xColumn, 'Choose a valid X-axis column');
    const yIndex = columnIndex(columns, yColumn, 'Choose a valid Y-axis column');
    if (type === 'scatter') {
        const points = dataRows.map((row, index) => ({ x: number(row[xIndex]), y: number(row[yIndex]), label: row[xIndex] || `Row ${index + 1}` })).filter((point) => point.x !== null && point.y !== null).slice(0, 500);
        if (!points.length) throw new Error('Scatter plots require two numeric columns with values');
        return { type, title: config.title || `${yColumn} vs ${xColumn}`, xColumn, yColumn, aggregation: null, points };
    }
    const groups = new Map();
    dataRows.forEach((row) => {
        const label = String(row[xIndex] ?? '').trim() || 'Missing';
        if (!groups.has(label)) groups.set(label, []);
        groups.get(label).push(row[yIndex]);
    });
    const points = [...groups.entries()].map(([label, values]) => ({ label, value: round(aggregate(values, aggregation)) })).filter((point) => point.value !== null).sort((left, right) => right.value - left.value).slice(0, 50);
    if (!points.length) throw new Error('No chartable values were found for the selected columns');
    return { type, title: config.title || `${yColumn} by ${xColumn}`, xColumn, yColumn, aggregation, points };
}

function linearRegression(values) {
    const n = values.length;
    const xMean = (n - 1) / 2;
    const yMean = average(values);
    const denominator = values.reduce((sum, _value, index) => sum + ((index - xMean) ** 2), 0);
    const slope = denominator ? values.reduce((sum, value, index) => sum + ((index - xMean) * (value - yMean)), 0) / denominator : 0;
    return { slope, intercept: yMean - (slope * xMean) };
}

function forecastRows(columns, dataRows, config) {
    const dateColumn = config.dateColumn || columns.find((name, index) => dataRows.some((row) => isDate(row[index])));
    const targetColumn = config.targetColumn || columns.find((name, index) => dataRows.some((row) => number(row[index]) !== null));
    const dateIndex = columnIndex(columns, dateColumn, 'Choose a valid date column');
    const targetIndex = columnIndex(columns, targetColumn, 'Choose a valid numeric target column');
    const rows = dataRows.map((row) => ({ date: new Date(row[dateIndex]), actual: number(row[targetIndex]) })).filter((row) => Number.isFinite(row.date.getTime()) && row.actual !== null).sort((left, right) => left.date - right.date);
    if (rows.length < 3) throw new Error('Forecasting needs at least three dated numeric records');
    const periods = Math.min(Math.max(Number(config.periods) || 7, 1), 90);
    const method = config.method === 'moving-average' ? 'moving-average' : 'linear-regression';
    const values = rows.map((row) => row.actual);
    const regression = linearRegression(values);
    const step = rows.length > 1 ? Math.max(86400000, median(rows.slice(1).map((row, index) => row.date - rows[index].date))) : 86400000;
    const history = rows.map((row, index) => ({ date: row.date.toISOString(), actual: round(row.actual), predicted: round(method === 'moving-average' ? average(values.slice(Math.max(0, index - 2), index + 1)) : regression.intercept + (regression.slope * index)) }));
    const forecast = Array.from({ length: periods }, (_value, index) => {
        const date = new Date(rows[rows.length - 1].date.getTime() + (step * (index + 1)));
        const predicted = method === 'moving-average' ? average(values.slice(Math.max(0, values.length - 3))) : regression.intercept + (regression.slope * (values.length + index));
        return { date: date.toISOString(), predicted: round(predicted) };
    });
    return { dateColumn, targetColumn, method, history, forecast, summary: { historicalRecords: rows.length, forecastPeriods: periods, trendPerPeriod: round(regression.slope), lastObserved: round(values.at(-1)), projectedEnd: forecast.at(-1).predicted, note: method === 'linear-regression' ? 'A least-squares trend line is extrapolated from the selected records; seasonality and external drivers are not modeled.' : 'A three-point moving average is extended forward; seasonality and external drivers are not modeled.' } };
}

function anomalyRows(columns, dataRows, config) {
    const selectedColumns = Array.isArray(config.columns) && config.columns.length ? config.columns : columns.filter((name, index) => dataRows.some((row) => number(row[index]) !== null));
    const method = config.method === 'z-score' ? 'z-score' : 'iqr';
    const threshold = Number(config.threshold) > 0 ? Number(config.threshold) : method === 'iqr' ? 1.5 : 3;
    const definitions = selectedColumns.map((name) => {
        const index = columnIndex(columns, name, 'Choose valid numeric columns');
        const values = dataRows.map((row) => number(row[index])).filter((value) => value !== null).sort((left, right) => left - right);
        if (!values.length) throw new Error(`${name} does not contain numeric values`);
        const mean = average(values);
        const deviation = standardDeviation(values) || 0;
        const q1 = values[Math.floor((values.length - 1) * 0.25)];
        const q3 = values[Math.floor((values.length - 1) * 0.75)];
        return { name, index, mean, deviation, lower: method === 'iqr' ? q1 - (threshold * (q3 - q1)) : mean - (threshold * deviation), upper: method === 'iqr' ? q3 + (threshold * (q3 - q1)) : mean + (threshold * deviation) };
    });
    const records = [];
    dataRows.forEach((row, rowIndex) => {
        const flags = definitions.map((definition) => {
            const value = number(row[definition.index]);
            const anomalous = value !== null && (value < definition.lower || value > definition.upper);
            return anomalous ? { column: definition.name, value, lower: round(definition.lower), upper: round(definition.upper) } : null;
        }).filter(Boolean);
        if (flags.length) records.push({ rowNumber: rowIndex + 2, values: row, anomalies: flags });
    });
    return { method, threshold, columns: selectedColumns, totalRecords: dataRows.length, anomalyRecords: records.length, anomalyPercentage: dataRows.length ? round((records.length / dataRows.length) * 100) : 0, records: records.slice(0, 1000), limits: definitions.map((definition) => ({ column: definition.name, lower: round(definition.lower), upper: round(definition.upper) })) };
}

function csvEscape(value) {
    const text = String(value ?? '');
    return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

function anomalyCsv(columns, result) {
    const header = ['rowNumber', ...columns, 'anomalies'];
    const lines = result.records.map((record) => [record.rowNumber, ...record.values, record.anomalies.map((item) => `${item.column}: ${item.value}`).join('; ')].map(csvEscape).join(','));
    return [header.map(csvEscape).join(','), ...lines].join('\n');
}

function sendError(res, error) {
    const message = error.message || 'Unable to process analytics request';
    return res.status(message === 'Dataset not found' || message === 'Cleaned version not found' ? 404 : 400).json({ message });
}

async function listDatasets(req, res) {
    try {
        const datasets = await Dataset.find({ user: req.user._id });
        return res.json({ datasets: datasets.map((dataset) => ({ id: dataset._id.toString(), name: dataset.originalName, format: dataset.format, rowCount: dataset.rowCount, columnCount: dataset.columnCount, columns: dataset.columns, status: dataset.status, createdAt: dataset.createdAt, cleanedVersions: (dataset.cleanedVersions || []).map((version) => ({ id: version._id.toString(), name: version.originalName, format: version.format, rowCount: version.rowCount, columns: version.columns, createdAt: version.createdAt, operationType: version.operationType })) })) });
    } catch (error) { return sendError(res, error); }
}

async function getSummary(req, res) {
    try { const source = await resolveSource(req); return res.json({ source: { datasetId: source.dataset._id.toString(), cleanedVersionId: source.version?._id?.toString() || null, name: source.source.originalName, rowCount: source.dataRows.length, columns: source.columns }, summary: buildSummary(source.columns, source.dataRows) }); } catch (error) { return sendError(res, error); }
}

async function chart(req, res) {
    try { const source = await resolveSource(req); return res.json({ chart: createChart(source.columns, source.dataRows, req.body || {}) }); } catch (error) { return sendError(res, error); }
}

async function ask(req, res) {
    try {
        const source = await resolveSource(req);
        const summary = buildSummary(source.columns, source.dataRows);
        const question = String(req.body?.question || '').trim();
        if (!question) throw new Error('Ask a question about this dataset');
        const lower = question.toLowerCase();
        let answer = summary.insights.slice(0, 3).join(' ');
        const numeric = summary.columns.filter((column) => column.type === 'numeric');
        if (lower.includes('average') || lower.includes('mean')) answer = numeric.map((column) => `${column.name} averages ${column.numeric.mean}.`).join(' ') || answer;
        else if (lower.includes('correlation') || lower.includes('related')) answer = summary.correlations.length ? summary.correlations.slice(0, 3).map((item) => `${item.columns.join(' and ')}: r = ${item.correlation} (${item.strength}).`).join(' ') : 'There are not enough paired numeric columns to calculate correlations.';
        else if (lower.includes('unusual') || lower.includes('anomal')) answer = numeric.length ? `The quick scan found numeric columns ready for anomaly detection. Start with ${numeric[0].name}; its standard deviation is ${numeric[0].numeric.standardDeviation}.` : 'No numeric columns were found for anomaly detection.';
        else if (lower.includes('best') || lower.includes('highest') || lower.includes('top')) {
            const categorical = summary.columns.find((column) => column.type === 'categorical');
            answer = categorical ? `The most common ${categorical.name} value is ${categorical.topValues[0]?.value || 'not available'} with ${categorical.topValues[0]?.count || 0} rows.` : answer;
        }
        return res.json({ answer, mode: 'statistical-engine', disclaimer: 'This answer is calculated from the selected dataset values. No external LLM was used.' });
    } catch (error) { return sendError(res, error); }
}

async function forecast(req, res) {
    try { const source = await resolveSource(req); return res.json({ forecast: forecastRows(source.columns, source.dataRows, req.body || {}) }); } catch (error) { return sendError(res, error); }
}

async function anomalies(req, res) {
    try { const source = await resolveSource(req); return res.json({ result: anomalyRows(source.columns, source.dataRows, req.body || {}) }); } catch (error) { return sendError(res, error); }
}

async function exportAnomalies(req, res) {
    try { const source = await resolveSource(req); const result = anomalyRows(source.columns, source.dataRows, req.body || {}); res.setHeader('Content-Type', 'text/csv; charset=utf-8'); res.setHeader('Content-Disposition', 'attachment; filename="insightflow-anomalies.csv"'); return res.send(anomalyCsv(source.columns, result)); } catch (error) { return sendError(res, error); }
}

function drawPdfReport(doc, source, summary, anomaly, forecast) {
    doc.fontSize(22).fillColor('#20162f').text('InsightFlow AI — Analytics Report');
    doc.moveDown(.4).fontSize(10).fillColor('#6c6178').text(`${source.source.originalName} · Generated ${new Date().toLocaleString()}`);
    doc.moveDown().fontSize(14).fillColor('#20162f').text('Dataset overview');
    doc.fontSize(10).fillColor('#3b3244').text(`${summary.totalRows.toLocaleString()} rows · ${summary.totalColumns} columns · Quality score ${summary.qualityScore}%`);
    doc.text(`Missing values: ${summary.missingValues.toLocaleString()} (${summary.missingPercentage}%) · Duplicate rows: ${summary.duplicateRows.toLocaleString()}`);
    doc.moveDown().fontSize(14).fillColor('#20162f').text('Column statistics');
    summary.columns.forEach((column) => {
        doc.fontSize(10).fillColor('#3b3244').text(`${column.name} — ${column.type}, ${column.missingCount} missing, ${column.uniqueCount} unique${column.numeric ? `, mean ${column.numeric.mean}, range ${column.numeric.min}–${column.numeric.max}` : ''}`);
    });
    doc.moveDown().fontSize(14).fillColor('#20162f').text('Key insights');
    summary.insights.forEach((insight) => doc.fontSize(10).fillColor('#3b3244').text(`• ${insight}`));
    if (anomaly) {
        doc.moveDown().fontSize(14).fillColor('#20162f').text('Anomaly summary');
        doc.fontSize(10).fillColor('#3b3244').text(`${anomaly.method.toUpperCase()} scan across ${anomaly.columns.join(', ')} found ${anomaly.anomalyRecords} anomalous records out of ${anomaly.totalRecords} (${anomaly.anomalyPercentage}%).`);
    }
    if (forecast) {
        doc.moveDown().fontSize(14).fillColor('#20162f').text('Forecast summary');
        doc.fontSize(10).fillColor('#3b3244').text(`${forecast.method} on ${forecast.targetColumn} projects ${forecast.summary.forecastPeriods} periods from ${forecast.summary.historicalRecords} historical records. Projected end: ${forecast.summary.projectedEnd}.`);
        doc.text(forecast.summary.note);
    }
    if (summary.columns.some((column) => column.numeric)) {
        doc.moveDown().fontSize(14).fillColor('#20162f').text('Numeric range chart');
        const numeric = summary.columns.filter((column) => column.numeric).slice(0, 6);
        const max = Math.max(...numeric.map((column) => Math.abs(column.numeric.max || 0)), 1);
        numeric.forEach((column, index) => { const y = doc.y + (index * 24); doc.fontSize(9).fillColor('#6c6178').text(column.name, 72, y, { width: 125 }); doc.rect(205, y + 2, 260 * (Math.abs(column.numeric.max || 0) / max), 12).fill('#9b63ee'); doc.fillColor('#3b3244').text(String(column.numeric.max ?? '—'), 475, y, { width: 80 }); });
    }
    doc.moveDown(2).fontSize(9).fillColor('#6c6178').text('Limitations: results are descriptive statistics calculated from the selected file. Forecasting and anomaly detection use explicitly shown statistical methods and do not modify source data.');
}

async function report(req, res) {
    try {
        const source = await resolveSource(req);
        const summary = buildSummary(source.columns, source.dataRows);
        const numericColumns = summary.columns.filter((column) => column.type === 'numeric').map((column) => column.name);
        const anomaly = numericColumns.length ? anomalyRows(source.columns, source.dataRows, { columns: numericColumns, method: 'iqr', threshold: 1.5 }) : null;
        const dateColumn = summary.columns.find((column) => column.type === 'date')?.name;
        const targetColumn = numericColumns[0];
        let forecast = null;
        if (dateColumn && targetColumn) {
            try { forecast = forecastRows(source.columns, source.dataRows, { dateColumn, targetColumn, periods: 7, method: 'linear-regression' }); } catch (error) { forecast = null; }
        }
        res.setHeader('Content-Type', 'application/pdf');
        const safeName = source.source.originalName.replace(/\.[^.]+$/, '').replace(/[^a-zA-Z0-9._-]+/g, '-');
        res.setHeader('Content-Disposition', `attachment; filename="${safeName}-report.pdf"`);
        const doc = new PDFDocument({ margin: 54 });
        doc.pipe(res);
        drawPdfReport(doc, source, summary, anomaly, forecast);
        doc.end();
        return undefined;
    } catch (error) { return sendError(res, error); }
}

async function reportCsv(req, res) {
    try {
        const source = await resolveSource(req);
        const summary = buildSummary(source.columns, source.dataRows);
        const rows = summary.columns.map((column) => [column.name, column.type, column.missingCount, column.uniqueCount, column.numeric?.mean ?? '', column.numeric?.min ?? '', column.numeric?.max ?? '']);
        const csv = [['column', 'type', 'missingCount', 'uniqueCount', 'mean', 'minimum', 'maximum'], ...rows].map((row) => row.map(csvEscape).join(',')).join('\n');
        res.setHeader('Content-Type', 'text/csv; charset=utf-8');
        res.setHeader('Content-Disposition', 'attachment; filename="insightflow-analysis.csv"');
        return res.send(csv);
    } catch (error) { return sendError(res, error); }
}

module.exports = { listDatasets, getSummary, chart, ask, forecast, anomalies, exportAnomalies, report, reportCsv };
