# Tasks: Migrate Frontend to Angular (任务：迁移前端至Angular)

- [x] 1. **Scaffold Angular Application (搭建Angular基础应用)**
   - Initialize new project via Angular CLI `ng new src --routing=false --style=css` and move it to the root if needed. (利用 Angular CLI `ng new` 初始化新工程。)
   - *Validation*: `ng serve` starts the app successfully. (验证：通过 `ng serve` 成功在本地启动跑起空工程。)

- [x] 2. **Port CSS Variables and Global Styles (迁移CSS与全局样式)**
   - Move styles from the existing `styles.css` to Angular's `src/styles.css` or component stylesheets. (把原本的 `styles.css` 移进 Angular 全局或主组件内。)
   - Enable FontAwesome link in Angular's `index.html`. (为 Angular 的 `index.html` 添加 FontAwesome 字体图标依赖。)
   - *Validation*: Basic background color and font families reflect the original styling. (验证：跑起来后网页背景能够呈现原始配置和默认字体。)

- [x] 3. **Develop Core Service (`TaskService`) (部署核心任务服务 `TaskService`)**
   - Implement `@Injectable()` service to manage the tasks array. (创建带有 `@Injectable()` 绑定的单例服务)
   - Read from `localStorage` on init, save on changes. (初始化时从 `localStorage` 回读数据并在修改时保存)
   - *Validation*: Hardcoded adding a task to the service reflects on localStorage. (手工测试添加能够存入原本对应的本地存储键中。)

- [x] 4. **Port Timer Logic & UI (迁移倒计时逻辑和组件)**
   - Extract the Timer section HTML onto a `TimerComponent`. (分离界面上的“计时器卡片”为独立的 `TimerComponent`)
   - Handle interval countdown bounds, skip, short/long mode changes. (控制分秒递减、状态栏颜色跳转及播放倒计时音效逻辑)
   - *Validation*: Starting, stopping, skipping visually functions equivalently to the vanilla app. (开始/停止等功能和旧版行为一致。)

- [x] 5. **Port Task List UI (迁移任务列表与项组件)**
   - Build `TaskListComponent` encapsulating the input row and looping `TaskItemComponent`. (创建 `TaskListComponent` 以打包输入框和项目生成器)
   - Allow user to add, check off, and delete by dispatching to `TaskService`. (接入 `TaskService` 允许增删改查。)
   - Emits an event on task select to update the timer focus. (绑定对应操作告知计时器所选任务标题。)
   - *Validation*: The tasks panel behaves identically to the vanilla implementation. (任务管理增删改完全对等旧版功能。)
