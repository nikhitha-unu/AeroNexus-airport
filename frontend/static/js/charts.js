// Reusable Chart.js React Wrapper Component
(function () {
  if (window.Chart) {
    Chart.defaults.font.family = "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
    Chart.defaults.color = "#475569";
  }

  function AeroChart({ type, data, options = {}, heightClass = "" }) {
    const canvasRef = React.useRef(null);
    const chartRef = React.useRef(null);

    React.useEffect(() => {
      if (!canvasRef.current || !window.Chart) return;
      if (chartRef.current) {
        chartRef.current.destroy();
      }
      const ctx = canvasRef.current.getContext("2d");
      chartRef.current = new Chart(ctx, {
        type,
        data,
        options: {
          responsive: true,
          maintainAspectRatio: false,
          animation: { duration: 600 },
          ...options,
        },
      });
      return () => {
        if (chartRef.current) {
          chartRef.current.destroy();
          chartRef.current = null;
        }
      };
    }, [JSON.stringify(data), JSON.stringify(options), type]);

    return React.createElement(
      "div",
      { className: `chart-box ${heightClass}` },
      React.createElement("canvas", { ref: canvasRef })
    );
  }

  window.AeroChart = AeroChart;
})();
