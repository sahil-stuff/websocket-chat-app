// @vitest-environment jsdom
import React from 'react';
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { AliveMapOverlay } from './AliveMapOverlay.jsx';
import DiscoverySheet from './DiscoverySheet.jsx';
import { createMapActionAdapter } from '../utils/mapActionAdapter.js';

afterEach(() => {
  cleanup();
});

describe('P4.01 / P4.03 / P4.04 / P4.05 / P4.07 AliveMapOverlay', () => {
  it('renders header, category toolbar, and horizon counts with truncation marker', () => {
    render(
      <AliveMapOverlay
        counts={{ people: 12, events: 4, deals: 3 }}
        truncated={true}
        ghostMode={false}
      />
    );
    expect(screen.getByLabelText('Search map')).toBeTruthy();
    expect(screen.getByText('Ghost Off')).toBeTruthy();
    expect(screen.getByText('12+')).toBeTruthy();
    expect(screen.getByText('4+')).toBeTruthy();
    expect(screen.getByText('3+')).toBeTruthy();
  });

  it('toggles layer filter pressed state and ghost mode callback', () => {
    const onToggleGhostMode = vi.fn();
    render(<AliveMapOverlay onToggleGhostMode={onToggleGhostMode} />);

    const datingBtn = screen.getByRole('button', { name: 'Dating' });
    expect(datingBtn.getAttribute('aria-pressed')).toBe('false');
    fireEvent.click(datingBtn);
    expect(datingBtn.getAttribute('aria-pressed')).toBe('true');

    fireEvent.click(screen.getByRole('button', { name: 'Enable Ghost Mode' }));
    expect(onToggleGhostMode).toHaveBeenCalledTimes(1);
  });

  it('renders QuickDetailDrawer on selection and surfaces actionUnavailable when un-wired', async () => {
    const onClearSelection = vi.fn();
    render(
      <AliveMapOverlay
        selectedEntity={{ id: 'e1', title: 'Rooftop Meetup', category: 'event' }}
        onClearSelection={onClearSelection}
      />
    );

    expect(screen.getByRole('dialog', { name: 'Rooftop Meetup' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Open Details' }));
    expect(await screen.findByText('Action unavailable')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Close detail drawer' }));
    expect(onClearSelection).toHaveBeenCalledTimes(1);
  });

  it('mapActionAdapter returns structured actionUnavailable for unimplemented actions', async () => {
    const adapter = createMapActionAdapter();
    expect(await adapter.rsvpEvent({ id: 'e1' }, 'm1')).toEqual({
      ok: false,
      status: 'actionUnavailable',
      reason: 'EVENT_RSVP_UNAVAILABLE',
    });
    expect(await adapter.connectPerson({ id: 'u1' }, 'm2')).toEqual({
      ok: false,
      status: 'actionUnavailable',
      reason: 'CONNECT_UNAVAILABLE',
    });
    expect(await adapter.claimDeal({ id: 'd1' }, 'm3')).toEqual({
      ok: false,
      status: 'actionUnavailable',
      reason: 'DEAL_CLAIM_UNAVAILABLE',
    });
  });

  it('supports DiscoverySheet ARIA tabpanel and ArrowRight/ArrowLeft keyboard navigation', () => {
    render(
      <DiscoverySheet
        horizonBar={<div data-testid="horizon-slot">Horizon</div>}
      />
    );

    expect(screen.getByTestId('horizon-slot')).toBeTruthy();
    const tablist = screen.getByRole('tablist', { name: 'Discovery tabs' });
    expect(tablist).toBeTruthy();
    const peopleTab = screen.getByRole('tab', { name: /People/i });
    fireEvent.keyDown(peopleTab, { key: 'ArrowRight' });
    const activityTab = screen.getByRole('tab', { name: /Activity/i });
    expect(activityTab.getAttribute('aria-selected')).toBe('true');
    expect(screen.getByRole('tabpanel')).toBeTruthy();
  });
});

