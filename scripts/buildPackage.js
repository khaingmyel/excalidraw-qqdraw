const path = require("path");
const { build, context } = require("esbuild");
const { sassPlugin } = require("esbuild-sass-plugin");
const { parseEnvVariables } = require("../packages/excalidraw/env.cjs");

const ENV_VARS = {
  development: {
    ...parseEnvVariables(`${__dirname}/../.env.development`),
    DEV: true,
  },
  production: {
    ...parseEnvVariables(`${__dirname}/../.env.production`),
    PROD: true,
  },
};

// excludes all external dependencies and bundles only the source code
const getConfig = (outdir) => ({
  outdir,
  bundle: true,
  splitting: true,
  format: "esm",
  packages: "external",
  plugins: [sassPlugin()],
  target: "es2020",
  assetNames: "[dir]/[name]",
  chunkNames: "[dir]/[name]-[hash]",
  alias: {
    "@excalidraw/excalidraw": path.resolve(__dirname, "../packages/excalidraw"),
    "@excalidraw/utils": path.resolve(__dirname, "../packages/utils"),
    "@excalidraw/math": path.resolve(__dirname, "../packages/math"),
  },
  loader: {
    ".woff2": "file",
  },
});

const createESMRawBuild = async ({ watch }) => {
  const chunksConfig = {
    entryPoints: ["index.tsx", "**/*.chunk.ts"],
    entryNames: "[name]",
  };

  const devConfig = {
    ...getConfig("dist/dev"),
    ...chunksConfig,
    sourcemap: true,
    define: {
      "import.meta.env": JSON.stringify(ENV_VARS.development),
    },
  };

  const prodConfig = {
    ...getConfig("dist/prod"),
    ...chunksConfig,
    minify: true,
    define: {
      "import.meta.env": JSON.stringify(ENV_VARS.production),
    },
  };

  if (watch) {
    // Only the dev bundle is rebuilt while watching; `next dev` resolves the
    // "development" condition. Run `yarn build:package` for a prod build.
    const ctx = await context(devConfig);
    await ctx.watch();
    console.log("[qqdraw] watching packages/excalidraw → dist/dev");
    return;
  }

  await build(devConfig);
  await build(prodConfig);
};

(async () => {
  await createESMRawBuild({ watch: process.argv.includes("--watch") });
})();
