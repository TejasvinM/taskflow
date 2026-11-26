import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route, Routes } from 'react-router-dom';
import { api } from '@/api/client';
import { TaskModalProvider } from '@/context/TaskModalProvider';
import { makeTask, renderWithProviders } from '@/test/utils';
import type { Task } from '@/types';
import ListPage from './List';

function mockList(tasks: Task[]) {
  return vi.spyOn(api, 'get').mockImplementation(async (url: string) => {
    if (url === '/tasks') {
      return {
        data: { tasks, pagination: { page: 1, limit: 10, total: tasks.length, totalPages: 1 } },
      };
    }
    if (url === '/tasks/tags') return { data: { tags: ['work'] } };
    return { data: {} };
  });
}

function renderList(route = '/list') {
  return renderWithProviders(
    <TaskModalProvider>
      <Routes>
        <Route path="/list" element={<ListPage />} />
      </Routes>
    </TaskModalProvider>,
    { route, withAuth: false },
  );
}

afterEach(() => vi.restoreAllMocks());

describe('List page', () => {
  it('shows an empty state with a create button', async () => {
    mockList([]);
    renderList();
    expect(await screen.findByText('No tasks yet')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Create task' }));
    expect(screen.getByRole('dialog', { name: 'New task' })).toBeInTheDocument();
  });

  it('sends filters from the URL to the API', async () => {
    const get = mockList([]);
    renderList('/list?status=done&priority=high&sort=dueDate:asc&page=2');
    expect(await screen.findByText('No tasks match your filters')).toBeInTheDocument();
    expect(get).toHaveBeenCalledWith(
      '/tasks',
      expect.objectContaining({
        params: expect.objectContaining({
          status: 'done',
          priority: 'high',
          sort: 'dueDate',
          order: 'asc',
          page: 2,
          limit: 10,
        }),
      }),
    );
  });

  it('debounces the search box', async () => {
    const user = userEvent.setup();
    const get = mockList([]);
    renderList();
    await screen.findByText('No tasks yet');
    await user.type(screen.getByLabelText(/search tasks/i), 'milk');
    await waitFor(() =>
      expect(get).toHaveBeenCalledWith(
        '/tasks',
        expect.objectContaining({ params: expect.objectContaining({ search: 'milk' }) }),
      ),
    );
    // No request was made for the partial terms "m", "mi", "mil".
    const searches = get.mock.calls
      .map(([, config]) => (config as { params?: { search?: string } })?.params?.search)
      .filter(Boolean);
    expect(searches).toEqual(['milk']);
  });

  it('marks a task done optimistically', async () => {
    const user = userEvent.setup();
    const task = makeTask({ id: 't1', title: 'Buy milk' });
    mockList([task]);
    let resolvePatch: (v: unknown) => void = () => {};
    const patch = vi
      .spyOn(api, 'patch')
      .mockImplementation(() => new Promise((resolve) => (resolvePatch = resolve)));
    renderList();

    const checkbox = await screen.findByRole('checkbox', { name: 'Mark "Buy milk" as done' });
    await user.click(checkbox);

    // Checked immediately, before the server answers.
    expect(
      await screen.findByRole('checkbox', { name: 'Mark "Buy milk" as not done' }),
    ).toBeChecked();
    expect(patch).toHaveBeenCalledWith('/tasks/t1', { status: 'done' });
    resolvePatch({ data: { task: { ...task, status: 'done' } } });
  });

  it('opens the task when a row is clicked', async () => {
    mockList([makeTask({ title: 'Plan sprint' })]);
    renderList();
    await userEvent.click(await screen.findByRole('button', { name: 'Plan sprint' }));
    expect(screen.getByRole('dialog', { name: 'Edit task' })).toBeInTheDocument();
    expect(screen.getByLabelText('Title')).toHaveValue('Plan sprint');
  });
});
