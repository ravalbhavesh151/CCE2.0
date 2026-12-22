import {
  ChevronDown,
  ChevronRight,
  Download,
  Minus,
  Plus,
  RotateCcw,
} from 'lucide-react';
import { useState } from 'react';
import type { MindMapNode } from '../types.ts';

interface MindMapCanvasProps {
  root: MindMapNode;
  topicTitle: string;
}

function serializeMarkdown(node: MindMapNode, depth = 0): string {
  const indent = '  '.repeat(depth);
  const bullet = depth === 0 ? '# ' : `${indent}- `;
  let out = `${bullet}**${node.label}** — ${node.summary}\n`;
  for (const child of node.children ?? []) {
    out += serializeMarkdown(child, depth + 1);
  }
  return out;
}

function buildSvgMarkup(root: MindMapNode): string {
  const branches = root.children ?? [];
  const width = 1200;
  const height = Math.max(600, 120 + branches.length * 140);
  const escape = (s: string) =>
    s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

  const lines: string[] = [];
  const nodes: string[] = [];

  // Root node
  const rootX = 160;
  const rootY = height / 2;
  nodes.push(
    `<rect x="20" y="${rootY - 36}" width="260" height="72" rx="12" fill="#1E3A8A" />` +
      `<text x="150" y="${rootY + 5}" text-anchor="middle" fill="#FFFFFF" font-family="Noto Sans Gujarati, sans-serif" font-size="16" font-weight="700">${escape(root.label.slice(0, 32))}</text>`
  );

  branches.forEach((b, i) => {
    const by = 80 + i * ((height - 160) / Math.max(1, branches.length - 1));
    const bx = 420;
    lines.push(
      `<path d="M 280 ${rootY} C 350 ${rootY}, 350 ${by}, ${bx} ${by}" stroke="#94A3B8" stroke-width="2" fill="none" />`
    );
    nodes.push(
      `<rect x="${bx}" y="${by - 24}" width="260" height="48" rx="8" fill="#EFF6FF" stroke="#1E3A8A" stroke-width="1.5" />` +
        `<text x="${bx + 130}" y="${by + 5}" text-anchor="middle" fill="#0F172A" font-family="Noto Sans Gujarati, sans-serif" font-size="13" font-weight="600">${escape(b.label.slice(0, 30))}</text>`
    );

    const leaves = b.children ?? [];
    leaves.forEach((leaf, j) => {
      const ly = by + (j - (leaves.length - 1) / 2) * 34;
      const lx = 760;
      lines.push(
        `<path d="M ${bx + 260} ${by} C ${bx + 300} ${by}, ${lx - 40} ${ly}, ${lx} ${ly}" stroke="#CBD5E1" stroke-width="1.5" fill="none" />`
      );
      nodes.push(
        `<rect x="${lx}" y="${ly - 13}" width="400" height="26" rx="6" fill="#FFFFFF" stroke="#CBD5E1" />` +
          `<text x="${lx + 12}" y="${ly + 4}" fill="#334155" font-family="Noto Sans Gujarati, sans-serif" font-size="12">${escape(leaf.label.slice(0, 48))}</text>`
      );
    });
  });

  return `<?xml version="1.0" encoding="UTF-8"?><svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"><rect width="${width}" height="${height}" fill="#F8FAFC" />${lines.join('')}${nodes.join('')}</svg>`;
}

export function MindMapCanvas({ root, topicTitle }: MindMapCanvasProps) {
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState<{ startX: number; startY: number; origX: number; origY: number } | null>(null);
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});
  const [viewMode, setViewMode] = useState<'tree' | 'revision'>('tree');

  const toggleNode = (id: string) => {
    setCollapsed((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const downloadSvg = () => {
    const svg = buildSvgMarkup(root);
    const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `mindmap-${topicTitle.slice(0, 24).replace(/\s+/g, '-')}.svg`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const downloadMarkdown = () => {
    const md = serializeMarkdown(root);
    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `mindmap-${topicTitle.slice(0, 24).replace(/\s+/g, '-')}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-50 border border-slate-200 rounded-xl p-3">
        <div className="flex items-center gap-1 p-1 bg-white border border-slate-200 rounded-lg">
          <button
            onClick={() => setViewMode('tree')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
              viewMode === 'tree' ? 'bg-blue-900 text-white' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            ઇન્ટરેક્ટિવ ટ્રી
          </button>
          <button
            onClick={() => setViewMode('revision')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
              viewMode === 'revision' ? 'bg-blue-900 text-white' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            છેલ્લી ઘડીનું રિવિઝન
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {viewMode === 'tree' && (
            <>
              <button
                onClick={() => setZoom((z) => Math.max(0.55, Number((z - 0.15).toFixed(2))))}
                aria-label="ઝૂમ આઉટ"
                className="p-2 bg-white border border-slate-200 rounded-lg hover:bg-slate-100 cursor-pointer"
              >
                <Minus className="w-4 h-4 text-slate-700" />
              </button>
              <span className="text-xs font-mono text-slate-700 w-12 text-center tabular-nums">
                {Math.round(zoom * 100)}%
              </span>
              <button
                onClick={() => setZoom((z) => Math.min(1.6, Number((z + 0.15).toFixed(2))))}
                aria-label="ઝૂમ ઇન"
                className="p-2 bg-white border border-slate-200 rounded-lg hover:bg-slate-100 cursor-pointer"
              >
                <Plus className="w-4 h-4 text-slate-700" />
              </button>
              <button
                onClick={() => {
                  setZoom(1);
                  setPan({ x: 0, y: 0 });
                }}
                aria-label="રીસેટ"
                className="p-2 bg-white border border-slate-200 rounded-lg hover:bg-slate-100 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4 text-slate-700" />
              </button>
            </>
          )}
          <button
            onClick={downloadSvg}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold bg-white border border-slate-200 text-slate-800 rounded-lg hover:bg-slate-100 cursor-pointer whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            SVG ડાઉનલોડ
          </button>
          <button
            onClick={downloadMarkdown}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold bg-blue-900 text-white rounded-lg hover:bg-blue-800 cursor-pointer whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            નોટ્સ (.md)
          </button>
        </div>
      </div>

      {viewMode === 'tree' ? (
        <div
          className="relative overflow-hidden border border-slate-200 rounded-xl bg-slate-50/80 min-h-[500px] p-6 select-none cursor-grab active:cursor-grabbing"
          onPointerDown={(e) => {
            if ((e.target as HTMLElement).closest('button')) return;
            setDragging({ startX: e.clientX, startY: e.clientY, origX: pan.x, origY: pan.y });
          }}
          onPointerMove={(e) => {
            if (!dragging) return;
            setPan({
              x: dragging.origX + (e.clientX - dragging.startX),
              y: dragging.origY + (e.clientY - dragging.startY),
            });
          }}
          onPointerUp={() => setDragging(null)}
          onPointerLeave={() => setDragging(null)}
        >
          <div
            className="origin-top-left transition-transform duration-75"
            style={{ transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})` }}
          >
            <div className="flex items-start gap-8 min-w-max">
              {/* Root Node */}
              <div className="bg-blue-950 text-white rounded-xl p-5 w-64 shrink-0 border border-blue-900">
                <div className="text-[11px] text-amber-300 font-medium mb-1">કેન્દ્રીય વિષય</div>
                <div className="text-base font-bold leading-snug">{root.label}</div>
                <p className="text-xs text-slate-200 mt-2 leading-relaxed">{root.summary}</p>
              </div>

              {/* Branches */}
              <div className="flex flex-col gap-4">
                {(root.children ?? []).map((branch, bi) => {
                  const isCollapsed = !!collapsed[branch.id];
                  const hasChildren = (branch.children?.length ?? 0) > 0;
                  return (
                    <div key={branch.id || bi} className="flex items-start gap-6">
                      <div className="bg-white border border-blue-200 rounded-xl p-4 w-72 shrink-0">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="text-sm font-bold text-slate-900">
                              {bi + 1}. {branch.label}
                            </div>
                            <p className="text-xs text-slate-600 mt-1 leading-relaxed">{branch.summary}</p>
                          </div>
                          {hasChildren && (
                            <button
                              onClick={() => toggleNode(branch.id)}
                              className="p-1 text-slate-500 hover:bg-slate-100 rounded cursor-pointer shrink-0"
                            >
                              {isCollapsed ? (
                                <ChevronRight className="w-4 h-4" />
                              ) : (
                                <ChevronDown className="w-4 h-4" />
                              )}
                            </button>
                          )}
                        </div>
                      </div>

                      {!isCollapsed && hasChildren && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-w-2xl">
                          {branch.children!.map((leaf, li) => (
                            <div
                              key={leaf.id || li}
                              className="bg-white border border-slate-200 rounded-lg p-3"
                            >
                              <div className="text-xs font-semibold text-slate-900">{leaf.label}</div>
                              <p className="text-xs text-slate-600 mt-1 leading-relaxed">{leaf.summary}</p>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="absolute bottom-3 right-3 text-xs text-slate-500 bg-white/90 px-2.5 py-1 rounded border border-slate-200">
            ખેંચીને ફેરવો (Drag to pan)
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {(root.children ?? []).map((branch, idx) => (
            <div key={branch.id || idx} className="bg-white border border-slate-200 rounded-xl p-5">
              <h3 className="text-sm font-bold text-blue-950 mb-1">
                {idx + 1}. {branch.label}
              </h3>
              <p className="text-xs text-slate-600 mb-3 leading-relaxed">{branch.summary}</p>
              <ul className="space-y-2 border-t border-slate-100 pt-3">
                {(branch.children ?? []).map((leaf, li) => (
                  <li key={leaf.id || li} className="text-xs text-slate-700 leading-relaxed">
                    <span className="font-semibold text-slate-900">{leaf.label}:</span> {leaf.summary}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
