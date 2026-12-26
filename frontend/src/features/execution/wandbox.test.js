import axios from 'axios';
import { executeCode } from './wandbox';

jest.mock('axios', () => ({ post: jest.fn() }));

test('keeps compiler warnings alongside a successful result', async () => {
  const warning = 'warning: unused variable';
  axios.post.mockResolvedValueOnce({
    data: { status: '0', program_output: '42\n', compiler_error: warning },
  });

  const { data } = await executeCode('c', 'int main(void) { return 0; }');
  expect(axios.post).toHaveBeenLastCalledWith(
    'https://wandbox.org/api/compile.json',
    expect.objectContaining({ compiler: 'gcc-13.2.0-c' }),
    expect.any(Object)
  );
  expect(data.run).toMatchObject({ code: 0, stdout: '42\n', stderr: warning });
});

test('shows a readable message when the compiler gateway times out', async () => {
  axios.post.mockRejectedValueOnce({
    response: { status: 504, data: '<html>Gateway Timeout</html>' },
  });

  await expect(executeCode('go', 'package main')).rejects.toThrow(
    'Wandbox did not return a result in time.'
  );
});
