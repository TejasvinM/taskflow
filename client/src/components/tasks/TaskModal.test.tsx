import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { api } from '@/api/client';
import { makeTask, renderWithProviders } from '@/test/utils';
import { TaskModal } from './TaskModal';

afterEach(() => vi.restoreAllMocks());

describe('TaskModal', () => {
  it('validates the title before creating', async () => {
    const post = vi.spyOn(api, 'post');
    renderWithProviders(<TaskModal onClose={() => {}} />, { withAuth: false });
    await userEvent.click(screen.getByRole('button', { name: 'Create task' }));
    expect(await screen.findByText('Title is required')).toBeInTheDocument();
    expect(post).not.toHaveBeenCalled();
  });

  it('creates a task with all fields', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    const post = vi
      .spyOn(api, 'post')
      .mockResolvedValue({ data: { task: makeTask({ title: 'Write docs' }) } });
    renderWithProviders(<TaskModal onClose={onClose} defaultStatus="in_progress" />, {
      withAuth: false,
    });

    const dialog = screen.getByRole('dialog', { name: 'New task' });
    await user.type(within(dialog).getByLabelText('Title'), 'Write docs');
    await user.type(within(dialog).getByLabelText('Description'), 'README and API');
    await user.selectOptions(within(dialog).getByLabelText('Priority'), 'high');
    await user.type(within(dialog).getByLabelText('Due date'), '2030-05-01');
    const tags = within(dialog).getByLabelText('Tags');
    await user.type(tags, 'Docs{Enter}');
    await user.type(tags, 'work,');
    expect(within(dialog).getByRole('button', { name: 'Remove tag docs' })).toBeInTheDocument();

    await user.click(within(dialog).getByRole('button', { name: 'Create task' }));

    await waitFor(() => expect(onClose).toHaveBeenCalled());
    expect(post).toHaveBeenCalledWith('/tasks', {
      title: 'Write docs',
      description: 'README and API',
      status: 'in_progress',
      priority: 'high',
      dueDate: '2030-05-01',
      tags: ['docs', 'work'],
    });
  });

  it('edits and deletes after confirmation', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    const task = makeTask({ id: 't1', title: 'Old title', dueDate: '2030-01-02T00:00:00.000Z' });
    const del = vi.spyOn(api, 'delete').mockResolvedValue({ data: undefined });
    renderWithProviders(<TaskModal task={task} onClose={onClose} />, { withAuth: false });

    expect(screen.getByLabelText('Title')).toHaveValue('Old title');
    expect(screen.getByLabelText('Due date')).toHaveValue('2030-01-02');
    // Nothing changed yet, so saving is disabled.
    expect(screen.getByRole('button', { name: 'Save changes' })).toBeDisabled();

    await user.click(screen.getByRole('button', { name: 'Delete' }));
    const confirm = screen.getByRole('dialog', { name: 'Delete task?' });
    expect(del).not.toHaveBeenCalled();
    await user.click(within(confirm).getByRole('button', { name: 'Delete' }));

    await waitFor(() => expect(del).toHaveBeenCalledWith('/tasks/t1'));
    await waitFor(() => expect(onClose).toHaveBeenCalled());
  });
});
