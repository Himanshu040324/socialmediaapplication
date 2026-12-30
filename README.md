# 🌐 Social Media Application

A Reddit-inspired social media web application built with **Next.js**, **Supabase**, and **Shadcn UI** — featuring communities, posts, voting, and comments, with full authentication support.

[![Live Demo](https://img.shields.io/badge/Live%20Demo-Vercel-black?style=for-the-badge&logo=vercel)](https://socialmediaapplication-gamma.vercel.app/)
[![GitHub](https://img.shields.io/badge/GitHub-Repository-181717?style=for-the-badge&logo=github)](https://github.com/Himanshu040324/socialmediaapplication)

---

## 🚀 Live Demo

👉 [https://socialmediaapplication-gamma.vercel.app/](https://socialmediaapplication-gamma.vercel.app/)

---

## ✨ Features

- **Authentication** — Secure sign-up and login powered by Supabase Auth
- **Communities** — Create and join topic-based communities
- **Posts** — Rich text post creation using Tiptap editor
- **Feed** — Dynamic feed showing posts sorted by newest first
- **Voting** — Upvote / downvote system with live score tracking
- **Comments** — Threaded comment section on posts
- **Sort Options** — Sort feed by Hot, New, or Top
- **Dark / Light Mode** — Full theme support via `next-themes`
- **Responsive UI** — Built with Tailwind CSS v4 and Shadcn UI components

---

## 🛠️ Tech Stack

| Layer | Technology |
|---|---|
| Framework | [Next.js 16](https://nextjs.org/) |
| UI Library | [Shadcn UI](https://ui.shadcn.com/) + [Tailwind CSS v4](https://tailwindcss.com/) |
| Backend / DB | [Supabase](https://supabase.com/) (Auth + PostgreSQL) |
| Rich Text | [Tiptap](https://tiptap.dev/) |
| Icons | [Lucide React](https://lucide.dev/) |
| Theming | [next-themes](https://github.com/pacocoursey/next-themes) |
| Deployment | [Vercel](https://vercel.com/) |
| Language | JavaScript (97.6%), CSS (2.4%) |

---

## 📁 Project Structure

```
socialmediaapplication/
├── app/              # Next.js App Router pages and layouts
├── actions/          # Server actions
├── components/       # Reusable UI components
├── lib/              # Utility functions and helpers
├── utils/supabase/   # Supabase client setup (SSR + browser)
├── supabase/         # Supabase config and migrations
├── tests/            # Automated tests
├── components.json   # Shadcn UI config
└── next.config.mjs   # Next.js configuration
```

---

## ⚡ Getting Started

### Prerequisites

- Node.js 18+
- A [Supabase](https://supabase.com/) project (free tier works)

### 1. Clone the repository

```bash
git clone https://github.com/Himanshu040324/socialmediaapplication.git
cd socialmediaapplication
```

### 2. Install dependencies

```bash
npm install
```

### 3. Set up environment variables

Create a `.env.local` file in the root directory:

```env
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY=your_supabase_publishable_key
```

You can find these values in your Supabase project dashboard under **Settings → API**.

### 4. Run the development server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## 📜 Available Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start development server |
| `npm run build` | Build for production |
| `npm start` | Start production server |
| `npm run lint` | Run ESLint |
| `npm test` | Run the automated tests |
| `npm run db:check` | Compare the migrations with the live database |

---

## ✅ Tests

```bash
npm test
```

This checks the most important rules of the app in about a minute. It needs Node.js 24, but no Docker, no account and no `.env.local`. It never connects to a real project: the database is built in the computer's memory from `supabase/migrations/`, with made-up people and posts.

At the end you see how many tests passed. `fail 0` means that all of these rules still hold. A failed test is named by a sentence that should be true, for example "nobody can make themselves or someone else an admin", and below it you see what happened instead.

**What the tests cover**

- `tests/app/`: the checks of forms, the cleaning of posts from dangerous HTML, error messages, links, and which pages open without an account.
- `tests/database/`: who can read and change what. Admins, moderators, members, banned people and visitors, votes and scores, private lists, removed posts, blocking, notifications, names and the length of texts, limits against spam, picture files and deleting an account.

**What they don't cover**

- How pages look and whether buttons work in a browser.
- Real sign-ins, emails, picture uploads and live updates, because those need a real Supabase project.
- Settings in the Supabase dashboard.

GitHub runs the same tests, `npm run lint` and a build for every pull request and every change of `master` (see `.github/workflows/checks.yml`).

To add a test, copy one in a file about the same subject. The database tests start with the people and posts in `tests/support/sampleData.mjs`, and every test's changes are undone.

---

## 🗄️ Database Schema (Supabase)

The app uses the following core tables:

- **users** — Managed by Supabase Auth
- **communities** — Topic-based groups users can join
- **posts** — User-created posts within communities
- **votes** — Upvote/downvote records linked to posts
- **comments** — Comments linked to posts

### Rebuild the database

`supabase/migrations/` has the whole structure: tables, access rules, functions and the storage buckets for images. To create it in a **new, empty** Supabase project, use a fresh copy of this repository, because `link` decides which database `db push` changes:

```bash
npx supabase@2 login
npx supabase@2 link --project-ref your_project_ref
npx supabase@2 db push
```

Settings from the Supabase dashboard are not included: Google and GitHub sign-in, the site's addresses, and the email server and templates. To make the first admin, sign up in the app and run this in the dashboard's SQL editor:

```sql
update public.profiles set role = 'admin' where username = 'your_username';
```

`npm run db:check` compares the migrations with the linked database and lists every difference. It doesn't need Docker and changes nothing.

---

## 🚢 Deployment

This project is deployed on **Vercel**. To deploy your own instance:

1. Push the repository to GitHub
2. Import the project at [vercel.com/new](https://vercel.com/new)
3. Add your Supabase environment variables in the Vercel project settings
4. Deploy!

---

## 🤝 Contributing

Contributions are welcome! Feel free to open an issue or submit a pull request.

1. Fork the repository
2. Create a feature branch: `git checkout -b feature/your-feature`
3. Commit your changes: `git commit -m 'Add some feature'`
4. Push to the branch: `git push origin feature/your-feature`
5. Open a Pull Request

---

## 👤 Author

**Himanshu** — [@Himanshu040324](https://github.com/Himanshu040324)

---

## 📄 License

This project is open source and available under the [MIT License](LICENSE).