# 诗词分析 AI 脚本

使用 AI 对中国古诗词数据集进行自动化丰富和校验的工具集。

## 功能概述

本工具集包含两个脚本，用于将原始古诗词 JSON 数据集扩展为带有 AI 解析内容的富文本数据集：

| 脚本 | 功能 |
|------|------|
| `enrich_poetry.py` | 调用 AI API，为每首诗词自动生成解释、赏析、分类等内容 |
| `doublecheck.py` | 校验丰富后的数据集，生成缺失或不完整条目的报告 |

---

## enrich_poetry.py — 诗词 AI 丰富脚本

遍历源数据目录中的所有诗词 JSON 文件，调用 [DeepSeek](https://api.deepseek.com) API，为每首诗词生成以下结构化内容并保存到输出目录：

**生成字段：**
- `explanation`：诗词解释，包含创作背景、注释、赏析、主题思想
- `classification`：分类标签，包含体裁、题材、情感基调、流派、创作背景
- `keywords`：关键词列表

**特性：**
- 支持断点续传：跳过已完成的诗词，可随时中断后继续
- 多文件并发处理（默认 15 个并发工作线程）
- 自动重试限流（遇到 429/503 响应时按指数退避策略重试）
- 每处理 5 首自动保存一次，防止数据丢失

### 用法

```bash
python enrich_poetry.py [选项]
```

| 参数 | 默认值 | 说明 |
|------|--------|------|
| `--source` | `D:\AI Tools\chinese-poetry` | 源数据目录或单个文件 |
| `--dest` | `D:\AI Tools\chinese-poetry-enriched` | 输出目录 |
| `--workers` | `15` | 并发处理文件数 |
| `--limit` | 无 | 每个文件最多处理的诗词数量 |
| `--dry-run` | 否 | 模拟运行，不实际调用 AI |

**示例：**
```bash
# 处理单个文件，限制 10 首进行测试
python enrich_poetry.py --source "D:\AI Tools\chinese-poetry\tang\poet.tang.0.json" --limit 10

# 模拟运行验证流程
python enrich_poetry.py --dry-run
```

### 配置

脚本默认从环境变量 `DEEPSEEK_API_KEY` 读取 API Key：

```bash
# PowerShell
$env:DEEPSEEK_API_KEY = "your_api_key_here"
python enrich_poetry.py
```

---

## doublecheck.py — 丰富数据校验脚本

扫描源数据目录与输出目录，检查每个诗词文件的丰富状态，并将结果写入 `doublecheck_report.txt`。

**检查项：**
- 未生成对应输出文件的源文件（`[MISSING FILES]`）
- 输出文件存在，但其中部分诗词缺少 `explanation` 字段的文件（`[INCOMPLETE FILES]`）

### 用法

```bash
python doublecheck.py
```

运行完成后，当前目录下会生成 `doublecheck_report.txt`，列出所有需要补充处理的文件及缺失数量。

---

## 数据目录结构

```
D:\AI Tools\
├── chinese-poetry\          # 源数据目录（原始诗词 JSON）
│   ├── tang\
│   │   ├── poet.tang.0.json
│   │   └── ...
│   └── ...
└── chinese-poetry-enriched\ # 输出目录（AI 丰富后的 JSON，结构与源目录相同）
    ├── tang\
    │   ├── poet.tang.0.json
    │   └── ...
    └── ...
```

---

## 环境依赖

- Python 3.8+
- `openai` 包（首次运行时自动安装）

手动安装：
```bash
pip install openai
```
