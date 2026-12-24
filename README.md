<p align="center">
  <a href="https://spin-and-eat.log1ri.workers.dev"><img src="docs/images/banner.webp" width="860" alt="Spin &amp; Eat: put on a record, let the needle choose"></a>
</p>

<h3 align="center">Can't decide what to eat? Let a record player pick for you.</h3>

<p align="center">
  A mobile web app in Thai, with a menu library you share with friends.
</p>

<p align="center">
  <a href="https://spin-and-eat.log1ri.workers.dev"><img src="https://img.shields.io/badge/Open_the_app-6A1FD1?style=for-the-badge" alt="Open the app"></a>
  &nbsp;
  <a href="docs/SETUP.md"><img src="https://img.shields.io/badge/Setup_guide-2A2533?style=for-the-badge" alt="Setup guide"></a>
  &nbsp;
  <a href="docs/DEPLOY.md"><img src="https://img.shields.io/badge/Deploy_guide-2A2533?style=for-the-badge" alt="Deploy guide"></a>
</p>

<br>

<p align="center">
  <img src="docs/images/phones.webp" width="760" alt="Three phone screens: the album picker, the player with the needle on today's pick, and the menu library">
</p>

<br>

## What is it?

Spin & Eat is a web app that picks your meal for you. Dishes are sorted into six albums, such as rice, noodles and desserts. Choose an album, drop the needle, and the track it lands on is what you eat.

It opens in the browser, so there is nothing to install and no account to create. It comes with 30 Thai dishes, and you can add your own.

<br>

## Why I made this

At the music school, we order food by writing it down on one shared sheet of paper. Every time the paper reached me, I had no idea what to eat.

So I made something to decide for me. And since it started at a music school, it had to be a record player.

<br>

## How it works

<table>
  <tr>
    <td width="33%" valign="top">
      <h3>1. Pick a record</h3>
      <p>Rice, noodles, soups, Isan, desserts, or everything at once.</p>
    </td>
    <td width="33%" valign="top">
      <h3>2. Drop the needle</h3>
      <p>Press the button or drag the tonearm. It wobbles, then lands on your meal.</p>
    </td>
    <td width="33%" valign="top">
      <h3>3. Eat, or spin again</h3>
      <p>Not feeling it? Put on a new record and draw again.</p>
    </td>
  </tr>
</table>

<br>

<p align="center">
  <img src="docs/images/records.webp" width="860" alt="The six album covers: everything, rice, noodles, soups and curries, Isan and salads, desserts">
</p>

<br>

**Make it yours.** Open the menu library to add your own dishes, or pause the ones you're tired of. A paused menu stays in the list but is never drawn.

**Share it with friends.** An admin's changes reach everyone. Anyone else's stay on their own phone.

<details>
<summary><b>How the draw works</b></summary>

<br>

- Each record holds up to 8 menus, shuffled from the ones switched on in that album.
- Every track has the same chance. Where you drop the needle by hand doesn't affect the result.
- If the album has more than 8 menus, the previous pick is left off the next record. Dragging the needle again on the same record can still land on it.

</details>

<br>

## Run it locally

You need [Bun](https://bun.sh).

```bash
bun install
bun run dev
```

Open `http://localhost:5173`. There is nothing to configure: without Firebase the app starts with 30 sample menus and saves your changes in the browser.

To share one library between people, follow the [setup guide](docs/SETUP.md).

<br>

## Built with

<p>
  <img src="https://skillicons.dev/icons?i=bun,vite,react,ts,tailwind,firebase,cloudflare" height="48" alt="Bun, Vite, React, TypeScript, Tailwind CSS, Firebase, Cloudflare">
</p>

Plus Zustand, TanStack Query, Radix, Motion, sonner and Lucide.

<br>

## Docs

| Guide | What's inside |
|---|---|
| [**Setup**](docs/SETUP.md) | Firebase, admin mode, security, testing on a phone |
| [**Deploy**](docs/DEPLOY.md) | Cloudflare Workers, step by step |
| [**Design**](docs/DESIGN.md) | Look, colors, components and motion |

<br>

## License

[MIT](LICENSE)
