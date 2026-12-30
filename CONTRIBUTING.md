# Contributing

Bug reports and small, focused pull requests are welcome.

## Report a bug

Open an issue with the screen you were on, what you did, what you expected and what happened. A screenshot helps.

## Change the demo

1. The demo lives in `demo/`. It is plain HTML, CSS and JavaScript with no build step.
2. Start a static server in the repository folder (for example `python -m http.server 8000`) and open `http://localhost:8000/`.
3. Text for the README and the landing page comes from `app.json`. After you change it, run `npm run build`.
4. Run `npm test`. It must report 0 problems.

## Rules for the demo

- It stays self-contained: no code or styles loaded from other sites, and data stays in the browser.
- No login screens, passwords or payment card fields. Roles are switched with plain links.
- Sample data is clearly made up.

Contributions are released under the MIT license.
