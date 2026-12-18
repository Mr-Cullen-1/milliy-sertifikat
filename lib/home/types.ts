import type { Dict } from '@/lib/i18n/dictionaries';
import type { Paths, Params } from '@/lib/i18n/translate';

/** Server komponentlarga uzatiladigan tarjima funksiyasi (getI18n().t). */
export type Translate = (key: Paths<Dict>, params?: Params) => string;
