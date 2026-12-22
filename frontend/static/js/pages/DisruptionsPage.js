// Page 4: Disruption Detection & Weather Monitoring
window.DisruptionsPage = function DisruptionsPage({ onNavigate, toast }) {
  const I = window.AeroIcons;
  const F = window.AeroFormat;
  const [data, setData] = React.useState({ disruptions: [], weather: [] });
  const [loading, setLoading] = React.useState(true);
  const [typeFilter, setTypeFilter] = React.useState("All");
  const [severityFilter, setSeverityFilter] = React.useState("All");
  const [statusFilter, setStatusFilter] = React.useState("All");
  const [showLogModal, setShowLogModal] = React.useState(false);
  const [newForm, setNewForm] = React.useState({
    type: "Weather", severity: "High", title: "", description: "",
    affected_flights: "AI-805", airport_code: "DEL", estimated_resolution_minutes: 90, suggested_response: "",
  });

  const loadData = React.useCallback(async () => {
    try {
      setLoading(true);
      const res = await window.AeroAPI.getDisruptions({ type: typeFilter, severity: severityFilter, status: statusFilter });
      setData(res);
    } catch (err) {
      toast(err.message, "error");
    } finally {
      setLoading(false);
    }
  }, [typeFilter, severityFilter, statusFilter, toast]);

  React.useEffect(() => {
    loadData();
  }, [loadData]);

  const handleStatusChange = async (code, nextStatus) => {
    try {
      const res = await window.AeroAPI.updateDisruptionStatus(code, nextStatus);
      toast(res.message, "success");
      loadData();
    } catch (err) {
      toast(err.message, "error");
    }
  };

  const handleCreateDisruption = async (e) => {
    e.preventDefault();
    if (newForm.title.trim().length < 5 || newForm.description.trim().length < 10 || newForm.suggested_response.trim().length < 10) {
      toast("Please provide a detailed title, description, and suggested response.", "warning");
      return;
    }
    try {
      const res = await window.AeroAPI.createDisruption({
        ...newForm,
        affected_flights: newForm.affected_flights.split(",").map((s) => s.trim().toUpperCase()).filter(Boolean),
        estimated_resolution_minutes: Number(newForm.estimated_resolution_minutes),
      });
      toast(res.message, "success");
      setShowLogModal(false);
      setNewForm({ type: "Weather", severity: "High", title: "", description: "", affected_flights: "", airport_code: "DEL", estimated_resolution_minutes: 90, suggested_response: "" });
      loadData();
    } catch (err) {
      toast(err.message, "error");
    }
  };

  const typeIcon = (type) => {
    if (type === "Weather") return <I.CloudRain size={18} />;
    if (type === "Technical") return <I.Wrench size={18} />;
    if (type === "Cancellation") return <I.XCircle size={18} />;
    if (type === "Congestion") return <I.Radar size={18} />;
    return <I.Clock size={18} />;
  };

  const counts = {
    Weather: data.disruptions.filter((d) => d.type === "Weather").length,
    Delay: data.disruptions.filter((d) => d.type === "Delay").length,
    Cancellation: data.disruptions.filter((d) => d.type === "Cancellation").length,
    Congestion: data.disruptions.filter((d) => d.type === "Congestion").length,
    Technical: data.disruptions.filter((d) => d.type === "Technical").length,
  };

  return (
    <div className="fade-up">
      <div className="page-header">
        <div>
          <h1 className="page-title"><I.Alert size={25} color="#DC2626" /> Disruption Detection Center</h1>
          <p className="page-subtitle">Identifies weather, delay, cancellation, airport congestion, and technical disruptions with automated response plans.</p>
        </div>
        <button className="btn btn-primary btn-sm" onClick={() => setShowLogModal(true)}>
          <I.Plus size={15} /> Simulate Disruption Event
        </button>
      </div>

      {/* Category Pills */}
      <div className="grid grid-5" style={{ marginBottom: 18 }}>
        {Object.entries(counts).map(([t, c]) => (
          <div
            key={t}
            className="card card-hover"
            onClick={() => setTypeFilter(typeFilter === t ? "All" : t)}
            style={{
              padding: "14px 16px", cursor: "pointer",
              borderColor: typeFilter === t ? "var(--sky-500)" : "var(--border)",
              background: typeFilter === t ? "var(--sky-50)" : "#FFFFFF",
              display: "flex", alignItems: "center", justifyContent: "space-between",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 9 }}>
              <span style={{ color: "var(--sky-600)" }}>{typeIcon(t)}</span>
              <span style={{ fontWeight: 700, fontSize: 13.5 }}>{t}</span>
            </div>
            <span className="badge badge-navy tabular">{c}</span>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="toolbar">
        <span style={{ fontSize: 13, fontWeight: 600, color: "var(--text-secondary)" }}>Filter Incidents:</span>
        <select className="select" style={{ width: 165 }} value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)}>
          <option value="All">All Types</option>
          {["Weather", "Delay", "Cancellation", "Congestion", "Technical"].map((t) => <option key={t} value={t}>{t}</option>)}
        </select>
        <select className="select" style={{ width: 160 }} value={severityFilter} onChange={(e) => setSeverityFilter(e.target.value)}>
          <option value="All">All Severities</option>
          {["Critical", "High", "Medium", "Low"].map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <select className="select" style={{ width: 160 }} value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="All">All Statuses</option>
          {["Active", "Monitoring", "Mitigated", "Resolved"].map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <button className="btn btn-outline btn-sm" onClick={() => { setTypeFilter("All"); setSeverityFilter("All"); setStatusFilter("All"); }}>
          Clear Filters
        </button>
      </div>

      {/* Disruption Cards */}
      {loading ? (
        <div className="loading-state"><span className="spinner" /><span>Analyzing active disruptions...</span></div>
      ) : data.disruptions.length === 0 ? (
        <div className="card" style={{ textAlign: "center", padding: 40, color: "var(--text-muted)" }}>
          No disruptions match the selected filters.
        </div>
      ) : (
        <div className="grid grid-2" style={{ marginBottom: 26 }}>
          {data.disruptions.map((d) => (
            <div key={d.code} className="card" style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 10 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <div style={{
                    width: 40, height: 40, borderRadius: 10,
                    background: d.severity === "Critical" ? "var(--danger-bg)" : d.severity === "High" ? "var(--orange-bg)" : "var(--sky-50)",
                    color: d.severity === "Critical" ? "var(--danger)" : d.severity === "High" ? "var(--orange)" : "var(--sky-600)",
                    display: "flex", alignItems: "center", justifyContent: "center",
                  }}>
                    {typeIcon(d.type)}
                  </div>
                  <div>
                    <div className="mono" style={{ fontSize: 11.5, color: "var(--text-muted)", fontWeight: 600 }}>{d.code} · {d.airport_code}</div>
                    <h3 style={{ fontSize: 15.5, fontWeight: 700, color: "var(--navy-900)" }}>{d.title}</h3>
                  </div>
                </div>
                <span className={`badge ${F.severityBadgeClass(d.severity)}`}>{d.severity}</span>
              </div>

              <p style={{ fontSize: 13.5, color: "var(--text-secondary)", lineHeight: 1.55 }}>{d.description}</p>

              <div style={{ display: "flex", flexWrap: "wrap", gap: 6, alignItems: "center" }}>
                <span style={{ fontSize: 11.5, fontWeight: 700, color: "var(--text-muted)", marginRight: 2 }}>AFFECTED FLIGHTS:</span>
                {d.affected_flights.map((fn) => (
                  <button
                    key={fn}
                    className="badge badge-navy mono"
                    style={{ cursor: "pointer", border: "none" }}
                    title="Find AI alternative flights"
                    onClick={() => onNavigate("recommendations", { flight: fn })}
                  >
                    {fn} ↗
                  </button>
                ))}
              </div>

              {d.weather_metrics && (
                <div style={{ display: "flex", gap: 14, flexWrap: "wrap", fontSize: 12, color: "var(--navy-900)", background: "var(--bg-subtle)", padding: "8px 12px", borderRadius: 8, border: "1px solid var(--border)" }}>
                  <span><strong>Wind:</strong> {d.weather_metrics.wind_knots} kt</span>
                  <span><strong>Visibility:</strong> {d.weather_metrics.visibility_km} km</span>
                  <span><strong>Precip:</strong> {d.weather_metrics.precipitation_mm} mm</span>
                </div>
              )}

              <div style={{ background: "var(--sky-50)", border: "1px solid #BAE6FD", borderRadius: 10, padding: "11px 13px", fontSize: 12.8, color: "#0C4A6E" }}>
                <strong>Suggested Recovery Response:</strong> {d.suggested_response}
              </div>

              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", paddingTop: 6, borderTop: "1px solid var(--border)", flexWrap: "wrap", gap: 8 }}>
                <div style={{ fontSize: 11.5, color: "var(--text-muted)" }}>
                  Detected: {F.dateTime(d.detected_at)} · ETA Clear: {F.time(d.estimated_resolution)}
                </div>
                <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                  <select
                    className="select"
                    style={{ width: 128, padding: "4px 8px", fontSize: 12 }}
                    value={d.status}
                    onChange={(e) => handleStatusChange(d.code, e.target.value)}
                  >
                    {["Active", "Monitoring", "Mitigated", "Resolved"].map((st) => <option key={st} value={st}>{st}</option>)}
                  </select>
                  {d.affected_flights[0] && (
                    <button className="btn btn-primary btn-sm" onClick={() => onNavigate("recommendations", { flight: d.affected_flights[0] })}>
                      AI Recover
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Weather Station Telemetry Grid */}
      <div className="card">
        <div className="card-header">
          <div>
            <div className="card-title"><I.CloudRain size={18} color="#0EA5E9" /> Simulated Hub Weather Telemetry</div>
            <div className="card-desc">METAR-style weather conditions used by the Weather Analysis Agent (simulated dataset)</div>
          </div>
        </div>
        <div className="grid grid-4">
          {data.weather.map((w) => (
            <div key={w.airport_code} style={{ padding: 14, borderRadius: 12, border: "1px solid var(--border)", background: "var(--bg-subtle)" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
                <strong className="mono" style={{ fontSize: 15 }}>{w.airport_code}</strong>
                <span className={`badge ${F.severityBadgeClass(w.alert_level)}`}>{w.alert_level}</span>
              </div>
              <div style={{ fontSize: 12.5, fontWeight: 600, color: "var(--navy-900)" }}>{w.city}</div>
              <div style={{ fontSize: 12, color: "var(--text-secondary)", marginBottom: 8 }}>{w.condition}</div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 4, fontSize: 11.5, color: "var(--text-secondary)" }}>
                <span>Temp: <strong>{w.temperature_c}°C</strong></span>
                <span>Wind: <strong>{w.wind_knots} kt</strong></span>
                <span>Vis: <strong>{w.visibility_km} km</strong></span>
                <span>Rain: <strong>{w.precipitation_mm} mm</strong></span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Simulate New Disruption Modal */}
      {showLogModal && (
        <div className="modal-backdrop" onClick={() => setShowLogModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
              <h3 style={{ fontSize: 18, fontWeight: 800 }}>Simulate New Disruption Event</h3>
              <button className="btn btn-outline btn-sm" onClick={() => setShowLogModal(false)}><I.Close size={16} /></button>
            </div>
            <form onSubmit={handleCreateDisruption} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <div className="grid grid-3">
                <div className="form-group">
                  <label className="form-label">Type</label>
                  <select className="select" value={newForm.type} onChange={(e) => setNewForm({ ...newForm, type: e.target.value })}>
                    {["Weather", "Delay", "Cancellation", "Congestion", "Technical"].map((t) => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Severity</label>
                  <select className="select" value={newForm.severity} onChange={(e) => setNewForm({ ...newForm, severity: e.target.value })}>
                    {["Critical", "High", "Medium", "Low"].map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Airport IATA</label>
                  <input className="input mono" maxLength={3} value={newForm.airport_code} onChange={(e) => setNewForm({ ...newForm, airport_code: e.target.value.toUpperCase() })} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Event Title *</label>
                <input className="input" placeholder="e.g., Sudden Crosswind Gust Advisory at BLR" value={newForm.title} onChange={(e) => setNewForm({ ...newForm, title: e.target.value })} required />
              </div>
              <div className="form-group">
                <label className="form-label">Affected Flights (comma-separated) *</label>
                <input className="input mono" placeholder="e.g., 6E-5018, AI-506" value={newForm.affected_flights} onChange={(e) => setNewForm({ ...newForm, affected_flights: e.target.value })} required />
              </div>
              <div className="form-group">
                <label className="form-label">Description *</label>
                <textarea rows={2} className="textarea" placeholder="Describe the disruption cause and operational impact..." value={newForm.description} onChange={(e) => setNewForm({ ...newForm, description: e.target.value })} required />
              </div>
              <div className="form-group">
                <label className="form-label">Suggested Response *</label>
                <textarea rows={2} className="textarea" placeholder="Recommended mitigation or passenger re-accommodation plan..." value={newForm.suggested_response} onChange={(e) => setNewForm({ ...newForm, suggested_response: e.target.value })} required />
              </div>
              <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
                <button type="button" className="btn btn-outline" onClick={() => setShowLogModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Log Disruption</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
