# Swell-Atlas

SWELL ATLAS is a static concept landing page with a separate, mobile-first interactive product prototype.

## Preview

- Landing page: open `index.html`.
- Interactive prototype: open `app.html`.
- For a local web preview, run `python3 -m http.server 8000` from this folder, then visit `http://localhost:8000/app.html`.
- To publish with GitHub Pages, enable Pages for the repository and deploy from the `main` branch root. The prototype route will be `/app.html` at the deployed site root.

The app prototype loads Open-Meteo marine model forecasts for selected surf spots from Lisbon to Figueira da Foz. Forecasts are not live observations; the UI labels the source and validity time. Open-Meteo attribution is included. This prototype does not read device location, share presence or send profile settings to a server. Saved spots are stored in the browser local storage. Community profiles remain fictional sample data.
