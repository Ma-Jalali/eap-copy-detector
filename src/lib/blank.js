let counter = 0;
const newId = () => `${Date.now().toString(36)}-${(counter++).toString(36)}`;
export const blankEssay = () => ({ id: newId(), name: "", text: "", ignored: [], notes: {}, overall: "", first: null });
export const blankReading = () => ({ id: newId(), name: "", text: "" });
