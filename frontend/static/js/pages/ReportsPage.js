// Page 8: Reports & Analytics
window.ReportsPage = function ReportsPage({ toast }) {
  const I = window.AeroIcons;
  const F = window.AeroFormat;
  const [data, setData] = React.useState(null);
  const [loading, setLoading] = React.useState(true);

  const loadReports = React.useCallback(async () => {
    try {
      setLoading(true);
      const res = await window.AeroAPI.getReportsAnalytics();
      setData(res);
    } catch (err) {
      toast(err.message, "error");
    } finally {
      setLoading(false);
    }
  }, [toast]);

  React.useEffect(() => {
    loadReports();
  }, [loadReports]);

  if (loading) {
    return <div className="loading-state"><span className="spinner" /><span>Generating analytics and recovery reports...</span></div>;
  }
  if (!data) return null;

  const { overview, disruptions_by_type, disruptions_by_severity, delay_buckets, airline_summary, route_impact, recommendation_history } = data;

  const typeChartData = {
    labels: Object.keys(disruptions_by_type),
    datasets: [{
      label: "Disruptions",
      data: Object.values(disruptions_by_type),
      backgroundColor: ["#0EA5E9", "#D97706", "#DC2626", "#1B4272", "#EA580C"],
      borderRadius: 6,
    }],
  };

  const severityChartData = {
    labels: Object.keys(disruptions_by_severity),
    datasets: [{
      data: Object.values(disruptions_by_severity),
      backgroundColor: ["#DC2626", "#EA580C", "#D97706", "#0EA5E9"],
      borderColor: "#FFFFFF",
      borderWidth: 2,
    }],
  };

  const delayBucketData = {
    labels: Object.keys(delay_buckets),
    datasets: [{
      label: "Number of Flights",
      data: Object.values(delay_buckets),
      backgroundColor: ["#059669", "#38BDF8", "#0284C7", "#D97706", "#DC2626"],
      borderRadius: 6,
    }],
  };

  const airlineOtpData = {
    labels: airline_summary.map((a) => a.airline),
    datasets: [
      {
        label: "On-Time %",
        data: airline_summary.map((a) => a.otp_pct),
        backgroundColor: "#0EA5E9",
        borderRadius: 5,
      },
      {
        label: "Avg Delay (min)",
        data: airline_summary.map((a) => a.avg_delay),
        backgroundColor: "#0B1F3A",
        borderRadius: 5,
      },
    ],
  };

  const handlePrintReport = () => {
    window.print();
  };

  return (
    <div className="fade-up">
      <div className="page-header">
        <div>
          <h1 className="page-title"><I.BarChart size={25} color="#0EA5E9" /> Reports & Analytics</h1>
          <p className="page-subtitle">Comprehensive disruption statistics, delay distributions, cancellation metrics, and AI recovery recommendation audit logs.</p>
        </div>
        <div style={{ display: "flex", gap: 10 }}>
          <button className="btn btn-outline btn-sm" onClick={loadReports}><I.Refresh size={14} /> Refresh</button>
          <button className="btn btn-navy btn-sm" onClick={handlePrintReport}>Export / Print Report</button>
        </div>
      </div>

      {/* Summary KPIs */}
      <div className="grid grid-4" style={{ marginBottom: 20 }}>
        <div className="kpi-card kpi-navy">
          <div className="kpi-label">Total Disruptions Logged</div>
          <div className="kpi-value" style={{ marginTop: 8 }}>{overview.total_disruptions}</div>
          <div className="kpi-meta">Across {overview.total_flights} simulated flights</div>
        </div>
        <div className="kpi-card kpi-warning">
          <div className="kpi-label">Delay Rate</div>
          <div className="kpi-value" style={{ marginTop: 8 }}>{overview.delay_rate_pct}%</div>
          <div className="kpi-meta">Flights exceeding 0 min delay</div>
        </div>
        <div className="kpi-card kpi-danger">
          <div className="kpi-label">Cancellation Rate</div>
          <div className="kpi-value" style={{ marginTop: 8 }}>{overview.cancellation_rate_pct}%</div>
          <div className="kpi-meta">{overview.total_cancellations} cancelled flight(s)</div>
        </div>
        <div className="kpi-card kpi-success">
          <div className="kpi-label">Avg AI Match Score</div>
          <div className="kpi-value" style={{ marginTop: 8 }}>{overview.avg_recommendation_score}</div>
          <div className="kpi-meta">{overview.total_recommendations_logged} logged recommendation(s)</div>
        </div>
      </div>

      {/* Charts Row 1 */}
      <div className="grid grid-2" style={{ marginBottom: 20 }}>
        <div className="card">
          <div className="card-header">
            <div>
              <div className="card-title">Delay Duration Distribution</div>
              <div className="card-desc">Breakdown of flights by delay severity bucket</div>
            </div>
          </div>
          <window.AeroChart
            type="bar"
            data={delayBucketData}
            options={{
              plugins: { legend: { display: false } },
              scales: { x: { grid: { display: false } }, y: { beginAtZero: true, ticks: { stepSize: 2 } } },
            }}
          />
        </div>

        <div className="card">
          <div className="card-header">
            <div>
              <div className="card-title">Airline OTP % vs Average Delay</div>
              <div className="card-desc">Comparative airline punctuality in the simulated dataset</div>
            </div>
          </div>
          <window.AeroChart
            type="bar"
            data={airlineOtpData}
            options={{
              plugins: { legend: { position: "top", align: "end" } },
              scales: { x: { grid: { display: false } }, y: { beginAtZero: true } },
            }}
          />
        </div>
      </div>

      {/* Charts Row 2 */}
      <div className="grid grid-2" style={{ marginBottom: 20 }}>
        <div className="card">
          <div className="card-header">
            <div className="card-title">Disruptions by Category</div>
          </div>
          <window.AeroChart
            type="bar"
            heightClass="short"
            data={typeChartData}
            options={{
              indexAxis: "y",
              plugins: { legend: { display: false } },
              scales: { x: { beginAtZero: true, ticks: { stepSize: 1 } }, y: { grid: { display: false } } },
            }}
          />
        </div>

        <div className="card">
          <div className="card-header">
            <div className="card-title">Disruption Severity Mix</div>
          </div>
          <window.AeroChart
            type="pie"
            heightClass="short"
            data={severityChartData}
            options={{ plugins: { legend: { position: "right" } } }}
          />
        </div>
      </div>

      {/* Route Impact Table */}
      <div className="card" style={{ padding: 0, overflow: "hidden", marginBottom: 20 }}>
        <div style={{ padding: "16px 20px", borderBottom: "1px solid var(--border)" }}>
          <div className="card-title">Corridor Disruption & Recovery Capacity Report</div>
        </div>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Corridor</th>
                <th>City</th>
                <th>Total Flights</th>
                <th>Disrupted</th>
                <th>Impacted Pax</th>
                <th>Open Seats (Recovery Pool)</th>
              </tr>
            </thead>
            <tbody>
              {route_impact.map((r) => (
                <tr key={r.route}>
                  <td className="mono" style={{ fontWeight: 700 }}>{r.route}</td>
                  <td>{r.city}</td>
                  <td className="tabular">{r.total}</td>
                  <td>
                    <span className={`badge ${r.disrupted > 0 ? "badge-warning" : "badge-success"}`}>{r.disrupted}</span>
                  </td>
                  <td className="tabular" style={{ fontWeight: 600 }}>{r.impacted_pax}</td>
                  <td className="tabular" style={{ color: "var(--success)", fontWeight: 700 }}>{r.open_seats}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Recovery Recommendation History */}
      <div className="card" style={{ padding: 0, overflow: "hidden" }}>
        <div style={{ padding: "16px 20px", borderBottom: "1px solid var(--border)" }}>
          <div className="card-title"><I.Sparkles size={17} color="#0EA5E9" /> Logged AI Recovery Recommendations</div>
          <div className="card-desc">Auditable history of ranked recommendations saved to SQLite</div>
        </div>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Timestamp</th>
                <th>Source</th>
                <th>Recommended Alt</th>
                <th>Pax Group</th>
                <th>AI Score</th>
                <th>Rationale</th>
              </tr>
            </thead>
            <tbody>
              {recommendation_history.map((h) => (
                <tr key={h.id}>
                  <td className="mono" style={{ fontSize: 12, color: "var(--text-muted)", whiteSpace: "nowrap" }}>{F.dateTime(h.created_at)}</td>
                  <td className="mono" style={{ fontWeight: 700, color: "var(--danger)" }}>{h.source_flight}</td>
                  <td className="mono" style={{ fontWeight: 700, color: "var(--sky-600)" }}>{h.recommended_flight}</td>
                  <td className="tabular">{h.passengers_requested}</td>
                  <td><span className="badge badge-success tabular">{h.suitability_score}/100</span></td>
                  <td style={{ fontSize: 12.5, color: "var(--text-secondary)", maxWidth: 420 }}>{h.explanation}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
