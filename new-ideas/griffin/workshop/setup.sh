#!/bin/sh
# sh setup.sh : gives each of the four jobs its own copy of repo/ (APFS clone, costs no space). Never replaces a copy that exists.
cd "$(dirname "$0")"; for n in plane page puppet tower lamps thread; do mkdir -p $n/orders $n/out $n/show $n/src; cp look.sh $n/look.sh; chmod +x $n/look.sh; [ -d $n/repo ] || cp -cR repo $n/repo; echo "$n: $(git -C $n/repo log -1 --format='%h %s')"; done
