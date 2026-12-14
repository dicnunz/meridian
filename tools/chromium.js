// CPU renderers used for reproducible QA on Linux. Normal game builds use
// the browser's graphics preferences and never set these process flags.
export function launchOptions(extra = []) {
  const mesa = process.env.MERIDIAN_MESA === '1'
  const backend = mesa
    ? ['--use-gl=angle', '--use-angle=gl-egl', '--ignore-gpu-blocklist', '--enable-gpu']
    : ['--enable-unsafe-swiftshader']
  return {
    executablePath: process.env.MERIDIAN_CHROMIUM || '/usr/bin/chromium',
    env: mesa
      ? {
          ...process.env,
          LIBGL_ALWAYS_SOFTWARE: '1',
          EGL_PLATFORM: 'surfaceless',
          LP_NUM_THREADS: '4',
          MESA_SHADER_CACHE_DIR: '/tmp/meridian-shaders',
        }
      : undefined,
    args: ['--no-sandbox', '--disable-dev-shm-usage', ...backend, ...extra],
  }
}
