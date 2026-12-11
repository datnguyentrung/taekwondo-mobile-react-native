import { classifyAction, resolveAndOpenLocalTemplate } from "./action-dispatcher";
import { TemplateCache, type CompiledTemplateBundle } from "./template-cache";

const SAMPLE_BUNDLE: CompiledTemplateBundle = {
  templateId: "admission.trial_registration_form",
  version: "1.0",
  templateHash: "abc123",
  domain: "ADMISSION",
  submitAction: "admission.register_lead",
  authRequiredForSubmit: true,
  display: {
    presentation: "sheet",
    title: "Đăng ký tập thử",
    subtitle: "Điền thông tin để trung tâm hỗ trợ.",
    submitLabel: "Xác nhận ghi danh",
    cancelLabel: "Đóng",
  },
  surface: {
    version: "1.0",
    createSurface: {
      surfaceId: "tpl_admission.trial_registration_form_1.0",
      catalogId: "https://taeklink.vn/a2ui/catalogs/tbot-generative-ui/v2/catalog.json",
      components: [
        {
          id: "root",
          component: "form",
          title: "Đăng ký tập thử",
          submitLabel: "Xác nhận ghi danh",
          children: ["fullName"],
          action: { event: { name: "admission.register_lead", context: {} } },
        },
        {
          id: "fullName",
          component: "text_input",
          label: "Họ tên học viên",
          required: true,
          value: { "@path": "/form/fullName" },
        },
      ],
      dataModel: {
        form: { fullName: "" },
      },
    },
  },
};

describe("TemplateCache & ActionDispatcher", () => {
  it("classifies UI_LOCAL, BUSINESS_ACTION, and AGENT_EVENT", () => {
    expect(
      classifyAction({
        messageId: "m1",
        surfaceId: "s1",
        componentId: "root",
        componentType: "action_button",
        value: null,
        actionName: "admission.open_trial_form",
        eventType: "click",
        actionContext: { actionKind: "UI_LOCAL", templateId: "admission.trial_registration_form" },
      }),
    ).toBe("UI_LOCAL");

    expect(
      classifyAction({
        messageId: "m1",
        surfaceId: "s1",
        componentId: "root",
        componentType: "form",
        value: {},
        actionName: "admission.register_lead",
        eventType: "submit",
      }),
    ).toBe("BUSINESS_ACTION");

    expect(
      classifyAction({
        messageId: "m1",
        surfaceId: "s1",
        componentId: "root",
        componentType: "action_button",
        value: null,
        actionName: "conversation.continue",
        eventType: "click",
        actionContext: { intent: "Xem lịch" },
      }),
    ).toBe("AGENT_EVENT");
  });

  it("opens cached template with 0 API calls and applies prefill", async () => {
    const cache = new TemplateCache();
    cache.hydrate({ "admission.trial_registration_form@1.0": SAMPLE_BUNDLE });
    const fetchTemplate = jest.fn();

    const opened = await resolveAndOpenLocalTemplate(
      {
        messageId: "m1",
        surfaceId: "s1",
        componentId: "root",
        componentType: "action_button",
        value: null,
        actionName: "admission.open_trial_form",
        eventType: "click",
        actionContext: {
          actionKind: "UI_LOCAL",
          templateId: "admission.trial_registration_form",
          templateVersion: "1.0",
          prefill: { fullName: "Bé Minh" },
        },
      },
      cache,
      fetchTemplate,
    );

    expect(fetchTemplate).not.toHaveBeenCalled();
    expect(opened.bundle.templateId).toBe("admission.trial_registration_form");
    const cs = opened.messages[0].createSurface as { dataModel: { form: { fullName: string } } };
    expect(cs.dataModel.form.fullName).toBe("Bé Minh");
  });

  it("fetches template on cache miss and caches it for subsequent opens", async () => {
    const cache = new TemplateCache();
    const fetchTemplate = jest.fn().mockResolvedValue(SAMPLE_BUNDLE);

    await resolveAndOpenLocalTemplate(
      {
        messageId: "m1",
        surfaceId: "s1",
        componentId: "root",
        componentType: "action_button",
        value: null,
        actionName: "admission.open_trial_form",
        eventType: "click",
        actionContext: { actionKind: "UI_LOCAL", templateId: "admission.trial_registration_form" },
      },
      cache,
      fetchTemplate,
    );
    expect(fetchTemplate).toHaveBeenCalledTimes(1);

    await resolveAndOpenLocalTemplate(
      {
        messageId: "m1",
        surfaceId: "s1",
        componentId: "root",
        componentType: "action_button",
        value: null,
        actionName: "admission.open_trial_form",
        eventType: "click",
        actionContext: { actionKind: "UI_LOCAL", templateId: "admission.trial_registration_form" },
      },
      cache,
      fetchTemplate,
    );
    expect(fetchTemplate).toHaveBeenCalledTimes(1);
  });
});
