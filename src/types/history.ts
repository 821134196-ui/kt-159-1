export interface ICommand {
  id: string;
  label: string;
  timestamp?: number;
  execute(): void;
  undo(): void;
}

export interface HistoryEntry {
  label: string;
  timestamp: number;
  isActive: boolean;
}
