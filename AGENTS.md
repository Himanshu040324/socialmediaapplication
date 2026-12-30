<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

# Project rules

## Don't assume, check
- Never guess table names, column names, env variables, props or API behavior. Find them in the code, the schema or the docs first.
- If the code disagrees with itself or the answer isn't in the repo, ask the user. Don't pick one silently.
- The whole database structure is in `supabase/migrations/`. Later files change or remove things from earlier ones, so read all of them that mention a table. `npm run db:check` lists every difference from the live database. Settings made in the Supabase dashboard (sign-in providers, emails, addresses) are not in this repo: confirm them with the user before relying on them.
- Handle missing data and errors. Check `error` on every Supabase call and don't show success when it failed.
- Say what you verified and what you didn't. Never claim something works without checking it.

## Folder structure
- `app/`: routes, layouts and pages only. Keep pages thin.
- `actions/`: server actions, one file per feature (`postActions.js`, `flairActions.js`).
- `components/`: UI components. Group new ones by feature (`components/posts/`, `components/admin/`). `components/ui/` is for shadcn components.
- `lib/`: shared helpers with no UI. `utils/supabase/`: Supabase clients only.
- `supabase/local/`: builds the database from the migrations without Docker, for checks and tests.
- `tests/`: automated tests, run with `npm test`. `tests/app/` is for functions and `tests/database/` for the access rules.
- Use JavaScript, with `.jsx` for files that contain JSX.
- Put new files in the right folder, but don't move existing files unless asked.

## Reusable code and single responsibility
- Search for an existing component or helper before writing a new one.
- When logic is needed in a second place, move it to a shared component or `lib/` instead of copying it.
- Each file, component and function does one job. Split a component that mixes data fetching, business logic and large UI.
- Delete unused code instead of commenting it out.

## System design
- Read data in server components where possible. Use client components only for interactivity.
- Do new database writes in server actions that check the user and their permissions. RLS must still protect the data.
- Validate input on the server, even if the client already does.
- Filter, sort and paginate in the database, not in the browser. Fetch only the columns needed.
- Never render user-written HTML without sanitizing it, and never expose secrets to the client.

## OOP concepts
- Encapsulation: keep state and internal logic inside the component or module that owns it.
- Abstraction: put complex or repeated logic behind a clearly named function or hook.
- Composition over inheritance: build UI from small components, and vary behavior with props.
- Use function components. Add a class only when an object really needs its own state and methods, not just to have OOP.

## Before finishing
- Run `npm run lint` and `npm run build`. Fix any problems you introduced and report the ones that were already there.
- Keep changes to what was asked. Mention other problems instead of fixing them silently.
