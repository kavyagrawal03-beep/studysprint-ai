# Project memory

## Product intent & audience

- App is called **StudySprint** (vite-react); appears to be a study/productivity app with a dashboard as the main landing view.
- First-run experience includes a welcome/sign-in screen; subsequent sessions go straight to the dashboard.

## Brand personality & voice

- Not yet strongly inferred; current tone of UX copy is friendly and encouraging (e.g., brief "loading" splash that resolves on its own).

## Visual design & UX direction

- Uses a short splash/loading screen ("Loading StudySprint X...") during startup — intentional, self-dismissing.
- Dashboard is the central hub after onboarding/auth.
- Component/page structure is modular (multiple components and pages in `src`), suggesting a multi-view SPA with routing or view switching.

## Decisions, constraints & rationale

- Framework: vite-react.
- Verified the project builds cleanly with no errors; all referenced components/pages exist on disk.
- No `.bolt/prompt` present — no authoritative global instructions yet.

## Open questions & assumptions

- Exact feature set of StudySprint (timers? task tracking? sprint-based study sessions?) not yet confirmed.
- Whether the first-run sign-in is real authentication or a lightweight local onboarding is unclear; assume lightweight until confirmed.
- User's specific goals and design preferences not yet stated.