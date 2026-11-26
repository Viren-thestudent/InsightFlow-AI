import { useEffect, useRef, useState } from 'react'
import './analytics.css'

const configuredApiUrl = (import.meta.env.VITE_API_URL || 'http://localhost:5000').replace(/\/+$/, '')
const API_ROOT = configuredApiUrl.endsWith('/api/auth') ? configuredApiUrl.slice(0, -9) : configuredApiUrl
const ANALYTICS_URL = `${API_ROOT}/api/analytics`

async function request(path, token, onLogout, options = {}) {
  const response = await fetch(`${ANALYTICS_URL}${path}`, { ...options, headers: { ...(options.body instanceof FormData ? {} : { 'Content-Type': 'application/json' }), Authorization: `Bearer ${token}`, ...(options.headers || {}) } })
  if (response.status === 401) { onLogout(); throw new Error('Your session has expired. Please sign in again.') }
  const data = options.responseType === 'blob' ? await response.blob() : await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(data.message || 'Unable to complete this analytics request')
  return data
}

function formatNumber(value) {
  if (value === null || value === undefined || Number.isNaN(Number(value))) return '—'
  return Number(value).toLocaleString(undefined, { maximumFractionDigits: 2 })
}

function useAnalyticsDatasets(token, onLogout) {
  const [state, setState] = useState({ datasets: [], loading: true, error: '' })
  useEffect(() => {
    let cancelled = false
    request('/datasets', token, onLogout).then((data) => { if (!cancelled) setState({ datasets: data.datasets || [], loading: false, error: '' }) }).catch((error) => { if (!cancelled) setState({ datasets: [], loading: false, error: error.message }) })
    return () => { cancelled = true }
  }, [token, onLogout])
  return state
}

function useAnalyticsSummary(datasetId, cleanedVersionId, token, onLogout) {
  const [state, setState] = useState({ source: null, summary: null, loading: false, error: '' })
  useEffect(() => {
    if (!datasetId) return undefined
    let cancelled = false
    const query = new URLSearchParams({ datasetId })
    if (cleanedVersionId) query.set('cleanedVersionId', cleanedVersionId)
    request(`/summary?${query.toString()}`, token, onLogout).then((data) => { if (!cancelled) setState({ source: data.source, summary: data.summary, loading: false, error: '' }) }).catch((error) => { if (!cancelled) setState({ source: null, summary: null, loading: false, error: error.message }) })
    return () => { cancelled = true }
  }, [datasetId, cleanedVersionId, token, onLogout])
  return state
}

function AnalyticsHeading({ eyebrow, title, description, action }) {
  return <div className="analytics-heading"><div><div className="eyebrow"><span className="eyebrow-line" /> {eyebrow}</div><h1>{title}<span>.</span></h1><p>{description}</p></div>{action}</div>
}

function DatasetPicker({ datasets, datasetId, onDatasetChange, cleanedVersionId, onCleanedVersionChange }) {
  const dataset = datasets.find((item) => item.id === datasetId)
  return <div className="analytics-pickers"><label><span>DATASET</span><select value={datasetId} onChange={(event) => onDatasetChange(event.target.value)}><option value="">Choose a dataset</option>{datasets.map((item) => <option value={item.id} key={item.id}>{item.name}</option>)}</select></label><label><span>SOURCE VERSION</span><select value={cleanedVersionId} onChange={(event) => onCleanedVersionChange(event.target.value)} disabled={!dataset}><option value="">Original upload</option>{dataset?.cleanedVersions?.map((version) => <option value={version.id} key={version.id}>{version.name} · {version.operationType || 'cleaned'}</option>)}</select></label></div>
}

function AnalyticsState({ loading, error, children }) {
  if (loading) return <div className="analytics-state"><span className="dataset-loader" /><strong>Reading the selected dataset</strong><p>Calculating live statistics from the stored file.</p></div>
  if (error) return <div className="analytics-state analytics-state-error"><strong>Analytics unavailable</strong><p>{error}</p></div>
  return children
}

function polarToCartesian(cx, cy, radius, angle) {
  const radians = ((angle - 90) * Math.PI) / 180
  return { x: cx + (radius * Math.cos(radians)), y: cy + (radius * Math.sin(radians)) }
}

function piePath(cx, cy, radius, startAngle, endAngle) {
  const start = polarToCartesian(cx, cy, radius, endAngle)
  const end = polarToCartesian(cx, cy, radius, startAngle)
  const largeArc = endAngle - startAngle <= 180 ? '0' : '1'
  return `M ${cx} ${cy} L ${start.x} ${start.y} A ${radius} ${radius} 0 ${largeArc} 0 ${end.x} ${end.y} Z`
}

function ChartSvg({ chart, svgRef }) {
  const width = 760
  const height = 360
  const left = 58
  const right = 24
  const top = 28
  const bottom = 68
  const plotWidth = width - left - right
  const plotHeight = height - top - bottom
  const points = chart.points || []
  const max = Math.max(...points.map((point) => chart.type === 'scatter' ? point.y : point.value), 1)
  const min = Math.min(...points.map((point) => chart.type === 'scatter' ? point.y : point.value), 0)
  const range = max - min || 1
  const color = (index) => ['#a46bff', '#ed71d1', '#6bcbff', '#f2bd68', '#55d3a4'][index % 5]
  const label = (value) => String(value ?? '').length > 14 ? `${String(value).slice(0, 13)}…` : String(value ?? '')
  if (chart.type === 'pie') {
    const total = points.reduce((sum, point) => sum + Math.max(0, point.value), 0) || 1
    const slices = points.reduce((result, point, index) => { const start = result.at(-1)?.end || 0; const end = start + ((Math.max(0, point.value) / total) * 360); return [...result, { point, index, start, end }] }, [])
    return <svg ref={svgRef} className="analytics-chart-svg" viewBox={`0 0 ${width} ${height}`} role="img" aria-label={chart.title}><g transform={`translate(${width / 2 - 145}, ${height / 2 - 145})`}>{slices.map(({ point, index, start, end }) => <path key={point.label} d={piePath(145, 145, 122, start, end)} fill={color(index)} stroke="var(--surface)" strokeWidth="3"><title>{`${point.label}: ${formatNumber(point.value)}`}</title></path>)}</g><g transform="translate(485 64)">{points.slice(0, 8).map((point, index) => <g key={point.label} transform={`translate(0 ${index * 28})`}><circle cx="6" cy="0" r="5" fill={color(index)} /><text x="18" y="4" className="chart-label">{label(point.label)} · {formatNumber(point.value)}</text></g>)}</g></svg>
  }
  const x = (index) => left + (points.length === 1 ? plotWidth / 2 : (index / (points.length - 1)) * plotWidth)
  const y = (value) => top + plotHeight - (((value - min) / range) * plotHeight)
  const yTicks = [0, 1, 2, 3, 4].map((tick) => min + ((range / 4) * tick))
  return <svg ref={svgRef} className="analytics-chart-svg" viewBox={`0 0 ${width} ${height}`} role="img" aria-label={chart.title}><g className="chart-grid-lines">{yTicks.map((tick) => <g key={tick}><line x1={left} x2={width - right} y1={y(tick)} y2={y(tick)} /><text x={left - 10} y={y(tick) + 4} textAnchor="end">{formatNumber(tick)}</text></g>)}</g>{chart.type === 'scatter' ? <>{points.map((point, index) => <circle key={`${point.label}-${index}`} cx={left + ((numberOrZero(point.x) - Math.min(...points.map((item) => item.x))) / ((Math.max(...points.map((item) => item.x)) - Math.min(...points.map((item) => item.x))) || 1)) * plotWidth} cy={y(point.y)} r="5" fill={color(index)} opacity=".85"><title>{`${point.label}: ${formatNumber(point.x)}, ${formatNumber(point.y)}`}</title></circle>)}</> : chart.type === 'bar' ? <>{points.map((point, index) => { const barWidth = Math.max(12, (plotWidth / points.length) * .68); return <g key={point.label}><rect x={x(index) - (barWidth / 2)} y={y(point.value)} width={barWidth} height={Math.max(1, y(min) - y(point.value))} rx="5" fill={color(index)} opacity=".86"><title>{`${point.label}: ${formatNumber(point.value)}`}</title></rect><text className="chart-x-label" x={x(index)} y={height - 28} textAnchor="middle">{label(point.label)}</text></g> })}</> : <><polyline points={points.map((point, index) => `${x(index)},${y(point.value)}`).join(' ')} fill="none" stroke="url(#analyticsLine)" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />{points.map((point, index) => <g key={point.label}><circle cx={x(index)} cy={y(point.value)} r="5" fill="#ed71d1" stroke="var(--surface)" strokeWidth="3"><title>{`${point.label}: ${formatNumber(point.value)}`}</title></circle><text className="chart-x-label" x={x(index)} y={height - 28} textAnchor="middle">{label(point.label)}</text></g>)}</>}<defs><linearGradient id="analyticsLine" x1="0" x2="1"><stop stopColor="#a46bff" /><stop offset="1" stopColor="#ed71d1" /></linearGradient></defs></svg>
}

function numberOrZero(value) { return Number.isFinite(Number(value)) ? Number(value) : 0 }

function ChartPreview({ chart }) {
  const svgRef = useRef(null)
  function downloadSvg() { const source = new XMLSerializer().serializeToString(svgRef.current); const blob = new Blob([source], { type: 'image/svg+xml' }); const link = document.createElement('a'); link.href = URL.createObjectURL(blob); link.download = 'insightflow-chart.svg'; link.click(); URL.revokeObjectURL(link.href) }
  function downloadPng() { const source = new XMLSerializer().serializeToString(svgRef.current); const image = new Image(); image.onload = () => { const canvas = document.createElement('canvas'); canvas.width = 1520; canvas.height = 720; const context = canvas.getContext('2d'); context.fillStyle = getComputedStyle(document.documentElement).getPropertyValue('--bg'); context.fillRect(0, 0, canvas.width, canvas.height); context.drawImage(image, 0, 0, canvas.width, canvas.height); const link = document.createElement('a'); link.href = canvas.toDataURL('image/png'); link.download = 'insightflow-chart.png'; link.click() }; image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(source)}` }
  return <section className="analytics-panel chart-result"><div className="analytics-panel-heading"><div><span className="panel-kicker">LIVE PREVIEW</span><h2>{chart.title}</h2><p>{chart.type} · {chart.xColumn}{chart.yColumn ? ` · ${chart.yColumn}` : ''}{chart.aggregation ? ` · ${chart.aggregation}` : ''}</p></div><div className="analytics-button-row"><button className="button button-soft" type="button" onClick={downloadSvg}>SVG</button><button className="button button-soft" type="button" onClick={downloadPng}>PNG</button></div></div><div className="analytics-chart-wrap"><ChartSvg chart={chart} svgRef={svgRef} /></div></section>
}

export function ChartBuilder({ onLogout }) {
  const token = localStorage.getItem('insightflow_token')
  const datasets = useAnalyticsDatasets(token, onLogout)
  const [datasetId, setDatasetId] = useState('')
  const [cleanedVersionId, setCleanedVersionId] = useState('')
  const [type, setType] = useState('bar')
  const [xColumn, setXColumn] = useState('')
  const [yColumn, setYColumn] = useState('')
  const [aggregation, setAggregation] = useState('sum')
  const [title, setTitle] = useState('')
  const [chart, setChart] = useState(null)
  const [working, setWorking] = useState(false)
  const summaryState = useAnalyticsSummary(datasetId, cleanedVersionId, token, onLogout)
  const columns = summaryState.summary?.columns || []
  const numericColumns = columns.filter((column) => column.type === 'numeric')
  const activeXColumn = xColumn || columns[0]?.name || ''
  const activeYColumn = yColumn || numericColumns[0]?.name || columns[1]?.name || ''
  function changeDataset(value) { setDatasetId(value); setCleanedVersionId(''); setXColumn(''); setYColumn(''); setChart(null) }
  async function buildChart(event) { event.preventDefault(); setWorking(true); try { const data = await request('/chart', token, onLogout, { method: 'POST', body: JSON.stringify({ datasetId, cleanedVersionId, type, xColumn: activeXColumn, yColumn: activeYColumn, aggregation, title }) }); setChart(data.chart) } catch (error) { setChart({ error: error.message }) } finally { setWorking(false) } }
  return <section className="analytics-page"><AnalyticsHeading eyebrow="Data analysis" title="Build the signal you need" description="Choose a real upload or cleaned version, then shape the view around the question you want to answer." action={<span className="analytics-live-badge"><i /> Live dataset values</span>} /><DatasetPicker datasets={datasets.datasets} datasetId={datasetId} onDatasetChange={changeDataset} cleanedVersionId={cleanedVersionId} onCleanedVersionChange={(value) => { setCleanedVersionId(value); setXColumn(''); setYColumn(''); setChart(null) }} />{datasets.error && <div className="analytics-state analytics-state-error"><p>{datasets.error}</p></div>}<section className="analytics-panel chart-builder-panel"><div className="analytics-panel-heading"><div><span className="panel-kicker">CHART BUILDER</span><h2>Configure a view</h2></div><span className="analytics-count">{columns.length} columns detected</span></div><form className="chart-controls" onSubmit={buildChart}><label><span>CHART TYPE</span><select value={type} onChange={(event) => setType(event.target.value)}><option value="bar">Bar chart</option><option value="line">Line chart</option><option value="pie">Pie chart</option><option value="scatter">Scatter plot</option></select></label><label><span>X-AXIS / GROUP</span><select value={activeXColumn} onChange={(event) => setXColumn(event.target.value)} disabled={!columns.length}>{columns.map((column) => <option value={column.name} key={column.name}>{column.name} · {column.type}</option>)}</select></label><label><span>Y-AXIS / VALUE</span><select value={activeYColumn} onChange={(event) => setYColumn(event.target.value)} disabled={!columns.length}>{(type === 'scatter' ? numericColumns : columns).map((column) => <option value={column.name} key={column.name}>{column.name} · {column.type}</option>)}</select></label><label><span>AGGREGATION</span><select value={aggregation} onChange={(event) => setAggregation(event.target.value)} disabled={type === 'scatter'}><option value="sum">Sum</option><option value="average">Average</option><option value="count">Count</option><option value="minimum">Minimum</option><option value="maximum">Maximum</option></select></label><label className="chart-title-field"><span>TITLE</span><input value={title} onChange={(event) => setTitle(event.target.value)} placeholder="Optional chart title" /></label><div className="chart-control-actions"><button className="button button-primary" type="submit" disabled={!datasetId || !activeXColumn || !activeYColumn || working}>{working ? 'Calculating…' : 'Generate chart'}</button><button className="button button-soft" type="button" onClick={() => { setChart(null); setTitle('') }}>Clear</button></div></form><AnalyticsState loading={summaryState.loading} error={summaryState.error}>{!datasetId ? <div className="analytics-inline-note">Select a dataset to detect its categorical, date, and numeric columns automatically.</div> : null}</AnalyticsState></section>{chart?.error ? <div className="analytics-state analytics-state-error"><p>{chart.error}</p></div> : chart && <ChartPreview chart={chart} />}</section>
}

export function AIAnalyst({ onLogout }) {
  const token = localStorage.getItem('insightflow_token')
  const datasets = useAnalyticsDatasets(token, onLogout)
  const [datasetId, setDatasetId] = useState('')
  const [cleanedVersionId, setCleanedVersionId] = useState('')
  const [question, setQuestion] = useState('')
  const [answer, setAnswer] = useState(null)
  const [asking, setAsking] = useState(false)
  const summaryState = useAnalyticsSummary(datasetId, cleanedVersionId, token, onLogout)
  function changeDataset(value) { setDatasetId(value); setCleanedVersionId(''); setAnswer(null) }
  async function ask(event) { event.preventDefault(); setAsking(true); try { const data = await request('/ask', token, onLogout, { method: 'POST', body: JSON.stringify({ datasetId, cleanedVersionId, question }) }); setAnswer(data) } catch (error) { setAnswer({ answer: error.message }) } finally { setAsking(false) } }
  return <section className="analytics-page"><AnalyticsHeading eyebrow="AI analyst" title="Ask your data better questions" description="This private analyst uses descriptive statistics, correlations, and the actual rows in your selected source. It does not invent findings." action={<span className="analytics-engine-badge">STATISTICAL ENGINE</span>} /><DatasetPicker datasets={datasets.datasets} datasetId={datasetId} onDatasetChange={changeDataset} cleanedVersionId={cleanedVersionId} onCleanedVersionChange={setCleanedVersionId} />{summaryState.summary ? <div className="analyst-grid"><section className="analytics-panel analyst-overview"><div className="analytics-panel-heading"><div><span className="panel-kicker">AUTO ANALYSIS</span><h2>{summaryState.source?.name}</h2></div><span className="analytics-count">{summaryState.source?.rowCount.toLocaleString()} rows</span></div><div className="analytics-stat-grid"><div><span>QUALITY SCORE</span><strong>{formatNumber(summaryState.summary.qualityScore)}%</strong></div><div><span>MISSING VALUES</span><strong>{formatNumber(summaryState.summary.missingValues)}</strong></div><div><span>DUPLICATE ROWS</span><strong>{formatNumber(summaryState.summary.duplicateRows)}</strong></div><div><span>CORRELATIONS</span><strong>{summaryState.summary.correlations.length}</strong></div></div><div className="insight-list">{summaryState.summary.insights.map((insight) => <div key={insight}><span className="insight-dot" /><p>{insight}</p></div>)}</div></section><section className="analytics-panel question-panel"><span className="panel-kicker">ASK A QUESTION</span><h2>What should we look at?</h2><form onSubmit={ask}><textarea value={question} onChange={(event) => setQuestion(event.target.value)} placeholder="What is the average value? Which category performs best?" rows="4" /><button className="button button-primary" type="submit" disabled={!question.trim() || asking}>{asking ? 'Thinking…' : 'Ask analyst'}</button></form>{answer && <div className="analyst-answer"><span className="answer-label">ANSWER · {answer.mode || 'LIVE'}</span><p>{answer.answer}</p><small>{answer.disclaimer}</small></div>}</section></div> : <AnalyticsState loading={datasets.loading || summaryState.loading} error={summaryState.error || datasets.error}><div className="analytics-state"><strong>Select a source to begin</strong><p>Your summary and recommendations will be calculated from its values.</p></div></AnalyticsState>}{summaryState.summary?.recommendedCharts?.length ? <section className="analytics-panel recommended-panel"><div className="analytics-panel-heading"><div><span className="panel-kicker">RECOMMENDATIONS</span><h2>Useful next views</h2></div></div><div className="recommendation-grid">{summaryState.summary.recommendedCharts.map((recommendation) => <div key={`${recommendation.type}-${recommendation.reason}`}><span>{recommendation.type.toUpperCase()}</span><strong>{recommendation.reason}</strong><small>{recommendation.xColumn} → {recommendation.yColumn}</small></div>)}</div></section> : null}</section>
}

function LineChart({ history, forecast }) {
  const all = [...history.map((item) => item.actual), ...forecast.map((item) => item.predicted)].filter((value) => value !== null)
  const max = Math.max(...all, 1)
  const min = Math.min(...all, 0)
  const width = 760
  const height = 280
  const x = (index) => 44 + (index / Math.max(1, history.length + forecast.length - 1)) * 690
  const y = (value) => 24 + ((max - value) / (max - min || 1)) * 205
  const values = [...history.map((item) => item.predicted), ...forecast.map((item) => item.predicted)]
  return <svg className="analytics-chart-svg" viewBox={`0 0 ${width} ${height}`} role="img" aria-label="Forecast chart"><line x1="44" y1="229" x2="734" y2="229" className="chart-axis" /><polyline points={history.map((item, index) => `${x(index)},${y(item.actual)}`).join(' ')} fill="none" stroke="#a46bff" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" /><polyline points={values.map((value, index) => `${x(index)},${y(value)}`).join(' ')} fill="none" stroke="#ed71d1" strokeWidth="3" strokeDasharray="8 7" strokeLinecap="round" /><text x="55" y="258" className="chart-label">History</text><text x="120" y="258" className="chart-label">Forecast</text><circle cx="45" cy="254" r="5" fill="#a46bff" /><circle cx="110" cy="254" r="5" fill="#ed71d1" /></svg>
}

export function ForecastingModule({ onLogout }) {
  const token = localStorage.getItem('insightflow_token')
  const datasets = useAnalyticsDatasets(token, onLogout)
  const [datasetId, setDatasetId] = useState('')
  const [cleanedVersionId, setCleanedVersionId] = useState('')
  const [dateColumn, setDateColumn] = useState('')
  const [targetColumn, setTargetColumn] = useState('')
  const [periods, setPeriods] = useState(7)
  const [method, setMethod] = useState('linear-regression')
  const [result, setResult] = useState(null)
  const [working, setWorking] = useState(false)
  const summaryState = useAnalyticsSummary(datasetId, cleanedVersionId, token, onLogout)
  const dateColumns = summaryState.summary?.columns.filter((column) => column.type === 'date') || []
  const numericColumns = summaryState.summary?.columns.filter((column) => column.type === 'numeric') || []
  const activeDateColumn = dateColumn || dateColumns[0]?.name || ''
  const activeTargetColumn = targetColumn || numericColumns[0]?.name || ''
  async function run(event) { event.preventDefault(); setWorking(true); try { const data = await request('/forecast', token, onLogout, { method: 'POST', body: JSON.stringify({ datasetId, cleanedVersionId, dateColumn: activeDateColumn, targetColumn: activeTargetColumn, periods, method }) }); setResult(data.forecast) } catch (error) { setResult({ error: error.message }) } finally { setWorking(false) } }
  return <section className="analytics-page"><AnalyticsHeading eyebrow="ML forecasting" title="Extend the trend, transparently" description="Build a practical forecast from dated numeric history. Every result shows the method and its limitations." action={<span className="analytics-engine-badge">EXPLAINABLE MODEL</span>} /><DatasetPicker datasets={datasets.datasets} datasetId={datasetId} onDatasetChange={(value) => { setDatasetId(value); setCleanedVersionId(''); setDateColumn(''); setTargetColumn(''); setResult(null) }} cleanedVersionId={cleanedVersionId} onCleanedVersionChange={(value) => { setCleanedVersionId(value); setDateColumn(''); setTargetColumn(''); setResult(null) }} /><section className="analytics-panel forecast-controls-panel"><div className="analytics-panel-heading"><div><span className="panel-kicker">FORECAST SETUP</span><h2>Choose history and horizon</h2></div></div><form className="chart-controls" onSubmit={run}><label><span>DATE / TIME COLUMN</span><select value={activeDateColumn} onChange={(event) => setDateColumn(event.target.value)} disabled={!dateColumns.length}><option value="">Choose date column</option>{dateColumns.map((column) => <option value={column.name} key={column.name}>{column.name}</option>)}</select></label><label><span>NUMERIC TARGET</span><select value={activeTargetColumn} onChange={(event) => setTargetColumn(event.target.value)} disabled={!numericColumns.length}><option value="">Choose target</option>{numericColumns.map((column) => <option value={column.name} key={column.name}>{column.name}</option>)}</select></label><label><span>METHOD</span><select value={method} onChange={(event) => setMethod(event.target.value)}><option value="linear-regression">Linear regression</option><option value="moving-average">Three-point moving average</option></select></label><label><span>FORECAST PERIODS</span><input type="number" min="1" max="90" value={periods} onChange={(event) => setPeriods(event.target.value)} /></label><div className="chart-control-actions"><button className="button button-primary" type="submit" disabled={!datasetId || !activeDateColumn || !activeTargetColumn || working}>{working ? 'Projecting…' : 'Run forecast'}</button></div></form><AnalyticsState loading={summaryState.loading} error={summaryState.error}><div className="analytics-inline-note">{dateColumns.length ? `${dateColumns.length} date column${dateColumns.length === 1 ? '' : 's'} and ${numericColumns.length} numeric target${numericColumns.length === 1 ? '' : 's'} detected.` : 'Select a source with a recognizable date column and numeric target.'}</div></AnalyticsState></section>{result?.error ? <div className="analytics-state analytics-state-error"><p>{result.error}</p></div> : result && <><section className="analytics-panel forecast-result"><div className="analytics-panel-heading"><div><span className="panel-kicker">FORECAST OUTPUT</span><h2>{result.targetColumn} · next {result.summary.forecastPeriods} periods</h2></div><span className="analytics-engine-badge">{result.method}</span></div><div className="analytics-stat-grid"><div><span>HISTORICAL RECORDS</span><strong>{formatNumber(result.summary.historicalRecords)}</strong></div><div><span>LAST OBSERVED</span><strong>{formatNumber(result.summary.lastObserved)}</strong></div><div><span>PROJECTED END</span><strong>{formatNumber(result.summary.projectedEnd)}</strong></div><div><span>TREND / PERIOD</span><strong>{formatNumber(result.summary.trendPerPeriod)}</strong></div></div><LineChart history={result.history} forecast={result.forecast} /><p className="analytics-limitation">{result.summary.note}</p></section></>}</section>
}

export function AnomalyDetectionModule({ onLogout }) {
  const token = localStorage.getItem('insightflow_token')
  const datasets = useAnalyticsDatasets(token, onLogout)
  const [datasetId, setDatasetId] = useState('')
  const [cleanedVersionId, setCleanedVersionId] = useState('')
  const [columns, setColumns] = useState([])
  const [method, setMethod] = useState('iqr')
  const [threshold, setThreshold] = useState(1.5)
  const [result, setResult] = useState(null)
  const [working, setWorking] = useState(false)
  const summaryState = useAnalyticsSummary(datasetId, cleanedVersionId, token, onLogout)
  const numericColumns = summaryState.summary?.columns.filter((column) => column.type === 'numeric') || []
  function changeDataset(value) { setDatasetId(value); setCleanedVersionId(''); setColumns([]); setResult(null) }
  const activeColumns = columns.length ? columns : numericColumns.map((column) => column.name)
  async function run(event) { event.preventDefault(); setWorking(true); try { const data = await request('/anomalies', token, onLogout, { method: 'POST', body: JSON.stringify({ datasetId, cleanedVersionId, columns: activeColumns, method, threshold }) }); setResult(data.result) } catch (error) { setResult({ error: error.message }) } finally { setWorking(false) } }
  async function download() { const blob = await request('/anomalies/export', token, onLogout, { method: 'POST', body: JSON.stringify({ datasetId, cleanedVersionId, columns: activeColumns, method, threshold }), responseType: 'blob' }); const link = document.createElement('a'); link.href = URL.createObjectURL(blob); link.download = 'insightflow-anomalies.csv'; link.click(); URL.revokeObjectURL(link.href) }
  return <section className="analytics-page"><AnalyticsHeading eyebrow="Anomaly detection" title="Find the records that break pattern" description="Use IQR or Z-score thresholds to inspect unusual values without changing the original or cleaned file." action={<span className="analytics-live-badge"><i /> Non-destructive scan</span>} /><DatasetPicker datasets={datasets.datasets} datasetId={datasetId} onDatasetChange={changeDataset} cleanedVersionId={cleanedVersionId} onCleanedVersionChange={(value) => { setCleanedVersionId(value); setColumns([]); setResult(null) }} /><section className="analytics-panel anomaly-controls"><div className="analytics-panel-heading"><div><span className="panel-kicker">DETECTION SETUP</span><h2>Inspect numeric columns</h2></div></div><form className="anomaly-form" onSubmit={run}><div className="analytics-segment"><span>NUMERIC COLUMNS</span><div className="analytics-check-grid">{numericColumns.map((column) => <label key={column.name}><input type="checkbox" checked={activeColumns.includes(column.name)} onChange={(event) => setColumns((current) => { const base = current.length ? current : numericColumns.map((item) => item.name); return event.target.checked ? [...new Set([...base, column.name])] : base.filter((item) => item !== column.name) })} /><span>{column.name}</span></label>)}</div></div><label><span>METHOD</span><select value={method} onChange={(event) => { const value = event.target.value; setMethod(value); setThreshold(value === 'iqr' ? 1.5 : 3) }}><option value="iqr">IQR · robust to extremes</option><option value="z-score">Z-score · standard deviation</option></select></label><label><span>THRESHOLD</span><input type="number" min="0.1" step="0.1" value={threshold} onChange={(event) => setThreshold(event.target.value)} /></label><div className="chart-control-actions"><button className="button button-primary" type="submit" disabled={!datasetId || !activeColumns.length || working}>{working ? 'Scanning…' : 'Detect anomalies'}</button></div></form><AnalyticsState loading={summaryState.loading} error={summaryState.error}><div className="analytics-inline-note">{numericColumns.length ? `${numericColumns.length} numeric columns detected. No source values are modified.` : 'Select a source with numeric values to begin.'}</div></AnalyticsState></section>{result?.error ? <div className="analytics-state analytics-state-error"><p>{result.error}</p></div> : result && <section className="analytics-panel anomaly-result"><div className="analytics-panel-heading"><div><span className="panel-kicker">SCAN RESULTS</span><h2>{result.method.toUpperCase()} scan · {result.columns.join(', ')}</h2></div><button className="button button-soft" type="button" onClick={download}>Download CSV</button></div><div className="analytics-stat-grid"><div><span>RECORDS ANALYZED</span><strong>{formatNumber(result.totalRecords)}</strong></div><div><span>ANOMALOUS RECORDS</span><strong>{formatNumber(result.anomalyRecords)}</strong></div><div><span>ANOMALY RATE</span><strong>{formatNumber(result.anomalyPercentage)}%</strong></div><div><span>THRESHOLD</span><strong>{formatNumber(result.threshold)}</strong></div></div><div className="analytics-table-wrap"><table className="analytics-table"><thead><tr><th>Row</th><th>Values</th><th>Why it was flagged</th></tr></thead><tbody>{result.records.slice(0, 80).map((record) => <tr key={record.rowNumber}><td>{record.rowNumber}</td><td>{record.values.join(' · ')}</td><td>{record.anomalies.map((item) => `${item.column}: ${formatNumber(item.value)}`).join(', ')}</td></tr>)}{!result.records.length && <tr><td colSpan="3" className="analytics-empty-cell">No anomalies found at this threshold.</td></tr>}</tbody></table></div></section>}</section>
}

export function ReportsModule({ onLogout }) {
  const token = localStorage.getItem('insightflow_token')
  const datasets = useAnalyticsDatasets(token, onLogout)
  const [datasetId, setDatasetId] = useState('')
  const [cleanedVersionId, setCleanedVersionId] = useState('')
  const [working, setWorking] = useState('')
  const [message, setMessage] = useState('')
  function changeDataset(value) { setDatasetId(value); setCleanedVersionId(''); setMessage('') }
  async function downloadReport(path, filename) { setWorking(path); setMessage(''); try { const blob = await request(path, token, onLogout, { method: 'POST', body: JSON.stringify({ datasetId, cleanedVersionId }), responseType: 'blob' }); const link = document.createElement('a'); link.href = URL.createObjectURL(blob); link.download = filename; link.click(); URL.revokeObjectURL(link.href); setMessage('Your report is ready.') } catch (error) { setMessage(error.message) } finally { setWorking('') } }
  return <section className="analytics-page"><AnalyticsHeading eyebrow="Reports" title="Package the story behind the data" description="Generate a professional report from the selected original or cleaned version, with quality metrics, insights, correlations, and a numeric range chart." action={<span className="analytics-engine-badge">REAL RESULTS ONLY</span>} /><DatasetPicker datasets={datasets.datasets} datasetId={datasetId} onDatasetChange={changeDataset} cleanedVersionId={cleanedVersionId} onCleanedVersionChange={setCleanedVersionId} /><section className="analytics-panel report-builder"><div className="report-cover-mark"><span>IF</span></div><span className="panel-kicker">REPORT BUILDER</span><h2>Ready when your dataset is</h2><p>The PDF includes the dataset overview, data quality summary, column statistics, correlations, key insights, and an explanatory numeric range chart. The CSV is useful for downstream analysis.</p><div className="report-actions"><button className="button button-primary" type="button" disabled={!datasetId || Boolean(working)} onClick={() => downloadReport('/reports', 'insightflow-analytics-report.pdf')}>{working === '/reports' ? 'Generating PDF…' : 'Download PDF report'}</button><button className="button button-soft" type="button" disabled={!datasetId || Boolean(working)} onClick={() => downloadReport('/reports/export', 'insightflow-analysis.csv')}>{working === '/reports/export' ? 'Preparing CSV…' : 'Export analysis CSV'}</button></div>{message && <div className="analytics-inline-note">{message}</div>}</section><section className="report-feature-grid"><div><span>01</span><strong>Dataset overview</strong><p>Rows, columns, missing values, duplicates, and quality score.</p></div><div><span>02</span><strong>Statistical insights</strong><p>Numeric ranges, correlations, patterns, and chart recommendations.</p></div><div><span>03</span><strong>Portable outputs</strong><p>Download a shareable PDF or structured CSV for your workflow.</p></div></section></section>
}
