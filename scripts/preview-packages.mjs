export const requiredPreviewPackages = Object.freeze([
  '@celestial-tui/atlas',
  '@celestial-tui/corona',
  '@celestial-tui/aurora',
  '@celestial-tui/rosetta',
  '@celestial-tui/nebula',
  '@celestial-tui/gravity',
  '@celestial-tui/nexus',
  '@celestial-tui/core',
  '@celestial-tui/compass',
  '@celestial-tui/ui',
  '@celestial-tui/orbit',
  '@celestial-tui/spectrum',
  '@celestial-tui/mirage',
  '@celestial-tui/nova',
  '@celestial-tui/stellar',
  '@celestial-tui/pulsar',
  '@celestial-tui/test',
  'create-celestial',
]);

export const conditionalPreviewPackages = Object.freeze(['@celestial-tui/horizon']);

export const previewPackages = Object.freeze([...requiredPreviewPackages, ...conditionalPreviewPackages]);

export const previewPackageDirectories = Object.freeze({
  '@celestial-tui/atlas': 'packages/atlas',
  '@celestial-tui/corona': 'packages/corona',
  '@celestial-tui/aurora': 'packages/aurora',
  '@celestial-tui/rosetta': 'packages/rosetta',
  '@celestial-tui/nebula': 'packages/nebula',
  '@celestial-tui/gravity': 'packages/gravity',
  '@celestial-tui/nexus': 'packages/nexus',
  '@celestial-tui/core': 'packages/core',
  '@celestial-tui/compass': 'packages/compass',
  '@celestial-tui/ui': 'packages/constellation',
  '@celestial-tui/orbit': 'packages/orbit',
  '@celestial-tui/spectrum': 'packages/spectrum',
  '@celestial-tui/mirage': 'packages/mirage',
  '@celestial-tui/nova': 'packages/nova',
  '@celestial-tui/stellar': 'packages/stellar',
  '@celestial-tui/pulsar': 'packages/pulsar',
  '@celestial-tui/test': 'packages/telescope',
  '@celestial-tui/horizon': 'packages/horizon',
  'create-celestial': 'tools/create-celestial',
});

export const previewPackageSet = new Set(previewPackages);

export const previewTurboFilters = Object.freeze(previewPackages.map((name) => `--filter=${name}`));

export const previewDemos = Object.freeze({
  '@celestial-tui/demo-task-console': Object.freeze({
    directory: 'examples/task-console',
    runtimePackages: Object.freeze(['@celestial-tui/core', '@celestial-tui/ui']),
  }),
  '@celestial-tui/demo-api-inspector': Object.freeze({
    directory: 'examples/api-inspector',
    runtimePackages: Object.freeze(['@celestial-tui/core', '@celestial-tui/ui']),
  }),
  '@celestial-tui/demo-horizon-workbench': Object.freeze({
    directory: 'examples/horizon-workbench',
    runtimePackages: Object.freeze(['@celestial-tui/core', '@celestial-tui/ui', '@celestial-tui/horizon']),
  }),
  '@celestial-tui/demo-showcase': Object.freeze({
    directory: 'examples/celestial-showcase',
    runtimePackages: Object.freeze([
      '@celestial-tui/compass',
      '@celestial-tui/core',
      '@celestial-tui/ui',
      '@celestial-tui/horizon',
      '@celestial-tui/orbit',
      '@celestial-tui/spectrum',
      '@celestial-tui/mirage',
      '@celestial-tui/nova',
      '@celestial-tui/stellar',
      '@celestial-tui/pulsar',
      '@celestial-tui/rosetta',
    ]),
  }),
});

export const previewDemoNames = Object.freeze(Object.keys(previewDemos));
export const previewDemoDirectories = Object.freeze(Object.values(previewDemos).map(({ directory }) => directory));
