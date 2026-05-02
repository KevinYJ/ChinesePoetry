import os
import json
import time
import argparse
from pathlib import Path
from typing import Dict, Any, List

# -----------------------------------------------------------------------------
# Configuration
# -----------------------------------------------------------------------------

import sys
import argparse
import time
from pathlib import Path

# Force unbuffered output for immediate feedback
print("Initializing script...", flush=True) 
sys.stdout.reconfigure(encoding='utf-8')
print("Stdio reconfigured.", flush=True)


# -----------------------------------------------------------------------------
# Configuration
# -----------------------------------------------------------------------------

# Use the key provided by the user previously
API_KEY = os.environ.get("DEEPSEEK_API_KEY", "sk-160131875a8c47f39503390e8c9d602d")

# DeepSeek config
BASE_URL = "https://api.deepseek.com"
MODEL_NAME = "deepseek-chat" 

# Default Paths (Windows)
DEFAULT_SOURCE_DIR = r"D:\AI Tools\chinese-poetry"
DEFAULT_OUTPUT_DIR = r"D:\AI Tools\chinese-poetry-enriched"

# -----------------------------------------------------------------------------
# Setup Client
# -----------------------------------------------------------------------------
client = None

def get_client():
    global client
    if client:
        return client
        
    print("   [Init] Connecting to AI Provider...")
    try:
        from openai import OpenAI
    except ImportError:
        print("   [Init] Installing openai package...")
        os.system("pip install openai")
        from openai import OpenAI

    client = OpenAI(api_key=API_KEY, base_url=BASE_URL)
    return client

PROMPT_TEMPLATE = """
你需要为以下这首古诗生成详细的解释。请返回严格合法的JSON格式。

诗名: {title}
作者: {author}
内容:
{paragraphs}

請返回如下JSON结构的解释（不要包含MarkDown代码块标记，只返回纯JSON字符串）:
{{
    "explanation": {{
        "background": "创作背景...",
        "notes": "注释（针对特定词语的解释）...",
        "appreciation": "赏析...",
        "theme": "主题思想..."
    }},
    "classification": {{
        "form": "体裁/文学形式 (e.g. 五言绝句, 宋词, 乐府)",
        "subject": "题材/内容主题 (e.g. 边塞至, 田园, 离别)",
        "mood": "情感基调 (e.g. 悲愤, 豪迈, 恬淡)",
        "style": "作者/流派 (e.g. 豪放派, 婉约派, 现实主义)",
        "context": "创作背景/用途 (e.g. 送别友人, 咏史怀古)"
    }},
    "keywords": ["关键词1", "关键词2", "关键词3"]
}}
"""

def generate_explanation(poem: Dict[str, Any]) -> Dict[str, Any]:
    """Generates explanation for a single poem using the Gemini API with retry logic."""
    title = poem.get("title", "")
    if not title:
        title = poem.get("rhythmic", "")

    paragraphs = "\n".join(poem.get("paragraphs", []))
    prompt = PROMPT_TEMPLATE.format(
        title=title,
        author=poem.get("author", ""),
        paragraphs=paragraphs
    )

    max_retries = 10
    base_delay = 5

    for attempt in range(max_retries):
        try:
            cli = get_client()
            response = cli.chat.completions.create(
                model=MODEL_NAME,
                messages=[
                    {"role": "system", "content": "You are a helpful assistant expert in Chinese classical poetry."},
                    {"role": "user", "content": prompt}
                ],
                response_format={"type": "json_object"}, 
                temperature=0.7
            )
            content = response.choices[0].message.content
            return json.loads(content)

        except Exception as e:
            error_str = str(e)
            # Handle Rate Limits (429) or Server Overload (503/500)
            if "429" in error_str or "ResourceExhausted" in error_str or "503" in error_str:
                delay = base_delay * (2 ** attempt)
                # Cap delay at 60 seconds
                delay = min(delay, 60)
                print(f"   [!] Rate limit hit for '{title}'. Retrying in {delay}s... (Attempt {attempt+1}/{max_retries})")
                time.sleep(delay)
            else:
                print(f"   [x] Error generating for '{title}': {e}")
                return None
    
    print(f"   [x] Failed to generate for '{title}' after {max_retries} retries.")
    return None

def process_file(source_file: Path, output_file: Path, dry_run: bool = False, limit: int = None):
    """Process a single JSON file."""
    
    # Skip if output already exists and is fully processed? 
    # For now, we will read source, and if output exists, we read it to check for progress.
    
    if not source_file.exists():
        print(f"Source file not found: {source_file}")
        return

    try:
        with open(source_file, 'r', encoding='utf-8') as f:
            data = json.load(f)
    except Exception as e:
        print(f"Error reading {source_file}: {e}")
        return

    if not isinstance(data, list):
        # Some chinese-poetry files might not be lists (e.g. authors files), skip them
        return

    # Filter for poems (usually have 'paragraphs' and 'title')
    poems_to_process = [p for p in data if isinstance(p, dict) and "paragraphs" in p]
    if not poems_to_process:
        return

    print(f"--> Processing {source_file.name} ({len(poems_to_process)} poems)")

    # Load existing progress if available
    existing_data = []
    processed_titles = set()
    
    if output_file.exists():
        try:
            with open(output_file, 'r', encoding='utf-8') as f:
                existing_data = json.load(f)
                if isinstance(existing_data, list):
                    for p in existing_data:
                        if "explanation" in p and p["explanation"]:
                            processed_titles.add(p.get("id", p.get("title"))) # Use ID if avail, else title
        except json.JSONDecodeError:
            print("   Output file corrupted, starting fresh.")
            existing_data = []
    
    # Create a map of existing poems for easy lookup/update
    # We want to preserve specific structure of source but add explanations
    # Strategy: Start with source list. update with existing explanations. process missing.
    
    final_list = []
    modified_count = 0

    def get_unique_id(p_obj):
        if "id" in p_obj:
            return str(p_obj["id"])
        
        # Fallback for Song Ci (rhythmic) or others
        title = p_obj.get("title", "")
        if not title:
            title = p_obj.get("rhythmic", "")
            
        author = p_obj.get("author", "")
        
        # Use first paragraph as content signature
        content_sig = ""
        if "paragraphs" in p_obj and p_obj["paragraphs"]:
             content_sig = str(p_obj["paragraphs"][0])
             
        return f"{author}::{title}::{content_sig}"
    
    # Pre-fill final_list with source items
    # Check if we have an explanation in existing_data
    # This maps ID (or title) -> explanation object
    explanation_map = {}
    classification_map = {}
    keywords_map = {}
    
    for p in existing_data:
        p_id = get_unique_id(p)
        if "explanation" in p:
             explanation_map[p_id] = p["explanation"]
        if "classification" in p:
             classification_map[p_id] = p["classification"]
        if "keywords" in p:
             keywords_map[p_id] = p["keywords"]

    # Identify poems needing processing
    work_items = []

    for i, poem in enumerate(data):
        if not isinstance(poem, dict) or "paragraphs" not in poem:
            final_list.append(poem)
            continue
            
        p_id = get_unique_id(poem)
        
        # Check if we already have ALL enriched fields
        if p_id in explanation_map and p_id in classification_map and p_id in keywords_map:
            poem["explanation"] = explanation_map[p_id]
            poem["classification"] = classification_map[p_id]
            poem["keywords"] = keywords_map[p_id]
            final_list.append(poem)
            continue
            
        # Check limit logic relative to total modified *planned*? 
        if limit and len(work_items) >= limit:
            # Check for partial existing data to backfill
            if p_id in explanation_map: poem["explanation"] = explanation_map[p_id]
            if p_id in classification_map: poem["classification"] = classification_map[p_id]
            if p_id in keywords_map: poem["keywords"] = keywords_map[p_id]
            final_list.append(poem)
            continue

        # Add to work items
        work_items.append((i, poem))
        # Add placeholder to final_list for now (will update by index later)
        final_list.append(poem)

    if not work_items:
        # Check if we need to save (maybe we backfilled some items?)
        # For simplicity, if structure changed or we want consistent output, save.
        if not output_file.exists(): 
             output_file.parent.mkdir(parents=True, exist_ok=True)
             with open(output_file, 'w', encoding='utf-8') as f:
                json.dump(final_list, f, ensure_ascii=False, indent=2)
        print(f"[{source_file.name}] No new poems to process.")
        return

    print(f"[{source_file.name}] -> {output_file}")
    print(f"[{source_file.name}] Processing {len(work_items)} poems...")

    completed_count = 0
    
    # Process sequentially within file, but files are processed in parallel
    for idx, p in work_items:
        poem_ref = final_list[idx]
        
        if dry_run:
            res = {"explanation": {"dry_run": True}, "classification": {"dry_run": True}, "keywords": ["dry_run"]}
        else:
            res = generate_explanation(p)
        
        if res:
            if "explanation" in res: poem_ref["explanation"] = res["explanation"]
            if "classification" in res: poem_ref["classification"] = res["classification"]
            if "keywords" in res: poem_ref["keywords"] = res["keywords"]
            
            completed_count += 1
            print(f"   [{source_file.name}] Enriched: {poem_ref.get('title')}")
            
            # Save every 5 items
            if completed_count % 5 == 0:
                output_file.parent.mkdir(parents=True, exist_ok=True)
                with open(output_file, 'w', encoding='utf-8') as f:
                    json.dump(final_list, f, ensure_ascii=False, indent=2)

    # Final save
    output_file.parent.mkdir(parents=True, exist_ok=True)
    with open(output_file, 'w', encoding='utf-8') as f:
        json.dump(final_list, f, ensure_ascii=False, indent=2)
        
    print(f"[{source_file.name}] Done. Saved {completed_count} new.")

def main():
    parser = argparse.ArgumentParser(description="Enrich Chinese poetry with AI explanations.")
    parser.add_argument("--source", default=DEFAULT_SOURCE_DIR, help=f"Source directory")
    parser.add_argument("--dest", default=DEFAULT_OUTPUT_DIR, help=f"Destination directory")
    parser.add_argument("--limit", type=int, help="Limit number of poems per file")
    parser.add_argument("--dry-run", action="store_true", help="Mock run")
    parser.add_argument("--workers", type=int, default=15, help="Concurrent files")
    
    args = parser.parse_args()

    source_path = Path(args.source)
    dest_path = Path(args.dest)
    
    if not source_path.exists():
        print(f"Error: Source path does not exist: {source_path}")
        return

    print("==================================================")
    print(f"Starting Poetry Enrichment (File-Level Parallelism)")
    print(f"Source:  {source_path}")
    print(f"Dest:    {dest_path}")
    print(f"Model:   {MODEL_NAME}")
    print(f"Workers: {args.workers}")
    print("==================================================")

    # Collect tasks
    tasks = []

    if source_path.is_file():
        tasks.append((source_path, dest_path / source_path.name))
    else:
        # Recursive walk
        for root, dirs, files in os.walk(source_path):
            files.sort()
            for file in files:
                if file.endswith(".json") and not file.startswith("authors"):
                     file_path = Path(root) / file
                     rel_path = file_path.relative_to(source_path)
                     out_path = dest_path / rel_path
                     tasks.append((file_path, out_path))
    
    print(f"Found {len(tasks)} files to process.")
    
    from concurrent.futures import ThreadPoolExecutor
    
    def worker(task):
        src, dst = task
        try:
            process_file(src, dst, args.dry_run, args.limit)
        except Exception as e:
            print(f"Error processing {src.name}: {e}")

    with ThreadPoolExecutor(max_workers=args.workers) as executor:
        executor.map(worker, tasks)

if __name__ == "__main__":
    main()
