# Taxopedia 2.0

Explore biological classification one branch at a time. Taxopedia builds a tree in your browser using live English Wikipedia articles and Wikimedia images.

Created by Shane Drabing. This web edition builds on the [original Python package](https://github.com/shanedrabing/taxopedia) and was developed with AI assistance.

## Explore

Start with bears or search for a common or scientific name such as Panthera. Select a name to focus on that branch. Use the parent row to move up, or expand a branch to check its descendants. Switch to Table to compare names and ranks.

Export the loaded branch as HTML, CSV or plain text. Collapsed branches retain their loaded records. The HTML export uses online images. Save your work before reloading the page.

## Run locally

Run `python3 -m http.server 8000` in the repository root and open http://localhost:8000/. Any static web server will work. No build step or API keys are required. Live data requires an internet connection.

## GitHub Pages

In Settings → Pages, choose Deploy from a branch, then select main and / (root). Save the settings. Future pushes to main update the site.

## Sources and limitations

The tree follows classifications and links found in articles. Missing links, redirects, rate limits and inconsistent ranks can leave branches incomplete. The tree represents a taxonomy and does not establish evolutionary divergence times.

See [Attribution](ATTRIBUTION.md) for source credits and [LICENSE](LICENSE) for the software license.
