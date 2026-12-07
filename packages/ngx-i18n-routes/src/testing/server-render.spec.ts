import { provideAppInitializer } from '@angular/core';
import { describe, expect, it } from 'vitest';

import { renderOnServer } from './server-render';

/**
 * Angular's server platform expects to own the process: when it starts, it
 * replaces the global DOM classes with those of its own DOM emulation. These
 * tests run it inside the browser-like environment that test files share, so
 * the fixture has to hand that environment back as it found it. Otherwise
 * every router test that runs later in the same worker fails.
 */
describe('renderOnServer() (test support)', () => {
  /** What Angular's in-memory navigation does on every router navigation. */
  const dispatchAnEvent = () => document.createElement('div').dispatchEvent(new Event('navigate'));

  it('hands back the DOM classes of the test environment', async () => {
    await renderOnServer('/users/all');

    // What the document creates is an instance of the global classes again.
    expect(document.createEvent('Event')).toBeInstanceOf(Event);
    expect(document.createElement('div')).toBeInstanceOf(HTMLElement);
    expect(document.createTextNode('text')).toBeInstanceOf(Node);
  });

  it('so that an event created afterwards can be dispatched in the document', async () => {
    await renderOnServer('/users/all');

    expect(dispatchAnEvent).not.toThrow();
  });

  it('also when the render fails', async () => {
    const failing = provideAppInitializer(() => {
      throw new Error('initializer failed');
    });

    await expect(renderOnServer('/users/all', { providers: [failing] })).rejects.toThrow(
      'initializer failed',
    );

    expect(dispatchAnEvent).not.toThrow();
  });
});
