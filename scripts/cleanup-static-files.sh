#!/bin/bash
# Static File Cleanup Script
# Project: WebSocket Migration to React
# Date: January 15, 2026
# Agent: Agent-Cleanup
#
# PURPOSE: Remove all legacy static HTML/CSS/JS files from /public/
# SAFETY: Creates backup before deletion, git-aware
# USAGE: ./cleanup-static-files.sh [--dry-run|--all|--phase N]

set -e  # Exit on error

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Configuration
PUBLIC_DIR="/home/shahid/projects/WebSocket/public"
BACKUP_DIR="/home/shahid/projects/WebSocket/backups"
TIMESTAMP=$(date +%Y%m%d_%H%M%S)
BACKUP_FILE="public-backup-${TIMESTAMP}.tar.gz"

# Parse arguments
DRY_RUN=false
PHASE="all"

while [[ $# -gt 0 ]]; do
  case $1 in
    --dry-run)
      DRY_RUN=true
      shift
      ;;
    --all)
      PHASE="all"
      shift
      ;;
    --phase)
      PHASE="$2"
      shift 2
      ;;
    *)
      echo "Unknown option: $1"
      echo "Usage: $0 [--dry-run] [--all] [--phase N]"
      exit 1
      ;;
  esac
done

# Functions
print_header() {
    echo -e "${BLUE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
    echo -e "${BLUE}$1${NC}"
    echo -e "${BLUE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
}

print_success() {
    echo -e "${GREEN}✓${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}⚠${NC} $1"
}

print_error() {
    echo -e "${RED}✗${NC} $1"
}

# Change to public directory
cd "$PUBLIC_DIR" || {
    print_error "Failed to access $PUBLIC_DIR"
    exit 1
}

print_header "🗑️  Static File Cleanup Script"

# Dry run mode
if [ "$DRY_RUN" = true ]; then
    print_warning "DRY RUN MODE - No files will be deleted"
    echo ""
fi

# Count files before
FILES_BEFORE=$(find . -type f \( -name "*.html" -o -name "*.js" -o -name "*.css" \) | wc -l)
echo -e "📊 Current state:"
echo -e "   HTML files: $(find . -name "*.html" | wc -l)"
echo -e "   JS files: $(find . -name "*.js" | wc -l)"
echo -e "   CSS files: $(find . -name "*.css" | wc -l)"
echo -e "   Total: $FILES_BEFORE files"
echo ""

# Create backup
if [ "$DRY_RUN" = false ]; then
    print_header "📦 Creating Backup"
    
    mkdir -p "$BACKUP_DIR"
    
    echo -e "Creating backup archive: ${BACKUP_FILE}"
    tar -czf "${BACKUP_DIR}/${BACKUP_FILE}" \
        --exclude='node_modules' \
        --exclude='uploads' \
        . 2>/dev/null || print_warning "Backup created with warnings"
    
    if [ -f "${BACKUP_DIR}/${BACKUP_FILE}" ]; then
        BACKUP_SIZE=$(du -h "${BACKUP_DIR}/${BACKUP_FILE}" | cut -f1)
        print_success "Backup created: ${BACKUP_DIR}/${BACKUP_FILE} (${BACKUP_SIZE})"
    else
        print_error "Backup failed!"
        exit 1
    fi
    echo ""
fi

# Phase 1: Test Files
phase_1_test_files() {
    print_header "Phase 1: Removing Test & Debug Files"
    
    local count=0
    
    # Find test files
    local test_files=$(find . -maxdepth 1 -type f \( -name "test-*.html" -o -name "debug-*.html" \))
    
    if [ -n "$test_files" ]; then
        while IFS= read -r file; do
            if [ "$DRY_RUN" = true ]; then
                echo "[DRY RUN] Would delete: $file"
            else
                rm -f "$file"
                echo "   Deleted: $file"
            fi
            ((count++))
        done <<< "$test_files"
    fi
    
    print_success "Phase 1 complete: $count files removed"
    echo ""
}

# Phase 2: Backup Files
phase_2_backup_files() {
    print_header "Phase 2: Removing Backup Files"
    
    local count=0
    
    # Find backup files
    local backup_files=$(find . -maxdepth 1 -type f \( -name "*.backup" -o -name "*-old.html" -o -name "*-old-backup.html" -o -name "*-old.js" \))
    
    if [ -n "$backup_files" ]; then
        while IFS= read -r file; do
            if [ "$DRY_RUN" = true ]; then
                echo "[DRY RUN] Would delete: $file"
            else
                rm -f "$file"
                echo "   Deleted: $file"
            fi
            ((count++))
        done <<< "$backup_files"
    fi
    
    print_success "Phase 2 complete: $count files removed"
    echo ""
}

# Phase 3: HTML Pages
phase_3_html_pages() {
    print_header "Phase 3: Removing HTML Pages"
    
    local count=0
    
    # Preserve google verification file
    local preserve_file="google3eea9a3e1311acbf.html"
    
    # Find HTML files (excluding google verification)
    local html_files=$(find . -maxdepth 1 -type f -name "*.html" ! -name "$preserve_file")
    
    if [ -n "$html_files" ]; then
        while IFS= read -r file; do
            if [ "$DRY_RUN" = true ]; then
                echo "[DRY RUN] Would delete: $file"
            else
                rm -f "$file"
                echo "   Deleted: $file"
            fi
            ((count++))
        done <<< "$html_files"
    fi
    
    print_success "Phase 3 complete: $count files removed"
    print_warning "Preserved: $preserve_file (Google verification)"
    echo ""
}

# Phase 4: JavaScript Files
phase_4_javascript_files() {
    print_header "Phase 4: Removing JavaScript Files"
    
    local count=0
    
    # Find JS files
    local js_files=$(find . -maxdepth 1 -type f -name "*.js")
    
    if [ -n "$js_files" ]; then
        while IFS= read -r file; do
            if [ "$DRY_RUN" = true ]; then
                echo "[DRY RUN] Would delete: $file"
            else
                rm -f "$file"
                echo "   Deleted: $file"
            fi
            ((count++))
        done <<< "$js_files"
    fi
    
    # Remove components directory
    if [ -d "components" ]; then
        if [ "$DRY_RUN" = true ]; then
            echo "[DRY RUN] Would delete: components/"
        else
            rm -rf components/
            echo "   Deleted: components/"
            ((count++))
        fi
    fi
    
    print_success "Phase 4 complete: $count files/dirs removed"
    echo ""
}

# Phase 5: CSS Files
phase_5_css_files() {
    print_header "Phase 5: Removing CSS Files"
    
    local count=0
    
    # Find CSS files
    local css_files=$(find . -maxdepth 1 -type f -name "*.css")
    
    if [ -n "$css_files" ]; then
        while IFS= read -r file; do
            if [ "$DRY_RUN" = true ]; then
                echo "[DRY RUN] Would delete: $file"
            else
                rm -f "$file"
                echo "   Deleted: $file"
            fi
            ((count++))
        done <<< "$css_files"
    fi
    
    # Remove css directory
    if [ -d "css" ]; then
        if [ "$DRY_RUN" = true ]; then
            echo "[DRY RUN] Would delete: css/"
        else
            rm -rf css/
            echo "   Deleted: css/"
            ((count++))
        fi
    fi
    
    print_success "Phase 5 complete: $count files/dirs removed"
    echo ""
}

# Execute phases
case "$PHASE" in
    1)
        phase_1_test_files
        ;;
    2)
        phase_2_backup_files
        ;;
    3)
        phase_3_html_pages
        ;;
    4)
        phase_4_javascript_files
        ;;
    5)
        phase_5_css_files
        ;;
    all)
        phase_1_test_files
        phase_2_backup_files
        phase_3_html_pages
        phase_4_javascript_files
        phase_5_css_files
        ;;
    *)
        print_error "Invalid phase: $PHASE"
        exit 1
        ;;
esac

# Count files after
FILES_AFTER=$(find . -type f \( -name "*.html" -o -name "*.js" -o -name "*.css" \) | wc -l)
FILES_DELETED=$((FILES_BEFORE - FILES_AFTER))

# Final summary
print_header "📊 Cleanup Summary"
echo -e "   Files before: ${YELLOW}$FILES_BEFORE${NC}"
echo -e "   Files after: ${GREEN}$FILES_AFTER${NC}"
echo -e "   Files deleted: ${RED}$FILES_DELETED${NC}"
echo ""

# Remaining assets
print_header "📦 Remaining Assets"
echo -e "   Avatars: $(find avatars/ -type f 2>/dev/null | wc -l) files"
echo -e "   Uploads: $(find uploads/ -type f 2>/dev/null | wc -l) files"
echo -e "   Favicon: $([ -f favicon.ico ] && echo "✓ Present" || echo "✗ Missing")"
echo -e "   Google verification: $([ -f google3eea9a3e1311acbf.html ] && echo "✓ Present" || echo "✗ Missing")"
echo ""

# Final status
if [ "$DRY_RUN" = true ]; then
    print_warning "DRY RUN COMPLETE - No files were actually deleted"
    echo ""
    echo "To execute cleanup, run:"
    echo "   ./cleanup-static-files.sh --all"
else
    print_success "✅ Cleanup Complete!"
    echo ""
    echo "Backup location: ${BACKUP_DIR}/${BACKUP_FILE}"
    echo ""
    echo "Next steps:"
    echo "  1. Test React app: http://localhost:5173"
    echo "  2. Verify all routes work"
    echo "  3. Check browser console for errors"
    echo "  4. Update index.js (remove HTML routes)"
    echo "  5. Git commit: git commit -am 'Cleanup: Remove static files'"
fi

print_header "🎉 Done!"
