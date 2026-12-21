import { Navigate, createBrowserRouter } from 'react-router';
import { CaseDossierPage } from '@features/dossier';
import { ConfirmationPage, IntakeFormPage, TemplatePickerPage } from '@features/intake';
import { QueuePage } from '@features/queue';
import { TemplateStudioPage } from '@features/studio';
import { AppShell } from '@shared/components/AppShell';
import { NotFoundState } from '@shared/components/NotFoundState';

export const router = createBrowserRouter([
  {
    path: '/',
    element: <AppShell />,
    children: [
      { index: true, element: <Navigate to="/queue" replace /> },
      { path: 'queue', element: <QueuePage /> },
      { path: 'submit', element: <TemplatePickerPage /> },
      { path: 'submit/confirmation/:caseId', element: <ConfirmationPage /> },
      { path: 'submit/:templateKey', element: <IntakeFormPage /> },
      { path: 'cases/:id', element: <CaseDossierPage /> },
      { path: 'studio', element: <TemplateStudioPage /> },
      {
        path: '*',
        element: (
          <NotFoundState
            code="ROUTE_NOT_FOUND"
            title="Page not found"
            description="The requested route does not exist in CaseSpec. Use the navigation rail or return to the triage queue."
          />
        ),
      },
    ],
  },
]);
