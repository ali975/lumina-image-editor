import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { materializeOnboardingFixture } from '../src/core/onboardingPolicy.ts';

const fixtures = [
  {
    id: 'photoshop-first-run-toolbar-tip',
    presetId: 'photoshop',
    state: {
      wizardCompleted: true,
      selectedKeyboardLayout: 'photoshop',
      dismissedCoachMarks: [],
    },
    context: {
      activeTool: 'move',
      colorPanelOpen: true,
      workspacePersisted: false,
      shortcutsPersisted: false,
    },
  },
  {
    id: 'gimp-brush-color-panel-tip',
    presetId: 'gimp',
    state: {
      wizardCompleted: true,
      selectedKeyboardLayout: 'gimp',
      dismissedCoachMarks: ['toolbar-shortcuts', 'workspace-presets'],
    },
    context: {
      activeTool: 'brush',
      colorPanelOpen: false,
      workspacePersisted: true,
      shortcutsPersisted: true,
    },
  },
].map((fixture) => ({
  ...fixture,
  expected: materializeOnboardingFixture(fixture),
}));

const outputPath = resolve('tests/fixtures/onboarding-fixtures.json');
await mkdir(dirname(outputPath), { recursive: true });
await writeFile(outputPath, `${JSON.stringify(fixtures, null, 2)}\n`, 'utf8');
