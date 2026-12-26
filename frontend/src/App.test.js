import { fireEvent, render, screen, within } from '@testing-library/react';
import App from './App';
import LanguagePicker from './components/LanguagePicker';

jest.mock('./api', () => ({ executeCode: jest.fn() }));

const addedLanguages = ['C', 'C++', 'Go', 'Rust', 'SQL'];

test('offers the added languages as defaults for a new room', () => {
  render(<App />);
  fireEvent.click(screen.getByRole('tab', { name: 'New room' }));

  const defaults = within(screen.getByRole('group', { name: 'Default language' }));
  for (const language of addedLanguages) {
    expect(defaults.getByRole('button', { name: language })).toBeInTheDocument();
  }

  const sql = defaults.getByRole('button', { name: 'SQL' });
  fireEvent.click(sql);
  expect(sql).toHaveAttribute('aria-pressed', 'true');
});

test('allows switching an existing document to SQLite', () => {
  const onChange = jest.fn();
  render(<LanguagePicker value="javascript" onChange={onChange} />);
  const trigger = screen.getByRole('button', { name: /Select language/ });
  fireEvent.click(trigger);

  const languages = within(screen.getByRole('listbox', { name: 'Programming languages' }));
  for (const language of addedLanguages) {
    expect(languages.getByText(language, { selector: '.lang-picker__option-name' })).toBeInTheDocument();
  }

  fireEvent.keyDown(trigger, { key: 'ArrowUp' });
  fireEvent.keyDown(trigger, { key: 'Enter' });
  expect(onChange).toHaveBeenCalledWith('sql');
});
