import assert from 'node:assert/strict';
import test from 'node:test';
import { detectStandaloneAppLaunch } from '../hooks/usePWAInstall';

test('detectStandaloneAppLaunch detects PWA manifest query parameters', () => {
  assert.equal(detectStandaloneAppLaunch({ search: '?source=pwa', displayModeMatches: false, navigatorStandalone: false }), true);
  assert.equal(detectStandaloneAppLaunch({ search: '?school=bp-001&source=PWA', displayModeMatches: false, navigatorStandalone: false }), true);
  assert.equal(detectStandaloneAppLaunch({ search: '?app=1', displayModeMatches: false, navigatorStandalone: false }), true);
  assert.equal(detectStandaloneAppLaunch({ search: '?standalone=true', displayModeMatches: false, navigatorStandalone: false }), true);
});

test('detectStandaloneAppLaunch detects standalone display-mode and iOS navigator.standalone', () => {
  assert.equal(detectStandaloneAppLaunch({ search: '', displayModeMatches: true, navigatorStandalone: false }), true);
  assert.equal(detectStandaloneAppLaunch({ search: '', displayModeMatches: false, navigatorStandalone: true }), true);
});

test('detectStandaloneAppLaunch returns false in standard web browser launches', () => {
  assert.equal(detectStandaloneAppLaunch({ search: '', displayModeMatches: false, navigatorStandalone: false }), false);
  assert.equal(detectStandaloneAppLaunch({ search: '?school=bp-001', displayModeMatches: false, navigatorStandalone: false }), false);
});
