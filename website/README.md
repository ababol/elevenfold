# The website: the long road

Online at https://elevenfoldgame.com (Vercel project `elevenfold-landing`). Whoever scrolls flies the airship to the castle and walks through one real day of the ground floor; "Take over" hands them the same running game.

    bash website/build.sh              # puts the page together in website/build/site
    npx serve website/build/site       # look at it
    cd website/build/site && vercel deploy --prod   # put it online (link the folder to elevenfold-landing first)

- `page/` is the page; `page/NOTES.md` explains how it works and what to look out for. `page/public/` holds what only the public address needs: icons, the picture for shared links, `vercel.json`, licences.
- `page/rules`, `view`, `models`, `people` are a small copy of the game (level 02 and the core of 413d0c7e), taken apart by `page/tools/assemble.py`. A change in `core/` does not reach the page by itself.
- The buttons fit the visitor's device and say "Coming soon" until there is an address in `OPEN` (`page/extras.js`; NOTES.md 43).
- After any change of a shader, a material or a model: `page/tools/listen.sh` writes the list of drawing programs (`page/programs.js`) anew. Without it a first visit on a phone gets slower.
- `tools/order.json` is the order in which the page asks for its models (`tools/order.js` listens for it).
- Some scripts in `page/tools/` still name folders of the machine they were written on.
