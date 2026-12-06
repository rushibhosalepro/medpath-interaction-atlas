# MedPath UI and hackathon README

## Build
- Replace the home-page placeholder with a responsive medication-checker screen in MedPath’s existing visual system.
- Show a clearly labeled sample list, ranked example findings, a readable enzyme-path explanation, source links, a safer-alternative panel, and the required safety disclaimer.
- Make the design controls useful for exploring the sample state, while avoiding claims that the not-yet-wired graph engine analyzed a user's medicines.
- Rewrite the README using the hackathon's requested sections: pitch, use case, Relate mode and graph, setup, and data locations. Clearly distinguish what exists from unfinished submission requirements.
- Update the roadmap to reflect this UI/documentation milestone and the remaining graph, ETL, evaluation, and verification work.

## Technical details
- Keep the page at `/` and use the existing TanStack Start route and shadcn controls.
- Use semantic theme tokens in `src/styles.css`; no backend or health-data transmission is introduced.
- Verify the edited page in the running preview and run the relevant existing route test.