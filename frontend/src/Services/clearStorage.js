// Clears browser storage on logout but keeps which match notifications were seen
export const clearStorage = () => {
  Object.keys(localStorage)
    .filter((key) => !key.startsWith("seenMatches:"))
    .forEach((key) => localStorage.removeItem(key));
  sessionStorage.clear();
};
