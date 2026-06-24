<div align="center">

# Ja×sify

### Search any song. Stream it instantly. No sign-up, no clutter.

A modern, single-page music player built with **React 19** and **Vite** — clean, fast, and ambient.

<br/>

![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-5-646CFF?logo=vite&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-ES2020-F7DF1E?logo=javascript&logoColor=black)
![License](https://img.shields.io/badge/license-MIT-a78bfa)

<!-- Add your live link & screenshot once deployed -->
**[ ▶ Live Demo ](#)** · *(deploy on Vercel/Netlify and drop the link here)*

</div>

---

## ✨ What it does

Type a query, get songs, albums, and artists instantly, and play any track in a beautiful full-screen player — all without an account.

- 🔎 **Instant search** — debounced, with tabbed results: *All · Songs · Albums · Artists · Playlists*
- 🎧 **Full player** — draggable seek bar, volume control, skip / previous, and a persistent mini-bar while you browse
- 📀 **Album pages** — full tracklist with *Play All*, *Shuffle*, durations, and play counts
- 🎤 **Artist pages** — bio, popular songs, albums, singles, and similar artists
- 🌫️ **Ambient UI** — the current cover art blurs softly behind everything, with grain, glow, and spring animations
- 📱 **Zero setup** — pure front-end, no backend, no database

---

## 🖼️ Preview

> _Add a screenshot or GIF here — it's the single biggest upgrade to this README._
> ```
> /docs/preview.png
> ```

---

## 🛠️ Tech Stack

| | |
|---|---|
| **Framework** | React 19 (Hooks, StrictMode) |
| **Build** | Vite 5 |
| **Icons** | lucide-react |
| **Styling** | Hand-crafted CSS design system (tokens, ambient layers, animations) |
| **Data** | [JioSaavn community API](https://saavn.sumit.co) |

No state library, no router, no UI kit — just React and CSS, kept deliberately simple.

---

## 🚀 Getting Started

```bash
# 1. Clone
git clone https://github.com/<your-username>/jaxsify.git
cd jaxsify

# 2. Install
npm install

# 3. Run
npm run dev
```

Then open **http://localhost:5173**.

| Command | What it does |
|---|---|
| `npm run dev` | Start the dev server (HMR) |
| `npm run build` | Production build |
| `npm run preview` | Preview the build locally |
| `npm run lint` | Run ESLint |

---

## 🧠 How it works

Jaxsify is a **single-page app** with a lightweight, hand-rolled view stack — no router needed.

```
search ──▶ player ──▶ artist
   └──────▶ album ────┘   (back button pops the view history)
```

- A custom navigation stack (`viewHistory`) switches between the **search**, **player**, **artist**, and **album** views.
- One `<audio>` element drives playback, backed by a simple **queue** for next / previous / auto-advance.
- All content is fetched live from the JioSaavn API — search, song streams, artist details, and album tracklists.

---

## 🎨 Brand

The **Ja×sify** mark is a monogram **"X"** whose second arm breaks into equalizer segments — a nod to sound, rendered in the signature **violet → indigo → cyan** gradient. The same duotone runs through the wordmark's italic *x*, the logo tile, and the app's ambient accents.

---

## ⚠️ Note

Jaxsify streams from a **public, unofficial JioSaavn API** for educational and demo purposes. Availability depends on that service. This project is not affiliated with JioSaavn and is intended as a portfolio / learning project.

---

## 📄 License

[MIT](LICENSE) — free to use, learn from, and build on.

<div align="center">
<br/>
Built with React, caffeine, and good taste in UI. 🎶
</div>
