# 3D layers

Open the [city map](GPS.md), tap **3D layers** at the top right, then choose a topic under **Citywide maps**. **City model** shows how one block is built. **Legend** controls symbols on the 2D map only. Switch layers with a point pinned to compare locations without moving the camera. The separate 3D view uses Volta’s building parts, not the detailed landmark models. It loads nearby city cells and only the selected data. The game makes no calls to external data providers.

## What the colours mean

- **Building use.** The Dirección General del Catastro records the main use of a building, not the use of each floor. We assign it to a Volta building part if the footprint contains the part’s representative point and covers at least 55% of its area. The residential category splits where the 2024 Open Data BCN shop census indicates commercial activity on the plot. Grey means there is no confident match. The August 2026 register matched 125,698 of 131,672 parts.
- **Street trees.** The municipal inventory places 146,222 individual street trees in the city. Colours group common genera. The indigo crowns mark jacarandas. Tap the crown to read the scientific name and, where available, the Catalan name. Crown size is symbolic. This layer excludes trees placed by the game and trees from separate park inventories.
- **Walk to rail.** Red dots mark street entrances. Choose Metro, FGC, Renfe/Rodalies or the nearest of the three. The 2026 map covers 95 Metro stations, 18 FGC stations and 10 Rodalies stations within the city. The estimate uses the connected street network, not straight-line distance. The tool splits street lines roughly every 4 m, excludes rank-zero fast roads and searches in both directions from the entrances. It tries nearby links within 10 m of the closest street sample to account for divided streets. The result is sampled every 8 m, rounded to 5 m, at 1.35 m/s. Blank areas are more than 90 m from the network. The links at both ends are estimates, not verified doors or crossings. This does not account for barriers, accessibility, platform access, opening times or works. It is not a turn-by-turn route.
- **Sunlight.** The 4 m grid represents the top surface at each point on 30 July 2024. The model tests direct sun every half hour against building heights and ICGC terrain. It assumes clear sky and does not model tree cover, windows, balconies or indoor sunlight. A roof value is not a whole-building average. Small courtyards and roof edges may be missed.
- **Feels like.** Choose 08:00 to 20:00 Barcelona summer time in two-hour steps. The weather is [Open-Meteo historical reanalysis](https://open-meteo.com/en/docs/historical-weather-api) for 30 July 2024, not a sensor at each address. We use one weather point and the local sun mask. The [radiation-inclusive apparent temperature equation](https://thermofeel.readthedocs.io/en/2.3.0/guide/apparenttemperature-radiation/) uses air temperature, water vapour pressure and 10 m wind. We approximate absorbed solar radiation as `0.7 × (diffuse / 2 + direct horizontal / 4)` W/m² and omit direct radiation in shade. This is a comparison of sun and shade, not a calibrated street microclimate. The estimate excludes trees, local wind, reflections and heat stored by surfaces.
- **Noise.** Barcelona’s 2022 Strategic Noise Map gives modelled outdoor averages in dB. Day is 07:00–21:00; night is 23:00–07:00. We sample the total-noise maps every 4 m and round to whole dB. No reading is not silence. There are no indoor or live measurements.
- **Flooding.** The SNCZI maps show the modelled extent of [river](https://www.miteco.gob.es/es/cartografia-y-sig/ide/descargas/agua/mapas-peligrosidad-por-inundacion-fluvial.html) and [coastal](https://www.miteco.gob.es/es/cartografia-y-sig/ide/descargas/costas-medio-marino/mapas-peligrosidad-por-inundacion-costera.html) flooding. Colours show river scenarios first, then coastal scenarios, in order of increasing return period. Tap to see all mapped scenarios at the point. A 10-, 100- or 500-year return period corresponds to a 10%, 1% or 0.2% chance of exceedance in any year. The layer does not assess damage, building vulnerability or storm-drain flooding. A blank is not proof of safety. Do not use the game for hazard decisions. Fuente: © Ministerio para la Transición Ecológica y el Reto Demográfico.

## Rebuild

Use the existing cells, `land.json`, `streets.json` and `transit/net.json`. Store the following inputs outside `public/`. The command accepts a subset of the layer names. `sun` also builds heat. Rebuild `use` and `sun` after changing the building data, and `walk` after changing the street network or station entrances.

```sh
uv run --no-project --with numpy --with scipy --with shapely --with pyproj --with pillow --with osmium python tools/atlas.py /path/to/inputs use trees noise sun walk flood
```

| Input | Source |
|---|---|
| `buildings.zip` | [Spanish Cadastre, 08900 Barcelona, INSPIRE Buildings](https://www.catastro.hacienda.gob.es/INSPIRE/Buildings/08/08900-BARCELONA/A.ES.SDGC.BU.08900.zip). See [certificate instructions](EXPAND.md). |
| `OD_Arbrat_Viari_BCN.csv` | [Open Data BCN street trees](https://opendata-ajuntament.barcelona.cat/data/dataset/arbrat-viari), CC BY 4.0, December 2026 snapshot. |
| `day.gpkg`, `night.gpkg` | [Open Data BCN noise rasters](https://opendata-ajuntament.barcelona.cat/data/dataset/f145d533-7e97-454c-813c-ebba0ebd6727), CC BY 4.0. Use `2022_Raster_Total_Dia` and `2022_Raster_Total_Nit`, not `Total_Obligatori`. |
| `weather.json` | [Open-Meteo historical weather request](https://archive-api.open-meteo.com/v1/archive?latitude=41.3870&longitude=2.1700&start_date=2024-07-30&end_date=2024-07-30&hourly=temperature_2m,relative_humidity_2m,wind_speed_10m,direct_radiation_instant,diffuse_radiation_instant&wind_speed_unit=ms&timezone=GMT), CC BY 4.0. The calculation adds two hours to UTC. The solar geometry is specific to this date. |
| `cat.pbf` | [Catalonia extract](https://download.geofabrik.de/europe/spain/cataluna-latest.osm.pbf), © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL. `atlas_walk.py` selects reviewed station access nodes for Rodalies and missing FGC gates. The other entrances come from [Volta transit](TRANSIT.md). |
| `FluvialT10.png`, `FluvialT100.png`, `FluvialT500.png`, `MarinaT100.png`, `MarinaT500.png` | [MITECO SNCZI WMS](https://servicios.idee.es/wms-inspire/riesgos-naturales/inundaciones?request=getcapabilities&Service=WMS). Use the request below with the five layer names. The tool reads the alpha channel of each extent, not the colours as water depths. |

```sh
for layer in FluvialT10 FluvialT100 FluvialT500 MarinaT100 MarinaT500; do
  curl -fsSL "https://servicios.idee.es/wms-inspire/riesgos-naturales/inundaciones?SERVICE=WMS&VERSION=1.1.1&REQUEST=GetMap&LAYERS=NZ.Flood.$layer&STYLES=&SRS=EPSG:4326&BBOX=2.045,41.31,2.24,41.475&WIDTH=2048&HEIGHT=2304&FORMAT=image/png&TRANSPARENT=TRUE" -o "$layer.png"
done
```

The outputs in `public/data/atlas` use the game's east/south metre coordinates. `use` indexes records by global building part ID. `trees` stores decimetre offsets within each 512 m cell. The remaining layers are compressed row-major grids. A zero station index means no walk estimate, not a zero-minute walk. Recheck the UI source dates and the counts here when the inputs change.
