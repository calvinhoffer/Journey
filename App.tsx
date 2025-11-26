
import React, { useState, useCallback, useMemo, useEffect, useRef } from 'react';
import { 
  NodeType, 
  FlowNode, 
  FlowEdge, 
  Coordinates, 
  AppState,
  Difficulty 
} from './types';
import { SCENARIOS, TARGET_SCORE } from './constants';
import { NodeShape } from './components/NodeShape';
import { ConnectionLine } from './components/ConnectionLine';
import { 
  Target, 
  Check, 
  HelpCircle,
  RotateCcw,
  Undo2,
  GitMerge,
  ArrowLeft,
  ArrowRight,
  Eye,
  EyeOff,
  PanelLeftClose,
  PanelLeftOpen
} from 'lucide-react';

const App: React.FC = () => {
  // --- State ---
  const [selectedDifficulty, setSelectedDifficulty] = useState<Difficulty>(Difficulty.MEDIUM);
  const [currentScenarioId, setCurrentScenarioId] = useState<string>(
    SCENARIOS.find(s => s.difficulty === Difficulty.MEDIUM)?.id || SCENARIOS[0].id
  );
  
  const [nodes, setNodes] = useState<FlowNode[]>([]);
  const [edges, setEdges] = useState<FlowEdge[]>([]);
  const [totalScore, setTotalScore] = useState<number>(0);
  const [feedback, setFeedback] = useState<AppState['feedback']>(null);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [showSteps, setShowSteps] = useState(false);
  
  // Viewport State (Pan & Zoom)
  const [viewport, setViewport] = useState({ x: 0, y: 0, zoom: 1 });
  const [isPanning, setIsPanning] = useState(false);
  
  // History
  const [history, setHistory] = useState<{nodes: FlowNode[], edges: FlowEdge[]}[]>([]);

  // Interaction State
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [dragState, setDragState] = useState<{ id: string, offset: Coordinates } | null>(null);
  const [tempConnection, setTempConnection] = useState<{ sourceId: string, start: Coordinates, end: Coordinates } | null>(null);
  const [isAltPressed, setIsAltPressed] = useState(false);

  const canvasRef = useRef<HTMLDivElement>(null);
  const lastMousePos = useRef<{ x: number, y: number }>({ x: 0, y: 0 });

  const currentScenario = useMemo(() => SCENARIOS.find(s => s.id === currentScenarioId) || SCENARIOS[0], [currentScenarioId]);
  const difficultyScenarios = useMemo(() => SCENARIOS.filter(s => s.difficulty === selectedDifficulty), [selectedDifficulty]);
  const currentScenarioIndex = useMemo(() => difficultyScenarios.findIndex(s => s.id === currentScenarioId), [difficultyScenarios, currentScenarioId]);

  // --- Undo Logic ---
  const saveHistory = useCallback(() => {
    setHistory(prev => {
        const newHistory = [...prev, { nodes: [...nodes], edges: [...edges] }];
        return newHistory.slice(-20); 
    });
  }, [nodes, edges]);

  const undo = useCallback(() => {
    setHistory(prev => {
        if (prev.length === 0) return prev;
        const lastState = prev[prev.length - 1];
        setNodes(lastState.nodes);
        setEdges(lastState.edges);
        return prev.slice(0, prev.length - 1);
    });
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
        if ((e.metaKey || e.ctrlKey) && e.key === 'z') {
            e.preventDefault();
            undo();
        }
        if (e.key === 'Alt') setIsAltPressed(true);
    };
    const handleKeyUp = (e: KeyboardEvent) => {
        if (e.key === 'Alt') setIsAltPressed(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
        window.removeEventListener('keydown', handleKeyDown);
        window.removeEventListener('keyup', handleKeyUp);
    };
  }, [undo]);

  // --- Helpers ---
  // Transform screen coordinates (MouseEvent) to Canvas coordinates
  const getCanvasCoords = (e: React.MouseEvent | React.DragEvent) => {
    if (!canvasRef.current) return { x: 0, y: 0 };
    const rect = canvasRef.current.getBoundingClientRect();
    const clientX = e.clientX;
    const clientY = e.clientY;
    
    return {
      x: (clientX - rect.left - viewport.x) / viewport.zoom,
      y: (clientY - rect.top - viewport.y) / viewport.zoom
    };
  };

  // --- Handlers ---
  
  const handleDifficultyChange = (difficulty: Difficulty) => {
      setSelectedDifficulty(difficulty);
      const firstOfDiff = SCENARIOS.find(s => s.difficulty === difficulty);
      if (firstOfDiff) {
          setCurrentScenarioId(firstOfDiff.id);
          resetCanvas();
          setShowSteps(false);
      }
  };

  const navigateScenario = (direction: 'next' | 'prev') => {
      let newIndex = direction === 'next' ? currentScenarioIndex + 1 : currentScenarioIndex - 1;
      if (newIndex >= difficultyScenarios.length) newIndex = 0;
      if (newIndex < 0) newIndex = difficultyScenarios.length - 1;

      const nextScenario = difficultyScenarios[newIndex];
      if (nextScenario) {
          setCurrentScenarioId(nextScenario.id);
          resetCanvas();
          setShowSteps(false);
      }
  };

  // --- Canvas Navigation ---
  const handleWheel = (e: React.WheelEvent) => {
    // Zoom centered on mouse
    if (e.ctrlKey || e.metaKey || true) { // Always zoom on wheel for this app
        const intensity = 0.001;
        const newZoom = Math.min(Math.max(viewport.zoom - e.deltaY * intensity, 0.2), 3);
        
        const rect = canvasRef.current!.getBoundingClientRect();
        const mouseX = e.clientX - rect.left;
        const mouseY = e.clientY - rect.top;
        
        // Calculate point on canvas under mouse before zoom
        const canvasX = (mouseX - viewport.x) / viewport.zoom;
        const canvasY = (mouseY - viewport.y) / viewport.zoom;
        
        // Calculate new viewport pos to keep that point under mouse
        const newX = mouseX - (canvasX * newZoom);
        const newY = mouseY - (canvasY * newZoom);

        setViewport({ x: newX, y: newY, zoom: newZoom });
    }
  };

  const handleCanvasMouseDown = (e: React.MouseEvent) => {
    // If clicking directly on the canvas background, start panning
    if (e.target === e.currentTarget || (e.target as HTMLElement).id === 'grid-layer') {
        setIsPanning(true);
        lastMousePos.current = { x: e.clientX, y: e.clientY };
        setSelectedNodeId(null);
    }
  };

  // Dragging Nodes
  const handleDragStart = (e: React.MouseEvent, id: string) => {
    e.stopPropagation(); // Prevent panning when dragging node
    saveHistory(); 
    const node = nodes.find(n => n.id === id);
    if (!node) return;
    
    const coords = getCanvasCoords(e);
    setDragState({ 
        id, 
        offset: { x: node.position.x - coords.x, y: node.position.y - coords.y } 
    });
    setSelectedNodeId(id);
  };

  // Connecting Logic
  const handleStartConnect = (id: string, handle: string, e: React.MouseEvent) => {
    saveHistory();
    const node = nodes.find(n => n.id === id);
    if (!node) return;

    let startX = node.position.x;
    let startY = node.position.y;

    const isDiamond = node.type === NodeType.DECISION;
    const isCircle = node.type === NodeType.START || node.type === NodeType.END;
    const isAction = node.type === NodeType.ACTION;

    const offset = isDiamond ? 68 : isCircle ? 32 : isAction ? 64 : 40; 
    const vOffset = isDiamond ? 68 : isCircle ? 32 : isAction ? 32 : 20;

    if (handle === 'right') startX += offset;
    if (handle === 'left') startX -= offset;
    if (handle === 'top') startY -= vOffset;
    if (handle === 'bottom') startY += vOffset;

    setTempConnection({
        sourceId: id,
        start: { x: startX, y: startY },
        end: getCanvasCoords(e)
    });
  };

  const handleMouseMove = useCallback((e: React.MouseEvent) => {
    // Handle Panning
    if (isPanning) {
        const dx = e.clientX - lastMousePos.current.x;
        const dy = e.clientY - lastMousePos.current.y;
        setViewport(prev => ({ ...prev, x: prev.x + dx, y: prev.y + dy }));
        lastMousePos.current = { x: e.clientX, y: e.clientY };
        return;
    }

    const coords = getCanvasCoords(e);

    if (dragState) {
      setNodes(prev => prev.map(n => 
        n.id === dragState.id ? { ...n, position: { x: coords.x + dragState.offset.x, y: coords.y + dragState.offset.y } } : n
      ));
    }

    if (tempConnection) {
        setTempConnection(prev => prev ? { ...prev, end: coords } : null);
    }
  }, [dragState, tempConnection, isPanning, viewport]);

  const handleMouseUp = (e: React.MouseEvent) => {
    setIsPanning(false);

    if (tempConnection) {
        const elements = document.elementsFromPoint(e.clientX, e.clientY);
        const targetEl = elements.find(el => el.hasAttribute('data-node-id'));
        
        if (targetEl) {
            const targetId = targetEl.getAttribute('data-node-id');
            if (targetId && targetId !== tempConnection.sourceId) {
                const exists = edges.some(edge => edge.sourceId === tempConnection.sourceId && edge.targetId === targetId);
                if (!exists) {
                    setEdges(prev => [...prev, {
                        id: `edge-${Date.now()}`,
                        sourceId: tempConnection.sourceId,
                        targetId: targetId,
                        label: ''
                    }]);
                }
            }
        }
    }

    setDragState(null);
    setTempConnection(null);
  };

  // Dropping new nodes
  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    saveHistory();
    const type = e.dataTransfer.getData('nodeType') as NodeType;
    if (!type) return;

    // Correctly map drop position using current viewport
    const coords = getCanvasCoords(e);

    const newNode: FlowNode = {
      id: `node-${Date.now()}`,
      type,
      text: type === NodeType.START ? 'Start' : type === NodeType.END ? 'End' : '',
      position: coords
    };

    setNodes(prev => [...prev, newNode]);
  };

  const handleDragOver = (e: React.DragEvent) => e.preventDefault();

  const handleSidebarDragStart = (e: React.DragEvent, type: NodeType) => {
    e.dataTransfer.setData('nodeType', type);
    e.dataTransfer.effectAllowed = 'copy';
    const ghost = document.getElementById(`ghost-${type}`);
    if (ghost) {
      const rect = ghost.getBoundingClientRect();
      e.dataTransfer.setDragImage(ghost, rect.width / 2, rect.height / 2);
    }
  };

  const handleNodeSelect = (id: string) => {
      setSelectedNodeId(id);
  };

  const handleDeleteNode = (id: string) => {
      saveHistory();
      setNodes(p => p.filter(n => n.id !== id));
      setEdges(p => p.filter(e => e.sourceId !== id && e.targetId !== id));
      if(selectedNodeId === id) setSelectedNodeId(null);
  };

  const handleDeleteEdge = (id: string) => {
      saveHistory();
      setEdges(p => p.filter(e => e.id !== id));
  };

  const handleCheckFlow = () => {
    if (nodes.length === 0) return;

    const rules = currentScenario.validationRules;
    let passedCount = 0;

    rules.forEach(rule => {
      if (rule.check(nodes, edges)) {
        passedCount++;
      }
    });

    const percentage = Math.round((passedCount / rules.length) * 100);
    const scoreEarned = Math.round((percentage / 100) * currentScenario.maxScore);

    setFeedback({
      message: percentage >= 80 ? "Excellent Flow!" : percentage >= 60 ? "Good job, check logic." : "Logic gaps found.",
      score: percentage,
      show: true
    });

    if (percentage > 50) {
        setTotalScore(prev => Math.min(prev + scoreEarned, TARGET_SCORE));
    }
  };

  const resetCanvas = () => {
    saveHistory();
    setNodes([]);
    setEdges([]);
    setFeedback(null);
    setShowSteps(false);
    // Optional: Reset Viewport on Reset?
    // setViewport({ x: 0, y: 0, zoom: 1 });
  };

  return (
    <div className="flex h-screen w-screen overflow-hidden font-sans bg-background text-slate-200">
      
      {/* Ghost Elements */}
      <div className="fixed -top-[1000px] -left-[1000px] pointer-events-none z-50">
          <div id={`ghost-${NodeType.START}`} className="w-16 h-16 rounded-full bg-emerald-900/90 border-2 border-emerald-500 flex items-center justify-center text-xs font-semibold text-emerald-100 shadow-xl opacity-80">Start</div>
          <div id={`ghost-${NodeType.ACTION}`} className="w-32 h-16 rounded-md bg-blue-900/90 border-2 border-blue-500 flex items-center justify-center text-xs font-semibold text-blue-100 shadow-xl opacity-80"></div>
          <div id={`ghost-${NodeType.DECISION}`} className="w-24 h-24 rounded-sm bg-purple-900/90 border-2 border-purple-500 rotate-45 flex items-center justify-center text-xs font-semibold text-purple-100 shadow-xl opacity-80">
            <div className="-rotate-45"></div>
          </div>
      </div>

      {/* Sidebar */}
      <div 
        className={`${isSidebarCollapsed ? 'w-16' : 'w-64'} bg-surface border-r border-slate-700 flex flex-col z-20 shadow-xl transition-all duration-300 ease-in-out relative`}
      >
        <div className={`pt-6 pb-4 flex flex-col h-20 transition-all ${isSidebarCollapsed ? 'items-center justify-center' : 'items-start pl-4'}`}>
           <div className="flex items-center gap-2 overflow-hidden whitespace-nowrap">
             <div className="w-11 h-11 flex items-center justify-center bg-gradient-to-tr from-blue-500 to-purple-600 rounded-lg flex-shrink-0 shadow-lg shadow-blue-500/20">
                 <GitMerge size={24} className="text-white"/>
             </div>
             <h1 className={`text-lg font-bold bg-clip-text text-transparent bg-gradient-to-r from-blue-400 to-purple-400 transition-opacity duration-300 ${isSidebarCollapsed ? 'opacity-0 w-0 hidden' : 'opacity-100'}`}>
               FlowMaster
             </h1>
           </div>
        </div>

        <div className="p-4 flex-1 overflow-y-auto flex flex-col gap-6">
            {!isSidebarCollapsed && (
               <div className="flex flex-col gap-4 animate-in fade-in slide-in-from-left-4 duration-300">
                 <div>
                    <label className="text-[10px] uppercase text-slate-500 font-bold mb-2 block tracking-wider">Difficulty</label>
                    <div className="flex items-center gap-4">
                        <button 
                            onClick={() => handleDifficultyChange(Difficulty.EASY)}
                            className={`w-5 h-5 rounded-full border-2 border-emerald-500 transition-all ${selectedDifficulty === Difficulty.EASY ? 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]' : 'bg-transparent hover:bg-emerald-500/20'}`}
                            title="Easy"
                        />
                        <button 
                            onClick={() => handleDifficultyChange(Difficulty.MEDIUM)}
                            className={`w-5 h-5 rounded-full border-2 border-amber-500 transition-all ${selectedDifficulty === Difficulty.MEDIUM ? 'bg-amber-500 shadow-[0_0_8px_rgba(245,158,11,0.5)]' : 'bg-transparent hover:bg-amber-500/20'}`}
                            title="Medium"
                        />
                        <button 
                            onClick={() => handleDifficultyChange(Difficulty.HARD)}
                            className={`w-5 h-5 rounded-full border-2 border-red-500 transition-all ${selectedDifficulty === Difficulty.HARD ? 'bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.5)]' : 'bg-transparent hover:bg-red-500/20'}`}
                            title="Hard"
                        />
                    </div>
                 </div>

                 <div className="bg-slate-900/50 rounded-lg border border-slate-700/50 p-3 flex flex-col gap-3 min-h-[160px]">
                    <div className="flex items-start justify-between">
                        <h3 className="text-sm font-bold text-slate-200 leading-tight">{currentScenario.title}</h3>
                        <button 
                            onClick={() => setShowSteps(!showSteps)}
                            className="text-slate-400 hover:text-primary transition-colors p-0.5 rounded"
                            title={showSteps ? "Show Description" : "Show Hint"}
                        >
                            {showSteps ? <EyeOff size={16} /> : <Eye size={16} />}
                        </button>
                    </div>
                    
                    <div className="flex-1 text-[11px] text-slate-400 leading-relaxed overflow-y-auto">
                        {showSteps ? (
                            <div className="font-mono text-emerald-400/90 animate-in fade-in zoom-in-95 duration-200">
                                {currentScenario.steps}
                            </div>
                        ) : (
                            <div className="animate-in fade-in zoom-in-95 duration-200">
                                {currentScenario.description}
                            </div>
                        )}
                    </div>

                    <div className="flex items-center justify-between border-t border-slate-700/50 pt-2 mt-auto">
                        <button onClick={() => navigateScenario('prev')} className="p-1 hover:bg-slate-700 rounded text-slate-400 hover:text-white transition-colors">
                            <ArrowLeft size={14} />
                        </button>
                        <span className="text-[10px] font-mono text-slate-500 select-none">
                            {currentScenarioIndex + 1} / {difficultyScenarios.length}
                        </span>
                        <button onClick={() => navigateScenario('next')} className="p-1 hover:bg-slate-700 rounded text-slate-400 hover:text-white transition-colors">
                            <ArrowRight size={14} />
                        </button>
                    </div>
                 </div>
               </div>
            )}
            
            <div className={`space-y-4 flex flex-col items-center mt-2 ${isSidebarCollapsed ? '' : 'border-t border-slate-700 pt-6'}`}>
                <div 
                    draggable 
                    onDragStart={(e) => handleSidebarDragStart(e, NodeType.START)}
                    className="cursor-grab group flex flex-col items-center gap-1"
                    title="Start / End"
                >
                    <div className={`
                        flex items-center justify-center text-white font-bold text-[10px] shadow-sm hover:shadow-lg hover:scale-105 transition-all bg-emerald-700 border border-emerald-500
                        ${isSidebarCollapsed ? 'w-10 h-10 rounded-full' : 'w-12 h-12 rounded-full'}
                    `}>
                        {isSidebarCollapsed ? 'S' : ''}
                    </div>
                    {!isSidebarCollapsed && <span className="text-[10px] text-slate-500">Start/End</span>}
                </div>
                
                <div 
                    draggable 
                    onDragStart={(e) => handleSidebarDragStart(e, NodeType.ACTION)}
                    className="cursor-grab group flex flex-col items-center gap-1"
                    title="Action"
                >
                    <div className={`
                        flex items-center justify-center text-white font-bold text-[10px] shadow-sm hover:shadow-lg hover:scale-105 transition-all bg-blue-700 border border-blue-500
                        ${isSidebarCollapsed ? 'w-10 h-10 rounded-md' : 'w-20 h-10 rounded-md'}
                    `}>
                        {isSidebarCollapsed ? 'A' : ''}
                    </div>
                    {!isSidebarCollapsed && <span className="text-[10px] text-slate-500">Action</span>}
                </div>
                
                <div 
                    draggable 
                    onDragStart={(e) => handleSidebarDragStart(e, NodeType.DECISION)}
                    className="cursor-grab group flex flex-col items-center gap-1 mt-2"
                    title="Decision"
                >
                    <div className={`
                        flex items-center justify-center text-white font-bold text-[10px] shadow-sm hover:shadow-lg hover:scale-105 transition-all bg-purple-700 border border-purple-500 rotate-45
                        ${isSidebarCollapsed ? 'w-8 h-8 rounded-sm' : 'w-12 h-12 rounded-sm'}
                    `}>
                         <span className="-rotate-45">{isSidebarCollapsed ? 'D' : ''}</span>
                    </div>
                    {!isSidebarCollapsed && <span className="text-[10px] text-slate-500 mt-1">Decision</span>}
                </div>
            </div>
        </div>

        <div className={`p-4 mt-auto border-t border-slate-700 flex ${isSidebarCollapsed ? 'flex-col items-center gap-4' : 'flex-row items-center justify-between'}`}>
             {!isSidebarCollapsed && (
                <div className="text-[10px] text-slate-500 flex flex-col gap-1">
                    <div className="flex items-center gap-1"><span className="bg-slate-800 px-1 rounded border border-slate-700">Ctrl+Z</span> Undo</div>
                </div>
             )}
             
             <button 
               onClick={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
               className="text-slate-400 hover:text-white transition-colors"
               title={isSidebarCollapsed ? "Expand Sidebar" : "Collapse Sidebar"}
             >
                 {isSidebarCollapsed ? <PanelLeftOpen size={20} /> : <PanelLeftClose size={20} />}
             </button>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 relative flex flex-col h-full">
        {/* Toolbar */}
        <div className="h-12 bg-surface/80 backdrop-blur border-b border-slate-700 flex items-center justify-between px-4 z-10 relative">
            <div className="flex items-center gap-2">
               <button 
                onClick={resetCanvas}
                className="flex items-center gap-2 px-3 py-1.5 rounded text-xs font-medium hover:bg-slate-700 text-slate-300 transition-colors border border-transparent hover:border-slate-600"
                title="Reset Canvas"
               >
                 <RotateCcw size={12}/> Reset
               </button>
               <button 
                onClick={undo}
                className={`flex items-center gap-2 px-3 py-1.5 rounded text-xs font-medium transition-colors border border-transparent ${history.length > 0 ? 'hover:bg-slate-700 text-slate-300 hover:border-slate-600' : 'text-slate-600 cursor-not-allowed'}`}
                title="Undo (Ctrl+Z)"
                disabled={history.length === 0}
               >
                 <Undo2 size={12}/> Undo
               </button>
            </div>

            {isSidebarCollapsed && (
              <div className="absolute left-1/2 -translate-x-1/2 text-sm font-bold text-slate-300 pointer-events-none animate-in fade-in duration-300">
                {currentScenario.title}
              </div>
            )}

            <div className="flex items-center gap-3">
                 <div className="text-[10px] text-slate-500 uppercase font-bold tracking-wider">
                    {Math.round(viewport.zoom * 100)}%
                 </div>
                 <div className="text-slate-500 text-[10px] uppercase tracking-widest font-bold">
                    Canvas
                 </div>
            </div>
        </div>

        {/* Canvas */}
        <div 
            ref={canvasRef}
            className={`flex-1 relative overflow-hidden bg-background grid-bg ${isPanning ? 'cursor-grabbing' : isAltPressed ? 'cursor-crosshair' : 'cursor-default'}`}
            style={{
                backgroundPosition: `${viewport.x}px ${viewport.y}px`,
                backgroundSize: `${20 * viewport.zoom}px ${20 * viewport.zoom}px`
            }}
            onDrop={handleDrop}
            onDragOver={handleDragOver}
            onMouseMove={handleMouseMove}
            onMouseDown={handleCanvasMouseDown}
            onMouseUp={handleMouseUp}
            onWheel={handleWheel}
        >
             {/* Transform Layer */}
             <div 
                className="absolute inset-0 origin-top-left will-change-transform"
                style={{
                    transform: `translate(${viewport.x}px, ${viewport.y}px) scale(${viewport.zoom})`
                }}
             >
                 {/* SVG Layer */}
                 <svg className="absolute inset-0 overflow-visible pointer-events-none z-0">
                    <defs>
                        <marker id="arrowhead" markerWidth="10" markerHeight="7" refX="28" refY="3.5" orient="auto">
                            <polygon points="0 0, 10 3.5, 0 7" fill="#64748b" />
                        </marker>
                    </defs>
                    {edges.map(edge => {
                        const source = nodes.find(n => n.id === edge.sourceId);
                        const target = nodes.find(n => n.id === edge.targetId);
                        if (!source || !target) return null;
                        return (
                            <ConnectionLine 
                                key={edge.id} 
                                edge={edge} 
                                source={source} 
                                target={target} 
                                onDelete={handleDeleteEdge}
                                onUpdateLabel={(id, label) => setEdges(p => p.map(e => e.id === id ? { ...e, label } : e))}
                            />
                        );
                    })}
                    {/* Temporary Connection Line */}
                    {tempConnection && (
                        <line
                            x1={tempConnection.start.x}
                            y1={tempConnection.start.y}
                            x2={tempConnection.end.x}
                            y2={tempConnection.end.y}
                            stroke="#8b5cf6"
                            strokeWidth="2"
                            strokeDasharray="5,5"
                            className="animate-pulse"
                        />
                    )}
                 </svg>

                 {/* Node Layer */}
                 {nodes.map(node => (
                     <NodeShape
                        key={node.id}
                        node={node}
                        isSelected={selectedNodeId === node.id}
                        onSelect={handleNodeSelect}
                        onUpdateText={(id, text) => setNodes(p => p.map(n => n.id === id ? { ...n, text } : n))}
                        onDelete={handleDeleteNode}
                        onStartDrag={handleDragStart}
                        onStartConnect={handleStartConnect}
                     />
                 ))}
             </div>
        </div>
      </div>

      {/* Right Panel */}
      <div className="w-16 bg-surface border-l border-slate-700 flex flex-col items-center py-6 z-20 shadow-xl">
         <div className="flex-1 w-full flex flex-col items-center justify-end mb-6 relative group">
             <div className="w-2 h-48 bg-slate-900 rounded-full relative overflow-hidden border border-slate-700 shadow-inner">
                 <div 
                    className="absolute bottom-0 w-full bg-gradient-to-t from-emerald-600 to-emerald-400 transition-all duration-1000 ease-out"
                    style={{ height: `${(totalScore / TARGET_SCORE) * 100}%` }}
                 />
             </div>
             <span className="mt-2 text-[10px] font-bold text-emerald-400 font-mono">{totalScore}</span>
         </div>

         <button
            onClick={handleCheckFlow}
            disabled={nodes.length === 0}
            className={`
                w-10 h-10 rounded-full text-white transition-all flex items-center justify-center
                ${nodes.length === 0 
                    ? 'bg-slate-700 text-slate-500 cursor-not-allowed grayscale opacity-50' 
                    : 'bg-gradient-to-br from-primary to-blue-700 shadow-lg shadow-blue-900/40 hover:shadow-blue-500/40 hover:scale-105 active:scale-95'
                }
            `}
            title={nodes.length === 0 ? "Add shapes to check flow" : "Check Flow"}
         >
             <Check size={20} strokeWidth={3} />
         </button>
      </div>

      {/* Feedback Modal */}
      {feedback && feedback.show && (
          <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in duration-200">
              <div className="bg-surface border border-slate-600 rounded-2xl p-8 max-w-md w-full shadow-2xl transform transition-all scale-100">
                  <div className="text-center mb-6">
                      {feedback.score >= 80 ? (
                          <div className="w-20 h-20 bg-emerald-500/20 rounded-full flex items-center justify-center mx-auto mb-4 text-emerald-400 shadow-lg shadow-emerald-500/20">
                              <Target size={40} />
                          </div>
                      ) : (
                          <div className="w-20 h-20 bg-amber-500/20 rounded-full flex items-center justify-center mx-auto mb-4 text-amber-400 shadow-lg shadow-amber-500/20">
                              <HelpCircle size={40} />
                          </div>
                      )}
                      <h2 className="text-3xl font-bold text-white mb-2">{feedback.score}%</h2>
                      <p className="text-slate-300 font-medium">{feedback.message}</p>
                  </div>

                  {feedback.score < 100 && (
                      <div className="bg-slate-900/50 p-4 rounded text-sm text-slate-400 mb-6 border border-slate-700">
                          <p className="font-semibold text-slate-300 mb-2">Hint:</p>
                          <ul className="list-disc pl-4 space-y-1">
                              <li>Check connection logic</li>
                              <li>Verify Decision branches (Yes/No labels)</li>
                              <li>Ensure actions match the scenario text</li>
                          </ul>
                      </div>
                  )}

                  <button 
                    onClick={() => setFeedback(prev => prev ? { ...prev, show: false } : null)}
                    className="w-full py-3 bg-primary hover:bg-blue-600 text-white rounded-lg font-bold transition-colors shadow-lg shadow-blue-500/20"
                  >
                      Continue Building
                  </button>
              </div>
          </div>
      )}
    </div>
  );
};

export default App;
