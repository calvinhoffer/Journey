import React from 'react';
import { FlowEdge, FlowNode } from '../types';

interface ConnectionLineProps {
  edge: FlowEdge;
  source: FlowNode;
  target: FlowNode;
  onDelete: (id: string) => void;
  onUpdateLabel: (id: string, label: string) => void;
}

export const ConnectionLine: React.FC<ConnectionLineProps> = ({ edge, source, target, onDelete, onUpdateLabel }) => {
  if (!source || !target) return null;

  const sx = source.position.x;
  const sy = source.position.y;
  const tx = target.position.x;
  const ty = target.position.y;

  // Simple straight line with a midpoint for label
  const midX = (sx + tx) / 2;
  const midY = (sy + ty) / 2;

  const handleLabelDoubleClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    const newLabel = prompt("Enter connection label (e.g., 'Yes', 'No'):", edge.label);
    if (newLabel !== null) {
        onUpdateLabel(edge.id, newLabel);
    }
  };

  return (
    <g className="group pointer-events-auto">
      {/* Invisible thicker line for easier clicking/hovering */}
      <line
        x1={sx}
        y1={sy}
        x2={tx}
        y2={ty}
        stroke="transparent"
        strokeWidth="15"
        className="cursor-pointer"
        onClick={(e) => { e.stopPropagation(); onDelete(edge.id); }}
      />
      {/* Visible Line */}
      <line
        x1={sx}
        y1={sy}
        x2={tx}
        y2={ty}
        stroke="#64748b" // slate-500
        strokeWidth="2"
        markerEnd="url(#arrowhead)"
        className="group-hover:stroke-red-400 transition-colors"
      />
      
      {/* Label Badge */}
      <foreignObject x={midX - 20} y={midY - 12} width="40" height="24">
        <div 
          onDoubleClick={handleLabelDoubleClick}
          onClick={(e) => e.stopPropagation()}
          title="Double click to add text"
          className="w-full h-full flex items-center justify-center"
        >
          <span className="bg-slate-900 border border-slate-600 text-[10px] px-1 rounded text-slate-300 cursor-pointer hover:bg-slate-700 select-none">
            {edge.label || "+"}
          </span>
        </div>
      </foreignObject>
    </g>
  );
};