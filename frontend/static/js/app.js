// AeroNexus Main Application Shell & Router
(function () {
  const I = window.AeroIcons;

  const NAV_ITEMS = [
    { id: "home", label: "Home", icon: I.Home },
    { id: "dashboard", label: "Dashboard", icon: I.Dashboard },
    { id: "flights", label: "Flights", icon: I.Plane },
    { id: "disruptions", label: "Disruptions", icon: I.Alert },
    { id: "recommendations", label: "AI Recommender", icon: I.Sparkles },
    { id: "agents", label: "AI Agents", icon: I.Cpu },
    { id: "passenger", label: "Passenger Help", icon: I.Users },
    { id: "reports", label: "Reports", icon: I.BarChart },
  ];

  function App() {
    const [page, setPage] = React.useState(() => {
      const h = (window.location.hash || "").replace(/^#\/?/, "").split("?")[0];
      return NAV_ITEMS.some((n) => n.id === h) ? h : "home";
    });
    const [routeParams, setRouteParams] = React.useState({});
    const [mobileOpen, setMobileOpen] = React.useState(false);
    const [toasts, setToasts] = React.useState([]);
    const [homeStats, setHomeStats] = React.useState(null);
    const [aiMode, setAiMode] = React.useState("simulated");

    const toast = React.useCallback((message, type = "info") => {
      const id = Date.now() + Math.random();
      setToasts((prev) => [...prev, { id, message, type }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 3600);
    }, []);

    const navigate = React.useCallback((target, params = {}) => {
      setPage(target);
      setRouteParams(params);
      setMobileOpen(false);
      window.location.hash = `#/${target}`;
      window.scrollTo({ top: 0, behavior: "smooth" });
    }, []);

    const fetchSummary = React.useCallback(() => {
      window.AeroAPI.getDashboardSummary()
        .then((res) => {
          setHomeStats(res);
          setAiMode(res.ai_status?.mode || "simulated");
        })
        .catch(() => {});
    }, []);

    React.useEffect(() => {
      fetchSummary();
      const onHashChange = () => {
        const h = (window.location.hash || "").replace(/^#\/?/, "").split("?")[0];
        if (NAV_ITEMS.some((n) => n.id === h)) setPage(h);
      };
      window.addEventListener("hashchange", onHashChange);
      return () => window.removeEventListener("hashchange", onHashChange);
    }, [fetchSummary]);

    const handleResetDemo = async () => {
      try {
        await window.AeroAPI.resetDemo();
        toast("Simulated airport dataset reset to initial demo state.", "success");
        fetchSummary();
        // Force page refresh effect by navigating cleanly
        const cur = page;
        setPage("home");
        setTimeout(() => setPage(cur), 20);
      } catch (err) {
        toast(err.message, "error");
      }
    };

    const renderPage = () => {
      switch (page) {
        case "dashboard":
          return <window.DashboardPage onNavigate={navigate} toast={toast} />;
        case "flights":
          return <window.FlightsPage onNavigate={navigate} toast={toast} />;
        case "disruptions":
          return <window.DisruptionsPage onNavigate={navigate} toast={toast} />;
        case "recommendations":
          return <window.RecommendationsPage routeParams={routeParams} toast={toast} />;
        case "agents":
          return <window.AgentsPage toast={toast} />;
        case "passenger":
          return <window.PassengerPage toast={toast} />;
        case "reports":
          return <window.ReportsPage toast={toast} />;
        default:
          return <window.HomePage onNavigate={navigate} stats={homeStats} />;
      }
    };

    return (
      <div className="app-shell">
        {/* Transparent Simulated Data Ribbon */}
        <div className="sim-ribbon">
          <div className="sim-ribbon-left">
            <span className="sim-pill">Simulated Demo Data</span>
            <span>
              All flights, delays, disruptions & weather figures are simulated for BTech academic demonstration (not live airline data).
            </span>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <span style={{ color: "#7DD3FC", fontSize: 11 }}>
              AI Engine: <strong>{aiMode === "live" ? "Live API" : "Built-in Simulated GenAI"}</strong>
            </span>
            <button className="sim-ribbon-btn" onClick={handleResetDemo}>Reset Demo Data</button>
          </div>
        </div>

        {/* Sticky Navigation Bar */}
        <header className="navbar">
          <div className="navbar-inner">
            <div className="brand" onClick={() => navigate("home")}>
              <div className="brand-mark">
                <I.Plane size={21} />
              </div>
              <div className="brand-text">
                <span className="brand-name">Aero<span>Nexus</span></span>
                <span className="brand-sub">AI Airport Recovery</span>
              </div>
            </div>

            <nav className="nav-links" aria-label="Main navigation">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    className={`nav-link ${page === item.id ? "active" : ""}`}
                    onClick={() => navigate(item.id)}
                  >
                    <Icon size={15} />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>

            <button
              className="nav-mobile-toggle"
              onClick={() => setMobileOpen((o) => !o)}
              aria-label="Toggle navigation menu"
            >
              {mobileOpen ? <I.Close size={18} /> : <I.Menu size={18} />}
              <span style={{ fontSize: 12.5, fontWeight: 600 }}>Menu</span>
            </button>
          </div>

          <div className={`mobile-menu ${mobileOpen ? "open" : ""}`}>
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  className={`nav-link ${page === item.id ? "active" : ""}`}
                  style={{ justifyContent: "flex-start" }}
                  onClick={() => navigate(item.id)}
                >
                  <Icon size={16} />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        </header>

        {/* Active Page View */}
        <main className={`main-container ${page === "home" ? "full-bleed" : ""}`}>
          {renderPage()}
        </main>

        {/* Footer */}
        <footer className="footer">
          <div className="footer-inner">
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <strong style={{ color: "#FFFFFF" }}>Aero<span style={{ color: "#38BDF8" }}>Nexus</span></strong>
              <span>· Intelligent Airport Disruption Management & Recovery Using Generative AI and Multi-Agent Systems</span>
            </div>
            <div>React.js · Chart.js · FastAPI · SQLite · Simulated Academic Dataset</div>
          </div>
        </footer>

        {/* Toast Container */}
        <div className="toast-container">
          {toasts.map((t) => (
            <div key={t.id} className={`toast ${t.type}`}>
              {t.type === "success" ? <I.CheckCircle size={17} color="#10B981" /> : t.type === "error" ? <I.XCircle size={17} color="#EF4444" /> : <I.Info size={17} color="#38BDF8" />}
              <span>{t.message}</span>
            </div>
          ))}
        </div>
      </div>
    );
  }

  const root = ReactDOM.createRoot(document.getElementById("root"));
  root.render(<App />);
})();
