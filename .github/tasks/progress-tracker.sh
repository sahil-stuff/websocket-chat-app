#!/bin/bash
# Progress Tracker Script
# Scans all task files and calculates completion percentage

echo "========================================="
echo "WebSocket Migration Progress Tracker"
echo "========================================="
echo ""

total_tasks=0
completed_tasks=0

# Find all markdown files in tasks directory
while IFS= read -r file; do
    if [ -f "$file" ]; then
        file_total=$(grep -c '^\- \[ \]' "$file" 2>/dev/null || echo 0)
        file_completed=$(grep -c '^\- \[✓\]' "$file" 2>/dev/null || echo 0)
        
        total_tasks=$((total_tasks + file_total + file_completed))
        completed_tasks=$((completed_tasks + file_completed))
    fi
done < <(find .github/tasks -name "*.md" -type f)

if [ $total_tasks -gt 0 ]; then
    percentage=$((completed_tasks * 100 / total_tasks))
    echo "Total Tasks: $total_tasks"
    echo "Completed: $completed_tasks"
    echo "Remaining: $((total_tasks - completed_tasks))"
    echo "Progress: $percentage%"
    echo ""
    
    # Visual progress bar
    filled=$((percentage / 2))
    empty=$((50 - filled))
    printf "["
    printf "%${filled}s" | tr ' ' '='
    printf "%${empty}s" | tr ' ' '-'
    printf "] $percentage%%\n"
else
    echo "No tasks found!"
fi

echo ""
echo "========================================="
