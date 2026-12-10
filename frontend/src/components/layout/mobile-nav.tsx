'use client';

/**
 * DICCIONARIO DE PATRONES MÓVILES DE IVANINTECH
 * =============================================
 * Regla de producto: en pantallas < md (768px) NO se usa menú hamburguesa.
 * La navegación principal es la barra inferior de pestañas (`MobileTabBar`);
 * lo que no cabe en ella vive en un `BottomSheet` (hoja deslizante).
 *
 * Archivos:
 *   - mobile-tab-bar.tsx → barra inferior fija: Inicio, Noticias, Recursos, Blog y "Más".
 *   - mobile-sheet.tsx   → hoja deslizante genérica (Radix Dialog) que abre "Más".
 *
 * Montaje: `layout.tsx` envuelve `<MobileTabBar />` en `md:hidden`, así que en
 * escritorio no se monta (0 JS extra) y el navbar de siempre queda intacto.
 * El espaciador `<div className="h-16 md:hidden" />` reserva la altura de la
 * barra para que nunca tape el footer.
 *
 * Si añades una sección nueva: o va en PRIMARY_TABS (máximo 4) o en
 * SECONDARY_LINKS del sheet. No pases de 5 pestañas o los toques se pisan.
 *
 * Este fichero no define lógica: sólo reexporta, y su existencia documenta el
 * patrón para quien venga después.
 */

export { default } from './mobile-tab-bar';
export { default as MobileTabBar } from './mobile-tab-bar';
export { default as BottomSheet } from './mobile-sheet';
