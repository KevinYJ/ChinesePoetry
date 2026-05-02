import { Component, OnInit, OnDestroy } from '@angular/core';
import { TaskService, Task } from '../task.service';

@Component({
  selector: 'app-timer',
  templateUrl: './timer.component.html',
  styleUrls: ['./timer.component.css']
})
export class TimerComponent implements OnInit, OnDestroy {
  readonly TIME_POMODORO = 25 * 60;
  readonly TIME_SHORT_BREAK = 5 * 60;
  readonly TIME_LONG_BREAK = 15 * 60;

  mode: 'pomodoro' | 'short_break' | 'long_break' = 'pomodoro';
  timeLeft: number = this.TIME_POMODORO;
  isRunning: boolean = false;
  timerInterval: any;

  constructor(public taskService: TaskService) {}

  ngOnInit() {
    this.updateTheme();
  }

  ngOnDestroy() {
    this.pauseTimer();
  }

  get displayTime(): string {
    const min = Math.floor(this.timeLeft / 60).toString().padStart(2, '0');
    const sec = (this.timeLeft % 60).toString().padStart(2, '0');
    return `${min}:${sec}`;
  }

  get activeTask() {
    return this.taskService.getActiveTask();
  }

  setMode(m: 'pomodoro' | 'short_break' | 'long_break') {
    this.pauseTimer();
    this.mode = m;
    if (m === 'pomodoro') this.timeLeft = this.TIME_POMODORO;
    else if (m === 'short_break') this.timeLeft = this.TIME_SHORT_BREAK;
    else if (m === 'long_break') this.timeLeft = this.TIME_LONG_BREAK;
    this.updateTheme();
  }

  updateTheme() {
    // A quick hack to update document body since app handles theme
    const themeMap: Record<string, string> = {
      pomodoro: '#ba4949',
      short_break: '#38858a',
      long_break: '#397097'
    };
    document.body.style.backgroundColor = themeMap[this.mode] || '#ba4949';
  }

  toggleTimer() {
    if (this.isRunning) {
      this.pauseTimer();
    } else {
      this.startTimer();
    }
  }

  startTimer() {
    if (this.isRunning) return;
    this.isRunning = true;
    this.timerInterval = setInterval(() => {
      this.timeLeft--;
      if (this.timeLeft <= 0) {
        this.handleTimerComplete();
      }
    }, 1000);
  }

  pauseTimer() {
    if (!this.isRunning) return;
    clearInterval(this.timerInterval);
    this.isRunning = false;
  }

  handleTimerComplete() {
    this.pauseTimer();
    const alarm = document.getElementById('alarm-sound') as HTMLAudioElement;
    if (alarm) alarm.play().catch(e => console.log('Audio fail', e));

    if (this.mode === 'pomodoro' && this.activeTask) {
      this.taskService.incrementPomodoro(this.activeTask.id);
      this.setMode('short_break');
    } else {
      this.setMode('pomodoro');
    }
  }

  skipTimer() {
    this.handleTimerComplete();
  }
}
