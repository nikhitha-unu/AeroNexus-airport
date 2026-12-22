// Page 5: AI Recommendation System (Weighted 5-Factor Scoring Engine)
window.RecommendationsPage = function RecommendationsPage({ routeParams, toast }) {
  const I = window.AeroIcons;
  const F = window.AeroFormat;

  const [flights, setFlights] = React.useState([]);
  const [selectedFlight, setSelectedFlight] = React.useState(routeParams?.flight || "AI-805");
  const [passengerCount, setPassengerCount] = React.useState(12);
  const [preferredAirline, setPreferredAirline] = React.useState("");
  const [maxDelay, setMaxDelay] = React.useState(90);
  const [weights, setWeights] = React.useState({
    destination_match: 0.30,
    seat_availability: 0.22,
    departure_time_suitability: 0.20,
    passenger_inconvenience: 0.15,
    expected_delay: 0.13,
  });
  const [showWeights, setShowWeights] = React.useState(true);
  const [result, setResult] = React.useState(null);
  const [loading, setLoading] = React.useState(false);

  const criteriaLabels = {
    destination_match: "Destination Match",
    seat_availability: "Seat Availability",
    departure_time_suitability: "Departure Time Suitability",
    passenger_inconvenience: "Passenger Inconvenience",
    expected_delay: "Expected Delay",
  };

  React.useEffect(() => {
    window.AeroAPI.getFlights().then((res) => {
      setFlights(res.flights);
      if (routeParams?.flight) setSelectedFlight(routeParams.flight);
    }).catch((err) => toast(err.message, "error"));
  }, [routeParams?.flight, toast]);

  const runEngine = React.useCallback(async (fnumOverride) => {
    const target = fnumOverride || selectedFlight;
    if (!target) return;
    if (passengerCount < 1 || passengerCount > 200) {
      toast("Passenger count must be between 1 and 200.", "warning");
      return;
    }
    try {
      setLoading(true);
      const res = await window.AeroAPI.getRecommendations({
        flight_number: target,
        passenger_count: Number(passengerCount),
        preferred_airline: preferredAirline || null,
        max_delay_tolerance: Number(maxDelay),
        prioritize_early_arrival: true,
        weights,
      });
      setResult(res);
    } catch (err) {
      toast(err.message, "error");
    } finally {
      setLoading(false);
    }
  }, [selectedFlight, passengerCount, preferredAirline, maxDelay, weights, toast]);

  React.useEffect(() => {
    if (flights.length > 0 && selectedFlight) {
      runEngine(selectedFlight);
    }
  }, [flights.length]);

  const disruptedFlights = flights.filter((f) => f.status === "Cancelled" || f.status === "Delayed");
  const otherFlights = flights.filter((f) => f.status !== "Cancelled" && f.status !== "Delayed");

  const weightSum = Object.values(weights).reduce((a, b) => a + b, 0);

  const resetWeights = () => {
    setWeights({
      destination_match: 0.30,
      seat_availability: 0.22,
      departure_time_suitability: 0.20,
      passenger_inconvenience: 0.15,
      expected_delay: 0.13,
    });
  };

  // Comparison Radar Chart across Top 3
  const radarData = result?.recommendations?.length
    ? {
        labels: ["Destination", "Seats", "Dep. Window", "Low Inconv.", "Low Delay"],
        datasets: result.recommendations.map((r, i) => {
          const colors = [
            { bg: "rgba(14,165,233,0.22)", border: "#0EA5E9" },
            { bg: "rgba(11,31,58,0.16)", border: "#0B1F3A" },
            { bg: "rgba(5,150,105,0.16)", border: "#059669" },
          ][i];
          return {
            label: `#${r.rank} ${r.flight_number} (${r.suitability_score})`,
            data: [
              r.score_breakdown.destination_match,
              r.score_breakdown.seat_availability,
              r.score_breakdown.departure_time_suitability,
              r.score_breakdown.passenger_inconvenience,
              r.score_breakdown.expected_delay,
            ],
            backgroundColor: colors.bg,
            borderColor: colors.border,
            borderWidth: 2,
            pointBackgroundColor: colors.border,
          };
        }),
      }
    : null;

  return (
    <div className="fade-up">
      <div className="page-header">
        <div>
          <h1 className="page-title"><I.Sparkles size={25} color="#0EA5E9" /> AI Flight Recommendation Engine</h1>
          <p className="page-subtitle">Python 5-factor weighted scoring algorithm ranking the top 3 recovery flights with transparent explanations.</p>
        </div>
        <button className="btn btn-outline btn-sm" onClick={() => setShowWeights(!showWeights)}>
          <I.Sliders size={15} /> {showWeights ? "Hide Weights" : "Tune Weights"}
        </button>
      </div>

      <div className="grid grid-sidebar" style={{ alignItems: "start" }}>
        {/* Left Config Panel */}
        <div className="card" style={{ display: "flex", flexDirection: "column", gap: 15 }}>
          <div className="card-title"><I.Sliders size={16} color="#0EA5E9" /> Recovery Parameters</div>

          <div className="form-group">
            <label className="form-label">Affected / Source Flight</label>
            <select
              className="select mono"
              value={selectedFlight}
              onChange={(e) => setSelectedFlight(e.target.value)}
            >
              {disruptedFlights.length > 0 && (
                <optgroup label="Disrupted Flights (Priority)">
                  {disruptedFlights.map((f) => (
                    <option key={f.flight_number} value={f.flight_number}>
                      {f.flight_number} · {f.origin_code}→{f.destination_code} ({f.status})
                    </option>
                  ))}
                </optgroup>
              )}
              {otherFlights.length > 0 && (
                <optgroup label="Other Scheduled Flights">
                  {otherFlights.map((f) => (
                    <option key={f.flight_number} value={f.flight_number}>
                      {f.flight_number} · {f.origin_code}→{f.destination_code} ({f.status})
                    </option>
                  ))}
                </optgroup>
              )}
            </select>
          </div>

          <div className="grid grid-2" style={{ gap: 10 }}>
            <div className="form-group">
              <label className="form-label">Passengers to Rebook</label>
              <input
                type="number" min={1} max={200} className="input"
                value={passengerCount}
                onChange={(e) => setPassengerCount(Math.max(1, Number(e.target.value)))}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Max Delay Tol. (min)</label>
              <input
                type="number" min={0} max={720} className="input"
                value={maxDelay}
                onChange={(e) => setMaxDelay(Math.max(0, Number(e.target.value)))}
              />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Preferred Airline (Optional)</label>
            <select className="select" value={preferredAirline} onChange={(e) => setPreferredAirline(e.target.value)}>
              <option value="">Any Airline</option>
              {[...new Set(flights.map((f) => f.airline))].sort().map((a) => (
                <option key={a} value={a}>{a}</option>
              ))}
            </select>
          </div>

          {showWeights && (
            <div style={{ paddingTop: 10, borderTop: "1px solid var(--border)", display: "flex", flexDirection: "column", gap: 11 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span style={{ fontSize: 12.5, fontWeight: 700, color: "var(--navy-900)" }}>Scoring Weights (Auto-Normalized)</span>
                <button type="button" className="btn btn-outline btn-sm" style={{ padding: "3px 8px", fontSize: 11 }} onClick={resetWeights}>Default</button>
              </div>
              {Object.entries(criteriaLabels).map(([key, label]) => {
                const normPct = weightSum > 0 ? Math.round((weights[key] / weightSum) * 100) : 20;
                return (
                  <div key={key}>
                    <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, marginBottom: 3 }}>
                      <span style={{ color: "var(--text-secondary)", fontWeight: 600 }}>{label}</span>
                      <span className="mono" style={{ color: "var(--sky-600)", fontWeight: 700 }}>{normPct}%</span>
                    </div>
                    <input
                      type="range" min={0} max={1} step={0.05}
                      className="range-slider"
                      value={weights[key]}
                      onChange={(e) => setWeights({ ...weights, [key]: parseFloat(e.target.value) })}
                    />
                  </div>
                );
              })}
            </div>
          )}

          <button className="btn btn-primary" style={{ width: "100%", marginTop: 4 }} onClick={() => runEngine()} disabled={loading}>
            {loading ? <span className="spinner white" /> : <I.Sparkles size={16} />}
            Generate Top-3 Recommendations
          </button>

          {result && (
            <div style={{ background: "var(--bg-subtle)", borderRadius: 10, padding: 12, fontSize: 12, color: "var(--text-secondary)", border: "1px solid var(--border)" }}>
              <div style={{ fontWeight: 700, color: "var(--navy-900)", marginBottom: 4 }}>Evaluation Summary</div>
              <div>Eligible candidates scored: <strong>{result.total_candidates_evaluated}</strong></div>
              <div>Excluded — Cancelled: {result.excluded_summary.cancelled}, Departed: {result.excluded_summary.departed}, Full: {result.excluded_summary.no_seats}, Other Route: {result.excluded_summary.different_route}</div>
            </div>
          )}
        </div>

        {/* Right Results Column */}
        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          {!result && !loading && (
            <div className="card" style={{ padding: 48, textAlign: "center", color: "var(--text-muted)" }}>
              Select a flight and click <strong>Generate Top-3 Recommendations</strong> to execute the scoring algorithm.
            </div>
          )}

          {loading && (
            <div className="card loading-state">
              <span className="spinner" />
              <span>Scoring eligible alternative flights with 5-factor model...</span>
            </div>
          )}

          {result && !loading && (
            <>
              {/* Source Flight Summary */}
              <div className="card" style={{ background: "linear-gradient(135deg, var(--navy-900), var(--navy-800))", color: "#FFFFFF", border: "none" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12 }}>
                  <div>
                    <div style={{ fontSize: 11, color: "#7DD3FC", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.06em" }}>
                      Source Disrupted Flight
                    </div>
                    <div style={{ fontSize: 22, fontWeight: 800, display: "flex", alignItems: "center", gap: 10, marginTop: 2 }}>
                      <span className="mono">{result.source_flight.flight_number}</span>
                      <span style={{ fontSize: 16, fontWeight: 600, color: "#CBD5E1" }}>
                        {result.source_flight.origin_code} → {result.source_flight.destination_code}
                      </span>
                      <span className={`badge ${F.statusBadgeClass(result.source_flight.status)}`}>
                        {result.source_flight.status}
                      </span>
                    </div>
                    <div style={{ fontSize: 12.5, color: "#94A3B8", marginTop: 4 }}>
                      {result.source_flight.airline} · Sched Dep {F.dateTime(result.source_flight.scheduled_departure)} · {result.source_flight.terminal}/{result.source_flight.gate} · Delay {result.source_flight.delay_minutes} min
                    </div>
                  </div>
                  <div style={{ textAlign: "right" }}>
                    <div style={{ fontSize: 11, color: "#94A3B8" }}>Rebooking Group</div>
                    <div style={{ fontSize: 24, fontWeight: 800, color: "#38BDF8" }}>{result.passenger_count} pax</div>
                  </div>
                </div>
                {result.source_flight.disruption_reason && (
                  <div style={{ marginTop: 12, padding: "8px 12px", background: "rgba(255,255,255,0.08)", borderRadius: 8, fontSize: 12.5, color: "#E2E8F0" }}>
                    <strong>Disruption Context:</strong> {result.source_flight.disruption_reason}
                  </div>
                )}
              </div>

              {/* Top 3 Recommendations */}
              {result.recommendations.length === 0 ? (
                <div className="alert alert-warning">
                  <I.Alert size={18} />
                  <span>No eligible alternative flights found on the {result.source_flight.origin_code}→{result.source_flight.destination_code} corridor with open seats. Try adding a flight in Flight Management.</span>
                </div>
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                  {result.recommendations.map((rec) => (
                    <div key={rec.flight_number} className={`rec-card ${rec.rank === 1 ? "rank-1" : ""}`}>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 16, flexWrap: "wrap", marginBottom: 14 }}>
                        <div style={{ flex: 1, minWidth: 240 }}>
                          <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap", marginBottom: 6 }}>
                            <span
                              className="rec-rank-badge"
                              style={{
                                background: rec.rank === 1 ? "var(--sky-500)" : rec.rank === 2 ? "var(--navy-800)" : "#E2E8F0",
                                color: rec.rank <= 2 ? "#FFFFFF" : "var(--navy-900)",
                              }}
                            >
                              <I.Award size={12} /> Rank #{rec.rank} · {rec.match_tier}
                            </span>
                            <span className={`badge ${F.statusBadgeClass(rec.status)}`}>{rec.status}</span>
                            {rec.can_fit_all_passengers
                              ? <span className="badge badge-success">Fits all {result.passenger_count} pax</span>
                              : <span className="badge badge-warning">Partial ({rec.available_seats}/{result.passenger_count} seats)</span>}
                          </div>

                          <div style={{ fontSize: 20, fontWeight: 800, color: "var(--navy-900)", display: "flex", alignItems: "center", gap: 8 }}>
                            <span className="mono">{rec.flight_number}</span>
                            <span style={{ fontSize: 15, fontWeight: 600, color: "var(--text-secondary)" }}>· {rec.airline}</span>
                          </div>
                          <div style={{ fontSize: 13, color: "var(--text-secondary)", marginTop: 3 }}>
                            {rec.origin_code} → {rec.destination_code} · Dep <strong>{F.time(rec.estimated_departure)}</strong> ({rec.departure_gap_minutes >= 0 ? `+${rec.departure_gap_minutes}` : rec.departure_gap_minutes}m vs orig) · Arr <strong>{F.time(rec.estimated_arrival)}</strong> · {rec.terminal}/{rec.gate} · <strong>{rec.available_seats}</strong> seats open
                          </div>
                        </div>

                        <div className="rec-score-ring">
                          <span className="rec-score-num">{rec.suitability_score}</span>
                          <span className="rec-score-sub">/ 100</span>
                        </div>
                      </div>

                      {/* Explanation Box */}
                      <div style={{ background: "var(--sky-50)", border: "1px solid #BAE6FD", borderRadius: 10, padding: "10px 14px", fontSize: 13, color: "#0C4A6E", marginBottom: 14 }}>
                        <strong>Why AI Recommended This:</strong> {rec.explanation}
                      </div>

                      {/* 5 Factor Breakdown */}
                      <div className="grid grid-5" style={{ gap: 10 }}>
                        {Object.entries(criteriaLabels).map(([key, label]) => {
                          const score = rec.score_breakdown[key];
                          const fillCls = score >= 85 ? "success" : score >= 65 ? "" : "warning";
                          return (
                            <div key={key} style={{ background: "var(--bg-subtle)", padding: "9px 10px", borderRadius: 9, border: "1px solid var(--border)" }} title={rec.criteria_notes[key]}>
                              <div style={{ fontSize: 10.5, fontWeight: 700, color: "var(--text-muted)", marginBottom: 4 }}>{label}</div>
                              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 4 }}>
                                <span style={{ fontSize: 15, fontWeight: 800, color: "var(--navy-900)" }} className="tabular">{score}</span>
                                <span style={{ fontSize: 10, color: "var(--sky-600)", fontWeight: 700 }}>
                                  +{rec.weighted_contributions[key]} pts
                                </span>
                              </div>
                              <div className="progress-track" style={{ height: 5 }}>
                                <div className={`progress-fill ${fillCls}`} style={{ width: `${score}%` }} />
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Multi-Factor Radar Comparison */}
              {radarData && (
                <div className="card">
                  <div className="card-header">
                    <div>
                      <div className="card-title"><I.Activity size={17} color="#0EA5E9" /> Multi-Criteria Comparison (Top 3)</div>
                      <div className="card-desc">Visual comparison across all 5 normalized scoring dimensions (0–100)</div>
                    </div>
                  </div>
                  <window.AeroChart
                    type="radar"
                    heightClass="tall"
                    data={radarData}
                    options={{
                      scales: {
                        r: {
                          min: 0, max: 100,
                          ticks: { stepSize: 20, backdropColor: "transparent" },
                          grid: { color: "#E2E8F0" },
                        },
                      },
                      plugins: { legend: { position: "bottom" } },
                    }}
                  />
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
