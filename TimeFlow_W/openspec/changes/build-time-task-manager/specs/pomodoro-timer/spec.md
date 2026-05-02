# Specification: Pomodoro Timer (规范：番茄钟计时器)

## ADDED Requirements

### Requirement: Start Timer (启动计时器)
A user MUST be able to start a 25-minute Pomodoro session for an active task.
(一个用户**必须**能够为其当前的活跃任务开启一个25分钟的番茄钟会话段。)

#### Scenario: User Starts a Pomodoro Session (场景：用户开启一个番茄钟对话)
- Given a user has selected a task from the task list (假如：用户从列表中选中了一个任务)
- When they click the "Start Focus" button (当：他们点击“开始专注”按钮)
- Then a countdown timer starts from 25:00 at a 1-second interval. (那么：一个倒数计时器从25分00秒以一秒为间隔开始递减。)

### Requirement: Pause and Resume Timer (暂停和恢复计时器)
A user SHALL be able to pause an active Pomodoro session without losing time progress and resume when ready.
(用户**应当**能够暂停一个正活跃的番茄钟会话且不丢失当前的时间进度，并能在准备好时恢复计时。)

#### Scenario: User Pauses Active Timer (场景：用户暂停活跃中的计时器)
- Given a timer is currently at 12:30 running (假如：一个计时器正运行处于12分30秒)
- When the user clicks "Pause" (当：用户点击“暂停”)
- Then the timer halts at 12:30 and the button changes to "Resume". (那么：计时器停在12:30，且按钮文字变为“继续/恢复”)

### Requirement: Complete Timer (完成计时器)
When the countdown hits 00:00, the task's completed Pomodoro count MUST increment, followed by a short break option.
(当倒计时达到00:00时，该任务的已完成番茄钟计数**必须**自增，且随后给出短时间休息提醒。)

#### Scenario: Automatic Task Update After Session Ends (场景：会话结束后自动更新任务状态)
- Given a timer is at 00:01 and counting down (假如：计时器处于00:01并继续倒数)
- When it reaches 00:00 (当：它达到00:00)
- Then an alarm sound notifies the user (那么：闹钟声音将提示用户)
- And the currently selected task's "pomodorosCompleted" counter increases by 1 (并且：当前选中的任务数据的“已完成番茄数”加1)
- And the interface prompts the user for a 5-minute break. (并且：应用向用户发出5分钟休息的UI提示。)
