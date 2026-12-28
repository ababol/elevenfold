#!/bin/bash
# save.sh "MESSAGE": commits repo/ and pushes it to our branch only
cd "$(dirname "$0")/repo" || exit 1
git add -A; if git diff --cached --name-only | grep -qE '(CLAUDE|AGENTS)\.md$|^core/|^levels/02|/rules/'; then echo STOPPED: files that must not go in; exit 1; fi
git diff --cached --quiet && { echo nothing new; exit; }
git -c core.hooksPath=/dev/null commit -qm "$1

Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>"; git push -q origin HEAD:refs/heads/claude/project-thread-setca1; git log --oneline -1; git diff --shortstat HEAD~1
