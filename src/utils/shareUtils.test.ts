import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildShareUrl,
  parseNavigationParams,
  isValidAppPage,
} from './shareUtils';

test('parseNavigationParams extracts valid page, service, and reference numbers', () => {
  assert.deepEqual(parseNavigationParams(''), {
    page: 'home',
    serviceId: undefined,
    ref: undefined,
  });

  assert.deepEqual(
    parseNavigationParams('?page=quote&service=solar_energy'),
    {
      page: 'quote',
      serviceId: 'solar_energy',
      ref: undefined,
    }
  );

  assert.deepEqual(
    parseNavigationParams('?page=track&ref=FL-REQ-202611-1042'),
    {
      page: 'track',
      serviceId: undefined,
      ref: 'FL-REQ-202611-1042',
    }
  );

  assert.deepEqual(
    parseNavigationParams('?page=verify&doc=FL-QT-202611-7014'),
    {
      page: 'verify',
      serviceId: undefined,
      ref: undefined,
      doc: 'FL-QT-202611-7014',
    }
  );

  // Unknown page safely falls back to home
  assert.equal(parseNavigationParams('?page=malicious_page').page, 'home');
  assert.equal(isValidAppPage('admin'), true);
  assert.equal(isValidAppPage('verify'), true);
  assert.equal(isValidAppPage('unknown'), false);
});

test('buildShareUrl produces clean canonical deep links', () => {
  assert.equal(
    buildShareUrl({ page: 'home' }, 'https://flowlines.pro/?page=quote'),
    'https://flowlines.pro/'
  );
  assert.equal(
    buildShareUrl({ page: 'quote', service: 'sea_freight' }, 'https://flowlines.pro/'),
    'https://flowlines.pro/?page=quote&service=sea_freight'
  );
  assert.equal(
    buildShareUrl({ page: 'track', ref: 'FL-REQ-202611-1042' }, 'https://flowlines.pro/'),
    'https://flowlines.pro/?page=track&ref=FL-REQ-202611-1042'
  );
  assert.equal(
    buildShareUrl({ page: 'verify', doc: 'FL-QT-202611-7014' }, 'https://flowlines.pro/'),
    'https://flowlines.pro/?page=verify&doc=FL-QT-202611-7014'
  );
  assert.equal(
    buildShareUrl({ page: 'service', service: 'solar_energy' }, 'https://flowlines.pro/'),
    'https://flowlines.pro/?page=service&service=solar_energy'
  );
  assert.deepEqual(parseNavigationParams('?page=service&service=land_transportation'), {
    page: 'service',
    serviceId: 'land_transportation',
    ref: undefined,
  });
});
