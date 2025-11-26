
import React, { useState, useRef, useEffect } from 'react';
import { NodeType, FlowNode } from '../types';
import { Trash2 } from 'lucide-react';

interface NodeShapeProps {
  node: FlowNode;
  isSelected: boolean;
  onSelect: (id: string) => void;
  onUpdateText: (id: string, text: string) => void;
  onDelete: (id: string) => void;
  onStartDrag: (e: React.MouseEvent, id: string) => void;
  onStartConnect: (id: string, handle: 'top' | 'right' | 'bottom' | 'left' | 'center', e: React.MouseEvent) => void;
}

export const NodeShape: React.FC<NodeShapeProps> = ({
  node,
  isSelected,
  onSelect,
  onUpdateText,
  onDelete,
  onStartDrag,
  onStartConnect
}) => {
  const [isEditing, setIsEditing] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isEditing && inputRef.current) {
      inputRef.current.focus();
    }
  }, [isEditing]);

  const handleDoubleClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsEditing(true);
  };

  const handleBlur = () => {
    setIsEditing(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      setIsEditing(false);
    }
  };

  // Base styles based on type
  const getShapeStyles = () => {
    const base = "flex items-center justify-center text-center text-xs font-semibold shadow-lg transition-all duration-200 select-none";
    const selectedRing = isSelected ? "ring-2 ring-offset-2 ring-offset-slate-900 ring-primary" : "";
    
    switch (node.type) {
      case NodeType.START:
      case NodeType.END:
        return `${base} ${selectedRing} w-16 h-16 rounded-full bg-emerald-900/80 border-2 border-emerald-500 text-emerald-100 hover:bg-emerald-800`;
      case NodeType.ACTION:
        return `${base} ${selectedRing} w-32 h-16 rounded-md bg-blue-900/80 border-2 border-blue-500 text-blue-100 hover:bg-blue-800`;
      case NodeType.DECISION:
        return `${base} ${selectedRing} w-24 h-24 rounded-sm bg-purple-900/80 border-2 border-purple-500 text-purple-100 rotate-45 hover:bg-purple-800`;
      default:
        return base;
    }
  };

  // Handle Logic
  const Handle = ({ position, className }: { position: 'top' | 'right' | 'bottom' | 'left', className: string }) => (
    <div
      className={`absolute w-3 h-3 bg-white border-2 border-primary rounded-full cursor-crosshair opacity-0 group-hover:opacity-100 transition-opacity z-20 hover:scale-125 ${className}`}
      onMouseDown={(e) => {
        e.stopPropagation();
        onStartConnect(node.id, position, e);
      }}
    />
  );

  // Calculate handle offsets based on shape type
  // Decision (Diamond) is wider visually because of rotation
  const isDiamond = node.type === NodeType.DECISION;
  const isCircle = node.type === NodeType.START || node.type === NodeType.END;
  
  // Offsets
  // Action: w-32(128px) h-16(64px) -> half: x:64, y:32
  // Circle: w-16(64px) h-16(64px) -> half: x:32, y:32
  // Diamond: w-24(96px) -> Diagonal is ~135px -> radius ~68px
  
  return (
    <div
      className="absolute group z-10"
      data-node-id={node.id}
      style={{
        left: node.position.x,
        top: node.position.y,
        transform: 'translate(-50%, -50%)'
      }}
      onMouseDown={(e) => {
        if (e.altKey) {
          e.stopPropagation();
          onStartConnect(node.id, 'center', e);
        } else {
          onStartDrag(e, node.id);
        }
      }}
      onClick={(e) => {
        e.stopPropagation();
        onSelect(node.id);
      }}
    >
      <div className={getShapeStyles()}>
        <div className={node.type === NodeType.DECISION ? "-rotate-45 w-32 flex items-center justify-center" : "w-full px-2"}>
          {isEditing ? (
            <input
              ref={inputRef}
              className="w-full bg-transparent text-center outline-none border-b border-white/50 pb-1 pointer-events-auto"
              value={node.text}
              onChange={(e) => onUpdateText(node.id, e.target.value)}
              onBlur={handleBlur}
              onKeyDown={handleKeyDown}
              autoFocus
            />
          ) : (
            <span onDoubleClick={handleDoubleClick} className="block truncate max-w-full cursor-text">
              {node.text || <span className="opacity-50 italic">Double click</span>}
            </span>
          )}
        </div>
      </div>
      
      {/* Connection Handles */}
      {!isEditing && (
        <>
          <Handle position="top" className={isDiamond ? "-top-[42px] left-1/2 -translate-x-1/2" : isCircle ? "-top-[2px] left-1/2 -translate-x-1/2" : "-top-[6px] left-1/2 -translate-x-1/2"} />
          <Handle position="bottom" className={isDiamond ? "-bottom-[42px] left-1/2 -translate-x-1/2" : isCircle ? "-bottom-[2px] left-1/2 -translate-x-1/2" : "-bottom-[6px] left-1/2 -translate-x-1/2"} />
          <Handle position="left" className={isDiamond ? "top-1/2 -left-[42px] -translate-y-1/2" : isCircle ? "top-1/2 -left-[2px] -translate-y-1/2" : "top-1/2 -left-[6px] -translate-y-1/2"} />
          <Handle position="right" className={isDiamond ? "top-1/2 -right-[42px] -translate-y-1/2" : isCircle ? "top-1/2 -right-[2px] -translate-y-1/2" : "top-1/2 -right-[6px] -translate-y-1/2"} />
        </>
      )}

      {/* Node Actions (Delete) */}
      {(isSelected && !isEditing) && (
        <div className={`absolute -top-10 left-1/2 -translate-x-1/2 flex gap-2`}>
           <button 
             onClick={(e) => { e.stopPropagation(); onDelete(node.id); }}
             className="p-1 rounded bg-red-500/20 hover:bg-red-500 text-red-200 transition-colors pointer-events-auto"
             title="Delete Node"
           >
             <Trash2 size={12} />
           </button>
        </div>
      )}
    </div>
  );
};
