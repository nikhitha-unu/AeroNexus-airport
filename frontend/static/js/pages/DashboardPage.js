// Page 2: Airport Operations Dashboard
window.DashboardPage = function DashboardPage({ onNavigate, toast }) {
  const I = window.AeroIcons;
  const F = window.AeroFormat;
  const [data, setData] = React.useState(null);
  const [brief, setBrief] = React.useState(null);
  const [briefLoading, setBriefLoading] = React.useState(false);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState(null);

  const loadDashboard = React.useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await window.AeroAPI.getDashboardSummary();
      setData(res);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const handleGenerateBrief = async () => {
    try {
      setBriefLoading(true);
      const res = await window.AeroAPI.getDashboardBrief();
      setBrief(res);
      toast("AI Operations Brief generated.", "success");
    } catch (err) {
      toast(err.message, "error");
    } finally {
      setBriefLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="loading-state">
        <span className="spinner" />
        <span>Loading Airport Operations Dashboard...</span>
      </div>
    );
  }
  if (error) {
    return <div className="alert alert-danger"><I.Alert size={18} /> <span>{error}</span></div>;
  }

  const { kpis, operational_status, charts, recent_disruptions, weather_alerts, ai_status } = data;

  const statusChartData = {
    labels: Object.keys(charts.status_distribution),
    datasets: [{
      data: Object.values(charts.status_distribution),
      backgroundColor: ["#059669", "#0EA5E9", "#1B4272", "#D97706", "#DC2626"],
      borderWidth: 2,
      borderColor: "#FFFFFF",
      hoverOffset: 8,
    }],
  };

  const hourlyLabels = charts.hourly_operations.map((h) => h.hour);
  const hourlyChartData = {
    labels: hourlyLabels,
    datasets: [
      {
        label: "On Time / Nominal",
        data: charts.hourly_operations.map((h) => h.on_time),
        backgroundColor: "#0EA5E9",
        borderRadius: 5,
      },
      {
        label: "Delayed",
        data: charts.hourly_operations.map((h) => h.delayed),
        backgroundColor: "#D97706",
        borderRadius: 5,
      },
      {
        label: "Cancelled",
        data: charts.hourly_operations.map((h) => h.cancelled),
        backgroundColor: "#DC2626",
        borderRadius: 5,
      },
    ],
  };

  const corridorEntries = Object.entries(charts.corridor_volume).sort((a, b) => b[1] - a[1]);
  const corridorChartData = {
    labels: corridorEntries.map(([k]) => `DEL→${k}`),
    datasets: [{
      label: "Scheduled Flights",
      data: corridorEntries.map(([, v]) => v),
      backgroundColor: "#0B1F3A",
      hoverBackgroundColor: "#0EA5E9",
      borderRadius: 6,
    }],
  };

  const opsColor = operational_status.level === "warning" ? "red" : operational_status.level === "caution" ? "amber" : "";

  return (
    <div className="fade-up">
      <div className="page-header">
        <div>
          <h1 className="page-title"><I.Dashboard size={25} color="#0EA5E9" /> Airport Operations Dashboard</h1>
          <p className="page-subtitle">
            {operational_status.primary_hub} · Runways: {operational_status.runway_config}
          </p>
        </div>
        <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
          <div style={{
            display: "inline-flex", alignItems: "center", gap: 8, padding: "8px 14px",
            background: "#FFFFFF", border: "1px solid var(--border)", borderRadius: 999,
            fontSize: 12.5, fontWeight: 700, color: "var(--navy-900)", boxShadow: "var(--shadow-sm)",
          }}>
            <span className={`pulse-dot ${opsColor}`} />
            <span>{operational_status.label}</span>
          </div>
          <button className="btn btn-outline btn-sm" onClick={loadDashboard}>
            <I.Refresh size={14} /> Refresh
          </button>
          <button className="btn btn-primary btn-sm" onClick={handleGenerateBrief} disabled={briefLoading}>
            {briefLoading ? <span className="spinner white" /> : <I.Sparkles size={14} />}
            AI Ops Brief
          </button>
        </div>
      </div>

      {/* KPI Row */}
      <div className="grid grid-5" style={{ marginBottom: 20 }}>
        <div className="kpi-card kpi-navy">
          <div className="kpi-top">
            <span className="kpi-label">Total Flights</span>
            <div className="kpi-icon"><I.Plane size={18} /></div>
          </div>
          <div className="kpi-value">{kpis.total_flights}</div>
          <div className="kpi-meta">{kpis.total_available_seats} open seats hub-wide</div>
        </div>

        <div className="kpi-card kpi-success">
          <div className="kpi-top">
            <span className="kpi-label">On-Time Flights</span>
            <div className="kpi-icon"><I.CheckCircle size={18} /></div>
          </div>
          <div className="kpi-value">{kpis.on_time_flights}</div>
          <div className="kpi-meta">{kpis.on_time_rate_pct}% on-time rate</div>
        </div>

        <div className="kpi-card kpi-warning">
          <div className="kpi-top">
            <span className="kpi-label">Delayed Flights</span>
            <div className="kpi-icon"><I.Clock size={18} /></div>
          </div>
          <div className="kpi-value">{kpis.delayed_flights}</div>
          <div className="kpi-meta">Avg delay: {kpis.average_delay_minutes} min</div>
        </div>

        <div className="kpi-card kpi-danger">
          <div className="kpi-top">
            <span className="kpi-label">Cancelled Flights</span>
            <div className="kpi-icon"><I.XCircle size={18} /></div>
          </div>
          <div className="kpi-value">{kpis.cancelled_flights}</div>
          <div className="kpi-meta">{kpis.impacted_passengers} pax impacted</div>
        </div>

        <div className="kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">Active Disruptions</span>
            <div className="kpi-icon"><I.Alert size={18} /></div>
          </div>
          <div className="kpi-value">{kpis.active_disruptions}</div>
          <div className="kpi-meta">{kpis.critical_disruptions} critical · {kpis.active_agents}/{kpis.total_agents} agents active</div>
        </div>
      </div>

      {/* Optional AI Executive Brief */}
      {brief && (
        <div className="ai-message-box" style={{ marginBottom: 20 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
            <strong style={{ display: "flex", alignItems: "center", gap: 6, color: "var(--sky-600)", fontSize: 13 }}>
              <I.Sparkles size={15} /> Executive AI Operations Brief
            </strong>
            <span className="badge badge-sky">
              {brief.mode === "simulated" ? "Simulated GenAI Fallback" : `Live ${brief.mode}`}
            </span>
          </div>
          {brief.brief}
        </div>
      )}

      {/* Charts Row */}
      <div className="grid grid-asymmetric" style={{ marginBottom: 20 }}>
        <div className="card">
          <div className="card-header">
            <div>
              <div className="card-title"><I.BarChart size={17} /> Hourly Flight Operations</div>
              <div className="card-desc">Scheduled departure banks grouped by current operational status (simulated)</div>
            </div>
            <button className="btn btn-outline btn-sm" onClick={() => onNavigate("flights")}>View Schedule</button>
          </div>
          <window.AeroChart
            type="bar"
            data={hourlyChartData}
            options={{
              plugins: { legend: { position: "top", align: "end" } },
              scales: {
                x: { stacked: true, grid: { display: false } },
                y: { stacked: true, beginAtZero: true, ticks: { stepSize: 1 } },
              },
            }}
          />
        </div>

        <div className="card">
          <div className="card-header">
            <div>
              <div className="card-title"><I.Activity size={17} /> Flight Status Breakdown</div>
              <div className="card-desc">Distribution across {kpis.total_flights} flights in SQLite database</div>
            </div>
          </div>
          <window.AeroChart
            type="doughnut"
            data={statusChartData}
            options={{
              cutout: "62%",
              plugins: { legend: { position: "bottom" } },
            }}
          />
        </div>
      </div>

      {/* Bottom Operational Grids */}
      <div className="grid grid-asymmetric">
        <div className="card">
          <div className="card-header">
            <div>
              <div className="card-title"><I.Alert size={17} /> Priority Active Disruptions</div>
              <div className="card-desc">Detected incidents requiring monitoring or recovery coordination</div>
            </div>
            <button className="btn btn-outline btn-sm" onClick={() => onNavigate("disruptions")}>Manage All</button>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {recent_disruptions.map((d) => (
              <div
                key={d.code}
                style={{
                  padding: "13px 15px", borderRadius: 12,
                  border: "1px solid var(--border)", background: "var(--bg-subtle)",
                  display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12,
                }}
              >
                <div style={{ flex: 1 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap", marginBottom: 4 }}>
                    <span className={`badge ${F.severityBadgeClass(d.severity)}`}>{d.severity}</span>
                    <span className="badge badge-slate">{d.type}</span>
                    <span className="mono" style={{ fontSize: 11.5, color: "var(--text-muted)" }}>{d.code}</span>
                  </div>
                  <div style={{ fontWeight: 700, fontSize: 14, color: "var(--navy-900)" }}>{d.title}</div>
                  <div style={{ fontSize: 12.5, color: "var(--text-secondary)", marginTop: 3 }}>
                    Affected: {d.affected_flights.join(", ")} · Est. Resolution: {F.dateTime(d.estimated_resolution)}
                  </div>
                </div>
                <button
                  className="btn btn-primary btn-sm"
                  onClick={() => onNavigate("recommendations", { flight: d.affected_flights[0] })}
                >
                  Recover
                </button>
              </div>
            ))}
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          <div className="card">
            <div className="card-header">
              <div>
                <div className="card-title"><I.CloudRain size={17} /> Active Weather Advisories</div>
                <div className="card-desc">Hub stations with Advisory, Warning, or Severe alerts</div>
              </div>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 9 }}>
              {weather_alerts.length === 0 && (
                <div className="alert alert-success">All monitored airports reporting clear conditions.</div>
              )}
              {weather_alerts.map((w) => (
                <div key={w.airport_code} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "10px 12px", borderRadius: 10, border: "1px solid var(--border)", background: "#FFFFFF" }}>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 13.5 }}>
                      <span className="mono">{w.airport_code}</span> · {w.city}
                    </div>
                    <div style={{ fontSize: 12, color: "var(--text-secondary)" }}>
                      {w.condition} · Wind {w.wind_knots} kt · Vis {w.visibility_km} km
                    </div>
                  </div>
                  <span className={`badge ${F.severityBadgeClass(w.alert_level)}`}>{w.alert_level}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="card">
            <div className="card-header">
              <div className="card-title"><I.Plane size={17} /> Flights by Corridor</div>
            </div>
            <window.AeroChart
              type="bar"
              heightClass="short"
              data={corridorChartData}
              options={{
                plugins: { legend: { display: false } },
                scales: {
                  x: { grid: { display: false } },
                  y: { beginAtZero: true, ticks: { stepSize: 1 } },
                },
              }}
            />
          </div>

          <div className="alert alert-info">
            <I.Info size={16} />
            <div style={{ fontSize: 12.5 }}>
              <strong>AI Mode:</strong> {ai_status.note}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
