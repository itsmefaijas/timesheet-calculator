# Timesheet Calculator

A one-week timesheet for small teams: type start and end times and breaks, and it works out hours, overtime and pay. Runs in the browser, saves on your device, nothing is uploaded.

**Live demo:** https://itsmefaijas.github.io/timesheet-calculator/

## Features

- Seven days, Sunday to Saturday (Gulf work week friendly)
- Breaks in minutes, overnight shifts (end before start rolls past midnight)
- Daily and weekly normal-hour limits; overtime is the larger of the two excesses, so no hour counts twice
- Hourly rate and overtime multiplier (default 1.25×)
- CSV download (spreadsheet-safe) and print layout

## Use the maths in code

```js
const T = require('./timesheet.js');
T.shift('22:00', '06:00', 30);        // 450 minutes
T.week(days, { dailyLimit: 480, weeklyLimit: 2880, rate: 2, otMultiplier: 1.25 });
```

## Run locally

Open `index.html`. Tests: `node --test` (Node 18+).

## Note

Overtime rules differ by country and contract; set the limits and multiplier to match yours. This is a calculator, not legal advice.

## License

MIT © Faijas Thacharakkal
