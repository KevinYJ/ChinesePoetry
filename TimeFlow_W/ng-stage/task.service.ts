import { Injectable } from '@angular/core';

export interface Task {
  id: string;
  title: string;
  completed: boolean;
  pomodorosEstimated: number;
  pomodorosCompleted: number;
}

@Injectable({
  providedIn: 'root'
})
export class TaskService {
  private storageKey = 'focusToDo_tasks_ng';
  private tasks: Task[] = [];
  private activeTaskId: string | null = null;

  constructor() {
    const saved = localStorage.getItem(this.storageKey);
    if (saved) {
      try {
        this.tasks = JSON.parse(saved);
      } catch (e) {
        this.tasks = [];
      }
    }
  }

  getTasks(): Task[] {
    return this.tasks;
  }

  addTask(title: string, estimated: number) {
    const newTask: Task = {
      id: Date.now().toString(),
      title,
      completed: false,
      pomodorosEstimated: estimated || 1,
      pomodorosCompleted: 0
    };
    this.tasks.push(newTask);
    this.save();
    
    // Auto-select if first
    if (this.tasks.length === 1) {
      this.setActiveTask(newTask.id);
    }
  }

  toggleTaskComplete(id: string) {
    const task = this.tasks.find(t => t.id === id);
    if (task) {
      task.completed = !task.completed;
      this.save();
    }
  }

  deleteTask(id: string) {
    this.tasks = this.tasks.filter(t => t.id !== id);
    if (this.activeTaskId === id) {
      this.activeTaskId = null;
    }
    this.save();
  }

  getActiveTask(): Task | undefined {
    return this.tasks.find(t => t.id === this.activeTaskId);
  }

  setActiveTask(id: string) {
    this.activeTaskId = id;
  }

  incrementPomodoro(id: string) {
    const task = this.tasks.find(t => t.id === id);
    if (task) {
      task.pomodorosCompleted += 1;
      this.save();
    }
  }

  private save() {
    localStorage.setItem(this.storageKey, JSON.stringify(this.tasks));
  }
}
