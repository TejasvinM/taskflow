import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { api } from '@/api/client';
import { AppRoutes } from '@/routes';
import { renderWithProviders, testUser } from '@/test/utils';

function mockApi() {
  vi.spyOn(api, 'get').mockImplementation(async (url: string) => {
    if (url === '/auth/me') return { data: { user: testUser } };
    if (url === '/tasks/stats') {
      return {
        data: {
          total: 0,
          byStatus: { todo: 0, in_progress: 0, done: 0 },
          byPriority: { low: 0, medium: 0, high: 0 },
          overdue: 0,
          completedThisWeek: 0,
        },
      };
    }
    return { data: { tasks: [], pagination: { page: 1, limit: 5, total: 0, totalPages: 1 } } };
  });
  return vi.spyOn(api, 'patch').mockImplementation(async (_url: string, body: unknown) => ({
    data: { user: { ...testUser, ...(body as object) } },
  }));
}

afterEach(() => {
  vi.restoreAllMocks();
  document.documentElement.classList.remove('dark');
  localStorage.clear();
});

describe('Settings page', () => {
  it('updates the display name', async () => {
    const user = userEvent.setup();
    const patch = mockApi();
    renderWithProviders(<AppRoutes />, { route: '/settings' });

    const name = await screen.findByLabelText('Name');
    expect(name).toHaveValue('Ada Lovelace');
    expect(screen.getByRole('button', { name: 'Save changes' })).toBeDisabled();

    await user.clear(name);
    await user.type(name, 'Ada King');
    await user.click(screen.getByRole('button', { name: 'Save changes' }));

    await waitFor(() => expect(patch).toHaveBeenCalledWith('/auth/me', { name: 'Ada King' }));
    expect(
      await screen.findByRole('button', { name: /account menu for ada king/i }),
    ).toBeInTheDocument();
  });

  it('switches theme instantly and saves it to the account', async () => {
    const user = userEvent.setup();
    const patch = mockApi();
    renderWithProviders(<AppRoutes />, { route: '/settings' });

    await user.click(await screen.findByRole('radio', { name: 'Dark' }));
    expect(document.documentElement).toHaveClass('dark');
    expect(screen.getByRole('radio', { name: 'Dark' })).toBeChecked();
    await waitFor(() => expect(patch).toHaveBeenCalledWith('/auth/me', { theme: 'dark' }));
  });
});

describe('N shortcut', () => {
  it('opens the new task modal, but not while typing', async () => {
    const user = userEvent.setup();
    mockApi();
    renderWithProviders(<AppRoutes />, { route: '/dashboard' });
    await screen.findByRole('heading', { name: 'Hi, Ada' });

    // Typing "n" in the search box must not open the modal.
    await user.type(screen.getByLabelText('Search tasks'), 'n');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    (document.activeElement as HTMLElement).blur();
    await user.keyboard('n');
    expect(await screen.findByRole('dialog', { name: 'New task' })).toBeInTheDocument();
    expect(screen.getByLabelText('Title')).toHaveFocus();
  });
});
