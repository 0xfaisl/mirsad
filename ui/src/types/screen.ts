export type ScriptType = 'arabic' | 'latin' | 'mixed' | 'other';
export type SourceList = 'OFAC' | 'UN';
export type ConfidenceBand = 'strong' | 'possible' | 'weak';

export interface Alias {
  name: string;
  script: string;
  type: string;
}

export interface Signal {
  label: string;
  value: number;
}

export interface ScreenMatch {
  entity_id: string;
  source_list: SourceList;
  score: number;
  band: ConfidenceBand;
  matched_name: string;
  primary_name: string;
  nationality: string | null;
  dob: string | null;
  arabic_names: string[];
  latin_names: string[];
  aliases: Alias[];
  signals: Signal[];
  reason: string;
}

export interface ScreenResponse {
  query: string;
  normalized: string;
  script: ScriptType;
  count: number;
  latency_ms: number;
  matches: ScreenMatch[];
}

export type DecisionState = 'accepted' | 'dismissed' | null;

export interface MatchDecision {
  entity_id: string;
  decision: DecisionState;
}
