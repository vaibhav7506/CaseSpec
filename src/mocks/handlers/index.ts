import { casesHandlers } from './cases.handlers';
import { templatesHandlers } from './templates.handlers';

export const handlers = [...casesHandlers, ...templatesHandlers];
