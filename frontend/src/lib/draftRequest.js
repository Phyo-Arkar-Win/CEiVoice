// A request typed on the landing page survives the login step and pre-fills the submit form.
const KEY = "ceivoice:draft-request";

export const saveDraftRequest = (text) => {
  const value = String(text || "").trim();
  if (value) sessionStorage.setItem(KEY, value);
  else sessionStorage.removeItem(KEY);
};

export const readDraftRequest = () => sessionStorage.getItem(KEY) || "";

export const clearDraftRequest = () => sessionStorage.removeItem(KEY);
