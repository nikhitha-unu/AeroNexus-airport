// Clean Aviation & Operations SVG Icon Library for AeroNexus
(function () {
  const Svg = ({ size = 18, className = "", children, viewBox = "0 0 24 24", strokeWidth = 2 }) =>
    React.createElement(
      "svg",
      {
        width: size,
        height: size,
        viewBox,
        fill: "none",
        stroke: "currentColor",
        strokeWidth,
        strokeLinecap: "round",
        strokeLinejoin: "round",
        className,
        style: { flexShrink: 0 },
      },
      children
    );

  const p = (d) => React.createElement("path", { d });

  window.AeroIcons = {
    Plane: (props) =>
      React.createElement(Svg, props, p("M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2z")),
    Home: (props) =>
      React.createElement(Svg, props, p("M3 9.5 12 3l9 6.5V20a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1z"), p("M9 21V12h6v9")),
    Dashboard: (props) =>
      React.createElement(Svg, props, React.createElement("rect", { x: 3, y: 3, width: 7, height: 9, rx: 1.5 }), React.createElement("rect", { x: 14, y: 3, width: 7, height: 5, rx: 1.5 }), React.createElement("rect", { x: 14, y: 12, width: 7, height: 9, rx: 1.5 }), React.createElement("rect", { x: 3, y: 16, width: 7, height: 5, rx: 1.5 })),
    Alert: (props) =>
      React.createElement(Svg, props, p("M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"), p("M12 9v4"), p("M12 17h.01")),
    Sparkles: (props) =>
      React.createElement(Svg, props, p("M12 3l1.9 5.8a2 2 0 0 0 1.3 1.3L21 12l-5.8 1.9a2 2 0 0 0-1.3 1.3L12 21l-1.9-5.8a2 2 0 0 0-1.3-1.3L3 12l5.8-1.9a2 2 0 0 0 1.3-1.3L12 3z")),
    Cpu: (props) =>
      React.createElement(Svg, props, React.createElement("rect", { x: 5, y: 5, width: 14, height: 14, rx: 2 }), React.createElement("rect", { x: 9, y: 9, width: 6, height: 6 }), p("M9 1v4M15 1v4M9 19v4M15 19v4M1 9h4M1 15h4M19 9h4M19 15h4")),
    Users: (props) =>
      React.createElement(Svg, props, p("M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"), React.createElement("circle", { cx: 9, cy: 7, r: 4 }), p("M22 21v-2a4 4 0 0 0-3-3.87"), p("M16 3.13a4 4 0 0 1 0 7.75")),
    BarChart: (props) =>
      React.createElement(Svg, props, p("M12 20V10"), p("M18 20V4"), p("M6 20v-4")),
    Search: (props) =>
      React.createElement(Svg, props, React.createElement("circle", { cx: 11, cy: 11, r: 8 }), p("m21 21-4.3-4.3")),
    CloudRain: (props) =>
      React.createElement(Svg, props, p("M4 14.9A7 7 0 1 1 15.7 8h1.8a4.5 4.5 0 0 1 2.5 8.2"), p("M16 14v6M8 14v6M12 16v6")),
    Clock: (props) =>
      React.createElement(Svg, props, React.createElement("circle", { cx: 12, cy: 12, r: 9 }), p("M12 7v5l3 3")),
    CheckCircle: (props) =>
      React.createElement(Svg, props, p("M22 11.08V12a10 10 0 1 1-5.93-9.14"), p("m9 11 3 3L22 4")),
    XCircle: (props) =>
      React.createElement(Svg, props, React.createElement("circle", { cx: 12, cy: 12, r: 10 }), p("m15 9-6 6M9 9l6 6")),
    Shield: (props) =>
      React.createElement(Svg, props, p("M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z")),
    Refresh: (props) =>
      React.createElement(Svg, props, p("M21 12a9 9 0 1 1-2.64-6.36"), p("M21 3v6h-6")),
    Play: (props) =>
      React.createElement(Svg, props, React.createElement("polygon", { points: "6 3 20 12 6 21 6 3" })),
    Plus: (props) =>
      React.createElement(Svg, props, p("M12 5v14M5 12h14")),
    ArrowRight: (props) =>
      React.createElement(Svg, props, p("M5 12h14M13 5l7 7-7 7")),
    Menu: (props) =>
      React.createElement(Svg, props, p("M4 6h16M4 12h16M4 18h16")),
    Close: (props) =>
      React.createElement(Svg, props, p("M18 6 6 18M6 6l12 12")),
    Radar: (props) =>
      React.createElement(Svg, props, React.createElement("circle", { cx: 12, cy: 12, r: 9 }), React.createElement("circle", { cx: 12, cy: 12, r: 5 }), p("M12 12l5-5"), React.createElement("circle", { cx: 12, cy: 12, r: 1.5, fill: "currentColor" })),
    Wrench: (props) =>
      React.createElement(Svg, props, p("M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z")),
    Award: (props) =>
      React.createElement(Svg, props, React.createElement("circle", { cx: 12, cy: 8, r: 6 }), p("M15.477 12.89 17 22l-5-3-5 3 1.523-9.11")),
    Info: (props) =>
      React.createElement(Svg, props, React.createElement("circle", { cx: 12, cy: 12, r: 10 }), p("M12 16v-4M12 8h.01")),
    Send: (props) =>
      React.createElement(Svg, props, p("m22 2-7 20-4-9-9-4Z"), p("M22 2 11 13")),
    Sliders: (props) =>
      React.createElement(Svg, props, p("M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6")),
    Activity: (props) =>
      React.createElement(Svg, props, p("M22 12h-4l-3 9L9 3l-3 9H2")),
    Wind: (props) =>
      React.createElement(Svg, props, p("M17.7 7.7a2.5 2.5 0 1 1 1.8 4.3H2"), p("M9.6 4.6A2 2 0 1 1 11 8H2"), p("M12.6 19.4A2 2 0 1 0 14 16H2")),
    Eye: (props) =>
      React.createElement(Svg, props, p("M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"), React.createElement("circle", { cx: 12, cy: 12, r: 3 })),
    Ticket: (props) =>
      React.createElement(Svg, props, p("M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2Z"), p("M13 5v2M13 17v2M13 11v2")),
  };
})();
