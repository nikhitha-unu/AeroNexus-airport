// AeroNexus API Client with clean error formatting
(function () {
  async function request(path, options = {}) {
    const config = {
      headers: { "Content-Type": "application/json", ...(options.headers || {}) },
      ...options,
    };
    const API_BASE_URL = "https://aeronexus-airport.onrender.com";

const res = await fetch(`${API_BASE_URL}${path}`, config);
    let data = null;
    try {
      data = await res.json();
    } catch (_) {
      data = null;
    }
    if (!res.ok) {
      let msg = `Request failed (${res.status})`;
      if (data && data.detail) {
        if (typeof data.detail === "string") msg = data.detail;
        else if (Array.isArray(data.detail)) {
          msg = data.detail.map((e) => `${(e.loc || []).slice(-1)[0] || "field"}: ${e.msg}`).join("; ");
        }
      }
      throw new Error(msg);
    }
    return data;
  }

  window.AeroAPI = {
    getHealth: () => request("/api/health"),
    resetDemo: () => request("/api/demo/reset", { method: "POST" }),
    getDashboardSummary: () => request("/api/dashboard/summary"),
    getDashboardBrief: () => request("/api/dashboard/brief"),
    getFlights: (params = {}) => {
      const qs = new URLSearchParams();
      Object.entries(params).forEach(([k, v]) => {
        if (v !== undefined && v !== null && v !== "" && v !== "All") qs.append(k, v);
      });
      const q = qs.toString();
      return request(`/api/flights${q ? "?" + q : ""}`);
    },
    getFlight: (num) => request(`/api/flights/${encodeURIComponent(num)}`),
    createFlight: (payload) => request("/api/flights", { method: "POST", body: JSON.stringify(payload) }),
    updateFlight: (num, payload) => request(`/api/flights/${encodeURIComponent(num)}`, { method: "PATCH", body: JSON.stringify(payload) }),
    getDisruptions: (params = {}) => {
      const qs = new URLSearchParams();
      Object.entries(params).forEach(([k, v]) => {
        if (v && v !== "All") qs.append(k, v);
      });
      const q = qs.toString();
      return request(`/api/disruptions${q ? "?" + q : ""}`);
    },
    createDisruption: (payload) => request("/api/disruptions", { method: "POST", body: JSON.stringify(payload) }),
    updateDisruptionStatus: (code, status) =>
      request(`/api/disruptions/${encodeURIComponent(code)}`, { method: "PATCH", body: JSON.stringify({ status }) }),
    getRecommendationDefaults: () => request("/api/recommendations/defaults"),
    getRecommendations: (payload) => request("/api/recommendations", { method: "POST", body: JSON.stringify(payload) }),
    getAgents: () => request("/api/agents"),
    runAgents: (payload = {}) => request("/api/agents/run", { method: "POST", body: JSON.stringify(payload) }),
    passengerAssist: (payload) => request("/api/passenger/assist", { method: "POST", body: JSON.stringify(payload) }),
    getReportsAnalytics: () => request("/api/reports/analytics"),
  };

  window.AeroFormat = {
    time: (iso) => (iso ? iso.slice(11, 16) : "--:--"),
    dateTime: (iso) => (iso ? iso.replace("T", " ").slice(0, 16) : "--"),
    statusBadgeClass: (status) => {
      const map = {
        "On Time": "badge-success",
        "Boarding": "badge-sky",
        "Departed": "badge-navy",
        "Delayed": "badge-warning",
        "Cancelled": "badge-danger",
        "Active": "badge-danger",
        "Monitoring": "badge-warning",
        "Mitigated": "badge-sky",
        "Resolved": "badge-success",
        "Processing": "badge-sky",
        "Standby": "badge-slate",
      };
      return map[status] || "badge-slate";
    },
    severityBadgeClass: (sev) => {
      const map = {
        Critical: "badge-danger",
        Severe: "badge-danger",
        High: "badge-orange",
        Warning: "badge-orange",
        Medium: "badge-warning",
        Advisory: "badge-warning",
        Low: "badge-sky",
        Normal: "badge-success",
      };
      return map[sev] || "badge-slate";
    },
  };
})();
