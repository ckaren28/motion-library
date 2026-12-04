# Motion library

Menus, tooltips, modals and transitions running on one small spring engine, with no animation library.

Live: [karendettmar.com/demos/motion-study](https://karendettmar.com/demos/motion-study/index.html)

## How it works

- `src/motion/spring.ts` steps a damped spring (stiffness, damping, mass).
- `src/motion/SpringValue.ts` animates a number toward a target and keeps its velocity when the target changes, so interrupted motion stays continuous. It writes to the DOM directly instead of re-rendering React.
- `src/motion/tokens.ts` defines five springs (snappy, settle, gentle, exact, alert). Every element names one, so retuning a token retunes everything that uses it. The Springs panel tunes them live and exports a CSS `linear()` easing.
- Reduce motion follows the OS setting, and the Springs panel can override it for every page.

## What changed after review

The Changes page in the library lists what I changed after using the first version.

## Run it

```
npm install
npm run dev
```

Built with Claude Code. Design direction and review by Karen Dettmar.
