import React from 'react';
import { View } from 'react-native';
import { adaptA2uiMessages } from './a2ui-adapter';
import type { InteractionEvent, UiNode, UiValue, UiMessage } from './types';
import { ThemeProvider, Empty, layout, type UiTheme } from './primitives';
import { RuntimeContext, buildEvent, type Capabilities, type Runtime } from './context';
import { registry } from './registry';
export type DynamicUiRendererProps = {
    messages: Record<string, unknown>[];
    messageId: string;
    onInteraction?: (
        event: InteractionEvent,
    ) => void | { completed?: boolean } | Promise<void | { completed?: boolean }>;
    theme?: Partial<UiTheme>;
    capabilities?: Capabilities; /** Host tùy chọn giữ draft khi chat list unmount. */
    stateStore?: DraftStore;
};
export type DraftStore = {
    get: (scope: string) => Record<string, UiValue> | undefined;
    set: (scope: string, values: Record<string, UiValue>) => void;
};
export function createDraftStore(limit = 100): DraftStore & {
    clear: () => void;
} { const cache = new Map<string, Record<string, UiValue>>(); return { get: key => cache.get(key), set: (key, value) => { cache.delete(key); cache.set(key, value); while (cache.size > Math.max(1, limit))
        cache.delete(cache.keys().next().value as string); }, clear: () => cache.clear() }; }
class NodeBoundary extends React.Component<{
    children: React.ReactNode;
}, {
    failed: boolean;
}> {
    state = { failed: false };
    static getDerivedStateFromError() { return { failed: true }; }
    render() { return this.state.failed ? <Empty text="Không thể hiển thị thành phần này."/> : this.props.children; }
}
function RenderNode({ node }: {
    node: UiNode;
}) { const Renderer = registry[node.type] as React.ComponentType<{
    node: UiNode;
    render: (node: UiNode) => React.ReactNode;
}> | undefined; return <NodeBoundary key={node.id}><View style={{ width: '100%', minWidth: 0 }}>{Renderer ? <Renderer node={node} render={child => <RenderNode key={child.id} node={child}/>}/> : <Empty text="Thành phần chưa được hỗ trợ."/>}</View></NodeBoundary>; }
function Surface({ surface, messageId, onInteraction, capabilities, stateStore }: {
    surface: UiMessage;
    messageId: string;
    onInteraction?: DynamicUiRendererProps['onInteraction'];
    capabilities?: Capabilities;
    stateStore?: DraftStore;
}) { const scope = surface.messageId; const [values, setValues] = React.useState<Record<string, UiValue>>(() => stateStore?.get(scope) ?? {}); const [errors, setErrorState] = React.useState<Record<string, string>>({}); const [error, setError] = React.useState(''); const [busy, setBusy] = React.useState(false); const lock = React.useRef(false); const current = React.useRef(values); const setValue = React.useCallback((id: string, value: UiValue) => { const next = { ...current.current, [id]: value }; current.current = next; setValues(next); stateStore?.set(scope, next); setErrorState(old => { if (!old[id])
    return old; const copy = { ...old }; delete copy[id]; return copy; }); }, [scope, stateStore]); const dispatch = React.useCallback<Runtime['dispatch']>(async (node, event, value, overrides) => { if (lock.current || current.current.__surfaceCompleted)
    return false; if (!onInteraction) {
    setError('Chưa kết nối trình xử lý hành động.');
    return false;
} lock.current = true; setBusy(true); setError(''); try {
    const result = await onInteraction(buildEvent(messageId, node, event, value, overrides));
    if (result && typeof result === 'object' && result.completed) {
        const next = { ...current.current, __surfaceCompleted: true };
        current.current = next;
        setValues(next);
        stateStore?.set(scope, next);
    }
    return true;
}
catch (cause) {
    setError(cause instanceof Error ? cause.message : 'Không thể thực hiện thao tác. Vui lòng thử lại.');
    const fieldErrors = (cause as { fieldErrors?: Record<string, string> })?.fieldErrors;
    if (fieldErrors) {
        const mapped: Record<string, string> = {};
        const walk = (nodes: UiNode[]) => nodes.forEach(field => {
            const name = typeof field.props.name === 'string' ? field.props.name : '';
            if (fieldErrors[name]) mapped[field.id] = fieldErrors[name];
            walk(field.children ?? []);
        });
        walk(surface.content);
        setErrorState(mapped);
    }
    return false;
}
finally {
    lock.current = false;
    setBusy(false);
} }, [messageId, onInteraction, scope, stateStore, surface.content]); const runtime: Runtime = { messageId, surfaceId: scope.slice(messageId.length + 1), values, errors, setValue, setErrors: setErrorState, dispatch, busy: busy || Boolean(values.__surfaceCompleted), capabilities }; return <RuntimeContext.Provider value={runtime}><View style={layout.column}>{surface.content.map(node => <RenderNode key={node.id} node={node}/>)}{error ? <Empty text={error}/> : null}</View></RuntimeContext.Provider>; }
/** Drop-in: giữ nguyên messages, messageId và onInteraction của renderer cũ. */
export function DynamicUiRenderer({ messages, messageId, onInteraction, theme, capabilities, stateStore }: DynamicUiRendererProps) { const surfaces = React.useMemo(() => adaptA2uiMessages(messages, messageId), [messages, messageId]); if (!surfaces.length)
    return null; return <ThemeProvider theme={theme}><View style={{ width: '100%', minWidth: 0, gap: 16 }}>{surfaces.map((surface, i) => <Surface key={`${surface.messageId}-${i}`} surface={surface} messageId={messageId} onInteraction={onInteraction} capabilities={capabilities} stateStore={stateStore}/>)}</View></ThemeProvider>; }
