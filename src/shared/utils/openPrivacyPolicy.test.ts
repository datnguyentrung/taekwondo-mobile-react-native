import * as WebBrowser from 'expo-web-browser';

import { env } from '@/config/env';
import { openPrivacyPolicy } from './openPrivacyPolicy';

jest.mock('expo-web-browser', () => ({ openBrowserAsync: jest.fn() }));

const openBrowser = jest.mocked(WebBrowser.openBrowserAsync);
const toast = { show: jest.fn() } as unknown as Parameters<typeof openPrivacyPolicy>[0];

beforeEach(() => jest.clearAllMocks());

it('opens the public HTTPS policy page', async () => {
  openBrowser.mockResolvedValue({ type: 'opened' } as WebBrowser.WebBrowserResult);
  await openPrivacyPolicy(toast);
  expect(openBrowser).toHaveBeenCalledWith(env.privacyPolicyUrl);
  expect(env.privacyPolicyUrl).toMatch(/\/privacy$/);
  expect(toast.show).not.toHaveBeenCalled();
});

it('tells the user when the browser cannot be opened', async () => {
  openBrowser.mockRejectedValue(new Error('no browser'));
  await openPrivacyPolicy(toast);
  expect(toast.show).toHaveBeenCalledWith(expect.objectContaining({ variant: 'error' }));
});
