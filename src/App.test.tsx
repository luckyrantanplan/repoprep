import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from './App';

describe('App', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('loads the sample project and opens advanced controls', async () => {
    const user = userEvent.setup();
    const createObjectURL = vi.fn(() => 'blob:repofuse');
    const revokeObjectURL = vi.fn();
    vi.stubGlobal('URL', { createObjectURL, revokeObjectURL });
    const clickAnchor = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
      this: HTMLAnchorElement
    ) {
      expect(this.download).toBe('acme-analytics-context.md');
    });
    render(<App />);

    await user.click(screen.getByRole('button', { name: 'Try Sample Codebase' }));

    expect(screen.getByRole('heading', { name: 'Your codebase is ready' })).toBeTruthy();
    expect(screen.getByText(/6 files selected/)).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Download' })).toBeTruthy();

    await user.click(screen.getByRole('button', { name: 'Download' }));
    expect(createObjectURL).toHaveBeenCalledOnce();
    expect(clickAnchor).toHaveBeenCalledOnce();
    expect(screen.getByRole('heading', { name: 'Your codebase is ready' })).toBeTruthy();

    await user.click(screen.getByRole('button', { name: 'Advance' }));

    expect(screen.getByRole('heading', { name: 'Project Files' })).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Token Estimate' })).toBeTruthy();
    expect(screen.getByRole('spinbutton', { name: 'Maximum file size (KB)' })).toBeTruthy();
    expect(
      screen.getByRole('textbox', { name: 'Custom Exclude Patterns (comma-separated)' })
    ).toBeTruthy();
    expect(screen.getByRole('textbox', { name: 'Filter files by name or path...' })).toBeTruthy();
    expect(screen.getByRole('combobox', { name: 'Placement:' })).toBeTruthy();
  });

  it('persists and restores the selected language', async () => {
    const user = userEvent.setup();
    const firstRender = render(<App />);

    await user.selectOptions(screen.getByLabelText('Language'), 'fr');
    expect(
      screen.getByRole('heading', { name: 'Déposez un dossier de projet ou des fichiers ici' })
    ).toBeTruthy();
    expect(JSON.parse(window.localStorage.getItem('repofuse-settings-v1') ?? '{}').language).toBe(
      'fr'
    );

    firstRender.unmount();
    render(<App />);

    expect(screen.getByLabelText('Langue')).toBeTruthy();
    expect(
      screen.getByRole('heading', { name: 'Déposez un dossier de projet ou des fichiers ici' })
    ).toBeTruthy();
  });
});
