// Page 6: 5-Agent Multi-Agent AI System
window.AgentsPage = function AgentsPage({ toast }) {
  const I = window.AeroIcons;
  const F = window.AeroFormat;
  const [agents, setAgents] = React.useState([]);
  const [logs, setLogs] = React.useState([]);
  const [loading, setLoading] = React.useState(true);
  const [runningPipeline, setRunningPipeline] = React.useState(false);
  const [runningKey, setRunningKey] = React.useState(null);
  const [focusFlight, setFocusFlight] = React.useState("AI-805");
  const [lastPipeline, setLastPipeline] = React.useState(null);

  const loadAgents = React.useCallback(async () => {
    try {
      const res = await window.AeroAPI.getAgents();
      setAgents(res.agents);
      setLogs(res.logs);
    } catch (err) {
      toast(err.message, "error");
    } finally {
      setLoading(false);
    }
  }, [toast]);

  React.useEffect(() => {
    loadAgents();
  }, [loadAgents]);

  const agentIcon = (key) => {
    if (key === "flight_monitoring") return <I.Radar size={21} />;
    if (key === "weather_analysis") return <I.CloudRain size={21} />;
    if (key === "passenger_management") return <I.Users size={21} />;
    if (key === "recommendation") return <I.Sparkles size={21} />;
    return <I.Shield size={21} />;
  };

  const handleRunPipeline = async () => {
    try {
      setRunningPipeline(true);
      const res = await window.AeroAPI.runAgents({ focus_flight: focusFlight.trim().toUpperCase() || null });
      setLastPipeline(res.result);
      toast("All 5 AI agents completed coordinated recovery cycle.", "success");
      loadAgents();
    } catch (err) {
      toast(err.message, "error");
    } finally {
      setRunningPipeline(false);
    }
  };

  const handleRunSingle = async (agentKey) => {
    try {
      setRunningKey(agentKey);
      const res = await window.AeroAPI.runAgents({ agent_key: agentKey, focus_flight: focusFlight.trim().toUpperCase() || null });
      toast(`${res.result.agent_name} executed successfully.`, "success");
      setLastPipeline({
        pipeline_status: "Single Agent Run",
        focus_flight: focusFlight || "All",
        executed_at: res.result.timestamp,
        agents_executed: 1,
        steps: [res.result],
      });
      loadAgents();
    } catch (err) {
      toast(err.message, "error");
    } finally {
      setRunningKey(null);
    }
  };

  if (loading) {
    return <div className="loading-state"><span className="spinner" /><span>Initializing Multi-Agent AI System...</span></div>;
  }

  return (
    <div className="fade-up">
      <div className="page-header">
        <div>
          <h1 className="page-title"><I.Cpu size={25} color="#0EA5E9" /> Multi-Agent AI System</h1>
          <p className="page-subtitle">Five specialized logical agents collaborating over live SQLite airport data to detect, analyze, and recover from disruptions.</p>
        </div>
        <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
          <input
            className="input mono"
            style={{ width: 135, padding: "7px 10px", fontSize: 12.5 }}
            placeholder="Focus flight"
            value={focusFlight}
            onChange={(e) => setFocusFlight(e.target.value.toUpperCase())}
            title="Optional focus flight number (e.g., AI-805)"
          />
          <button className="btn btn-primary" onClick={handleRunPipeline} disabled={runningPipeline}>
            {runningPipeline ? <span className="spinner white" /> : <I.Play size={15} />}
            Run Full 5-Agent Pipeline
          </button>
        </div>
      </div>

      {/* Coordination Architecture Banner */}
      <div className="card" style={{ background: "var(--navy-900)", color: "#FFFFFF", border: "none", marginBottom: 20 }}>
        <div style={{ fontSize: 11.5, color: "#7DD3FC", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: 10 }}>
          Orchestration Pipeline (Sequential Message Passing)
        </div>
        <div className="pipeline-flow">
          {agents.map((a, i) => (
            <React.Fragment key={a.agent_key}>
              <div className="pipeline-node">
                <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 6, marginBottom: 4 }}>
                  <span className="pulse-dot sky" />
                  <span className="mono" style={{ fontSize: 10.5, color: "#7DD3FC" }}>0{i + 1}</span>
                </div>
                <div style={{ fontWeight: 700, fontSize: 13 }}>{a.name.replace(" Agent", "")}</div>
                <div style={{ fontSize: 11, color: "#94A3B8", marginTop: 2 }}>{a.status} · {a.avg_latency_ms}ms</div>
              </div>
              {i < agents.length - 1 && <span className="pipeline-arrow">→</span>}
            </React.Fragment>
          ))}
        </div>
      </div>

      {/* 5 Agent Cards */}
      <div className="grid grid-3" style={{ marginBottom: 22 }}>
        {agents.map((a) => (
          <div key={a.agent_key} className="agent-card">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 10 }}>
              <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
                <div className="agent-icon-box">{agentIcon(a.agent_key)}</div>
                <div>
                  <h3 style={{ fontSize: 15.5, fontWeight: 800, color: "var(--navy-900)" }}>{a.name}</h3>
                  <div style={{ fontSize: 12, color: "var(--text-muted)" }}>{a.role}</div>
                </div>
              </div>
              <span className={`badge ${F.statusBadgeClass(a.status)}`}>
                <span className="badge-dot" />
                {a.status}
              </span>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8, background: "var(--bg-subtle)", padding: "10px 12px", borderRadius: 10, border: "1px solid var(--border)", textAlign: "center" }}>
              <div>
                <div style={{ fontSize: 10.5, color: "var(--text-muted)", fontWeight: 600 }}>HEALTH</div>
                <div style={{ fontSize: 16, fontWeight: 800, color: "var(--success)" }} className="tabular">{a.health_score}%</div>
              </div>
              <div>
                <div style={{ fontSize: 10.5, color: "var(--text-muted)", fontWeight: 600 }}>TASKS</div>
                <div style={{ fontSize: 16, fontWeight: 800, color: "var(--navy-900)" }} className="tabular">{a.tasks_completed}</div>
              </div>
              <div>
                <div style={{ fontSize: 10.5, color: "var(--text-muted)", fontWeight: 600 }}>LATENCY</div>
                <div style={{ fontSize: 16, fontWeight: 800, color: "var(--sky-600)" }} className="tabular">{a.avg_latency_ms}ms</div>
              </div>
            </div>

            <div>
              <div style={{ fontSize: 11, fontWeight: 700, color: "var(--text-muted)", textTransform: "uppercase", marginBottom: 5 }}>Responsibilities</div>
              <ul style={{ paddingLeft: 17, fontSize: 12.6, color: "var(--text-secondary)", display: "flex", flexDirection: "column", gap: 4 }}>
                {a.responsibilities.map((r, idx) => <li key={idx}>{r}</li>)}
              </ul>
            </div>

            <div style={{ display: "flex", flexWrap: "wrap", gap: 5 }}>
              {a.capabilities.map((c) => (
                <span key={c} className="badge badge-sky" style={{ fontSize: 10.5 }}>{c}</span>
              ))}
            </div>

            <div style={{ background: "#F8FAFC", border: "1px solid var(--border)", borderRadius: 8, padding: "8px 10px", fontSize: 12, color: "var(--navy-900)", marginTop: "auto" }}>
              <strong>Last Action:</strong> {a.last_action}
              <div style={{ fontSize: 10.5, color: "var(--text-muted)", marginTop: 2 }}>Updated {F.dateTime(a.last_updated)}</div>
            </div>

            <button
              className="btn btn-outline btn-sm"
              style={{ width: "100%" }}
              onClick={() => handleRunSingle(a.agent_key)}
              disabled={runningKey === a.agent_key || runningPipeline}
            >
              {runningKey === a.agent_key ? <span className="spinner" /> : <I.Play size={13} />}
              Execute Agent Scan
            </button>
          </div>
        ))}
      </div>

      {/* Latest Pipeline Execution Trace */}
      {lastPipeline && (
        <div className="card" style={{ marginBottom: 22, borderColor: "var(--sky-500)" }}>
          <div className="card-header">
            <div>
              <div className="card-title"><I.CheckCircle size={18} color="#059669" /> Latest Execution Trace — {lastPipeline.pipeline_status}</div>
              <div className="card-desc">Focus Flight: {lastPipeline.focus_flight || "All Corridors"} · Executed {F.dateTime(lastPipeline.executed_at)}</div>
            </div>
            <span className="badge badge-success">{lastPipeline.agents_executed} Agent(s) Completed</span>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            {lastPipeline.steps.map((step) => (
              <div key={step.agent_key} style={{ padding: "12px 14px", background: "var(--bg-subtle)", borderRadius: 10, border: "1px solid var(--border)" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 4 }}>
                  <strong style={{ color: "var(--navy-900)", fontSize: 14 }}>{step.agent_name}</strong>
                  <span className="mono" style={{ fontSize: 11, color: "var(--text-muted)" }}>{F.time(step.timestamp)}</span>
                </div>
                <div style={{ fontSize: 13, color: "var(--sky-600)", fontWeight: 600, marginBottom: 6 }}>{step.summary}</div>
                {step.findings?.action_plan && (
                  <div className="grid grid-3" style={{ gap: 10, marginTop: 8 }}>
                    {step.findings.action_plan.map((tier) => (
                      <div key={tier.phase} style={{ background: "#FFFFFF", border: "1px solid var(--border)", borderRadius: 8, padding: 10 }}>
                        <div style={{ fontWeight: 700, fontSize: 12, color: "var(--navy-900)", marginBottom: 4 }}>{tier.phase}</div>
                        <ul style={{ paddingLeft: 15, fontSize: 11.5, color: "var(--text-secondary)", display: "flex", flexDirection: "column", gap: 3 }}>
                          {tier.actions.map((act, i) => <li key={i}>{act}</li>)}
                        </ul>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Agent Communication & Audit Log */}
      <div className="card" style={{ padding: 0, overflow: "hidden" }}>
        <div style={{ padding: "16px 20px", borderBottom: "1px solid var(--border)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div className="card-title"><I.Activity size={17} color="#0EA5E9" /> Multi-Agent Activity Log</div>
          <button className="btn btn-outline btn-sm" onClick={loadAgents}><I.Refresh size={13} /> Refresh Logs</button>
        </div>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Timestamp</th>
                <th>Agent</th>
                <th>Level</th>
                <th>Flight</th>
                <th>Message</th>
              </tr>
            </thead>
            <tbody>
              {logs.map((log) => (
                <tr key={log.id}>
                  <td className="mono" style={{ fontSize: 12, color: "var(--text-muted)", whiteSpace: "nowrap" }}>{F.dateTime(log.timestamp)}</td>
                  <td style={{ fontWeight: 600, whiteSpace: "nowrap" }}>{log.agent_key.replace(/_/g, " ")}</td>
                  <td>
                    <span className={`badge ${log.level === "ALERT" ? "badge-danger" : log.level === "WARNING" ? "badge-warning" : log.level === "SUCCESS" ? "badge-success" : "badge-sky"}`}>
                      {log.level}
                    </span>
                  </td>
                  <td className="mono" style={{ fontWeight: 600 }}>{log.related_flight || "—"}</td>
                  <td style={{ fontSize: 13, color: "var(--text-secondary)" }}>{log.message}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
