import React, { useEffect, useState } from 'react';
import mermaid from 'mermaid';

// Initialize mermaid with custom theme variables matching our sleek dark UI
mermaid.initialize({
  startOnLoad: false,
  theme: 'dark',
  securityLevel: 'loose',
  themeVariables: {
    background: 'transparent',
    primaryColor: '#4f46e5', // indigo-600
    primaryTextColor: '#ffffff',
    lineColor: '#6366f1', // indigo-500
    nodeBorder: '#4338ca', // indigo-700
    mainBkg: '#0a0a0a',
    actorBorder: '#6366f1',
    actorBkg: '#171717',
    signalColor: '#e0e7ff',
    signalLineColor: '#818cf8',
    labelBoxBkgColor: '#171717',
    labelBoxBorderColor: '#3730a3',
  }
});

export default function Mermaid({ chart }) {
  const [svg, setSvg] = useState('');
  const [error, setError] = useState(false);

  useEffect(() => {
    if (!chart) return;
    
    setError(false);
    const elementId = `mermaid-${Math.floor(Math.random() * 100000)}`;
    
    mermaid.render(elementId, chart)
      .then(({ svg }) => {
        setSvg(svg);
      })
      .catch((err) => {
        console.error("Mermaid rendering error:", err);
        setError(true);
        // Safely clean up placeholder container if left in DOM by mermaid
        const badEl = document.getElementById(elementId);
        if (badEl) badEl.remove();
      });
  }, [chart]);

  if (error) {
    // Fallback to stylized text if rendering fails
    return (
      <pre className="p-4 bg-neutral-950 border border-neutral-900 text-xs font-mono text-neutral-400 rounded-xl overflow-x-auto">
        {chart}
      </pre>
    );
  }

  return (
    <div 
      className="p-6 bg-neutral-950/50 border border-neutral-900 rounded-2xl flex justify-center items-center overflow-x-auto shadow-inner"
      dangerouslySetInnerHTML={{ __html: svg || '<div class="text-neutral-500 text-xs animate-pulse">Generating diagram...</div>' }}
    />
  );
}
