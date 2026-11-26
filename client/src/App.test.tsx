import { render, screen } from '@testing-library/react';
import App from './App';

describe('App', () => {
  it('renders the brand', () => {
    render(<App />);
    expect(screen.getByText('TaskFlow')).toBeInTheDocument();
  });
});
