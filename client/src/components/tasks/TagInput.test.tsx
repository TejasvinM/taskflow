import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { TagInput } from './TagInput';

function Harness({ initial = [] as string[] }) {
  const [tags, setTags] = useState(initial);
  return <TagInput value={tags} onChange={setTags} />;
}

describe('TagInput', () => {
  it('adds, de-duplicates and removes tags', async () => {
    const user = userEvent.setup();
    render(<Harness />);
    const input = screen.getByLabelText('Tags');
    await user.type(input, 'Home{Enter}#home{Enter}work{Enter}');
    expect(screen.getAllByRole('button', { name: /Remove tag/ })).toHaveLength(2);

    await user.click(screen.getByRole('button', { name: 'Remove tag home' }));
    expect(screen.queryByRole('button', { name: 'Remove tag home' })).not.toBeInTheDocument();

    await user.type(input, '{Backspace}');
    expect(screen.queryByRole('button', { name: /Remove tag/ })).not.toBeInTheDocument();
  });

  it('enforces the 5-tag and 20-char limits', async () => {
    const user = userEvent.setup();
    render(<Harness initial={['a', 'b', 'c', 'd']} />);
    const input = screen.getByLabelText('Tags');
    await user.type(input, 'x'.repeat(21) + '{Enter}');
    expect(screen.getByRole('alert')).toHaveTextContent('at most 20 characters');
    await user.clear(input);
    await user.type(input, 'e{Enter}');
    expect(screen.getByLabelText('Tags')).toBeDisabled();
  });
});
