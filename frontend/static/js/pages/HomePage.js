// Page 1: AeroNexus Home Page
window.HomePage = function HomePage({ onNavigate, stats }) {
  const I = window.AeroIcons;
  const k = stats?.kpis;

  const objectives = [
    {
      icon: I.Radar,
      title: "Real-Time Disruption Detection",
      desc: "Identifies weather hazards, flight delays, cancellations, runway congestion, and technical groundings with automated severity scoring.",
      route: "disruptions",
    },
    {
      icon: I.Sparkles,
      title: "Weighted AI Recommendations",
      desc: "Ranks alternative flights using a transparent 5-factor algorithm: destination match, seats, departure window, inconvenience, and delay.",
      route: "recommendations",
    },
    {
      icon: I.Cpu,
      title: "5-Agent Multi-Agent System",
      desc: "Coordinates Flight Monitoring, Weather Analysis, Passenger Management, Recommendation, and Recovery Coordination agents collaboratively.",
      route: "agents",
    },
    {
      icon: I.Users,
      title: "Generative Passenger Assistance",
      desc: "Lets travellers search any flight number to inspect disruption details, view ranked alternatives, and read empathetic AI recovery messages.",
      route: "passenger",
    },
    {
      icon: I.Dashboard,
      title: "Executive Ops Dashboard",
      desc: "Delivers unified KPI tracking, hub operational status, and interactive Chart.js visualizations powered by live SQLite queries.",
      route: "dashboard",
    },
    {
      icon: I.BarChart,
      title: "Analytics & Audit Reports",
      desc: "Summarizes airline OTP, delay buckets, cancellation rates, corridor impacts, and logged AI recommendation histories for academic review.",
      route: "reports",
    },
  ];

  const techStack = [
    { name: "React.js 18", role: "Interactive SPA UI" },
    { name: "Chart.js 4", role: "Operational Analytics" },
    { name: "FastAPI (Python)", role: "REST API & Engines" },
    { name: "SQLite", role: "Relational Data Store" },
    { name: "Multi-Agent AI", role: "5-Agent Orchestration" },
    { name: "Optional GenAI API", role: "Gemini / OpenAI + Fallback" },
  ];

  return (
    <div className="fade-up">
      {/* Hero Section */}
      <section className="hero">
        <div className="hero-grid-bg" />
        <div className="hero-inner">
          <div>
            <div className="hero-badge">
              <span className="pulse-dot sky" />
              <span>BTech Academic Capstone · Simulated Hub: DEL</span>
            </div>
            <h1 className="hero-title">
              Aero<span className="accent">Nexus</span>
              <br />
              Intelligent Airport Disruption Management & Recovery
            </h1>
            <p className="hero-desc">
              A next-generation aviation operations platform powered by <strong>Generative AI</strong>,
              a <strong>5-Agent Multi-Agent System</strong>, and a <strong>transparent weighted recommendation engine</strong> to
              detect disruptions, minimize passenger impact, and orchestrate faster flight recovery.
            </p>
            <div className="hero-actions">
              <button className="btn btn-primary btn-lg" onClick={() => onNavigate("dashboard")}>
                Get Started <I.ArrowRight size={18} />
              </button>
              <button className="btn btn-ghost-light btn-lg" onClick={() => onNavigate("recommendations")}>
                <I.Sparkles size={17} /> Try AI Recommender
              </button>
              <button className="btn btn-ghost-light btn-lg" onClick={() => onNavigate("passenger")}>
                <I.Search size={17} /> Track Flight Status
              </button>
            </div>
            <div className="hero-stats">
              <div>
                <div className="hero-stat-num">{k ? k.total_flights : 37}</div>
                <div className="hero-stat-label">Simulated Flights</div>
              </div>
              <div>
                <div className="hero-stat-num">5</div>
                <div className="hero-stat-label">AI Agents Active</div>
              </div>
              <div>
                <div className="hero-stat-num">5-Factor</div>
                <div className="hero-stat-label">Weighted Scoring</div>
              </div>
              <div>
                <div className="hero-stat-num">{k ? k.active_disruptions : 6}</div>
                <div className="hero-stat-label">Active Disruptions</div>
              </div>
            </div>
          </div>

          {/* Live-style Radar Snapshot Card */}
          <div className="hero-visual-card">
            <div className="radar-panel-header">
              <div style={{ display: "flex", alignItems: "center", gap: 8, color: "#E2E8F0", fontWeight: 700 }}>
                <I.Radar size={16} />
                <span>DEL HUB OPERATIONS SNAPSHOT</span>
              </div>
              <span className="sim-pill">Simulated</span>
            </div>

            <div style={{ marginBottom: 14, display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 10 }}>
              <div style={{ background: "rgba(5,150,105,0.16)", border: "1px solid rgba(52,211,153,0.3)", borderRadius: 10, padding: "10px 12px" }}>
                <div style={{ fontSize: 10.5, color: "#A7F3D0", fontWeight: 600 }}>ON TIME</div>
                <div style={{ fontSize: 22, fontWeight: 800, color: "#FFFFFF" }} className="tabular">{k ? k.on_time_flights : 26}</div>
              </div>
              <div style={{ background: "rgba(217,119,6,0.16)", border: "1px solid rgba(251,191,36,0.3)", borderRadius: 10, padding: "10px 12px" }}>
                <div style={{ fontSize: 10.5, color: "#FDE68A", fontWeight: 600 }}>DELAYED</div>
                <div style={{ fontSize: 22, fontWeight: 800, color: "#FFFFFF" }} className="tabular">{k ? k.delayed_flights : 9}</div>
              </div>
              <div style={{ background: "rgba(220,38,38,0.18)", border: "1px solid rgba(248,113,113,0.35)", borderRadius: 10, padding: "10px 12px" }}>
                <div style={{ fontSize: 10.5, color: "#FECACA", fontWeight: 600 }}>CANCELLED</div>
                <div style={{ fontSize: 22, fontWeight: 800, color: "#FFFFFF" }} className="tabular">{k ? k.cancelled_flights : 2}</div>
              </div>
            </div>

            <div style={{ fontSize: 11, color: "#94A3B8", textTransform: "uppercase", letterSpacing: "0.06em", fontWeight: 700, marginBottom: 8 }}>
              Priority Recovery Queue
            </div>

            {[
              { code: "AI-805", route: "DEL → BOM", status: "Cancelled", note: "Thunderstorm · Rebook via 6E-2101", color: "#F87171" },
              { code: "SG-8723", route: "DEL → HYD", status: "Cancelled", note: "Avionics fault · Rebook via 6E-6214", color: "#F87171" },
              { code: "6E-5018", route: "DEL → BLR", status: "Delayed +110m", note: "Hydraulic check · Alt: AI-506", color: "#FBBF24" },
              { code: "6E-2045", route: "DEL → CCU", status: "Delayed +75m", note: "Dense fog LVP · Alt: AI-401", color: "#FBBF24" },
            ].map((item) => (
              <div className="mini-flight-row" key={item.code}>
                <div>
                  <div style={{ color: "#FFFFFF", fontWeight: 700 }}>
                    <span className="mono">{item.code}</span>{" "}
                    <span style={{ color: "#7DD3FC", fontWeight: 500, marginLeft: 4 }}>{item.route}</span>
                  </div>
                  <div style={{ color: "#94A3B8", fontSize: 11.5 }}>{item.note}</div>
                </div>
                <span style={{ fontSize: 11, fontWeight: 700, color: item.color, whiteSpace: "nowrap" }}>
                  {item.status}
                </span>
              </div>
            ))}

            <button
              className="btn btn-primary"
              style={{ width: "100%", marginTop: 10 }}
              onClick={() => onNavigate("agents")}
            >
              <I.Cpu size={15} /> Launch 5-Agent Recovery Pipeline
            </button>
          </div>
        </div>
      </section>

      {/* Project Objectives */}
      <section className="home-section">
        <div style={{ textAlign: "center", maxWidth: 680, margin: "0 auto 38px" }}>
          <span className="badge badge-sky" style={{ marginBottom: 10 }}>
            <I.Shield size={13} /> Platform Architecture & Objectives
          </span>
          <h2 style={{ fontSize: 30, fontWeight: 800, color: "var(--navy-900)", letterSpacing: "-0.025em", marginBottom: 10 }}>
            Six Integrated Modules for End-to-End Recovery
          </h2>
          <p style={{ color: "var(--text-secondary)", fontSize: 15 }}>
            Every module connects live to the FastAPI + SQLite backend with real filtering, validation, weighted scoring, and multi-agent execution.
          </p>
        </div>

        <div className="grid grid-3">
          {objectives.map((obj) => {
            const IconComp = obj.icon;
            return (
              <div
                key={obj.title}
                className="card card-hover"
                style={{ cursor: "pointer", display: "flex", flexDirection: "column", gap: 12 }}
                onClick={() => onNavigate(obj.route)}
              >
                <div style={{
                  width: 46, height: 46, borderRadius: 12,
                  background: "linear-gradient(135deg, var(--sky-50), var(--sky-100))",
                  color: "var(--sky-600)", display: "flex", alignItems: "center", justifyContent: "center",
                }}>
                  <IconComp size={22} />
                </div>
                <h3 style={{ fontSize: 16.5, fontWeight: 700, color: "var(--navy-900)" }}>{obj.title}</h3>
                <p style={{ fontSize: 13.5, color: "var(--text-secondary)", flex: 1 }}>{obj.desc}</p>
                <div style={{ fontSize: 12.5, fontWeight: 700, color: "var(--sky-600)", display: "flex", alignItems: "center", gap: 5 }}>
                  Open Module <I.ArrowRight size={14} />
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Multi-Agent Flow Banner */}
      <section style={{ background: "var(--navy-900)", color: "#FFFFFF", padding: "48px 20px" }}>
        <div style={{ maxWidth: 1360, margin: "0 auto" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", flexWrap: "wrap", gap: 16, marginBottom: 24 }}>
            <div>
              <div style={{ fontSize: 12, color: "#7DD3FC", fontWeight: 700, letterSpacing: "0.08em", textTransform: "uppercase", marginBottom: 6 }}>
                Multi-Agent Coordination Flow
              </div>
              <h2 style={{ fontSize: 24, fontWeight: 800 }}>How AeroNexus Resolves Disruptions</h2>
            </div>
            <button className="btn btn-ghost-light" onClick={() => onNavigate("agents")}>
              Inspect All 5 Agents <I.ArrowRight size={15} />
            </button>
          </div>
          <div className="pipeline-flow">
            {[
              { step: "01", name: "Flight Monitoring", sub: "Schedule & delay detection" },
              { step: "02", name: "Weather Analysis", sub: "METAR risk correlation" },
              { step: "03", name: "Passenger Mgmt", sub: "Impact & seat gap audit" },
              { step: "04", name: "Recommendation", sub: "5-factor top-3 scoring" },
              { step: "05", name: "Recovery Coord.", sub: "Phased action plan" },
            ].map((node, i, arr) => (
              <React.Fragment key={node.step}>
                <div className="pipeline-node">
                  <div className="mono" style={{ fontSize: 11, color: "#38BDF8", fontWeight: 700 }}>AGENT {node.step}</div>
                  <div style={{ fontWeight: 700, fontSize: 14, marginTop: 4 }}>{node.name}</div>
                  <div style={{ fontSize: 11.5, color: "#94A3B8", marginTop: 2 }}>{node.sub}</div>
                </div>
                {i < arr.length - 1 && <span className="pipeline-arrow">→</span>}
              </React.Fragment>
            ))}
          </div>
        </div>
      </section>

      {/* Tech Stack Strip */}
      <section className="home-section" style={{ paddingTop: 42, paddingBottom: 42 }}>
        <div className="card" style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 12 }}>
            <div>
              <h3 style={{ fontSize: 17, fontWeight: 700, color: "var(--navy-900)" }}>Technology Stack</h3>
              <p style={{ fontSize: 13, color: "var(--text-muted)" }}>Self-contained academic architecture ready for local demonstration without external cloud dependencies.</p>
            </div>
            <span className="badge badge-warning">Simulated Demo Data Only — Not Live ADS-B</span>
          </div>
          <div className="grid grid-3" style={{ gap: 12 }}>
            {techStack.map((t) => (
              <div key={t.name} style={{ padding: "12px 14px", background: "var(--bg-subtle)", borderRadius: 10, border: "1px solid var(--border)" }}>
                <div style={{ fontWeight: 700, fontSize: 13.5, color: "var(--navy-900)" }}>{t.name}</div>
                <div style={{ fontSize: 12, color: "var(--text-muted)" }}>{t.role}</div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
};
