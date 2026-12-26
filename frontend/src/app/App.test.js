import { act, fireEvent, render, screen, within } from '@testing-library/react';
import App from './App';
import { executeCode } from '../features/execution/wandbox';
import LanguagePicker from '../features/languages/LanguagePicker';
import ROOM_EVENTS from '../features/rooms/events';
import { createRoomSocket } from '../features/rooms/socket';

jest.mock('../features/execution/wandbox', () => ({ executeCode: jest.fn() }));
jest.mock('../features/rooms/socket', () => ({ createRoomSocket: jest.fn() }));
jest.mock('../features/editor/components/CodeEditor', () => {
  const { createElement } = require('react');
  return ({ initialCode }) => createElement('pre', { 'aria-label': 'Code editor' }, initialCode);
});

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

test('runs the active room draft and ignores output from a previous language', async () => {
  const handlers = new Map();
  const socket = {
    id: 'self',
    on: (event, handler) => handlers.set(event, handler),
    connect: () => handlers.get('connect')(),
    emit: jest.fn(),
    removeAllListeners: () => handlers.clear(),
    disconnect: jest.fn(),
  };
  createRoomSocket.mockReturnValueOnce(socket);
  let finishOldRun;
  executeCode.mockImplementationOnce(() => new Promise((resolve) => { finishOldRun = resolve; }));
  executeCode.mockResolvedValueOnce({ data: { run: { stdout: '42', code: 0 } } });

  const { unmount } = render(<App />);
  fireEvent.click(screen.getByRole('tab', { name: 'New room' }));
  fireEvent.change(screen.getByRole('textbox', { name: 'Display name' }), { target: { value: 'Tester' } });
  fireEvent.click(screen.getByRole('button', { name: 'Create and open room' }));
  expect(socket.emit).toHaveBeenCalledWith(ROOM_EVENTS.JOIN, expect.objectContaining({ username: 'Tester' }));

  const runButton = within(screen.getByRole('banner')).getByRole('button', { name: /^Run code/ });
  fireEvent.click(runButton);
  expect(executeCode).toHaveBeenLastCalledWith('javascript', expect.stringContaining('function greet'));

  act(() => handlers.get(ROOM_EVENTS.CODE_CHANGE)({ language: 'sql', code: 'SELECT 42;' }));
  expect(screen.getByLabelText('Code editor')).toHaveTextContent('SELECT 42;');
  expect(screen.getByRole('button', { name: 'Select language: SQL' })).toBeInTheDocument();
  await act(async () => finishOldRun({ data: { run: { stdout: 'old output', code: 0 } } }));
  expect(screen.queryByText('old output')).not.toBeInTheDocument();

  fireEvent.click(runButton);
  expect(executeCode).toHaveBeenLastCalledWith('sql', 'SELECT 42;');
  expect(await screen.findByText('42')).toBeInTheDocument();
  unmount();
  expect(socket.disconnect).toHaveBeenCalledTimes(1);
});
