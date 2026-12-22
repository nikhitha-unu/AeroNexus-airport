// Page 7: Passenger Assistance Portal
window.PassengerPage = function PassengerPage({ toast }) {
  const I = window.AeroIcons;
  const F = window.AeroFormat;

  const [flightInput, setFlightInput] = React.useState("AI-805");
  const [passengerName, setPassengerName] = React.useState("Aarav Sharma");
  const [passengerCount, setPassengerCount] = React.useState(2);
  const [specialNeeds, setSpecialNeeds] = React.useState("");
  const [loading, setLoading] = React.useState(false);
  const [result, setResult] = React.useState(null);
  const [error, setError] = React.useState(null);

  const quickFlights = ["AI-805", "SG-8723", "6E-5018", "6E-2045", "6E-2101"];

  const handleLookup = async (e, overrideFlight) => {
    if (e) e.preventDefault();
    const code = (overrideFlight || flightInput).trim().toUpperCase();
    if (!code || code.length < 3) {
      setError("Please enter a valid flight number (e.g., AI-805 or 6E-5018).");
      return;
    }
    try {
      setLoading(true);
      setError(null);
      const res = await window.AeroAPI.passengerAssist({
        flight_number: code,
        passenger_name: passengerName.trim() || "Valued Passenger",
        passenger_count: Number(passengerCount) || 1,
        special_needs: specialNeeds.trim() || null,
      });
      setResult(res);
      toast(`Loaded assistance summary for ${code}.`, "success");
    } catch (err) {
      setError(err.message);
      setResult(null);
    } finally {
      setLoading(false);
    }
  };

  React.useEffect(() => {
    handleLookup(null, "AI-805");
  }, []);

  const copyMessage = () => {
    if (!result?.ai_assistance?.message) return;
    navigator.clipboard?.writeText(result.ai_assistance.message)
      .then(() => toast("AI passenger advisory copied to clipboard.", "success"))
      .catch(() => toast("Unable to copy automatically.", "warning"));
  };

  return (
    <div className="fade-up">
      <div className="page-header">
        <div>
          <h1 className="page-title"><I.Users size={25} color="#0EA5E9" /> Passenger Assistance Portal</h1>
          <p className="page-subtitle">Search any simulated flight number to view disruption alerts, top recommended alternatives, and AI-generated passenger guidance.</p>
        </div>
      </div>

      {/* Search Card */}
      <div className="card" style={{ background: "linear-gradient(135deg, var(--navy-900), var(--navy-800))", color: "#FFFFFF", border: "none", marginBottom: 22 }}>
        <form onSubmit={handleLookup}>
          <div className="grid grid-4" style={{ alignItems: "end", gap: 14 }}>
            <div className="form-group">
              <label className="form-label" style={{ color: "#BAE6FD" }}>Flight Number *</label>
              <input
                className="input mono"
                placeholder="e.g., AI-805"
                value={flightInput}
                onChange={(e) => setFlightInput(e.target.value.toUpperCase())}
                required
              />
            </div>
            <div className="form-group">
              <label className="form-label" style={{ color: "#BAE6FD" }}>Passenger Name</label>
              <input
                className="input"
                placeholder="Optional"
                value={passengerName}
                onChange={(e) => setPassengerName(e.target.value)}
              />
            </div>
            <div className="form-group">
              <label className="form-label" style={{ color: "#BAE6FD" }}>Travellers / Special Request</label>
              <div style={{ display: "flex", gap: 8 }}>
                <input
                  type="number" min={1} max={20} className="input" style={{ width: 70 }}
                  value={passengerCount}
                  onChange={(e) => setPassengerCount(e.target.value)}
                />
                <input
                  className="input"
                  placeholder="e.g., Wheelchair, infant"
                  value={specialNeeds}
                  onChange={(e) => setSpecialNeeds(e.target.value)}
                />
              </div>
            </div>
            <button type="submit" className="btn btn-primary btn-lg" style={{ height: 42 }} disabled={loading}>
              {loading ? <span className="spinner white" /> : <I.Search size={16} />}
              Check Flight & Assist
            </button>
          </div>
        </form>

        <div style={{ display: "flex", alignItems: "center", flexWrap: "wrap", gap: 8, marginTop: 14, fontSize: 12 }}>
          <span style={{ color: "#94A3B8" }}>Try demo flights:</span>
          {quickFlights.map((fn) => (
            <button
              key={fn}
              type="button"
              className="btn btn-ghost-light btn-sm mono"
              style={{ padding: "3px 9px", fontSize: 11.5 }}
              onClick={() => { setFlightInput(fn); handleLookup(null, fn); }}
            >
              {fn}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="alert alert-danger" style={{ marginBottom: 18 }}>
          <I.Alert size={18} />
          <span>{error}</span>
        </div>
      )}

      {loading && (
        <div className="card loading-state">
          <span className="spinner" />
          <span>Retrieving flight status and generating AI passenger message...</span>
        </div>
      )}

      {result && !loading && (
        <div className="grid grid-asymmetric" style={{ alignItems: "start" }}>
          <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
            {/* Flight Status Card */}
            <div className="card">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 12, marginBottom: 16 }}>
                <div>
                  <div style={{ fontSize: 12, color: "var(--text-muted)", fontWeight: 600 }}>{result.flight.airline} · {result.flight.aircraft}</div>
                  <h2 style={{ fontSize: 28, fontWeight: 800, color: "var(--navy-900)" }} className="mono">{result.flight.flight_number}</h2>
                </div>
                <span className={`badge ${F.statusBadgeClass(result.flight.status)}`} style={{ fontSize: 13, padding: "6px 14px" }}>
                  <span className="badge-dot" /> {result.flight.status}
                </span>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr auto 1fr", alignItems: "center", gap: 16, padding: "16px 18px", background: "var(--bg-subtle)", borderRadius: 12, border: "1px solid var(--border)", marginBottom: 14 }}>
                <div>
                  <div className="mono" style={{ fontSize: 26, fontWeight: 800, color: "var(--navy-900)" }}>{result.flight.origin_code}</div>
                  <div style={{ fontSize: 13, color: "var(--text-secondary)" }}>{result.flight.origin_city}</div>
                  <div className="tabular" style={{ fontSize: 14, fontWeight: 700, color: "var(--sky-600)", marginTop: 4 }}>
                    Dep {F.time(result.flight.estimated_departure)}
                  </div>
                </div>
                <div style={{ textAlign: "center", color: "var(--sky-500)" }}>
                  <I.Plane size={26} />
                  <div style={{ fontSize: 11, color: "var(--text-muted)", fontWeight: 600 }}>
                    {result.flight.delay_minutes > 0 ? `+${result.flight.delay_minutes}m delay` : "On Schedule"}
                  </div>
                </div>
                <div style={{ textAlign: "right" }}>
                  <div className="mono" style={{ fontSize: 26, fontWeight: 800, color: "var(--navy-900)" }}>{result.flight.destination_code}</div>
                  <div style={{ fontSize: 13, color: "var(--text-secondary)" }}>{result.flight.destination_city}</div>
                  <div className="tabular" style={{ fontSize: 14, fontWeight: 700, color: "var(--sky-600)", marginTop: 4 }}>
                    Arr {F.time(result.flight.estimated_arrival)}
                  </div>
                </div>
              </div>

              <div className="grid grid-3" style={{ gap: 10, fontSize: 13 }}>
                <div style={{ padding: "10px 12px", borderRadius: 9, border: "1px solid var(--border)" }}>
                  <div style={{ fontSize: 11, color: "var(--text-muted)", fontWeight: 600 }}>TERMINAL / GATE</div>
                  <div className="mono" style={{ fontWeight: 700 }}>{result.flight.terminal} / {result.flight.gate}</div>
                </div>
                <div style={{ padding: "10px 12px", borderRadius: 9, border: "1px solid var(--border)" }}>
                  <div style={{ fontSize: 11, color: "var(--text-muted)", fontWeight: 600 }}>OPEN SEATS</div>
                  <div style={{ fontWeight: 700 }}>{result.flight.available_seats} / {result.flight.total_seats}</div>
                </div>
                <div style={{ padding: "10px 12px", borderRadius: 9, border: "1px solid var(--border)" }}>
                  <div style={{ fontSize: 11, color: "var(--text-muted)", fontWeight: 600 }}>CABIN TIER</div>
                  <div style={{ fontWeight: 700 }}>{result.flight.fare_tier}</div>
                </div>
              </div>
            </div>

            {/* AI Generated Passenger Message */}
            <div className="card">
              <div className="card-header">
                <div>
                  <div className="card-title"><I.Sparkles size={18} color="#0EA5E9" /> AI-Generated Passenger Assistance Message</div>
                  <div className="card-desc">Personalized notification ready for SMS, email, or gate display</div>
                </div>
                <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                  <span className="badge badge-sky">
                    {result.ai_assistance.mode === "simulated" ? "Simulated GenAI" : `Live ${result.ai_assistance.mode}`}
                  </span>
                  <button className="btn btn-outline btn-sm" onClick={copyMessage}>Copy</button>
                </div>
              </div>
              <div className="ai-message-box">{result.ai_assistance.message}</div>
            </div>

            {/* Disruption Alerts */}
            {result.disruptions.length > 0 && (
              <div className="card">
                <div className="card-title" style={{ marginBottom: 12 }}><I.Alert size={17} color="#DC2626" /> Linked Disruption Information</div>
                {result.disruptions.map((d) => (
                  <div key={d.code} className="alert alert-danger" style={{ marginBottom: 8 }}>
                    <div>
                      <div style={{ fontWeight: 700 }}>{d.title} ({d.severity})</div>
                      <div style={{ fontSize: 12.8, marginTop: 3 }}>{d.description}</div>
                      <div style={{ fontSize: 12, marginTop: 5 }}><strong>Airport Response:</strong> {d.suggested_response}</div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Right Column: Alternative Flights & Weather */}
          <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
            <div className="card">
              <div className="card-header">
                <div>
                  <div className="card-title"><I.Ticket size={17} color="#0EA5E9" /> Recommended Alternative Flights</div>
                  <div className="card-desc">Ranked for {passengerCount} passenger(s) on {result.flight.origin_code}→{result.flight.destination_code}</div>
                </div>
              </div>
              {result.recommendations.length === 0 ? (
                <div style={{ fontSize: 13, color: "var(--text-muted)" }}>No alternative flights currently available on this route.</div>
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                  {result.recommendations.map((r) => (
                    <div key={r.flight_number} style={{ padding: 14, borderRadius: 12, border: r.rank === 1 ? "2px solid var(--sky-500)" : "1px solid var(--border)", background: r.rank === 1 ? "var(--sky-50)" : "#FFFFFF" }}>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                          <span className="badge badge-navy">#{r.rank}</span>
                          <strong className="mono" style={{ fontSize: 15 }}>{r.flight_number}</strong>
                          <span style={{ fontSize: 12, color: "var(--text-secondary)" }}>{r.airline}</span>
                        </div>
                        <span className="badge badge-success">{r.suitability_score}/100</span>
                      </div>
                      <div style={{ fontSize: 12.5, color: "var(--navy-900)", fontWeight: 600 }}>
                        Dep {F.time(r.estimated_departure)} → Arr {F.time(r.estimated_arrival)} · {r.terminal}/{r.gate}
                      </div>
                      <div style={{ fontSize: 12, color: "var(--text-secondary)", marginTop: 3 }}>
                        {r.available_seats} seats open · {r.delay_minutes === 0 ? "On time" : `${r.delay_minutes}m delay`} · {r.match_tier}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {result.destination_weather && (
              <div className="card">
                <div className="card-header">
                  <div className="card-title"><I.CloudRain size={17} color="#0EA5E9" /> Destination Weather ({result.destination_weather.airport_code})</div>
                  <span className={`badge ${F.severityBadgeClass(result.destination_weather.alert_level)}`}>
                    {result.destination_weather.alert_level}
                  </span>
                </div>
                <div style={{ fontWeight: 700, fontSize: 15 }}>{result.destination_weather.city} — {result.destination_weather.condition}</div>
                <div style={{ fontSize: 12.5, color: "var(--text-secondary)", margin: "6px 0 10px" }}>{result.destination_weather.impact_summary}</div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, fontSize: 12.5 }}>
                  <div style={{ padding: 8, background: "var(--bg-subtle)", borderRadius: 8 }}>Temp: <strong>{result.destination_weather.temperature_c}°C</strong></div>
                  <div style={{ padding: 8, background: "var(--bg-subtle)", borderRadius: 8 }}>Wind: <strong>{result.destination_weather.wind_knots} kt</strong></div>
                  <div style={{ padding: 8, background: "var(--bg-subtle)", borderRadius: 8 }}>Visibility: <strong>{result.destination_weather.visibility_km} km</strong></div>
                  <div style={{ padding: 8, background: "var(--bg-subtle)", borderRadius: 8 }}>Precip: <strong>{result.destination_weather.precipitation_mm} mm</strong></div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
