import type { ICommand, HistoryEntry } from '../types/history';

const MAX_HISTORY = 100;

export class CommandStack {
  private stack: ICommand[] = [];
  private index: number = 0;

  execute(command: ICommand): void {
    command.execute();
    this.stack.splice(this.index);
    this.stack.push({
      ...command,
      timestamp: command.timestamp ?? Date.now()
    });
    this.index = this.stack.length;
    if (this.stack.length > MAX_HISTORY) {
      const overflow = this.stack.length - MAX_HISTORY;
      this.stack.splice(0, overflow);
      this.index -= overflow;
    }
  }

  undo(): ICommand | null {
    if (!this.canUndo()) return null;
    this.index--;
    const command = this.stack[this.index];
    command.undo();
    return command;
  }

  redo(): ICommand | null {
    if (!this.canRedo()) return null;
    const command = this.stack[this.index];
    command.execute();
    this.index++;
    return command;
  }

  canUndo(): boolean {
    return this.index > 0;
  }

  canRedo(): boolean {
    return this.index < this.stack.length;
  }

  getHistory(): HistoryEntry[] {
    return this.stack.map((cmd, i) => ({
      label: cmd.label,
      timestamp: cmd.timestamp ?? 0,
      isActive: i < this.index
    }));
  }

  clear(): void {
    this.stack = [];
    this.index = 0;
  }
}
