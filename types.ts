
export enum NodeType {
  START = 'START',
  ACTION = 'ACTION',
  DECISION = 'DECISION',
  END = 'END',
}

export interface Coordinates {
  x: number;
  y: number;
}

export interface FlowNode {
  id: string;
  type: NodeType;
  text: string;
  position: Coordinates;
}

export interface FlowEdge {
  id: string;
  sourceId: string;
  targetId: string;
  label?: string; // e.g. "Yes", "No"
}

export enum Difficulty {
  EASY = 'EASY',
  MEDIUM = 'MEDIUM',
  HARD = 'HARD',
}

export interface ValidationRule {
  description: string;
  check: (nodes: FlowNode[], edges: FlowEdge[]) => boolean;
}

export interface Scenario {
  id: string;
  title: string;
  description: string;
  steps: string; // The explicit arrow-based flow (hidden by default)
  difficulty: Difficulty;
  maxScore: number; // usually 100 per scenario
  validationRules: ValidationRule[];
}

export interface DragItem {
  type: NodeType;
}

export interface AppState {
  score: number;
  currentScenarioId: string;
  nodes: FlowNode[];
  edges: FlowEdge[];
  feedback: {
    message: string;
    score: number;
    show: boolean;
  } | null;
}
