import { createContext, useContext } from 'react';

export const UiContext = createContext(null);

/**
 * toast(mensaje, 'ok' | 'error') enseña un aviso unos segundos.
 * await confirm({ title, message, confirmLabel }) pregunta y devuelve true o false.
 */
export const useUi = () => useContext(UiContext);
