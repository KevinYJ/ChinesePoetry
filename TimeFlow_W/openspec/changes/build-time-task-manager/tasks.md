# Tasks: Build Time and Task Management Application (任务：构建时间和任务管理应用程序)

- [x] 1. **Setup Project Structure (设置项目结构)**
   - Create `index.html`, `styles.css`, and `app.js`. (创建主文件)
   - Include basic responsive layout elements (header, task list area, timer area). (包含基础响应式布局：页眉、任务列表区、计时器区)
   - *Validation*: Opening `index.html` displays basic layout without errors in browser console. (验证：打开网页能显示无报错的基础布局。)

- [x] 2. **Implement Task Display and Storage (实现任务展示与存储)**
   - Write JS functions to list, add, complete, and delete tasks arrays. (编写JS增删改查任务数组。)
   - Bind them to local storage using JSON.stringify/JSON.parse. (利用 JSON 方法绑定至 localStorage。)
   - *Validation*: Adding a task persists after a browser refresh. (验证：刷新浏览器后添加的任务依然存在。)

- [x] 3. **Build Task List UI Interactions (搭建任务列表 UI 交互)**
   - Connect physical buttons and Enter key inputs in `index.html` to JS functions. (连接 index.html 中的按钮和回车键到对应 JS 函数。)
   - Render the array of tasks as HTML elements with Checkbox and Delete icons. (将任务数组渲染成带有复选框和删除图标的 HTML 元素。)
   - *Validation*: Users can add a task visually and it appears instantly. Checking finishes it, clicking delete removes it. (验证：视觉上可实时添加、完成或删除任务。)

- [x] 4. **Develop Timer Core Logic (开发计时器核心逻辑)**
   - Create countdown logic with `setInterval()` parsing minutes and seconds. (使用 `setInterval()` 实现倒计时的分秒解析逻辑。)
   - Implement pause/resume functionalities. (实现暂停和恢复功能。)
   - *Validation*: Start timer prints correctly cascading times to console, pause stops decrement, resume continues decrement. (验证：计时器开始后正常递减，暂停则停止，恢复则继续。)

- [x] 5. **Integrate Timer UI and Task Selection (集成计时器 UI 以及任务点选功能)**
   - Connect UI start/pause buttons to Timer Logic. (连接页面交互到上述计时器逻辑。)
   - Render active task Title in the timer area. (在计时器区域显示当前被激活的任务标题。)
   - On completion (00:00), update the selected active task's Pomodoros array/count in local storage and refresh the UI. (当计时到 00:00 时，给该选中任务更新在 localStorage 中的番茄钟计数，并刷新界面。)
   - *Validation*: Clicking "Start" on a task starts a ticking UI clock. Letting it finish increases the count icon properly. (验证：点击任务的“开始”出现走字时钟；倒计时结束时完成次数图标+1。)

- [x] 6. **Polish, Aesthetics and Notification (视觉打磨、美化及通知提示)**
   - Apply final colors, modern typography, and hover effects. (应用最终的现代配色、字体及悬浮动画等。)
   - Add a ping/alert sound element that triggers upon Pomodoro completion. (当番茄钟完成时播放滴答声音效提示。)
   - *Validation*: App looks similar to a professional time management tool (like Focus To-Do), with clear visual cues and notifications. (验证：该应用看起来像一款专业的时间管理工具（如指尖时光），具备清晰的视觉提示线索。)
