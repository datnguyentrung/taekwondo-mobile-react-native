import type { ComponentType } from './types';
import type { ComponentType as ReactComponent } from 'react';
import * as C from './controls';
import * as I from './content';
import * as V from './visualizations';
export const registry = {
    text_input: C.TextField, textarea: C.TextField, number_input: C.TextField, phone_input: C.TextField, email_input: C.TextField, date_picker: C.DateField, time_picker: C.DateField, date_range_picker: C.DateField, file_upload: C.UploadField, image_upload: C.UploadField,
    radio_group: C.SelectField, checkbox_group: C.SelectField, dropdown: C.SelectField, multi_select: C.SelectField, segmented_control: C.SelectField, toggle_switch: C.ToggleField, slider: C.SliderField, range_slider: C.SliderField, selectable_card_group: C.SelectField, rating: C.RatingField,
    quick_replies: C.ActionGroup, action_button: C.Action, button_group: C.ActionGroup, cta_card: I.InfoCard, link_button: C.Action, confirmation: C.Confirmation, feedback: C.Feedback,
    form: C.Form, multi_step_form: C.Form, search_input: C.TextField,
    info_card: I.InfoCard, card_list: I.CardList, card_grid: I.Grid, carousel: I.Carousel, accordion: I.Accordion, tabs: I.Tabs, badge: I.Badge, alert: I.Alert, key_value_list: I.KeyValue, stat_card: I.Stat, comparison_table: I.Table, timeline: I.Timeline, stepper: I.Timeline, progress_bar: I.Progress,
    data_table: I.Table, bar_chart: V.Chart, line_chart: V.Chart, pie_chart: V.Chart, donut_chart: V.Chart, area_chart: V.Chart, calendar: V.Calendar, schedule_list: V.Schedule, map: I.Media,
    image: I.ImageNode, image_gallery: I.Gallery, video: I.Media, audio: I.Media, file_card: I.LinkCard, link_preview: I.LinkCard,
    section: I.Section, stack: I.Stack, grid: I.Grid, divider: I.Divider, markdown: I.Markdown, code_block: I.CodeNode, form_field: I.FormField,
} satisfies Record<ComponentType, ReactComponent<C.NodeProps>>;
