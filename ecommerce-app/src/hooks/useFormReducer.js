import { useCallback, useEffect, useReducer, useRef } from "react";

const tieneErrores = (error) => {
  if (!error) return false;
  if (typeof error === "string") return error.trim().length > 0;
  if (typeof error === "object") return Object.keys(error).length > 0;
  return Boolean(error);
};

function crearEstadoInicial(valoresIniciales) {
  return {
    valores: valoresIniciales,
    error: "",
    errores: {},
    enviando: false,
  };
}

function formReducer(state, action) {
  switch (action.type) {
    case "CAMBIO": {
      const { [action.campo]: _eliminado, ...restoErrores } = state.errores;

      return {
        ...state,
        valores: {
          ...state.valores,
          [action.campo]: action.valor,
        },
        error: "",
        errores: restoErrores,
      };
    }
    case "ENVIAR":
      return {
        ...state,
        enviando: true,
        error: "",
        errores: {},
      };
    case "EXITO":
      return {
        ...state,
        valores: action.resetValores ?? state.valores,
        enviando: false,
        error: "",
        errores: {},
      };
    case "ERROR": {
      const esMapaErrores =
        action.error !== null && typeof action.error === "object";
      return {
        ...state,
        enviando: false,
        error: esMapaErrores ? "" : action.error,
        errores: esMapaErrores ? action.error : {},
      };
    }
    case "RESET":
      return crearEstadoInicial(action.valores);
    default:
      return state;
  }
}

/**
 * Custom hook centralizado para todos los formularios de la aplicación usando useReducer.
 *
 * @param {Object} valoresIniciales - Objeto con los campos iniciales del formulario
 * @param {Function} [validar] - Función opcional que recibe `valores` y devuelve un string (error general) o un objeto `{ campo: mensaje }`
 * @param {Object} [opciones] - Opciones adicionales:
 *   - `syncInitialValues`: sincroniza el formulario automáticamente cuando cambian `valoresIniciales` (ideal para formularios de edición)
 *   - `resetOnSuccess`: reinicia el formulario a `valoresIniciales` tras un envío exitoso
 *   - `bloqueado`: bloquea el envío mientras una operación externa está en curso (ej. subida de imagen)
 * @returns {{ valores: Object, error: string, errores: Object, enviando: boolean, onChange: Function, handleSubmit: Function, setCampo: Function, reset: Function }}
 */
export function useFormReducer(valoresIniciales, validar, opciones = {}) {
  const {
    syncInitialValues = false,
    resetOnSuccess = false,
    bloqueado = false,
  } = opciones;

  const [state, dispatch] = useReducer(
    formReducer,
    valoresIniciales,
    crearEstadoInicial,
  );

  const initialKey = syncInitialValues ? JSON.stringify(valoresIniciales) : "";
  const prevInitialKeyRef = useRef(initialKey);
  const latestInitialRef = useRef(valoresIniciales);
  latestInitialRef.current = valoresIniciales;

  useEffect(() => {
    if (!syncInitialValues) return;
    if (prevInitialKeyRef.current !== initialKey) {
      prevInitialKeyRef.current = initialKey;
      dispatch({ type: "RESET", valores: latestInitialRef.current });
    }
  }, [syncInitialValues, initialKey]);

  const onChange = useCallback((event) => {
    const { name, value, type, checked } = event.target;
    dispatch({
      type: "CAMBIO",
      campo: name,
      valor: type === "checkbox" ? checked : value,
    });
  }, []);

  const setCampo = useCallback((campo, valor) => {
    dispatch({
      type: "CAMBIO",
      campo,
      valor,
    });
  }, []);

  const reset = useCallback((nuevosValores) => {
    dispatch({
      type: "RESET",
      valores: nuevosValores ?? latestInitialRef.current,
    });
  }, []);

  const handleSubmit = useCallback(
    (onEnviar) => async (event) => {
      event.preventDefault();

      if (bloqueado) return;

      if (typeof validar === "function") {
        const resultadoValidacion = validar(state.valores);
        if (tieneErrores(resultadoValidacion)) {
          dispatch({ type: "ERROR", error: resultadoValidacion });
          return;
        }
      }

      dispatch({ type: "ENVIAR" });

      try {
        await onEnviar(state.valores);
        dispatch({
          type: "EXITO",
          resetValores: resetOnSuccess ? latestInitialRef.current : undefined,
        });
      } catch (err) {
        dispatch({
          type: "ERROR",
          error: err?.message || "Ocurrió un error al enviar el formulario",
        });
      }
    },
    [state.valores, validar, bloqueado, resetOnSuccess],
  );

  return {
    valores: state.valores,
    error: state.error,
    errores: state.errores,
    enviando: state.enviando,
    onChange,
    handleSubmit,
    setCampo,
    reset,
  };
}

export default useFormReducer;
