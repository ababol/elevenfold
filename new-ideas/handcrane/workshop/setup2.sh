#!/bin/sh
# sh setup2.sh : repo/ must be the branch claude/project-thread-ldziw6. Gives each job its own copy (APFS clone, costs no space). Never replaces a copy that exists.
cd "$(dirname "$0")"; W=repo/new-ideas/handcrane; cp $W/runs/*.md runs/; mkdir -p runs/show2
for n in ivory hoist darts piano both; do mkdir -p $n/orders $n/out $n/show $n/src; cp look.sh $n/look.sh; chmod +x $n/look.sh; [ -d $n/repo ] || cp -cR repo $n/repo; echo "$n: $(git -C $n/repo log -1 --format='%h %s')"; done
