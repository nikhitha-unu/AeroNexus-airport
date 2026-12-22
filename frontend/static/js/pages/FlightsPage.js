// Page 3: Flight Management (Search, Filter, Add Flight, Update Status)
window.FlightsPage = function FlightsPage({ onNavigate, toast }) {
  const I = window.AeroIcons;
  const F = window.AeroFormat;
  const [flights, setFlights] = React.useState([]);
  const [filtersMeta, setFiltersMeta] = React.useState({ airlines: [], destinations: [], terminals: [] });
  const [loading, setLoading] = React.useState(true);
  const [search, setSearch] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState("All");
  const [airlineFilter, setAirlineFilter] = React.useState("All");
  const [destFilter, setDestFilter] = React.useState("All");
  const [terminalFilter, setTerminalFilter] = React.useState("All");

  const [editingFlight, setEditingFlight] = React.useState(null);
  const [editForm, setEditForm] = React.useState({ status: "On Time", delay_minutes: 0, available_seats: 0, gate: "", disruption_reason: "" });
  const [showAddModal, setShowAddModal] = React.useState(false);
  const [addForm, setAddForm] = React.useState({
    flight_number: "", airline: "IndiGo", aircraft: "Airbus A320neo",
    origin_code: "DEL", origin_city: "New Delhi", destination_code: "BOM", destination_city: "Mumbai",
    scheduled_departure: new Date(Date.now() + 2 * 3600000).toISOString().slice(0, 16),
    scheduled_arrival: new Date(Date.now() + 4.25 * 3600000).toISOString().slice(0, 16),
    total_seats: 186, available_seats: 48, gate: "B08", terminal: "T2", status: "On Time", delay_minutes: 0,
  });
  const [formErrors, setFormErrors] = React.useState({});

  const loadFlights = React.useCallback(async () => {
    try {
      setLoading(true);
      const res = await window.AeroAPI.getFlights({
        search, status: statusFilter, airline: airlineFilter, destination: destFilter, terminal: terminalFilter,
      });
      setFlights(res.flights);
      setFiltersMeta(res.filters);
    } catch (err) {
      toast(err.message, "error");
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, airlineFilter, destFilter, terminalFilter, toast]);

  React.useEffect(() => {
    const t = setTimeout(loadFlights, 180);
    return () => clearTimeout(t);
  }, [loadFlights]);

  const openEdit = (f) => {
    setEditingFlight(f);
    setEditForm({
      status: f.status,
      delay_minutes: f.delay_minutes,
      available_seats: f.available_seats,
      gate: f.gate,
      disruption_reason: f.disruption_reason || "",
    });
    setFormErrors({});
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    const errs = {};
    if (editForm.delay_minutes < 0 || editForm.delay_minutes > 1440) errs.delay_minutes = "Enter 0–1440 minutes.";
    if (editForm.available_seats < 0 || editForm.available_seats > editingFlight.total_seats) errs.available_seats = `Must be 0–${editingFlight.total_seats}.`;
    if (!editForm.gate.trim()) errs.gate = "Gate is required.";
    if (Object.keys(errs).length) { setFormErrors(errs); return; }

    try {
      const res = await window.AeroAPI.updateFlight(editingFlight.flight_number, {
        status: editForm.status,
        delay_minutes: Number(editForm.delay_minutes),
        available_seats: Number(editForm.available_seats),
        gate: editForm.gate.trim().toUpperCase(),
        disruption_reason: editForm.disruption_reason.trim() || null,
      });
      toast(res.message, "success");
      setEditingFlight(null);
      loadFlights();
    } catch (err) {
      toast(err.message, "error");
    }
  };

  const handleCreateFlight = async (e) => {
    e.preventDefault();
    const errs = {};
    if (!/^[A-Z0-9]{2,3}-\d{2,5}$/i.test(addForm.flight_number.trim())) {
      errs.flight_number = "Use format like 6E-2405 or AI-902.";
    }
    if (Number(addForm.available_seats) > Number(addForm.total_seats)) {
      errs.available_seats = "Available seats cannot exceed total seats.";
    }
    if (addForm.origin_code.trim().length !== 3 || addForm.destination_code.trim().length !== 3) {
      errs.destination_code = "Use 3-letter IATA airport codes.";
    }
    if (Object.keys(errs).length) { setFormErrors(errs); return; }

    try {
      const res = await window.AeroAPI.createFlight({
        ...addForm,
        total_seats: Number(addForm.total_seats),
        available_seats: Number(addForm.available_seats),
        delay_minutes: Number(addForm.delay_minutes),
      });
      toast(res.message, "success");
      setShowAddModal(false);
      setAddForm((prev) => ({ ...prev, flight_number: "" }));
      loadFlights();
    } catch (err) {
      toast(err.message, "error");
    }
  };

  const clearFilters = () => {
    setSearch(""); setStatusFilter("All"); setAirlineFilter("All"); setDestFilter("All"); setTerminalFilter("All");
  };

  return (
    <div className="fade-up">
      <div className="page-header">
        <div>
          <h1 className="page-title"><I.Plane size={25} color="#0EA5E9" /> Flight Management</h1>
          <p className="page-subtitle">Search, filter, update operational status, or add flights in the simulated airport schedule.</p>
        </div>
        <div style={{ display: "flex", gap: 10 }}>
          <button className="btn btn-outline btn-sm" onClick={clearFilters}>Reset Filters</button>
          <button className="btn btn-primary btn-sm" onClick={() => { setFormErrors({}); setShowAddModal(true); }}>
            <I.Plus size={15} /> Add Flight
          </button>
        </div>
      </div>

      {/* Search & Filter Toolbar */}
      <div className="toolbar">
        <div className="search-box">
          <I.Search size={16} />
          <input
            className="input"
            placeholder="Search flight #, airline, city, IATA code, gate..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <select className="select" style={{ width: 150 }} value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="All">All Statuses</option>
          {["On Time", "Boarding", "Departed", "Delayed", "Cancelled"].map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
        <select className="select" style={{ width: 170 }} value={airlineFilter} onChange={(e) => setAirlineFilter(e.target.value)}>
          <option value="All">All Airlines</option>
          {filtersMeta.airlines.map((a) => <option key={a} value={a}>{a}</option>)}
        </select>
        <select className="select" style={{ width: 175 }} value={destFilter} onChange={(e) => setDestFilter(e.target.value)}>
          <option value="All">All Destinations</option>
          {filtersMeta.destinations.map(([code, city]) => <option key={code} value={code}>{code} — {city}</option>)}
        </select>
        <select className="select" style={{ width: 135 }} value={terminalFilter} onChange={(e) => setTerminalFilter(e.target.value)}>
          <option value="All">All Terminals</option>
          {filtersMeta.terminals.map((t) => <option key={t} value={t}>Terminal {t}</option>)}
        </select>
      </div>

      {/* Flights Table */}
      <div className="card" style={{ padding: 0, overflow: "hidden" }}>
        <div style={{ padding: "14px 18px", borderBottom: "1px solid var(--border)", display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 13 }}>
          <span>Showing <strong>{flights.length}</strong> simulated flight record(s)</span>
          <span className="sim-pill" style={{ background: "var(--sky-50)", color: "var(--sky-600)", borderColor: "#BAE6FD" }}>SQLite Live Query</span>
        </div>
        <div className="table-wrap">
          {loading ? (
            <div className="loading-state"><span className="spinner" /><span>Fetching flights...</span></div>
          ) : flights.length === 0 ? (
            <div style={{ padding: 48, textAlign: "center", color: "var(--text-muted)" }}>
              No flights match your current search/filter criteria.
            </div>
          ) : (
            <table className="data-table">
              <thead>
                <tr>
                  <th>Flight #</th>
                  <th>Airline & Aircraft</th>
                  <th>Route</th>
                  <th>Departure</th>
                  <th>Arrival</th>
                  <th>Gate</th>
                  <th>Available Seats</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {flights.map((f) => {
                  const pct = Math.round((f.available_seats / Math.max(f.total_seats, 1)) * 100);
                  return (
                    <tr key={f.flight_number}>
                      <td>
                        <div className="mono" style={{ fontWeight: 700, color: "var(--navy-900)" }}>{f.flight_number}</div>
                        <div style={{ fontSize: 11, color: "var(--text-muted)" }}>{f.fare_tier}</div>
                      </td>
                      <td>
                        <div style={{ fontWeight: 600 }}>{f.airline}</div>
                        <div style={{ fontSize: 11.5, color: "var(--text-muted)" }}>{f.aircraft}</div>
                      </td>
                      <td>
                        <div style={{ fontWeight: 700, display: "flex", alignItems: "center", gap: 5 }}>
                          <span className="mono">{f.origin_code}</span>
                          <span style={{ color: "var(--sky-500)" }}>→</span>
                          <span className="mono">{f.destination_code}</span>
                        </div>
                        <div style={{ fontSize: 11.5, color: "var(--text-muted)" }}>{f.origin_city} to {f.destination_city}</div>
                      </td>
                      <td className="tabular">
                        <div style={{ fontWeight: 600 }}>{F.time(f.estimated_departure)}</div>
                        {f.delay_minutes > 0 ? (
                          <div style={{ fontSize: 11, color: "var(--warning)" }}>Sched {F.time(f.scheduled_departure)} (+{f.delay_minutes}m)</div>
                        ) : (
                          <div style={{ fontSize: 11, color: "var(--text-muted)" }}>Scheduled</div>
                        )}
                      </td>
                      <td className="tabular">
                        <div style={{ fontWeight: 600 }}>{F.time(f.estimated_arrival)}</div>
                        <div style={{ fontSize: 11, color: "var(--text-muted)" }}>{f.scheduled_arrival.slice(5, 10)}</div>
                      </td>
                      <td>
                        <span className="badge badge-slate mono">{f.terminal} / {f.gate}</span>
                      </td>
                      <td style={{ minWidth: 130 }}>
                        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>
                          <span>{f.available_seats}</span>
                          <span style={{ color: "var(--text-muted)", fontWeight: 400 }}>/ {f.total_seats}</span>
                        </div>
                        <div className="progress-track" style={{ height: 6 }}>
                          <div
                            className={`progress-fill ${f.available_seats === 0 ? "danger" : pct < 15 ? "warning" : "success"}`}
                            style={{ width: `${Math.max(4, pct)}%` }}
                          />
                        </div>
                      </td>
                      <td>
                        <span className={`badge ${F.statusBadgeClass(f.status)}`}>
                          <span className="badge-dot" />
                          {f.status}
                        </span>
                      </td>
                      <td>
                        <div style={{ display: "flex", gap: 6 }}>
                          <button className="btn btn-outline btn-sm" onClick={() => openEdit(f)}>Edit</button>
                          {(f.status === "Delayed" || f.status === "Cancelled") && (
                            <button
                              className="btn btn-primary btn-sm"
                              onClick={() => onNavigate("recommendations", { flight: f.flight_number })}
                            >
                              Find Alt
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Edit Flight Modal */}
      {editingFlight && (
        <div className="modal-backdrop" onClick={() => setEditingFlight(null)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
              <div>
                <h3 style={{ fontSize: 18, fontWeight: 800 }}>Update Flight {editingFlight.flight_number}</h3>
                <p style={{ fontSize: 12.5, color: "var(--text-muted)" }}>
                  {editingFlight.airline} · {editingFlight.origin_code} → {editingFlight.destination_code}
                </p>
              </div>
              <button className="btn btn-outline btn-sm" onClick={() => setEditingFlight(null)}><I.Close size={16} /></button>
            </div>
            <form onSubmit={handleSaveEdit} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              <div className="grid grid-2">
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="select" value={editForm.status} onChange={(e) => setEditForm({ ...editForm, status: e.target.value })}>
                    {["On Time", "Boarding", "Departed", "Delayed", "Cancelled"].map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Gate</label>
                  <input className={`input ${formErrors.gate ? "error" : ""}`} value={editForm.gate} onChange={(e) => setEditForm({ ...editForm, gate: e.target.value })} />
                  {formErrors.gate && <span className="form-error">{formErrors.gate}</span>}
                </div>
              </div>
              <div className="grid grid-2">
                <div className="form-group">
                  <label className="form-label">Delay (minutes)</label>
                  <input type="number" className={`input ${formErrors.delay_minutes ? "error" : ""}`} value={editForm.delay_minutes} onChange={(e) => setEditForm({ ...editForm, delay_minutes: e.target.value })} />
                  {formErrors.delay_minutes && <span className="form-error">{formErrors.delay_minutes}</span>}
                </div>
                <div className="form-group">
                  <label className="form-label">Available Seats (max {editingFlight.total_seats})</label>
                  <input type="number" className={`input ${formErrors.available_seats ? "error" : ""}`} value={editForm.available_seats} onChange={(e) => setEditForm({ ...editForm, available_seats: e.target.value })} />
                  {formErrors.available_seats && <span className="form-error">{formErrors.available_seats}</span>}
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Disruption Reason (optional)</label>
                <textarea rows={2} className="textarea" value={editForm.disruption_reason} onChange={(e) => setEditForm({ ...editForm, disruption_reason: e.target.value })} placeholder="e.g., ATC weather hold or maintenance check..." />
              </div>
              <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 6 }}>
                <button type="button" className="btn btn-outline" onClick={() => setEditingFlight(null)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Save Changes</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Flight Modal */}
      {showAddModal && (
        <div className="modal-backdrop" onClick={() => setShowAddModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
              <div>
                <h3 style={{ fontSize: 18, fontWeight: 800 }}>Add Simulated Flight</h3>
                <p style={{ fontSize: 12.5, color: "var(--text-muted)" }}>Insert a new flight into SQLite to test detection and recommendation ranking.</p>
              </div>
              <button className="btn btn-outline btn-sm" onClick={() => setShowAddModal(false)}><I.Close size={16} /></button>
            </div>
            <form onSubmit={handleCreateFlight} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <div className="grid grid-2">
                <div className="form-group">
                  <label className="form-label">Flight Number *</label>
                  <input className={`input ${formErrors.flight_number ? "error" : ""}`} placeholder="e.g., 6E-2405" value={addForm.flight_number} onChange={(e) => setAddForm({ ...addForm, flight_number: e.target.value })} required />
                  {formErrors.flight_number && <span className="form-error">{formErrors.flight_number}</span>}
                </div>
                <div className="form-group">
                  <label className="form-label">Airline</label>
                  <input className="input" value={addForm.airline} onChange={(e) => setAddForm({ ...addForm, airline: e.target.value })} required />
                </div>
              </div>
              <div className="grid grid-2">
                <div className="form-group">
                  <label className="form-label">Origin Code / City</label>
                  <div style={{ display: "flex", gap: 6 }}>
                    <input className="input mono" style={{ width: 70 }} maxLength={3} value={addForm.origin_code} onChange={(e) => setAddForm({ ...addForm, origin_code: e.target.value.toUpperCase() })} />
                    <input className="input" value={addForm.origin_city} onChange={(e) => setAddForm({ ...addForm, origin_city: e.target.value })} />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Destination Code / City</label>
                  <div style={{ display: "flex", gap: 6 }}>
                    <input className={`input mono ${formErrors.destination_code ? "error" : ""}`} style={{ width: 70 }} maxLength={3} value={addForm.destination_code} onChange={(e) => setAddForm({ ...addForm, destination_code: e.target.value.toUpperCase() })} />
                    <input className="input" value={addForm.destination_city} onChange={(e) => setAddForm({ ...addForm, destination_city: e.target.value })} />
                  </div>
                  {formErrors.destination_code && <span className="form-error">{formErrors.destination_code}</span>}
                </div>
              </div>
              <div className="grid grid-2">
                <div className="form-group">
                  <label className="form-label">Scheduled Departure</label>
                  <input type="datetime-local" className="input" value={addForm.scheduled_departure} onChange={(e) => setAddForm({ ...addForm, scheduled_departure: e.target.value })} required />
                </div>
                <div className="form-group">
                  <label className="form-label">Scheduled Arrival</label>
                  <input type="datetime-local" className="input" value={addForm.scheduled_arrival} onChange={(e) => setAddForm({ ...addForm, scheduled_arrival: e.target.value })} required />
                </div>
              </div>
              <div className="grid grid-3">
                <div className="form-group">
                  <label className="form-label">Total Seats</label>
                  <input type="number" className="input" value={addForm.total_seats} onChange={(e) => setAddForm({ ...addForm, total_seats: e.target.value })} required />
                </div>
                <div className="form-group">
                  <label className="form-label">Available Seats</label>
                  <input type="number" className={`input ${formErrors.available_seats ? "error" : ""}`} value={addForm.available_seats} onChange={(e) => setAddForm({ ...addForm, available_seats: e.target.value })} required />
                  {formErrors.available_seats && <span className="form-error">{formErrors.available_seats}</span>}
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="select" value={addForm.status} onChange={(e) => setAddForm({ ...addForm, status: e.target.value })}>
                    {["On Time", "Boarding", "Delayed", "Cancelled"].map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
              </div>
              <div className="grid grid-2">
                <div className="form-group">
                  <label className="form-label">Terminal</label>
                  <input className="input" value={addForm.terminal} onChange={(e) => setAddForm({ ...addForm, terminal: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Gate</label>
                  <input className="input" value={addForm.gate} onChange={(e) => setAddForm({ ...addForm, gate: e.target.value })} />
                </div>
              </div>
              <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 8 }}>
                <button type="button" className="btn btn-outline" onClick={() => setShowAddModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Add Flight</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
