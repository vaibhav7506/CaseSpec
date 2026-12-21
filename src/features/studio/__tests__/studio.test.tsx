import { useRef, useState } from 'react';
import { fireEvent, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { getDbSnapshot } from '@mocks/db';
import { renderWithProviders } from '@test/renderWithProviders';
import { SplitPaneResizer } from '../components/SplitPaneResizer';
import { TemplateStudioPage } from '../pages/TemplateStudioPage';
import {
  MAX_STUDIO_HISTORY,
  initializeEditor,
  pushEditorSnapshot,
  redoEditor,
  studioHistoryReducer,
  undoEditor,
} from '../state/studioHistorySlice';

function ResizerHarness() {
  const ref = useRef<HTMLDivElement>(null);
  const [value, setValue] = useState(50);
  return (
    <div ref={ref}>
      <SplitPaneResizer value={value} onChange={setValue} containerRef={ref} />
    </div>
  );
}

describe('Phase 8 Template Studio', () => {
  it('manages bounded undo/redo stack in studioHistorySlice', () => {
    let state = studioHistoryReducer(
      undefined,
      initializeEditor({ schemaText: '{"v":0}', uiSchemaText: '{}' }),
    );
    expect(state.past).toHaveLength(0);
    expect(state.present?.schemaText).toBe('{"v":0}');

    for (let i = 1; i <= MAX_STUDIO_HISTORY + 5; i += 1) {
      state = studioHistoryReducer(
        state,
        pushEditorSnapshot({ schemaText: `{"v":${i}}`, uiSchemaText: '{}' }),
      );
    }

    expect(state.past).toHaveLength(MAX_STUDIO_HISTORY);
    expect(state.present?.schemaText).toBe(`{"v":${MAX_STUDIO_HISTORY + 5}}`);

    state = studioHistoryReducer(state, undoEditor());
    expect(state.present?.schemaText).toBe(`{"v":${MAX_STUDIO_HISTORY + 4}}`);
    expect(state.future).toHaveLength(1);

    state = studioHistoryReducer(state, redoEditor());
    expect(state.present?.schemaText).toBe(`{"v":${MAX_STUDIO_HISTORY + 5}}`);
    expect(state.future).toHaveLength(0);
  });

  it('survives invalid JSON without crashing and recovers preview via Undo', async () => {
    const user = userEvent.setup();
    renderWithProviders(<TemplateStudioPage />, { withToastHost: true });

    expect(await screen.findByRole('heading', { name: 'Template Studio' })).toBeInTheDocument();
    const editor = await screen.findByLabelText(/json schema definition/i);

    // Replace valid JSON with broken syntax via fireEvent.change to avoid userEvent brace escaping.
    fireEvent.change(editor, { target: { value: '{broken json' } });

    expect(await screen.findByText(/preview paused — invalid json/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /save draft/i })).toBeDisabled();

    await user.click(screen.getByRole('button', { name: /undo schema edit/i }));

    await waitFor(() => {
      expect(screen.queryByText(/preview paused — invalid json/i)).not.toBeInTheDocument();
    });
    expect(screen.getByRole('button', { name: /save draft/i })).toBeEnabled();
  });

  it('adds a quick field and updates the live RJSF preview immediately', async () => {
    const user = userEvent.setup();
    renderWithProviders(<TemplateStudioPage />, { withToastHost: true });

    expect(await screen.findByRole('heading', { name: 'Rendered applicant form' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /\+ text/i }));

    expect(await screen.findByLabelText(/custom text field/i)).toBeInTheDocument();
  });

  it('resizes via keyboard without leaking transient styled-components props to DOM', async () => {
    const user = userEvent.setup();
    const { container } = renderWithProviders(<ResizerHarness />);
    const separator = screen.getByRole('separator', {
      name: /resize studio editor and preview panes/i,
    });
    expect(separator).toHaveAttribute('aria-valuenow', '50');

    separator.focus();
    await user.keyboard('{ArrowRight}');
    expect(separator).toHaveAttribute('aria-valuenow', '54');

    await user.keyboard('{ArrowLeft}');
    expect(separator).toHaveAttribute('aria-valuenow', '50');

    await user.keyboard('{Home}');
    expect(separator).toHaveAttribute('aria-valuenow', '30');

    await user.keyboard('{End}');
    expect(separator).toHaveAttribute('aria-valuenow', '70');

    const leaked = Array.from(container.querySelectorAll('*')).filter((el) =>
      el.getAttributeNames().some((attr) => attr.startsWith('$')),
    );
    expect(leaked).toEqual([]);
  });

  it('saves draft and publishes v2 immutably while keeping existing v1 cases bound to v1', async () => {
    const user = userEvent.setup();
    const beforeDb = getDbSnapshot();
    const firstIthCase = beforeDb.cases.find((item) => item.templateKey === 'it-hardware-exception')!;
    expect(firstIthCase.versionId).toBe('it-hardware-exception@v1');

    renderWithProviders(<TemplateStudioPage />, { withToastHost: true });

    expect(await screen.findByRole('heading', { name: 'Rendered applicant form' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /\+ checkbox/i }));
    await user.click(screen.getByRole('button', { name: /save draft/i }));

    expect(await screen.findByText(/draft v2/i)).toBeInTheDocument();

    const publishBtn = await screen.findByRole('button', { name: /publish v2/i });
    expect(publishBtn).toBeEnabled();
    await user.click(publishBtn);

    expect(await screen.findByText('v2 published')).toBeInTheDocument();
    expect(screen.getByText('v1 published')).toBeInTheDocument();

    // Confirm existing case record stayed pinned to its original v1 schema.
    const afterDb = getDbSnapshot();
    const sameCase = afterDb.cases.find((item) => item.id === firstIthCase.id)!;
    expect(sameCase.versionId).toBe('it-hardware-exception@v1');
  });
});
