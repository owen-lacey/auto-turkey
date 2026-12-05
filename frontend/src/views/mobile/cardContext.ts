import type { ViewProps } from '../viewProps';

/** What every mobile card needs: the shared facts, who is using the phone, and how to write. */
export type CardContext = Pick<ViewProps, 'facts' | 'name' | 'actions' | 'now'> & { known: string[] };
