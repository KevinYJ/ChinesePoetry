# Specification: Angular UI Framework (规范：基于 Angular 前端重构)

## MODIFIED Requirements

### Requirement: Migrate Frontend Architecture (变更前端底层框架)
The application MUST be fully migrated to the Angular framework while retaining its identical "Focus To-Do" theme and local storage logic. 
(应用程序**MUST**（必须）在保留其原始“指尖时光”的主题颜色风格外观和 localStorage 原理基础上，全盘迁移至 Angular 框架架构上。)

#### Scenario: App runs via Angular (场景：应用由Angular编译运行)
- Given a previously vanilla JS project (假如这是个纯JS项目)
- When the developer generates and serves an Angular app (`ng serve`) (当开发者启动`ng serve`命令之后)
- Then the app presents fully functioning Pomodoro and Task systems in the browser. (那么该页面通过浏览器显示出了完备的番茄钟系统以及任务列表框架结构)

### Requirement: Extract Reusable Services (抽取后台核心数据服务层)
Data interactions MUST be abstracted into an Angular Injectable Service (`TaskService`) handling `window.localStorage`.
(数据交互层**MUST**（必须）抽象解耦为一个 Angular `Injectable` 服务负责和浏览器 `localStorage` 的通信。)

#### Scenario: Saving Task into Service (场景：利用Service跨组件保存数据)
- Given a task input component and a running `TaskService` (假如提供一个任务输入框组件和它的后台 Service 运行服务)
- When substituting raw `localStorage.setItem` for `this.taskService.addTask(title, est)` (当把原来简陋直接的调用代替为对Service的方法执行)
- Then the Service correctly proxies down the `JSON.stringify` logic keeping the structure intact. (那么服务自身会接管所有持久化字符串代理操作并保存至浏览器内核。)
