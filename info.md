# History explorer card

An interactive history card for Home Assistant: slide through your entire history, zoom into the details and compare entities on aligned graphs. This fork works on current Home Assistant releases and adds **Max / Min** markers, **statistics** for the visible range (including energy), **comparison** with a previous period or a chosen date, energy cost, thresholds and bands, an hour × day heat map, automations as event markers, quick ranges, pinch to zoom, area zoom, PNG export, Material timelines and a modern design, for both the dashboard card and the more info dialog, plus a compact **dashboard widget**.

![Dashboard card](https://raw.githubusercontent.com/Antoled/history-explorer-card_ha/main/images/screenshots/card-light.png)

![More info dialog](https://raw.githubusercontent.com/Antoled/history-explorer-card_ha/main/images/screenshots/more-info-light.png)

Add the card with:

```yaml
type: custom:history-explorer-card
```

To use it in the more info dialog, open the **⌄** menu next to the entity search field and choose **Enable history info panel**.

See the repository README for the full setup guide and configuration options.
