# Glass Quarter traversal checks

Run these checks against a fresh, isolated browser context and the local development build. Keep the public site unchanged.

## Before recording

Run `node tools/perf/test.js` to check the bookkeeping. Start the built game on a loopback address. Confirm its start screen and choose the same ready state and route in each build.

```sh
node tools/perf/traverse.mjs 'http://127.0.0.1:3000/?site=34'
```

The built-in input sequence holds W, turns with the right arrow, holds Shift and W, and then releases all keys. Each run writes a new directory in `qa`. Two pages share a fresh context by default so later loads can benefit from the cache. Review the screenshots to confirm where each run landed and whether movement actually happened. A stationary menu can yield a misleadingly fast result.

For a custom route, pass a JSON file as the second argument. The runner can click a button by its exact accessible name, click fractional viewport coordinates, press a key once, wait for a transition and then hold keys during a measured section. All durations use milliseconds.

```json
[
  {"name":"settle in", "click":[0.5,0.5], "wait":2500, "ms":4000},
  {"name":"walk", "keys":["w"], "ms":10000},
  {"name":"turn", "keys":["ArrowRight"], "ms":2000},
  {"name":"jog", "keys":["Shift","w"], "ms":7500}
]
```

Set `PERF_WIDTH`, `PERF_HEIGHT`, `PERF_DPR`, `PERF_HZ`, `PERF_PASSES` and `PERF_START_MS` for a reproducible configuration. Set `PERF_TOUCH=1` for a touch-capable context. That setting does not emulate a phone GPU. Set `PERF_CHROMIUM` for a particular browser executable. Set `MERIDIAN_MESA=1` only on the software-rendering machine. Record the actual hardware and graphics backend separately.

## Reading the results

The uninstrumented pass measures time between visible animation callbacks. It excludes screenshots, section boundaries and inactive tabs. Long intervals remain in the sample. Average FPS uses the total sampled duration. The 1% low is the reciprocal of the mean duration of the slowest one percent of intervals, rounded up to at least one interval. Inspect the 95th and 99th percentiles and the longest burst of slow frames. The target rate sets the time budget. Missed refreshes are estimates.

Repeat separately with `PERF_GL=1` to attribute spikes. This wraps common WebGL draw, upload and program calls on the QA page. The wrappers add overhead. Counts cover the wrapped methods on that page, including other active canvases. Buffer byte counts omit image and texture contents. A WebGL query count records calls that may synchronize with the driver. It cannot determine GPU execution time.

For an existing Playwright route, call `page.addInitScript(installTrace, {gl:false})` before navigation. Use `window.__meridianFrameTrace.mark(name)` between maneuvers and `mark('')` to exclude setup. Pass the return of `finish()` to `cadence()`. The comparison helper declines runs with incompatible configurations.

Do not use an empty section, a context loss, a truncated log or a hidden-tab capture as release evidence. Compare equivalent shots on the same hardware. A software capture can validate camera cuts and geometry while still giving very different timings from a desktop GPU.
