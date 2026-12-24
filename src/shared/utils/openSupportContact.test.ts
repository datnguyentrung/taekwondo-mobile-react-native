import { Linking } from 'react-native';

import { openSupportContact } from './openSupportContact';

const openURL = jest.spyOn(Linking, 'openURL');
const toast = { show: jest.fn() } as unknown as Parameters<typeof openSupportContact>[1];

beforeEach(() => jest.clearAllMocks());

it.each([
  ['phone', /^tel:\d{10}$/],
  ['email', /^mailto:.+@.+$/],
  ['zalo', /^https:\/\/zalo\.me\/\d{10}$/],
] as const)('opens the %s channel', async (channel, url) => {
  openURL.mockResolvedValue(undefined);
  await openSupportContact(channel, toast);
  expect(openURL).toHaveBeenCalledWith(expect.stringMatching(url));
  expect(toast.show).not.toHaveBeenCalled();
});

it('shows the number when the device cannot place calls', async () => {
  openURL.mockRejectedValue(new Error('unsupported'));
  await openSupportContact('phone', toast);
  expect(toast.show).toHaveBeenCalledWith(
    expect.objectContaining({ variant: 'error', message: expect.stringMatching(/\d{3} \d{4} \d{3}/) }),
  );
});
