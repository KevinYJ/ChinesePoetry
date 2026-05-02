import os
import json
import sys
from pathlib import Path

# Force utf-8 output for Windows consoles
sys.stdout.reconfigure(encoding='utf-8')

SOURCE_DIR = r"D:\AI Tools\chinese-poetry"
ENRICHED_DIR = r"D:\AI Tools\chinese-poetry-enriched"

def check_enrichment():
    print(f"Checking for missing enrichments...")
    print(f"Source: {SOURCE_DIR}")
    print(f"Enriched: {ENRICHED_DIR}")
    
    missing_files = []
    incomplete_files = []
    
    for root, dirs, files in os.walk(SOURCE_DIR):
        for file in files:
            if not file.endswith(".json"):
                continue
            
            # Skip likely non-poem files
            if "authors" in file.lower():
                continue
                
            source_path = Path(root) / file
            rel_path = source_path.relative_to(SOURCE_DIR)
            enriched_path = Path(ENRICHED_DIR) / rel_path
            
            # 1. Check if source has poems
            try:
                with open(source_path, 'r', encoding='utf-8') as f:
                    data = json.load(f)
            except Exception as e:
                # print(f"Error reading source {rel_path}: {e}")
                continue
                
            if not isinstance(data, list):
                continue
                
            # Filter for likely poems (has paragraphs)
            poems = [p for p in data if isinstance(p, dict) and "paragraphs" in p]
            if not poems:
                continue
                
            # 2. Check if enriched file exists
            if not enriched_path.exists():
                missing_files.append(str(rel_path))
                continue
                
            # 3. Check for specific missing explanations
            try:
                with open(enriched_path, 'r', encoding='utf-8') as f:
                    enriched_data = json.load(f)
            except Exception as e:
                print(f"Error reading enriched {rel_path}: {e}")
                continue
                
            # Map enriched poems by ID or content/index?
            # Since the enricher preserves order, we can check matching indices or just count.
            # But the enricher might skip invalid items.
            # Best check: Iterating the enriched data and counting how many 'poems' (with paragraphs) are missing 'explanation'.
            
            missing_count = 0
            for item in enriched_data:
                if isinstance(item, dict) and "paragraphs" in item:
                    # It's a poem
                    if "explanation" not in item:
                        missing_count += 1
            
            if missing_count > 0:
                incomplete_files.append((str(rel_path), missing_count, len(poems)))

    # Write report to file
    with open("doublecheck_report.txt", "w", encoding="utf-8") as f:
        f.write("="*50 + "\n")
        f.write("FILES WITH MISSING EXPLANATIONS\n")
        f.write("="*50 + "\n")
        
        if not missing_files and not incomplete_files:
            f.write("All verified files appear fully enriched!\n")
        
        if missing_files:
            f.write("\n[MISSING FILES] (Enriched file does not exist)\n")
            for file in missing_files:
                f.write(f" - {file}\n")

        if incomplete_files:
            f.write("\n[INCOMPLETE FILES] (Some poems missing explanation)\n")
            for file, missing, total in incomplete_files:
                f.write(f" - {file} : Missing {missing}/{total}\n")
    
    print("Report generated: doublecheck_report.txt")

if __name__ == "__main__":
    check_enrichment()
