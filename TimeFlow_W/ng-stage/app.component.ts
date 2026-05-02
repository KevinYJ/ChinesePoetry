import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { TaskService, Task } from './task.service';
import { TimerComponent } from './timer.component';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, FormsModule, TimerComponent],
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.css']
})
export class AppComponent implements OnInit {
  newTaskTitle = '';
  newTaskPomodoros = 1;

  constructor(public taskService: TaskService) {}

  ngOnInit() {}

  get tasks() {
    return this.taskService.getTasks();
  }

  get activeTask() {
    return this.taskService.getActiveTask();
  }

  addTask() {
    if (this.newTaskTitle.trim()) {
      this.taskService.addTask(this.newTaskTitle.trim(), this.newTaskPomodoros);
      this.newTaskTitle = '';
      this.newTaskPomodoros = 1;
    }
  }

  toggleComplete(id: string, event: Event) {
    event.stopPropagation();
    this.taskService.toggleTaskComplete(id);
  }

  deleteTask(id: string, event: Event) {
    event.stopPropagation();
    this.taskService.deleteTask(id);
  }

  selectTask(id: string) {
    this.taskService.setActiveTask(id);
  }
}
