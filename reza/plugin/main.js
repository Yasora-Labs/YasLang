// Open once per native app startup, after the initial workspace route settles.
try {
  await etude.commands.register({
    id: 'open-workspace',
    label: 'Open Reza Study Workspace',
    async run() { await etude.ui.openScreen('library'); }
  });
} catch (error) {
  console.warn('Workspace command:', String(error));
}
await new Promise(resolve => setTimeout(resolve, 1200));
try {
  await etude.ui.openScreen('library');
} catch (error) {
  console.warn('Workspace startup:', String(error));
}
