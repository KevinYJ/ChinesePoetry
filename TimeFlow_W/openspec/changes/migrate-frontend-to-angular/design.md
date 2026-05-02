# Design: Angular Frontend Migration (设计：前端迁移Angular设计理念)

## Architecture Changes (架构变更)
- **Framework (前端框架)**: Move from Vanilla JS/HTML/CSS to Angular (CLI). (从纯 JS 转变成基于 Angular CLI 构建的项目体系)
- **Componentization (组件拆分)**: 
  - `TimerComponent`: Handles countdown, mode switching, buttons. (负责计时倒数、番茄钟模式切换以及播放警告声)
  - `TaskListComponent`: Handles iterating over tasks, adding, completing, deleting. (负责列表项循环、新增、标记打勾及删除)
  - `TaskItemComponent`: Defines individual tasks visually. (任务视觉卡片组件)
- **Services (服务注入)**:
  - `TaskService`: A singleton service managing `localStorage` syncing and managing state. Allows the components to remain purely visual. (通过单一单例模式的依赖注入服务管理任务状态和`localStorage`同步)

## Trade-offs (方案取舍)
- Angular introduces extra weight vs minimal vanilla JS (Angular CLI build, node_modules) but adheres to the user's explicit request for framework restructuring, offering tighter scaling down the line. (比起前期的原生极简，Angular显然加重了项目文件规模（构建和各种Node模块），但满足了用户显式的“改用Angular栈”要求。)
