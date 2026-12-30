# Keeps commits reviewable: at most 12 files and 300 changed lines, not counting tests,
# lock files or generated components. ALLOW_LARGE_COMMIT=1 overrides it.
[ "$ALLOW_LARGE_COMMIT" = 1 ] && exit 0

stats=$(git diff --cached --numstat --diff-filter=d -- . \
  ':(exclude,glob)**/pnpm-lock.yaml' \
  ':(exclude,glob)**/tests/**' \
  ':(exclude,glob)client/src/components/ui/**')
files=$(printf '%s' "$stats" | grep -c .)
lines=$(printf '%s\n' "$stats" | awk '{ total += $1 + $2 } END { print total + 0 }')

if [ "$files" -gt 12 ] || [ "$lines" -gt 300 ]; then
  echo "Commit too large: $files files, $lines lines (limit 12 and 300)." >&2
  echo 'Split it, or set ALLOW_LARGE_COMMIT=1 for an indivisible mechanical change.' >&2
  exit 1
fi
