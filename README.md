# Saumya Shah portfolio

A static website: plain HTML, CSS and JavaScript. There is nothing to install or build.

| File | What it holds |
| --- | --- |
| `index.html` | All text and page structure |
| `styles.css` | Colours, type and layout |
| `script.js` | The interactive simulations and the skills list |
| `saumya.jpg` | Main photo |
| `favicon.svg` | Browser tab icon |
| `vercel.json` | Vercel settings |

## Before you deploy

A Vercel production address is public. Get SRDI's approval for the photo and the SRDI project text first.
Keep the GitHub repository private if you don't want the files and their history to be public too.

## Put it on GitHub

In the browser: create a new repository, choose **uploading an existing file**, drag in all the files from this folder, and commit.

Or from a terminal inside this folder, after creating an empty repository named `portfolio`:

```bash
git init
git add .
git commit -m "Portfolio website"
git branch -M main
git remote add origin https://github.com/SaumyaShah0/portfolio.git
git push -u origin main
```

## Deploy on Vercel

1. Sign in at vercel.com with GitHub.
2. Choose **Add New > Project** and import the repository.
3. Set the framework preset to **Other**. Leave the build command and output directory empty.
4. Select **Deploy**.

After that, every push to `main` updates the live site.

## Edit the site

- Text: edit `index.html`. Each project is one `<article class="proj">` block.
- Skills: edit `groups` near the end of `script.js`. The letters after each skill are the projects it belongs to.
- Photo: replace `saumya.jpg` and keep the same file name.

To preview on your computer, run `python -m http.server` in this folder and open http://localhost:8000.

## Optional: photo in link previews

Once you know your address, add this line to the `<head>` of `index.html`, using your own address:

```html
<meta property="og:image" content="https://YOUR-SITE.vercel.app/saumya.jpg">
```
