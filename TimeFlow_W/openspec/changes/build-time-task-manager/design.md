# Design: Time and Task Management System (设计：时间和任务管理系统)

## Overview (概述)
This document covers the architectural and structural design of the Time and Task Management Application ("指尖时光" clone). / 本文档涵盖了任务和时间管理应用（“指尖时光”复刻版）的架构和结构设计。

## Technology Stack (技术栈)
- **Frontend Core (前端核心)**: Vanilla HTML, CSS, JavaScript. / 原生 HTML，CSS，JavaScript。
- **Data Persistence (数据持久化)**: `window.localStorage` to store tasks (ID, text, Pomodoro count, status). / 使用 `window.localStorage` 存储任务（ID、文本、番茄钟数量、完成状态）。

## Component Architecture (组件架构)
- **Task List View (任务列表视图)**: Displays tasks in a list. Supports adding new tasks, marking as done, deleting, and selecting a task to start a Pomodoro. / 列表显示任务，支持添加新任务、标记为已完成、删除任务，并可选择一个任务来开启一个番茄钟。
- **Timer View (计时器视图)**: Pomodoro timer interface tracking current task focus. Provides Start/Pause/Stop actions with a visual clock countdown. / 番茄钟界面，追踪当前专注任务。提供带有倒数视觉效果的开始/暂停/停止操作。

## Trade-offs (权衡)
- **Local Storage vs. Cloud Database**: Local storage is chosen to conform with "straightforward, minimal implementations" guardrail. Future enhancements can migrate to a cloud database once user persistence is requested. / 选择本地存储以符合“优先简单、最简实现”的要求。后续迭代如果用户需要数据持久化/跨设备，可迁移至云数据库。
- **Vanilla vs Framework**: While React or Vue would provide better state management, vanilla web technologies keep the footprint minimal for the initial proposal. / 尽管 React 或 Vue 提供更好的状态管理，但原生Web技术能在此初期提案中保持最小依赖。

## State Management (状态管理)
Tasks will be defined as an array of objects. Example schema (任务将被定义为对象数组组合。模型示例):
```json
{
  "id": "abc-123",
  "title": "Fix bug in system (修复系统Bug)",
  "completed": false,
  "pomodorosEstimated": 2,
  "pomodorosCompleted": 0
}
```
