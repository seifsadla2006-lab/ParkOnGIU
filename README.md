# ParkOnGIU
ParkOnGIU is Team 39’s campus parking project. It helps GIU students see where a parking spot recently opened
GIU students can lose time before class driving through unmarked parking rows and checking the same rows again. ParkOnGIU is a shared map that helps them decide where to look first. Students mark where they park and check out when they leave, so other drivers can see where a spot recently opened.

## Features

- Parking Map
- Pin My Spot
- Free Up My Spot
- Report Spot Taken
- Find My Car
- Leaving Soon
- Past Parking Sessions

## PD3 website

Open the published GitHub Pages site, or serve the project folder with
`python -m http.server 8000` and open `http://localhost:8000`. Enter a display
name to start. The same browser retains profiles and parking activity with
`localStorage`. Everyone using that browser and site address sees the same
parking pins. Different browsers and devices have separate data.

### Page ownership

| Page | Feature owner | Student ID |
| --- | --- | --- |
| Home, All Features, Pin My Spot | Seif Samir | 19002410 |
| Parking Map | Mohamed Wael Eid Abozeid Hassan | 19004280 |
| Free Up My Spot | Abdallah Ayman | 19002764 |
| Report Spot Taken | Seif Yasser | 19003116 |
| Find My Car | Eyad Ahmed | 19002625 |
| Leaving Soon | Mazen Mohsen | 19004097 |
| Past Parking Sessions | Amr Ahmed Farouk | 19002699 |
| Student Profile | Yahya Bassem | 19005849 |

The seven original feature owners are listed according to PD1 and PD2. Student Profile was added in PD3. The course requires each
member to upload their own pages from their own GitHub account.

### Presenting on one screen

1. Start with a fresh browser profile if you want the two sample openings.
2. Open Parking Map, toggle **Show openings only**, and select a green pin to see its age.
3. Claim it or open **Pin My Spot** and choose a position in a parking row.
4. Use **Find My Car**. Pan by scrolling the map, then choose **Back to my car**.
5. Post or cancel **Leaving Soon**, then **Free Up My Spot** to turn that pin green.
6. Visit **Past Parking Sessions** and open the location on the map.
7. From **Report Spot Taken**, select an opening and try canceling, then confirm a report.
8. To see expiry, leave an opening’s details open until five minutes after checkout.

For overlapping actions, use two tabs of the same browser and two saved
profiles. Open a confirmation in one tab. In the other tab, change the profile
using the header button and claim or report the same spot. The first tab will
revalidate the spot when you confirm. An opening or notice expires five
minutes after it was posted.

### Live public API

The home page calls [Open-Meteo](https://open-meteo.com/) using the campus
coordinates and reads `current.temperature_2m` and `current.weather_code`
from the JSON response. If the request fails, the card shows **Weather unavailable**.

### Sources

- [PD2 prototype](https://www.figma.com/proto/CbCrrj5tmBZGhAYWzxKsPS/ParkOnGIU-%E2%80%94-PD2-%E2%80%94-Team-39?node-id=1-2)
- Logo and campus illustration supplied by Team 39.
- [GIU campus coordinates](https://mapcarta.com/W859433995), from OpenStreetMap via Mapcarta.
