#!/bin/bash
# sync.sh PART..: brings the joined state of repo/ (shared code, the plant picture, scripts) into these workshops
cd "$(dirname "$0")"; for w in "$@"; do cp repo/levels/01/view/{meadow,world,level}.js ws/$w/repo/levels/01/view/; cp repo/levels/01/tex/meadow.webp ws/$w/repo/levels/01/tex/; cp repo/meadow/make/*.py ws/$w/repo/meadow/make/; cp repo/meadow/*.md ws/$w/repo/meadow/; cp repo/meadow/tools/scenes.json ws/$w/repo/meadow/tools/; mkdir -p ws/$w/see; done
