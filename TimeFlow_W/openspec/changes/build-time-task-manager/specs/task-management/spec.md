# Specification: Task Management (规范：任务管理)

## ADDED Requirements

### Requirement: Create Task (创建任务)
Users MUST be able to create new tasks with a title and an estimated number of Pomodoros (25-minute intervals).
(用户**必须**能够通过输入标题和预估番茄钟数量（25分钟为一个）来创建新任务。)

#### Scenario: User Adds a Simple Task (场景：用户添加简单任务)
- Given the user is on the main task view (假如：用户处于主任务视图)
- When they enter "Fix the login bug" in the task input field and hit enter (当：他们在输入框输入“修复登录问题”并按下回车)
- Then a new uncompleted task "Fix the login bug" should appear in their task list with 0 completed pomodoros. (那么：一个未完成的名为“修复登录问题”的任务应出现在列表中，且已完成番茄数为0)

### Requirement: View and Manage Tasks (查看与管理任务)
Users SHALL see a list of their tasks and MUST have the ability to toggle their completion status or delete them.
(用户**应当**看到他们的任务列表，并**必须**有能力切换其完成状态或完全删除它们。)

#### Scenario: User Completes a Task (场景：用户完成任务)
- Given a task "Read chapter 1" is in the active list (假如：一个“阅读第一章”任务在活跃列表中)
- When the user clicks the checkbox next to it (当：用户点击旁边的复选框)
- Then it is marked as completed and moved or visually updated to reflect its state. (那么：它被标记为已完成并产生视觉更新以反应其状态)

#### Scenario: User Deletes a Task (场景：用户删除任务)
- Given a task "Send email to Bob" exists in the list (假如：存在一个“给Bob发邮件”的任务)
- When the user clicks the delete button (trash icon) for that task (当：用户点击删除按钮（垃圾桶图标）)
- Then the task is completely removed from the system. (那么：该任务将彻底从系统中被移出并清理)
