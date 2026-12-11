import React from 'react';
import { fireEvent, render, waitFor } from '@testing-library/react-native';
import { DynamicUiRenderer } from './DynamicUiRenderer';
import { adaptA2uiMessages, TBOT_CATALOG_ID } from './a2ui-adapter';

const messages = [{ version: '1.0', createSurface: {
  surfaceId: 'owned-form', catalogId: TBOT_CATALOG_ID,
  components: [
    { id: 'root', component: 'form', title: 'Đăng ký', children: ['name'], submitLabel: 'Gửi đăng ký',
      action: { event: { name: 'admission.registration.submit', context: {} } } },
    { id: 'name', component: 'text_input', label: 'Họ và tên', required: true, value: { '@path': '/form/fullName' } },
  ], dataModel: { form: { fullName: 'Tên có sẵn' } },
} }];

test('adapter preserves canonical field key and prefill', () => {
  const field = adaptA2uiMessages(messages, 'message')[0].content[0].children![0];
  expect(field.props.name).toBe('fullName');
  expect(field.props.value).toBe('Tên có sẵn');
});

test('native form sends business keys, retains values on failure, then disables on success', async () => {
  const onInteraction = jest.fn().mockRejectedValueOnce(new Error('Backend chưa sẵn sàng')).mockResolvedValue({ completed: true });
  const screen = await render(<DynamicUiRenderer messages={messages} messageId="message" onInteraction={onInteraction}/>);
  await fireEvent.changeText(screen.getByDisplayValue('Tên có sẵn'), 'Tên đã sửa');
  await fireEvent.press(screen.getByText('Gửi đăng ký'));
  await waitFor(() => expect(screen.getByText('Backend chưa sẵn sàng')).toBeTruthy());
  expect(screen.getByDisplayValue('Tên đã sửa')).toBeTruthy();
  expect(onInteraction.mock.calls[0][0].value).toEqual({ fullName: 'Tên đã sửa' });
  await fireEvent.press(screen.getByText('Gửi đăng ký'));
  await waitFor(() => expect(onInteraction).toHaveBeenCalledTimes(2));
  await waitFor(() => expect(screen.getByRole('button', { name: 'Gửi đăng ký' }).props.accessibilityState.disabled).toBe(true));
  await fireEvent.press(screen.getByText('Gửi đăng ký'));
  expect(onInteraction).toHaveBeenCalledTimes(2);
});

test('UI_LOCAL CTA does not permanently disable the surface after opening', async () => {
  const ctaMessages = [{ version: '1.0', createSurface: {
    surfaceId: 'cta-1', catalogId: TBOT_CATALOG_ID,
    components: [{
      id: 'root', component: 'action_button', label: 'Đăng ký tập thử', variant: 'primary',
      action: { event: { name: 'admission.open_trial_form', context: { actionKind: 'UI_LOCAL', templateId: 'admission.trial_registration_form' } } },
    }], dataModel: {},
  } }];
  const onInteraction = jest.fn().mockResolvedValue({ completed: false });
  const screen = await render(<DynamicUiRenderer messages={ctaMessages} messageId="cta-msg" onInteraction={onInteraction}/>);
  await fireEvent.press(screen.getByText('Đăng ký tập thử'));
  await fireEvent.press(screen.getByText('Đăng ký tập thử'));
  await waitFor(() => expect(onInteraction).toHaveBeenCalledTimes(2));
});
