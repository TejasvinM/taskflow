import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AxiosError, AxiosHeaders } from 'axios';
import { api } from '@/api/client';
import { AppRoutes } from '@/routes';
import { renderWithProviders, testUser } from '@/test/utils';

function axios401() {
  const headers = new AxiosHeaders();
  return new AxiosError('Unauthorized', '401', { headers }, null, {
    status: 401,
    statusText: 'Unauthorized',
    data: { error: { message: 'Not authenticated' } },
    headers: {},
    config: { headers },
  });
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe('routing & auth guards', () => {
  it('redirects unauthenticated users from a protected page to login', async () => {
    vi.spyOn(api, 'get').mockRejectedValue(axios401());
    renderWithProviders(<AppRoutes />, { route: '/board' });
    expect(await screen.findByRole('heading', { name: 'Sign in' })).toBeInTheDocument();
  });

  it('shows the app layout for authenticated users', async () => {
    vi.spyOn(api, 'get').mockImplementation(async (url: string) => {
      if (url === '/auth/me') return { data: { user: testUser } };
      return { data: {} };
    });
    renderWithProviders(<AppRoutes />, { route: '/settings' });
    expect(await screen.findByRole('heading', { name: 'Settings' })).toBeInTheDocument();
    expect(screen.getAllByRole('navigation', { name: 'Main' }).length).toBeGreaterThan(0);
    expect(screen.getByRole('button', { name: /account menu/i })).toHaveTextContent('AL');
  });

  it('renders the 404 page for unknown routes', async () => {
    vi.spyOn(api, 'get').mockRejectedValue(axios401());
    renderWithProviders(<AppRoutes />, { route: '/does-not-exist' });
    expect(screen.getByRole('heading', { name: 'Page not found' })).toBeInTheDocument();
  });
});

describe('login page', () => {
  beforeEach(() => {
    vi.spyOn(api, 'get').mockRejectedValue(axios401());
  });

  it('shows validation errors without calling the API', async () => {
    const post = vi.spyOn(api, 'post');
    renderWithProviders(<AppRoutes />, { route: '/login' });
    await userEvent.click(await screen.findByRole('button', { name: 'Sign in' }));
    expect(await screen.findByText('Email is required')).toBeInTheDocument();
    expect(screen.getByText('Password is required')).toBeInTheDocument();
    expect(screen.getByLabelText('Email')).toHaveAttribute('aria-invalid', 'true');
    expect(post).not.toHaveBeenCalled();
  });

  it('logs in and lands on the dashboard', async () => {
    const post = vi.spyOn(api, 'post').mockResolvedValue({ data: { user: testUser } });
    renderWithProviders(<AppRoutes />, { route: '/login' });
    await userEvent.type(await screen.findByLabelText('Email'), 'ada@example.com');
    await userEvent.type(screen.getByLabelText('Password'), 'password123');
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }));
    await waitFor(() =>
      expect(post).toHaveBeenCalledWith('/auth/login', {
        email: 'ada@example.com',
        password: 'password123',
      }),
    );
    expect(await screen.findByRole('heading', { name: 'Dashboard' })).toBeInTheDocument();
  });
});

describe('register page', () => {
  it('checks that passwords match', async () => {
    vi.spyOn(api, 'get').mockRejectedValue(axios401());
    renderWithProviders(<AppRoutes />, { route: '/register' });
    await userEvent.type(await screen.findByLabelText('Name'), 'Ada');
    await userEvent.type(screen.getByLabelText('Email'), 'ada@example.com');
    await userEvent.type(screen.getByLabelText('Password'), 'password123');
    await userEvent.type(screen.getByLabelText('Confirm password'), 'password124');
    await userEvent.click(screen.getByRole('button', { name: 'Create account' }));
    expect(await screen.findByText('Passwords do not match')).toBeInTheDocument();
  });
});
